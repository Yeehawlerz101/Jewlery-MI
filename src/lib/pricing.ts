export const MARKUP_MULTIPLIER = 2.5;

export function computeRetailPrice(wholesaleCost: number): number {
  if (!Number.isFinite(wholesaleCost) || wholesaleCost <= 0) {
    return 1;
  }
  return Math.max(1, Math.round(wholesaleCost * MARKUP_MULTIPLIER));
}

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatSnipcartPrice(amount: number): string {
  return amount.toFixed(2);
}
