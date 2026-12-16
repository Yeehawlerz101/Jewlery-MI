<script lang="ts">
  import { onMount } from 'svelte';
  import CutShapeBar from '@/components/catalog/CutShapeBar.svelte';
  import ProductCard from '@/components/catalog/ProductCard.svelte';
  import ZagSelect from '@/components/ui/ZagSelect.svelte';
  import ZagSlider from '@/components/ui/ZagSlider.svelte';
  import { fetchCatalogIndex } from '@/lib/catalogClient';
  import { countFacetMatches, filterAndSortCatalog } from '@/lib/catalogFilter';
  import { formatPrice } from '@/lib/pricing';
  import type { CatalogIndexFile, SortOption } from '@/lib/schemas';
  import { withBase } from '@/lib/url';
  import {
    $activeFilterCount as activeFilterCount,
    $filters as filters,
    buildFilterQueryString,
    hydrateFiltersFromUrl,
    resetFilters,
    setBooleanFilter,
    setCaratRange,
    setFacetValues,
    setPriceRange,
    setSort,
    toggleFilter,
  } from '@/stores/filters';

  let catalog = $state<CatalogIndexFile | null>(null);
  let loading = $state(true);
  let loadError = $state('');
  let visibleCount = $state(12);

  const sortOptions = [
    { value: 'featured', label: 'Featured & In-Stock' },
    { value: 'price-asc', label: 'Price: Low to High' },
    { value: 'price-desc', label: 'Price: High to Low' },
    { value: 'lead-time', label: 'Fastest Dispatch' },
    { value: 'variants', label: 'Most Options' },
  ];

  const clarityMeta: Record<string, string> = {
    'VS': 'Eye-clean brilliance',
    'SI1-SI2': 'Near eye-clean value',
    'SI2-SI3': 'Balanced brilliance',
    'I1-I3': 'Accessible tier',
  };

  const colorMeta: Record<string, string> = {
    'F-G': 'Top near-colorless',
    'G-H': 'Bright white',
    'G-I': 'Warm white',
  };

  const featuredStyles = [
    'Solitaire',
    'Halo',
    'Studs',
    'Hoops',
    'Line',
    'Accented',
    'Drops/Dangles',
    'Stackable',
    'Multi Stone',
    'Cabochon',
  ];

  onMount(async () => {
    hydrateFiltersFromUrl();
    try {
      catalog = await fetchCatalogIndex();
    } catch (err) {
      loadError = err instanceof Error ? err.message : 'Unable to load catalog.';
    } finally {
      loading = false;
    }
  });

  const filteredItems = $derived(catalog ? filterAndSortCatalog(catalog.items, $filters) : []);
  const previewItems = $derived(filteredItems.slice(0, visibleCount));

  const shapeCounts = $derived(catalog ? countFacetMatches(catalog.items, $filters, 'shape') : new Map());
  const categoryCounts = $derived(catalog ? countFacetMatches(catalog.items, $filters, 'category') : new Map());
  const styleCounts = $derived(catalog ? countFacetMatches(catalog.items, $filters, 'style') : new Map());
  const originCounts = $derived(catalog ? countFacetMatches(catalog.items, $filters, 'stoneOrigin') : new Map());
  const stoneGroupCounts = $derived(catalog ? countFacetMatches(catalog.items, $filters, 'stoneGroup') : new Map());
  const metalCounts = $derived(catalog ? countFacetMatches(catalog.items, $filters, 'metal') : new Map());
  const clarityCounts = $derived(catalog ? countFacetMatches(catalog.items, $filters, 'clarity') : new Map());
  const colorCounts = $derived(catalog ? countFacetMatches(catalog.items, $filters, 'color') : new Map());

  const shapeOptions = $derived(
    (catalog?.facets.stoneShapes ?? []).map((s) => ({
      value: s.value,
      count: shapeCounts.get(s.value) ?? 0,
    }))
  );

  const stoneFocus = $derived.by(() => {
    const sg = $filters.stoneGroup;
    if (sg.length === 2 && sg.includes('Natural Diamond') && sg.includes('Lab-Grown Diamond')) return 'diamonds';
    if (sg.length === 1 && sg[0] === 'Pearl') return 'pearls';
    if (sg.length > 0 && !sg.includes('Metal Only') && !sg.includes('Natural Diamond') && !sg.includes('Lab-Grown Diamond')) {
      return 'gemstones';
    }
    return 'all';
  });

  function selectStoneFocus(mode: 'all' | 'diamonds' | 'gemstones' | 'pearls') {
    if (!catalog) return;
    if (mode === 'all') {
      setFacetValues('stoneGroup', []);
    } else if (mode === 'diamonds') {
      setFacetValues('stoneGroup', ['Natural Diamond', 'Lab-Grown Diamond']);
    } else if (mode === 'pearls') {
      setFacetValues('stoneGroup', ['Pearl']);
    } else {
      const gems = catalog.facets.stoneGroups
        .map((g) => g.value)
        .filter((v) => v !== 'Metal Only' && v !== 'Natural Diamond' && v !== 'Lab-Grown Diamond' && v !== 'Pearl');
      setFacetValues('stoneGroup', gems);
    }
    visibleCount = 12;
  }

  const priceSliderValue = $derived<[number, number]>([
    $filters.priceMin ?? catalog?.priceBounds.min ?? 0,
    $filters.priceMax ?? catalog?.priceBounds.max ?? 25000,
  ]);

  const caratSliderValue = $derived<[number, number]>([
    $filters.caratMin ?? catalog?.caratBounds.min ?? 0,
    $filters.caratMax ?? catalog?.caratBounds.max ?? 12,
  ]);

  const shopHandoffUrl = $derived.by(() => {
    const q = buildFilterQueryString({ ...$filters, page: 1 });
    return withBase(q ? `/shop?${q}` : '/shop');
  });
</script>

<section class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
  <!-- Header -->
  <div class="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 md:flex-row md:items-end">
    <div>
      <div class="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
        Aria Volo Demo · Stone &amp; Cut Finder
      </div>
      <h1 class="mt-1 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl">
        Find your ideal cut and setting.
      </h1>
      <p class="mt-1 text-sm text-zinc-500">
        Predefine stone shape, setting silhouette, metal purity, and 4Cs specifications—each step narrows your exact match live.
      </p>
    </div>

    <div class="flex items-center gap-2.5">
      {#if $activeFilterCount > 0}
        <button
          type="button"
          onclick={() => {
            resetFilters();
            visibleCount = 12;
          }}
          class="inline-flex h-9 items-center rounded-md border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:text-zinc-950"
        >
          Reset ({$activeFilterCount})
        </button>
      {/if}
      <a
        href={shopHandoffUrl}
        class="inline-flex h-9 items-center rounded-md bg-zinc-950 px-4 text-xs font-semibold text-white shadow-xs hover:bg-zinc-800"
      >
        Open {filteredItems.length} in Catalog →
      </a>
    </div>
  </div>

  {#if loadError}
    <div class="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-xs text-red-700">
      {loadError}
    </div>
  {:else if loading || !catalog}
    <div class="mt-8 space-y-6">
      <div class="h-36 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50"></div>
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div class="h-56 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50"></div>
        <div class="h-56 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50"></div>
      </div>
    </div>
  {:else}
    <div class="mt-8 space-y-6">
      <!-- Step 1: Visual Stone Cut / Shape -->
      <div class="rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(9,9,11,0.03)]">
        <div class="mb-4 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <span class="inline-flex h-5 items-center rounded bg-zinc-950 px-1.5 font-mono text-[10px] font-semibold text-white">
              01
            </span>
            <h2 class="text-sm font-semibold tracking-tight text-zinc-950">Stone Cut &amp; Shape</h2>
          </div>
          <span class="font-mono text-[11px] text-zinc-500">Multi-select supported</span>
        </div>

        <CutShapeBar
          shapes={shapeOptions}
          selected={$filters.shape}
          onToggle={(sh) => {
            toggleFilter('shape', sh);
            visibleCount = 12;
          }}
          onClear={() => setFacetValues('shape', [])}
        />
      </div>

      <!-- Step 2 & Step 3 Grid -->
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <!-- Step 2: Category, Setting Style & Stone Focus -->
        <div class="space-y-5 rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(9,9,11,0.03)] lg:col-span-6">
          <div class="flex items-center gap-2.5">
            <span class="inline-flex h-5 items-center rounded bg-zinc-950 px-1.5 font-mono text-[10px] font-semibold text-white">
              02
            </span>
            <h2 class="text-sm font-semibold tracking-tight text-zinc-950">Jewelry Type, Setting &amp; Stone</h2>
          </div>

          <!-- Jewelry Category -->
          <div class="space-y-2">
            <span class="font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Jewelry Type
            </span>
            <div class="flex flex-wrap gap-1.5">
              {#each catalog.facets.categories.slice(0, 6) as cat (cat.value)}
                {@const active = $filters.category.includes(cat.value)}
                {@const liveCount = categoryCounts.get(cat.value) ?? 0}
                <button
                  type="button"
                  onclick={() => toggleFilter('category', cat.value)}
                  class={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : liveCount === 0
                        ? 'border-zinc-200 bg-zinc-50 text-zinc-400 opacity-50'
                        : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400'
                  }`}
                >
                  <span>{cat.value}</span>
                  <span class={`font-mono text-[10px] ${active ? 'text-zinc-300' : 'text-zinc-400'}`}>
                    {liveCount}
                  </span>
                </button>
              {/each}
            </div>
          </div>

          <!-- Setting Style -->
          <div class="space-y-2">
            <span class="font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Setting Silhouette
            </span>
            <div class="flex flex-wrap gap-1.5">
              {#each featuredStyles as style (style)}
                {@const active = $filters.style.includes(style)}
                {@const liveCount = styleCounts.get(style) ?? 0}
                <button
                  type="button"
                  onclick={() => toggleFilter('style', style)}
                  class={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : liveCount === 0
                        ? 'border-zinc-200 bg-zinc-50 text-zinc-400 opacity-50'
                        : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400'
                  }`}
                >
                  <span>{style}</span>
                  <span class={`font-mono text-[10px] ${active ? 'text-zinc-300' : 'text-zinc-400'}`}>
                    {liveCount}
                  </span>
                </button>
              {/each}
            </div>
          </div>

          <!-- Stone Focus & Origin -->
          <div class="space-y-2.5 border-t border-zinc-100 pt-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                Stone Category &amp; Origin
              </span>
              <div class="inline-flex rounded-md border border-zinc-200 bg-zinc-50 p-0.5">
                {#each [
                  { id: 'all', label: 'All' },
                  { id: 'diamonds', label: 'Diamonds' },
                  { id: 'gemstones', label: 'Gemstones' },
                  { id: 'pearls', label: 'Pearls' },
                ] as tab (tab.id)}
                  <button
                    type="button"
                    onclick={() => selectStoneFocus(tab.id as 'all' | 'diamonds' | 'gemstones' | 'pearls')}
                    class={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      stoneFocus === tab.id ? 'bg-zinc-950 text-white' : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {tab.label}
                  </button>
                {/each}
              </div>
            </div>

            <div class="flex flex-wrap gap-1.5">
              {#each catalog.facets.stoneOrigins.filter((o) => o.value !== 'Other') as orig (orig.value)}
                {@const active = $filters.stoneOrigin.includes(orig.value)}
                {@const liveCount = originCounts.get(orig.value) ?? 0}
                <button
                  type="button"
                  onclick={() => toggleFilter('stoneOrigin', orig.value)}
                  class={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                  }`}
                >
                  <span>{orig.value}</span>
                  <span class={`font-mono text-[10px] ${active ? 'text-zinc-300' : 'text-zinc-400'}`}>
                    {liveCount}
                  </span>
                </button>
              {/each}
            </div>

            <!-- Specific Gemstone Selector -->
            <div class="flex flex-wrap gap-1.5 pt-1">
              {#each catalog.facets.stoneGroups.filter((g) => g.value !== 'Metal Only') as sg (sg.value)}
                {@const active = $filters.stoneGroup.includes(sg.value)}
                {@const liveCount = stoneGroupCounts.get(sg.value) ?? 0}
                <button
                  type="button"
                  onclick={() => toggleFilter('stoneGroup', sg.value)}
                  class={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : liveCount === 0
                        ? 'border-zinc-200 bg-zinc-50 text-zinc-400 opacity-50'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-400 hover:bg-white'
                  }`}
                >
                  <span>{sg.value}</span>
                  <span class={`font-mono text-[10px] ${active ? 'text-zinc-300' : 'text-zinc-400'}`}>
                    {liveCount}
                  </span>
                </button>
              {/each}
            </div>
          </div>
        </div>

        <!-- Step 3: Metal, Budget, Carat & 4Cs -->
        <div class="space-y-5 rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(9,9,11,0.03)] lg:col-span-6">
          <div class="flex items-center gap-2.5">
            <span class="inline-flex h-5 items-center rounded bg-zinc-950 px-1.5 font-mono text-[10px] font-semibold text-white">
              03
            </span>
            <h2 class="text-sm font-semibold tracking-tight text-zinc-950">Metal, Carat, 4Cs &amp; Budget</h2>
          </div>

          <!-- Metal Swatches -->
          <div class="space-y-2">
            <span class="font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Metal Purity
            </span>
            <div class="flex flex-wrap gap-1.5">
              {#each catalog.facets.metals as m (m.value)}
                {@const active = $filters.metal.includes(m.value)}
                {@const liveCount = metalCounts.get(m.value) ?? 0}
                <button
                  type="button"
                  onclick={() => toggleFilter('metal', m.value)}
                  class={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : liveCount === 0
                        ? 'border-zinc-200 bg-zinc-50 text-zinc-400 opacity-50'
                        : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400'
                  }`}
                >
                  {#if m.hex}
                    <span class="h-2.5 w-2.5 rounded-full border border-black/15" style={`background-color: ${m.hex};`}></span>
                  {/if}
                  <span>{m.value}</span>
                  <span class={`font-mono text-[10px] ${active ? 'text-zinc-300' : 'text-zinc-400'}`}>
                    {liveCount}
                  </span>
                </button>
              {/each}
            </div>
          </div>

          <!-- Dual Sliders (Zag.js) -->
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div class="rounded-lg border border-zinc-200 bg-zinc-50/50 p-3.5">
              <ZagSlider
                label="Price Budget"
                min={catalog.priceBounds.min}
                max={catalog.priceBounds.max}
                step={25}
                value={priceSliderValue}
                onValueCommit={([min, max]) => {
                  const resetMin = min <= catalog!.priceBounds.min ? null : min;
                  const resetMax = max >= catalog!.priceBounds.max ? null : max;
                  setPriceRange(resetMin, resetMax);
                }}
              />
            </div>

            <div class="rounded-lg border border-zinc-200 bg-zinc-50/50 p-3.5">
              <ZagSlider
                label="Carat Weight"
                min={catalog.caratBounds.min}
                max={catalog.caratBounds.max}
                step={0.05}
                value={caratSliderValue}
                formatValue={(v) => `${v.toFixed(2)} ct`}
                onValueCommit={([min, max]) => {
                  const resetMin = min <= catalog!.caratBounds.min ? null : Number(min.toFixed(2));
                  const resetMax = max >= catalog!.caratBounds.max ? null : Number(max.toFixed(2));
                  setCaratRange(resetMin, resetMax);
                }}
              />
            </div>
          </div>

          <!-- 4Cs Clarity & Color -->
          <div class="grid grid-cols-1 gap-4 border-t border-zinc-100 pt-4 sm:grid-cols-2">
            <div class="space-y-2">
              <span class="font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                Diamond Clarity
              </span>
              <div class="grid grid-cols-2 gap-1.5">
                {#each catalog.facets.clarityGrades as cl (cl.value)}
                  {@const active = $filters.clarity.includes(cl.value)}
                  {@const liveCount = clarityCounts.get(cl.value) ?? 0}
                  <button
                    type="button"
                    onclick={() => toggleFilter('clarity', cl.value)}
                    class={`flex flex-col items-start rounded-md border px-2.5 py-1.5 text-left transition-colors ${
                      active
                        ? 'border-zinc-950 bg-zinc-950 text-white'
                        : liveCount === 0
                          ? 'border-zinc-200 bg-zinc-50 text-zinc-400 opacity-50'
                          : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400'
                    }`}
                  >
                    <div class="flex w-full items-center justify-between text-xs font-semibold">
                      <span>{cl.value}</span>
                      <span class={`font-mono text-[10px] font-normal ${active ? 'text-zinc-300' : 'text-zinc-400'}`}>
                        {liveCount}
                      </span>
                    </div>
                    <span class={`text-[10px] ${active ? 'text-zinc-300' : 'text-zinc-500'}`}>
                      {clarityMeta[cl.value] ?? ''}
                    </span>
                  </button>
                {/each}
              </div>
            </div>

            <div class="space-y-2">
              <span class="font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                Diamond Color
              </span>
              <div class="grid grid-cols-1 gap-1.5">
                {#each catalog.facets.colorGrades as co (co.value)}
                  {@const active = $filters.color.includes(co.value)}
                  {@const liveCount = colorCounts.get(co.value) ?? 0}
                  <button
                    type="button"
                    onclick={() => toggleFilter('color', co.value)}
                    class={`flex items-center justify-between rounded-md border px-2.5 py-1.5 text-left transition-colors ${
                      active
                        ? 'border-zinc-950 bg-zinc-950 text-white'
                        : liveCount === 0
                          ? 'border-zinc-200 bg-zinc-50 text-zinc-400 opacity-50'
                          : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400'
                    }`}
                  >
                    <div>
                      <span class="text-xs font-semibold">{co.value}</span>
                      <span class={`ml-2 text-[10px] ${active ? 'text-zinc-300' : 'text-zinc-500'}`}>
                        {colorMeta[co.value] ?? ''}
                      </span>
                    </div>
                    <span class={`font-mono text-[10px] ${active ? 'text-zinc-300' : 'text-zinc-400'}`}>
                      {liveCount}
                    </span>
                  </button>
                {/each}
              </div>
            </div>
          </div>

          <!-- Quick Availability Switches -->
          <div class="flex flex-wrap gap-4 border-t border-zinc-100 pt-3">
            <label class="flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-800">
              <input
                type="checkbox"
                checked={$filters.readyToShip}
                onchange={(e) => setBooleanFilter('readyToShip', (e.currentTarget as HTMLInputElement).checked)}
                class="h-4 w-4 rounded border-zinc-300 accent-zinc-950"
              />
              <span>Ready to Ship (1-Day)</span>
            </label>
            <label class="flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-800">
              <input
                type="checkbox"
                checked={$filters.ringSizable}
                onchange={(e) => setBooleanFilter('ringSizable', (e.currentTarget as HTMLInputElement).checked)}
                class="h-4 w-4 rounded border-zinc-300 accent-zinc-950"
              />
              <span>Sizable Rings Only</span>
            </label>
          </div>
        </div>
      </div>

      <!-- Results Summary Bar -->
      <div class="flex flex-col justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <p class="font-mono text-xs text-zinc-600">
            Matched <span class="font-semibold text-zinc-950">{filteredItems.length}</span> of {catalog.totalFamilies} designs
          </p>
          {#if $activeFilterCount > 0}
            <p class="mt-0.5 text-[11px] text-zinc-500">
              Your selected cut, metal, and grading criteria are synced to the URL.
            </p>
          {/if}
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <div class="w-44">
            <ZagSelect
              compact={true}
              options={sortOptions}
              value={$filters.sort}
              onValueChange={(val) => setSort(val as SortOption)}
            />
          </div>
          <a
            href={shopHandoffUrl}
            class="inline-flex h-9 items-center rounded-md bg-zinc-950 px-4 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            View All in Catalog →
          </a>
        </div>
      </div>

      <!-- Live Matching Grid -->
      {#if filteredItems.length === 0}
        <div class="flex flex-col items-center justify-center rounded-xl border border-zinc-200 bg-white px-6 py-16 text-center">
          <h3 class="text-sm font-semibold text-zinc-950">No pieces match this exact combination</h3>
          <p class="mt-1 text-xs text-zinc-500">Try clearing one cut, clarity tier, or widening your carat/price slider.</p>
          <button
            type="button"
            onclick={() => resetFilters()}
            class="mt-4 rounded-md bg-zinc-950 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
          >
            Reset All Selections
          </button>
        </div>
      {:else}
        <div class="grid grid-cols-2 gap-4 md:grid-cols-4">
          {#each previewItems as item (item.slug)}
            <ProductCard {item} />
          {/each}
        </div>

        {#if filteredItems.length > previewItems.length}
          <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onclick={() => (visibleCount += 12)}
              class="rounded-md border border-zinc-200 bg-white px-5 py-2.5 text-xs font-semibold text-zinc-950 hover:border-zinc-400 hover:bg-zinc-50"
            >
              Show 12 More ({filteredItems.length - previewItems.length} remaining)
            </button>
            <a
              href={shopHandoffUrl}
              class="rounded-md bg-zinc-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              Open Full Filtered Catalog →
            </a>
          </div>
        {/if}
      {/if}
    </div>
  {/if}
</section>
