// Arithmetic behind the "worked example" tables in data/explainers/*.json.
// Each example row stores its inputs (calc) and the numbers it shows (calc.expect).
// The validator re-runs these functions, so a typo in a stored number fails the build.

const round = (v, dp = 0) => {
  const f = 10 ** dp;
  return Math.round((v + Number.EPSILON) * f) / f;
};

/** Standard reducing-balance EMI: P·r·(1+r)^n / ((1+r)^n − 1), r = monthly rate. */
export function emi(principal, annualRatePct, years) {
  const r = annualRatePct / 1200;
  const n = years * 12;
  if (r === 0) return principal / n;
  const g = (1 + r) ** n;
  return (principal * r * g) / (g - 1);
}

/** Simple interest for a number of days on a 365-day year. */
export const interest = (principal, ratePct, days) => (principal * ratePct * days) / (100 * 365);

/** Real change when a nominal amount grows n% while prices grow i%. */
export const realChange = (nominalPct, inflationPct) => ((1 + nominalPct / 100) / (1 + inflationPct / 100) - 1) * 100;

export const CALC_TYPES = {
  // { principal, years, rates: [..] } → EMI at each rate
  emi: (c) => c.rates.map((r) => round(emi(c.principal, r, c.years), c.dp ?? 0)),
  // { principal, days, rates: [..] } → interest at each rate
  interest: (c) => c.rates.map((r) => round(interest(c.principal, r, c.days), c.dp ?? 0)),
  // { amount, pcts: [..] } → amount after growing by each %
  grow: (c) => c.pcts.map((p) => round(c.amount * (1 + p / 100), c.dp ?? 0)),
  // { base, factors: [..] } → base × each factor
  multiply: (c) => c.factors.map((f) => round(c.base * f, c.dp ?? 0)),
  // { numerators: [..], denominator } → each numerator ÷ denominator
  divide: (c) => c.numerators.map((n) => round(n / c.denominator, c.dp ?? 0)),
  // { a, b } → a − b
  subtract: (c) => [round(c.a - c.b, c.dp ?? 0)],
  // { from, to } → % change
  pct_change: (c) => [round((c.to / c.from - 1) * 100, c.dp ?? 2)],
  // { nominal_pct, inflation_pct } → real % change
  real_change: (c) => [round(realChange(c.nominal_pct, c.inflation_pct), c.dp ?? 2)],
  // { a, b, ga, gb } → a/b×100 today and after a grows ga% and b grows gb%
  ratio_growth: (c) => [round((c.a / c.b) * 100, c.dp ?? 2), round(((c.a * (1 + c.ga / 100)) / (c.b * (1 + c.gb / 100))) * 100, c.dp ?? 2)],
  // { lfpr, wpr } → unemployment rate implied by LFPR and WPR (both % of population)
  ur_from: (c) => [round(((c.lfpr - c.wpr) / c.lfpr) * 100, c.dp ?? 2)],
  // { better, same, worse } → diffusion index (% better + half of % same)
  diffusion: (c) => [round(c.better + c.same / 2, c.dp ?? 1)],
};

/** Run a calc block. Returns the computed array, or throws for an unknown type. */
export function runCalc(calc) {
  const fn = CALC_TYPES[calc?.type];
  if (!fn) throw new Error(`unknown calc type "${calc?.type}"`);
  return fn(calc);
}
