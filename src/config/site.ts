export const SITE_CONFIG = {
  brandName: 'Aria Volo Demo',
  tagline: 'Architectural Fine Jewelry · Solid Gold, Platinum & Certified Stones',
  description:
    'Discover fine jewelry crafted in solid 14K/18K gold, platinum, and sterling silver with natural and lab-grown stones. Transparent specs, instant filtering, and insured express delivery.',
  currency: 'USD',
  freeShippingThreshold: 250,
  returnDays: 30,
  navCategories: [
    { label: 'All Jewelry', href: '/shop', category: '' },
    { label: 'Cut Finder', href: '/finder', category: '' },
    { label: 'Earrings', href: '/collections/earrings', category: 'Earrings' },
    { label: 'Necklaces', href: '/collections/necklaces', category: 'Necklaces' },
    { label: 'Rings', href: '/collections/rings', category: 'Rings' },
    { label: 'Pendants', href: '/collections/pendants', category: 'Pendants' },
    { label: 'Bracelets', href: '/collections/bracelets', category: 'Bracelets' },
    { label: 'Ready to Ship', href: '/shop?readyToShip=true', category: '' },
  ],
} as const;

export function getSnipcartApiKey(): string {
  const key = import.meta.env.PUBLIC_SNIPCART_API_KEY;
  return typeof key === 'string' ? key.trim() : '';
}

export function isSnipcartConfigured(): boolean {
  return getSnipcartApiKey().length > 0;
}
