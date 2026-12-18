import type { ProfitabilityInput, ProfitabilityResult } from '../types/agri.ts';

export function calculateProfitability(input: ProfitabilityInput): ProfitabilityResult {
  const farmArea = Number(input.farmArea);
  const yieldPerUnitArea = Number(input.yieldPerUnitArea);
  const sellingPricePerKg = Number(input.sellingPricePerKg);
  const productionCostTotal = Number(input.productionCostTotal);
  const otherExpenses = Number(input.otherExpenses);

  if (!Number.isFinite(farmArea) || farmArea <= 0) {
    throw new Error('Farm area must be greater than zero.');
  }
  if (!Number.isFinite(yieldPerUnitArea) || yieldPerUnitArea < 0) {
    throw new Error('Expected yield per unit area must be zero or positive.');
  }
  if (!Number.isFinite(sellingPricePerKg) || sellingPricePerKg < 0) {
    throw new Error('Selling price must be zero or positive.');
  }
  if (!Number.isFinite(productionCostTotal) || productionCostTotal < 0) {
    throw new Error('Production cost must be zero or positive.');
  }
  if (!Number.isFinite(otherExpenses) || otherExpenses < 0) {
    throw new Error('Other expenses must be zero or positive.');
  }

  let multiplierToKg = 1;
  if (input.yieldUnit === 'quintal') multiplierToKg = 100;
  if (input.yieldUnit === 'tonne') multiplierToKg = 1000;

  const estimatedProductionKg = Number(
    (farmArea * yieldPerUnitArea * multiplierToKg).toFixed(2),
  );
  const estimatedRevenueInr = Number(
    (estimatedProductionKg * sellingPricePerKg).toFixed(2),
  );
  const totalCostInr = Number((productionCostTotal + otherExpenses).toFixed(2));
  const estimatedNetReturnInr = Number((estimatedRevenueInr - totalCostInr).toFixed(2));
  const breakEvenPricePerKg =
    estimatedProductionKg > 0
      ? Number((totalCostInr / estimatedProductionKg).toFixed(2))
      : null;

  return {
    cropId: input.cropId,
    cropName: input.cropName,
    estimatedProductionKg,
    estimatedRevenueInr,
    productionCostInr: Number(productionCostTotal.toFixed(2)),
    otherExpensesInr: Number(otherExpenses.toFixed(2)),
    totalCostInr,
    estimatedNetReturnInr,
    breakEvenPricePerKg,
    priceSource: input.priceSource,
    disclaimer:
      'Market prices and crop yields vary significantly by season, mandi location, and quality grade. These figures are planning estimates and do not represent guaranteed farm earnings.',
  };
}
