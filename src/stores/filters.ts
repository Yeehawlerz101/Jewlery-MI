import { atom, computed, map } from 'nanostores';
import { FilterStateSchema, SortOptionSchema, type FilterState, type SortOption } from '@/lib/schemas';

export const DEFAULT_FILTERS: FilterState = FilterStateSchema.parse({});

export const $filters = map<FilterState>({ ...DEFAULT_FILTERS });

export const $activeFilterCount = computed($filters, (f) => {
  let count = 0;
  if (f.q.trim()) count++;
  count += f.category.length;
  count += f.metal.length;
  count += f.stoneGroup.length;
  count += f.stoneOrigin.length;
  count += f.line.length;
  count += f.shape.length;
  count += f.style.length;
  count += f.clarity.length;
  count += f.color.length;
  if (f.priceMin !== null || f.priceMax !== null) count++;
  if (f.caratMin !== null || f.caratMax !== null) count++;
  if (f.readyToShip) count++;
  if (f.ringSizable) count++;
  return count;
});

function parseMulti(params: URLSearchParams, key: string): string[] {
  const vals: string[] = [];
  for (const v of params.getAll(key)) {
    for (const part of v.split(',')) {
      const trimmed = part.trim();
      if (trimmed) vals.push(trimmed);
    }
  }
  return [...new Set(vals)];
}

export function buildFilterQueryString(f: FilterState): string {
  const params = new URLSearchParams();

  if (f.q.trim()) params.set('q', f.q.trim());
  for (const c of f.category) params.append('category', c);
  for (const m of f.metal) params.append('metal', m);
  for (const s of f.stoneGroup) params.append('stoneGroup', s);
  for (const o of f.stoneOrigin) params.append('stoneOrigin', o);
  for (const l of f.line) params.append('line', l);
  for (const sh of f.shape) params.append('shape', sh);
  for (const st of f.style) params.append('style', st);
  for (const cl of f.clarity) params.append('clarity', cl);
  for (const co of f.color) params.append('color', co);
  if (f.priceMin !== null) params.set('priceMin', String(f.priceMin));
  if (f.priceMax !== null) params.set('priceMax', String(f.priceMax));
  if (f.caratMin !== null) params.set('caratMin', String(f.caratMin));
  if (f.caratMax !== null) params.set('caratMax', String(f.caratMax));
  if (f.readyToShip) params.set('readyToShip', 'true');
  if (f.ringSizable) params.set('ringSizable', 'true');
  if (f.sort !== 'featured') params.set('sort', f.sort);
  if (f.page > 1) params.set('page', String(f.page));

  return params.toString();
}

export function hydrateFiltersFromUrl(preset?: Partial<FilterState>): void {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);

  const rawPriceMin = params.get('priceMin');
  const rawPriceMax = params.get('priceMax');
  const rawCaratMin = params.get('caratMin');
  const rawCaratMax = params.get('caratMax');
  const rawSort = params.get('sort') || preset?.sort || 'featured';
  const validSort = SortOptionSchema.safeParse(rawSort);

  const parsed = FilterStateSchema.safeParse({
    q: params.get('q') ?? preset?.q ?? '',
    category: params.has('category') ? parseMulti(params, 'category') : (preset?.category ?? []),
    metal: params.has('metal') ? parseMulti(params, 'metal') : (preset?.metal ?? []),
    stoneGroup: params.has('stoneGroup') ? parseMulti(params, 'stoneGroup') : (preset?.stoneGroup ?? []),
    stoneOrigin: params.has('stoneOrigin') ? parseMulti(params, 'stoneOrigin') : (preset?.stoneOrigin ?? []),
    line: params.has('line') ? parseMulti(params, 'line') : (preset?.line ?? []),
    shape: params.has('shape') ? parseMulti(params, 'shape') : (preset?.shape ?? []),
    style: params.has('style') ? parseMulti(params, 'style') : (preset?.style ?? []),
    clarity: params.has('clarity') ? parseMulti(params, 'clarity') : (preset?.clarity ?? []),
    color: params.has('color') ? parseMulti(params, 'color') : (preset?.color ?? []),
    priceMin: rawPriceMin !== null && rawPriceMin !== '' ? Number(rawPriceMin) : (preset?.priceMin ?? null),
    priceMax: rawPriceMax !== null && rawPriceMax !== '' ? Number(rawPriceMax) : (preset?.priceMax ?? null),
    caratMin: rawCaratMin !== null && rawCaratMin !== '' ? Number(rawCaratMin) : (preset?.caratMin ?? null),
    caratMax: rawCaratMax !== null && rawCaratMax !== '' ? Number(rawCaratMax) : (preset?.caratMax ?? null),
    readyToShip: params.has('readyToShip') ? params.get('readyToShip') === 'true' : (preset?.readyToShip ?? false),
    ringSizable: params.has('ringSizable') ? params.get('ringSizable') === 'true' : (preset?.ringSizable ?? false),
    sort: validSort.success ? validSort.data : 'featured',
    page: params.has('page') ? Math.max(1, parseInt(params.get('page') || '1', 10) || 1) : 1,
  });

  if (parsed.success) {
    $filters.set(parsed.data);
  }
}

export function syncFiltersToUrl(): void {
  if (typeof window === 'undefined') return;
  const query = buildFilterQueryString($filters.get());
  const nextUrl = query ? `${window.location.pathname}?${query}` : window.location.pathname;
  window.history.replaceState({}, '', nextUrl);
}

export type ArrayFacetKey =
  | 'category'
  | 'metal'
  | 'stoneGroup'
  | 'stoneOrigin'
  | 'line'
  | 'shape'
  | 'style'
  | 'clarity'
  | 'color';

export function toggleFilter(key: ArrayFacetKey, value: string): void {
  const current = $filters.get()[key];
  const exists = current.includes(value);
  const next = exists ? current.filter((v) => v !== value) : [...current, value];
  $filters.setKey(key, next);
  $filters.setKey('page', 1);
  syncFiltersToUrl();
}

export function setFacetValues(key: ArrayFacetKey, values: string[]): void {
  $filters.setKey(key, values);
  $filters.setKey('page', 1);
  syncFiltersToUrl();
}

export function setBooleanFilter(key: 'readyToShip' | 'ringSizable', value: boolean): void {
  $filters.setKey(key, value);
  $filters.setKey('page', 1);
  syncFiltersToUrl();
}

export function setPriceRange(min: number | null, max: number | null): void {
  $filters.setKey('priceMin', min);
  $filters.setKey('priceMax', max);
  $filters.setKey('page', 1);
  syncFiltersToUrl();
}

export function setCaratRange(min: number | null, max: number | null): void {
  $filters.setKey('caratMin', min);
  $filters.setKey('caratMax', max);
  $filters.setKey('page', 1);
  syncFiltersToUrl();
}

export function setSort(sort: SortOption): void {
  $filters.setKey('sort', sort);
  $filters.setKey('page', 1);
  syncFiltersToUrl();
}

export function setSearch(q: string): void {
  $filters.setKey('q', q);
  $filters.setKey('page', 1);
  syncFiltersToUrl();
}

export function setPage(page: number): void {
  $filters.setKey('page', Math.max(1, page));
  syncFiltersToUrl();
}

export function resetFilters(preserveCategory?: string[]): void {
  $filters.set({
    ...DEFAULT_FILTERS,
    category: preserveCategory ?? [],
  });
  syncFiltersToUrl();
}

export const $mobileFiltersOpen = atom(false);
