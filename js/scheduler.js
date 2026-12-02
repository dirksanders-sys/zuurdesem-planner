export function estimateBulkHours(tempCelsius) {
  const diff = tempCelsius - 21;
  const factor = diff >= 0 ? Math.pow(0.88, diff) : Math.pow(1.14, Math.abs(diff));
  const raw = 4.5 * factor;
  return Math.max(2.0, Math.min(10.0, Math.round(raw * 2) / 2));
}

export function estimateStarterPeakMinutes(tempCelsius) {
  const diff = tempCelsius - 21;
  const factor = diff >= 0 ? Math.pow(0.90, diff) : Math.pow(1.12, Math.abs(diff));
  return Math.max(180, Math.min(480, Math.round((300 * factor) / 15) * 15));
}

export function buildSchedule({ mode, anchorDate, tempCelsius, humidityPct, coldProofHours, starterState, doughSummary }) {
  const bulkHours = estimateBulkHours(tempCelsius);
  const bulkMinutes = Math.round(bulkHours * 60);
  const coldMinutes = Math.round((Number(coldProofHours) || 14) * 60);
  const starterPeakMin = estimateStarterPeakMinutes(tempCelsius);

  const neededStarter = doughSummary.starterGrams + 20;
  const feedPart = Math.ceil(neededStarter / 5);

  const waterTempHint = tempCelsius <= 19.5 ? 'handwarm water (~28°C)' : tempCelsius >= 24 ? 'koel water (~18°C)' : 'lauwwarm water (~23°C)';
  const coverHint = humidityPct < 45 ? 'Dek extra luchtdicht af (vochtige doek of deksel) tegen uitdrogen bij droge lucht.' : 'Laat afgedekt rusten.';

  const stepsTemplate = [];

  if (starterState === 'fridge') {
    stepsTemplate.push({
      tag: 'fridge',
      title: 'Starter uit koelkast halen (acclimatiseren)',
      durationMin: 90,
      timerMin: 90,
      desc: 'Haal je moederdesem uit de koelkast en laat 1,5 uur op kamertemperatuur komen zodat de gisten ontwaken.'
    });
  }

  if (starterState === 'fridge' || starterState === 'room_feed') {
    stepsTemplate.push({
      tag: 'starter',
      title: `Starter voeden 1:2:2 (~${(starterPeakMin / 60).toFixed(1).replace('.0', '')} uur tot piek)`,
      durationMin: starterPeakMin,
      timerMin: starterPeakMin,
      desc: `Meng ${feedPart}g moederdesem + ${feedPart * 2}g bloem/rogge + ${feedPart * 2}g ${waterTempHint} (totaal ${feedPart * 5}g). Wacht bij ${tempCelsius}°C tot hij verdubbeld is.`
    });
  }

  stepsTemplate.push(
    {
      tag: 'dough',
      title: 'Autolyse',
      durationMin: 45,
      timerMin: 45,
      desc: `Meng ${doughSummary.totalFlourGrams}g meel met ${doughSummary.waterGrams}g ${waterTempHint}. ${coverHint}`
    },
    {
      tag: 'dough',
      title: 'Starter & zout inmengen',
      durationMin: 30,
      timerMin: 30,
      desc: `Kneed ${doughSummary.starterGrams}g actieve starter (op piek) en ${doughSummary.saltGrams}g zout door het deeg (Rubaud-methode).`
    },
    {
      tag: 'dough',
      title: 'Stretch & Fold (3x elke 30 min)',
      durationMin: 90,
      timerMin: 30,
      desc: `Voer 3 sets stretch & folds uit met tussenpozen van 30 minuten. ${humidityPct < 45 ? 'Maak je handen licht vochtig om plakken en velvorming te voorkomen.' : ''}`
    },
    {
      tag: 'dough',
      title: 'Verdere bulkrijs op kamertemperatuur',
      durationMin: Math.max(30, bulkMinutes - 120),
      timerMin: Math.max(30, bulkMinutes - 120),
      desc: `Laat rijzen bij ${tempCelsius}°C en ${humidityPct}% RV tot het deeg ~50-75% in volume is toegenomen.`
    },
    {
      tag: 'dough',
      title: 'Voorshaping & Vormen (Banneton)',
      durationMin: 25,
      timerMin: 20,
      desc: 'Bol losjes op, wacht 20 min (bench rest), vorm strak en leg met de naad naar boven in het rijsmandje.'
    },
    {
      tag: 'fridge',
      title: 'Koude rijs (Koelkast 4°C)',
      durationMin: coldMinutes,
      timerMin: null,
      desc: `Stop het rijsmandje in een afgesloten zak/douchemuts en zet ${coldProofHours} uur in de koelkast.`
    },
    {
      tag: 'bake',
      title: 'Dutch oven voorverwarmen',
      durationMin: 45,
      timerMin: 45,
      desc: 'Zet de lege Dutch oven in de oven en verwarm voor op 250°C.'
    },
    {
      tag: 'bake',
      title: 'Insnijden & Bakken',
      durationMin: 45,
      timerMin: 20,
      desc: 'Snijd het deeg in met de lame. Bak 20 min op 250°C met deksel, daarna 20-25 min op 230°C zonder deksel.'
    }
  );

  const totalDurationMin = stepsTemplate.reduce((sum, s) => sum + s.durationMin, 0);
  let cursor = new Date(anchorDate.getTime());

  if (mode === 'bake') {
    cursor = new Date(anchorDate.getTime() - totalDurationMin * 60000);
  }

  return stepsTemplate.map((step, index) => {
    const start = new Date(cursor.getTime());
    cursor = new Date(cursor.getTime() + step.durationMin * 60000);
    return {
      ...step,
      stepNum: index + 1,
      startTime: start
    };
  });
}
