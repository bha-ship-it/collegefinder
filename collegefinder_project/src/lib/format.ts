export function inr(n: number): string {
  if (!n) return "—";
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(0)}k`;
  return `₹${n}`;
}

export function feesRange(min: number, max: number): string {
  if (!min && !max) return "—";
  if (min === max) return inr(min);
  return `${inr(min)} – ${inr(max)}`;
}
