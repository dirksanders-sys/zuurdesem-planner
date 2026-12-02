export function calculateDough(state) {
  const loaves = Math.max(1, Number(state.loaves) || 1);
  const targetPerLoaf = Math.max(50, Number(state.targetWeight) || 850);
  const totalTargetWeight = loaves * targetPerLoaf;

  const hydrationPct = Number(state.hydration) || 74;
  const starterPct = Number(state.starter) || 20;
  const saltPct = Number(state.salt) || 2;

  const totalBakersPct = 100 + hydrationPct + starterPct + saltPct;
  const totalFlour = totalTargetWeight / (totalBakersPct / 100);

  const waterGrams = totalFlour * (hydrationPct / 100);
  const starterGrams = totalFlour * (starterPct / 100);
  const saltGrams = totalFlour * (saltPct / 100);

  const starterFlour = starterGrams * 0.5;
  const starterWater = starterGrams * 0.5;
  const effectiveHydration = ((waterGrams + starterWater) / (totalFlour + starterFlour)) * 100;

  const flourSumPct = state.flours.reduce((acc, f) => acc + (Number(f.pct) || 0), 0);
  const floursCalculated = state.flours.map((f) => {
    const pct = Number(f.pct) || 0;
    return {
      name: f.name || 'Meel',
      pct,
      grams: Math.round(totalFlour * (pct / 100))
    };
  });

  return {
    totalDoughGrams: Math.round(totalFlour + waterGrams + starterGrams + saltGrams),
    totalFlourGrams: Math.round(totalFlour),
    waterGrams: Math.round(waterGrams),
    starterGrams: Math.round(starterGrams),
    saltGrams: Math.round(saltGrams * 10) / 10,
    effectiveHydration: Math.round(effectiveHydration * 10) / 10,
    flourSumPct: Math.round(flourSumPct * 10) / 10,
    flours: floursCalculated
  };
}

export function getClimateAdvice(tempCelsius, humidityPct) {
  const tips = [];
  if (humidityPct < 45) {
    tips.push(`Droge binnenlucht (${humidityPct}% RV): bloem neemt meer vocht op (+1% à 2% extra water mogelijk) en het deeg vormt sneller een korstje. Dek de kom luchtdicht af.`);
  } else if (humidityPct > 68) {
    tips.push(`Vochtige lucht (${humidityPct}% RV): bloem bevat al meer vocht en het deeg kan iets plakkeriger aanvoelen. Gebruik iets minder bestuifmeel.`);
  } else {
    tips.push(`Ideale luchtvochtigheid (${humidityPct}% RV) voor stabiele vochtopname en rijs.`);
  }

  if (tempCelsius <= 19.5) {
    tips.push(`Koele keuken (${tempCelsius}°C): gebruik handwarm water (~28°C) voor de autolyse om het deeg op gang te helpen.`);
  } else if (tempCelsius >= 24) {
    tips.push(`Warme keuken (${tempCelsius}°C): gebruik koel kraanwater (~18°C) zodat de bulkrijs niet te snel doorschiet.`);
  }

  return tips.join(' ');
}
