export function calculateDough(state) {
  const loaves = Math.max(1, Number(state.loaves) || 1);
  const targetPerLoaf = Math.max(50, Number(state.targetWeight) || 850);
  const totalTargetWeight = loaves * targetPerLoaf;

  const hydrationPct = Number(state.hydration) || 74;
  const starterPct = Number(state.starter) || 20;
  const saltPct = Number(state.salt) || 2;

  // Total baker's percentage = 100 (flour) + hydration + starter + salt
  const totalBakersPct = 100 + hydrationPct + starterPct + saltPct;
  const totalFlour = totalTargetWeight / (totalBakersPct / 100);

  const waterGrams = totalFlour * (hydrationPct / 100);
  const starterGrams = totalFlour * (starterPct / 100);
  const saltGrams = totalFlour * (saltPct / 100);

  // Assuming 100% hydration starter (50% flour, 50% water)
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
