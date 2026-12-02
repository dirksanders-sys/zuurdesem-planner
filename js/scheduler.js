export function estimateBulkHours(tempCelsius) {
  // Reference: 21°C -> ~4.5 hours. Every +1°C reduces time by ~12%, every -1°C increases by ~14%
  const diff = tempCelsius - 21;
  const factor = diff >= 0 ? Math.pow(0.88, diff) : Math.pow(1.14, Math.abs(diff));
  const raw = 4.5 * factor;
  return Math.max(2.0, Math.min(10.0, Math.round(raw * 2) / 2));
}

export function buildSchedule({ mode, anchorDate, tempCelsius, coldProofHours, doughSummary }) {
  const bulkHours = estimateBulkHours(tempCelsius);
  const bulkMinutes = Math.round(bulkHours * 60);
  const coldMinutes = Math.round((Number(coldProofHours) || 14) * 60);

  // Define steps with durations in minutes leading up to oven out
  const stepsTemplate = [
    {
      title: '1. Starter voeden (1:2:2)',
      durationMin: 270, // 4.5 hours to peak
      timerMin: 270,
      desc: `Voed je desem zodat je straks ${doughSummary.starterGrams}g actieve starter op piek hebt.`
    },
    {
      title: '2. Autolyse',
      durationMin: 45,
      timerMin: 45,
      desc: `Meng ${doughSummary.totalFlourGrams}g meel met ${doughSummary.waterGrams}g handwarm water. Laat afgedekt rusten.`
    },
    {
      title: '3. Starter & zout inmengen',
      durationMin: 30,
      timerMin: 30,
      desc: `Kneed ${doughSummary.starterGrams}g actieve starter en ${doughSummary.saltGrams}g zout door het deeg (Rubaud-methode).`
    },
    {
      title: '4. Stretch & Fold (3x elke 30 min)',
      durationMin: 90,
      timerMin: 30,
      desc: 'Voer 3 sets stretch & folds of coil folds uit met tussenpozen van 30 minuten.'
    },
    {
      title: '5. Verdere bulkrijs op kamertemperatuur',
      durationMin: Math.max(30, bulkMinutes - 120),
      timerMin: Math.max(30, bulkMinutes - 120),
      desc: `Laat rijzen bij ${tempCelsius}°C tot het deeg ~50-75% in volume is toegenomen en luchtig aanvoelt.`
    },
    {
      title: '6. Voorshaping & Vormen (Banneton)',
      durationMin: 25,
      timerMin: 20,
      desc: 'Bol losjes op, wacht 20 min (bench rest), vorm strak en leg met de naad naar boven in het rijsmandje.'
    },
    {
      title: '7. Koude rijs (Koelkast 4°C)',
      durationMin: coldMinutes,
      timerMin: null,
      desc: `Dek het rijsmandje af en zet ${coldProofHours} uur in de koelkast voor smaakontwikkeling en ovenrijs.`
    },
    {
      title: '8. Dutch oven voorverwarmen',
      durationMin: 45,
      timerMin: 45,
      desc: 'Zet de lege Dutch oven in de oven en verwarm voor op 250°C.'
    },
    {
      title: '9. Insnijden & Bakken',
      durationMin: 45,
      timerMin: 20,
      desc: 'Snijd het deeg in met de lame. Bak 20 min op 250°C met deksel, daarna 20-25 min op 230°C zonder deksel.'
    }
  ];

  const totalDurationMin = stepsTemplate.reduce((sum, s) => sum + s.durationMin, 0);
  let cursor = new Date(anchorDate.getTime());

  if (mode === 'bake') {
    // anchorDate is when bread comes out of the oven -> subtract total duration
    cursor = new Date(anchorDate.getTime() - totalDurationMin * 60000);
  }

  return stepsTemplate.map((step) => {
    const start = new Date(cursor.getTime());
    cursor = new Date(cursor.getTime() + step.durationMin * 60000);
    return {
      ...step,
      startTime: start
    };
  });
}
