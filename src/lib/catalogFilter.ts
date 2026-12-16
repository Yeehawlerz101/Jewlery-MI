import type { CatalogIndexItem, FilterState } from './schemas';

export type ExcludeFacetKey =
  | 'category'
  | 'metal'
  | 'stoneGroup'
  | 'stoneOrigin'
  | 'line'
  | 'shape'
  | 'style'
  | 'clarity'
  | 'color';

export function matchesFilters(
  item: CatalogIndexItem,
  f: FilterState,
  excludeKey?: ExcludeFacetKey
): boolean {
  if (f.readyToShip && !item.readyToShip) return false;
  if (f.ringSizable && !item.ringSizable) return false;
  if (excludeKey !== 'category' && f.category.length > 0 && !f.category.includes(item.productType)) return false;
  if (excludeKey !== 'stoneGroup' && f.stoneGroup.length > 0 && !f.stoneGroup.includes(item.stoneGroup)) return false;
  if (excludeKey !== 'stoneOrigin' && f.stoneOrigin.length > 0 && !f.stoneOrigin.includes(item.stoneOrigin)) return false;
  if (excludeKey !== 'line' && f.line.length > 0 && !f.line.includes(item.line)) return false;
  if (excludeKey !== 'style' && f.style.length > 0 && !f.style.includes(item.styleTag)) return false;
  if (excludeKey !== 'metal' && f.metal.length > 0 && !f.metal.some((m) => item.metals.includes(m))) return false;
  if (excludeKey !== 'shape' && f.shape.length > 0 && !f.shape.some((sh) => item.stoneShapes.includes(sh))) return false;
  if (excludeKey !== 'clarity' && f.clarity.length > 0 && !f.clarity.some((cl) => item.clarityGrades.includes(cl))) return false;
  if (excludeKey !== 'color' && f.color.length > 0 && !f.color.some((co) => item.colorGrades.includes(co))) return false;

  if (f.priceMin !== null && item.maxPrice < f.priceMin) return false;
  if (f.priceMax !== null && item.minPrice > f.priceMax) return false;

  if (f.caratMin !== null || f.caratMax !== null) {
    if (item.minCarat === null || item.maxCarat === null) return false;
    if (f.caratMin !== null && item.maxCarat < f.caratMin) return false;
    if (f.caratMax !== null && item.minCarat > f.caratMax) return false;
  }

  const q = f.q.trim().toLowerCase();
  if (q) {
    const terms = q.split(/\s+/);
    const hay = `${item.title} ${item.series} ${item.productType} ${item.subCategory} ${item.styleTag} ${item.primaryStone} ${item.stoneShapes.join(' ')} ${item.metals.join(' ')}`.toLowerCase();
    if (!terms.every((t) => hay.includes(t))) return false;
  }

  return true;
}

export function filterAndSortCatalog(items: CatalogIndexItem[], f: FilterState): CatalogIndexItem[] {
  const out = items.filter((item) => matchesFilters(item, f));

  if (f.sort === 'price-asc') {
    out.sort((a, b) => a.minPrice - b.minPrice);
  } else if (f.sort === 'price-desc') {
    out.sort((a, b) => b.minPrice - a.minPrice);
  } else if (f.sort === 'lead-time') {
    out.sort((a, b) => a.minLeadTimeDays - b.minLeadTimeDays || b.inStockCount - a.inStockCount);
  } else if (f.sort === 'variants') {
    out.sort((a, b) => b.variantCount - a.variantCount);
  }

  return out;
}

export function countFacetMatches(
  items: CatalogIndexItem[],
  f: FilterState,
  facetKey: ExcludeFacetKey
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (!matchesFilters(item, f, facetKey)) continue;
    if (facetKey === 'category') {
      counts.set(item.productType, (counts.get(item.productType) ?? 0) + 1);
    } else if (facetKey === 'stoneGroup') {
      counts.set(item.stoneGroup, (counts.get(item.stoneGroup) ?? 0) + 1);
    } else if (facetKey === 'stoneOrigin') {
      counts.set(item.stoneOrigin, (counts.get(item.stoneOrigin) ?? 0) + 1);
    } else if (facetKey === 'line') {
      counts.set(item.line, (counts.get(item.line) ?? 0) + 1);
    } else if (facetKey === 'style') {
      if (item.styleTag) counts.set(item.styleTag, (counts.get(item.styleTag) ?? 0) + 1);
    } else if (facetKey === 'metal') {
      for (const m of item.metals) counts.set(m, (counts.get(m) ?? 0) + 1);
    } else if (facetKey === 'shape') {
      for (const sh of item.stoneShapes) counts.set(sh, (counts.get(sh) ?? 0) + 1);
    } else if (facetKey === 'clarity') {
      for (const cl of item.clarityGrades) counts.set(cl, (counts.get(cl) ?? 0) + 1);
    } else if (facetKey === 'color') {
      for (const co of item.colorGrades) counts.set(co, (counts.get(co) ?? 0) + 1);
    }
  }
  return counts;
}
