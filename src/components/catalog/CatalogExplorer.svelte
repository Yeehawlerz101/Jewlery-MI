<script lang="ts">
  import { onMount } from 'svelte';
  import CutShapeBar from '@/components/catalog/CutShapeBar.svelte';
  import ProductCard from '@/components/catalog/ProductCard.svelte';
  import ZagAccordion from '@/components/ui/ZagAccordion.svelte';
  import ZagDialog from '@/components/ui/ZagDialog.svelte';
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
    $mobileFiltersOpen as mobileFiltersOpen,
    hydrateFiltersFromUrl,
    resetFilters,
    setBooleanFilter,
    setCaratRange,
    setFacetValues,
    setPage,
    setPriceRange,
    setSearch,
    setSort,
    toggleFilter,
  } from '@/stores/filters';

  interface Props {
    initialCategory?: string;
    heading?: string;
    subheading?: string;
  }

  let {
    initialCategory = '',
    heading = 'All Fine Jewelry',
    subheading = 'Filter across solid gold, platinum, and certified natural or lab-grown stones.',
  }: Props = $props();

  const PAGE_SIZE = 24;

  let catalog = $state<CatalogIndexFile | null>(null);
  let loading = $state(true);
  let loadError = $state('');

  const sortOptions = [
    { value: 'featured', label: 'Featured & In-Stock' },
    { value: 'price-asc', label: 'Price: Low to High' },
    { value: 'price-desc', label: 'Price: High to Low' },
    { value: 'lead-time', label: 'Fastest Dispatch' },
    { value: 'variants', label: 'Most Options' },
  ];

  onMount(async () => {
    hydrateFiltersFromUrl(initialCategory ? { category: [initialCategory] } : undefined);
    try {
      catalog = await fetchCatalogIndex();
    } catch (err) {
      loadError = err instanceof Error ? err.message : 'Unable to load catalog.';
    } finally {
      loading = false;
    }
  });

  const filteredItems = $derived(catalog ? filterAndSortCatalog(catalog.items, $filters) : []);
  const shapeCounts = $derived(catalog ? countFacetMatches(catalog.items, $filters, 'shape') : new Map());
  const shapeOptions = $derived(
    (catalog?.facets.stoneShapes ?? []).map((s) => ({
      value: s.value,
      count: shapeCounts.get(s.value) ?? 0,
    }))
  );

  const totalPages = $derived(Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE)));
  const currentPage = $derived(Math.min($filters.page, totalPages));
  const pagedItems = $derived(
    filteredItems.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  );

  const sliderValue = $derived<[number, number]>([
    $filters.priceMin ?? catalog?.priceBounds.min ?? 0,
    $filters.priceMax ?? catalog?.priceBounds.max ?? 10000,
  ]);

  const caratSliderValue = $derived<[number, number]>([
    $filters.caratMin ?? catalog?.caratBounds.min ?? 0,
    $filters.caratMax ?? catalog?.caratBounds.max ?? 12,
  ]);

  function handlePageChange(next: number) {
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
</script>

{#snippet filterControls()}
  {#if catalog}
    <div class="space-y-5">
      <!-- Quick Search -->
      <div>
        <label for="catalog-search" class="mb-1.5 block text-xs font-medium text-zinc-700">
          Keyword or Series
        </label>
        <input
          id="catalog-search"
          type="search"
          value={$filters.q}
          oninput={(e) => setSearch((e.currentTarget as HTMLInputElement).value)}
          placeholder="Diamond, Omega, 1874..."
          class="h-9 w-full rounded-md border border-zinc-200 bg-white px-3 text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-950 focus:outline-none"
        />
      </div>

      <!-- Quick Toggles -->
      <div class="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50/70 p-3">
        <label class="flex cursor-pointer items-center justify-between gap-2 text-xs">
          <span class="font-medium text-zinc-800">Ready to Ship (1-Day)</span>
          <input
            type="checkbox"
            checked={$filters.readyToShip}
            onchange={(e) => setBooleanFilter('readyToShip', (e.currentTarget as HTMLInputElement).checked)}
            class="h-4 w-4 rounded border-zinc-300 accent-zinc-950"
          />
        </label>
        <label class="flex cursor-pointer items-center justify-between gap-2 text-xs">
          <span class="font-medium text-zinc-800">Sizable Rings Only</span>
          <input
            type="checkbox"
            checked={$filters.ringSizable}
            onchange={(e) => setBooleanFilter('ringSizable', (e.currentTarget as HTMLInputElement).checked)}
            class="h-4 w-4 rounded border-zinc-300 accent-zinc-950"
          />
        </label>
      </div>

      <!-- Price Slider (Zag.js) -->
      <div class="rounded-lg border border-zinc-200 bg-white p-3.5">
        <ZagSlider
          min={catalog.priceBounds.min}
          max={catalog.priceBounds.max}
          value={sliderValue}
          step={25}
          onValueCommit={([min, max]) => {
            const resetMin = min <= catalog!.priceBounds.min ? null : min;
            const resetMax = max >= catalog!.priceBounds.max ? null : max;
            setPriceRange(resetMin, resetMax);
          }}
        />
      </div>

      <!-- Carat Weight Slider (Zag.js) -->
      <div class="rounded-lg border border-zinc-200 bg-white p-3.5">
        <ZagSlider
          label="Carat Weight"
          min={catalog.caratBounds.min}
          max={catalog.caratBounds.max}
          value={caratSliderValue}
          step={0.05}
          formatValue={(v) => `${v.toFixed(2)} ct`}
          onValueCommit={([min, max]) => {
            const resetMin = min <= catalog!.caratBounds.min ? null : Number(min.toFixed(2));
            const resetMax = max >= catalog!.caratBounds.max ? null : Number(max.toFixed(2));
            setCaratRange(resetMin, resetMax);
          }}
        />
      </div>

      <!-- Facet Accordions (Zag.js) -->
      {#snippet categoryFacet()}
        <div class="space-y-2">
          {#each catalog!.facets.categories as opt (opt.value)}
            <label class="flex cursor-pointer items-center justify-between gap-2 text-xs">
              <span class="flex items-center gap-2 text-zinc-700">
                <input
                  type="checkbox"
                  checked={$filters.category.includes(opt.value)}
                  onchange={() => toggleFilter('category', opt.value)}
                  class="h-3.5 w-3.5 rounded border-zinc-300 accent-zinc-950"
                />
                <span>{opt.value}</span>
              </span>
              <span class="font-mono text-[10px] text-zinc-400">{opt.count}</span>
            </label>
          {/each}
        </div>
      {/snippet}

      {#snippet styleFacet()}
        <div class="max-h-56 space-y-2 overflow-y-auto pr-1">
          {#each catalog!.facets.styleTags.slice(0, 16) as opt (opt.value)}
            <label class="flex cursor-pointer items-center justify-between gap-2 text-xs">
              <span class="flex items-center gap-2 text-zinc-700">
                <input
                  type="checkbox"
                  checked={$filters.style.includes(opt.value)}
                  onchange={() => toggleFilter('style', opt.value)}
                  class="h-3.5 w-3.5 rounded border-zinc-300 accent-zinc-950"
                />
                <span class="truncate">{opt.value}</span>
              </span>
              <span class="font-mono text-[10px] text-zinc-400">{opt.count}</span>
            </label>
          {/each}
        </div>
      {/snippet}

      {#snippet metalFacet()}
        <div class="space-y-2">
          {#each catalog!.facets.metals as opt (opt.value)}
            <label class="flex cursor-pointer items-center justify-between gap-2 text-xs">
              <span class="flex items-center gap-2 text-zinc-700">
                <input
                  type="checkbox"
                  checked={$filters.metal.includes(opt.value)}
                  onchange={() => toggleFilter('metal', opt.value)}
                  class="h-3.5 w-3.5 rounded border-zinc-300 accent-zinc-950"
                />
                {#if opt.hex}
                  <span class="h-2.5 w-2.5 rounded-full border border-black/15" style={`background-color:${opt.hex};`}></span>
                {/if}
                <span>{opt.value}</span>
              </span>
              <span class="font-mono text-[10px] text-zinc-400">{opt.count}</span>
            </label>
          {/each}
        </div>
      {/snippet}

      {#snippet diamondGradingFacet()}
        <div class="space-y-3">
          <div class="space-y-1.5">
            <span class="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Clarity</span>
            <div class="flex flex-wrap gap-1.5">
              {#each catalog!.facets.clarityGrades as cl (cl.value)}
                {@const active = $filters.clarity.includes(cl.value)}
                <button
                  type="button"
                  onclick={() => toggleFilter('clarity', cl.value)}
                  class={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                  }`}
                >
                  {cl.value} ({cl.count})
                </button>
              {/each}
            </div>
          </div>

          <div class="space-y-1.5">
            <span class="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Color</span>
            <div class="flex flex-wrap gap-1.5">
              {#each catalog!.facets.colorGrades as co (co.value)}
                {@const active = $filters.color.includes(co.value)}
                <button
                  type="button"
                  onclick={() => toggleFilter('color', co.value)}
                  class={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                  }`}
                >
                  {co.value} ({co.count})
                </button>
              {/each}
            </div>
          </div>
        </div>
      {/snippet}

      {#snippet stoneOriginFacet()}
        <div class="flex flex-wrap gap-1.5">
          {#each catalog!.facets.stoneOrigins as opt (opt.value)}
            {@const active = $filters.stoneOrigin.includes(opt.value)}
            <button
              type="button"
              onclick={() => toggleFilter('stoneOrigin', opt.value)}
              class={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                active
                  ? 'border-zinc-950 bg-zinc-950 text-white'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
              }`}
            >
              {opt.value} ({opt.count})
            </button>
          {/each}
        </div>
      {/snippet}

      {#snippet stoneGroupFacet()}
        <div class="max-h-56 space-y-2 overflow-y-auto pr-1">
          {#each catalog!.facets.stoneGroups as opt (opt.value)}
            <label class="flex cursor-pointer items-center justify-between gap-2 text-xs">
              <span class="flex items-center gap-2 text-zinc-700">
                <input
                  type="checkbox"
                  checked={$filters.stoneGroup.includes(opt.value)}
                  onchange={() => toggleFilter('stoneGroup', opt.value)}
                  class="h-3.5 w-3.5 rounded border-zinc-300 accent-zinc-950"
                />
                <span class="truncate">{opt.value}</span>
              </span>
              <span class="font-mono text-[10px] text-zinc-400">{opt.count}</span>
            </label>
          {/each}
        </div>
      {/snippet}

      {#snippet lineFacet()}
        <div class="space-y-2">
          {#each catalog!.facets.lines as opt (opt.value)}
            <label class="flex cursor-pointer items-center justify-between gap-2 text-xs">
              <span class="flex items-center gap-2 text-zinc-700">
                <input
                  type="checkbox"
                  checked={$filters.line.includes(opt.value)}
                  onchange={() => toggleFilter('line', opt.value)}
                  class="h-3.5 w-3.5 rounded border-zinc-300 accent-zinc-950"
                />
                <span>{opt.value}</span>
              </span>
              <span class="font-mono text-[10px] text-zinc-400">{opt.count}</span>
            </label>
          {/each}
        </div>
      {/snippet}

      <ZagAccordion
        defaultValue={['category', 'metal', 'origin']}
        items={[
          { value: 'category', title: 'Category', meta: String(catalog.facets.categories.length), snippet: categoryFacet },
          { value: 'style', title: 'Setting Style', meta: String(Math.min(16, catalog.facets.styleTags.length)), snippet: styleFacet },
          { value: 'metal', title: 'Metal Purity', meta: String(catalog.facets.metals.length), snippet: metalFacet },
          { value: 'grading', title: 'Diamond 4Cs Grading', snippet: diamondGradingFacet },
          { value: 'origin', title: 'Stone Origin', snippet: stoneOriginFacet },
          { value: 'stone', title: 'Stone Type', meta: String(catalog.facets.stoneGroups.length), snippet: stoneGroupFacet },
          { value: 'line', title: 'Collection Line', snippet: lineFacet },
        ]}
      />
    </div>
  {/if}
{/snippet}

<section class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
  <!-- Header -->
  <div class="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 md:flex-row md:items-end">
    <div>
      <div class="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
        Aria Volo Demo · Catalog
      </div>
      <h1 class="mt-1 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl">
        {heading}
      </h1>
      <p class="mt-1 text-sm text-zinc-500">{subheading}</p>
    </div>

    <div class="flex flex-wrap items-center gap-2.5">
      <a
        href={withBase('/finder')}
        class="inline-flex h-9 items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-3 text-xs font-medium text-zinc-900 transition-colors hover:border-zinc-400 hover:bg-white"
      >
        <span>Stone &amp; Cut Finder →</span>
      </a>

      <button
        type="button"
        onclick={() => mobileFiltersOpen.set(true)}
        class="inline-flex h-9 items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-900 shadow-xs hover:bg-zinc-50 lg:hidden"
      >
        <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" />
        </svg>
        <span>Filters</span>
        {#if $activeFilterCount > 0}
          <span class="rounded-full bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] text-white">
            {$activeFilterCount}
          </span>
        {/if}
      </button>

      <div class="w-48">
        <ZagSelect
          compact={true}
          options={sortOptions}
          value={$filters.sort}
          onValueChange={(val) => setSort(val as SortOption)}
        />
      </div>
    </div>
  </div>

  <!-- Main Grid -->
  <div class="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">
    <!-- Desktop Sidebar -->
    <aside class="hidden lg:block">
      <div class="sticky top-20 max-h-[calc(100vh-6rem)] space-y-4 overflow-y-auto pr-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold uppercase tracking-wider text-zinc-950">Filters</span>
          {#if $activeFilterCount > 0}
            <button
              type="button"
              onclick={() => resetFilters()}
              class="text-xs font-medium text-zinc-500 hover:text-zinc-950 hover:underline"
            >
              Reset ({$activeFilterCount})
            </button>
          {/if}
        </div>
        {@render filterControls()}
      </div>
    </aside>

    <!-- Results Column -->
    <div class="min-w-0 space-y-5">
      <!-- Visual Cut / Shape Selector Bar -->
      {#if catalog && shapeOptions.length > 0}
        <div class="rounded-xl border border-zinc-200 bg-zinc-50/50 p-3.5">
          <CutShapeBar
            compact={true}
            shapes={shapeOptions}
            selected={$filters.shape}
            onToggle={(sh) => toggleFilter('shape', sh)}
            onClear={() => setFacetValues('shape', [])}
          />
        </div>
      {/if}

      <!-- Result Count & Active Chips -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="font-mono text-xs text-zinc-500">
          {#if loading}
            Loading catalog...
          {:else}
            Showing <span class="font-semibold text-zinc-950">{filteredItems.length}</span> of {catalog?.totalFamilies ?? 0} designs
          {/if}
        </p>

        {#if $activeFilterCount > 0}
          <div class="flex flex-wrap items-center gap-1.5">
            {#if $filters.q.trim()}
              <button
                type="button"
                onclick={() => setSearch('')}
                class="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-800 hover:border-zinc-400"
              >
                "{$filters.q}" ×
              </button>
            {/if}
            {#if $filters.readyToShip}
              <button
                type="button"
                onclick={() => setBooleanFilter('readyToShip', false)}
                class="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-800 hover:border-zinc-400"
              >
                Ready to Ship ×
              </button>
            {/if}
            {#if $filters.ringSizable}
              <button
                type="button"
                onclick={() => setBooleanFilter('ringSizable', false)}
                class="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-800 hover:border-zinc-400"
              >
                Sizable Rings ×
              </button>
            {/if}
            {#each $filters.shape as sh (sh)}
              <button
                type="button"
                onclick={() => toggleFilter('shape', sh)}
                class="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-800 hover:border-zinc-400"
              >
                Cut: {sh} ×
              </button>
            {/each}
            {#each $filters.style as st (st)}
              <button
                type="button"
                onclick={() => toggleFilter('style', st)}
                class="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-800 hover:border-zinc-400"
              >
                {st} ×
              </button>
            {/each}
            {#each $filters.category as c (c)}
              <button
                type="button"
                onclick={() => toggleFilter('category', c)}
                class="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-800 hover:border-zinc-400"
              >
                {c} ×
              </button>
            {/each}
            {#each $filters.metal as m (m)}
              <button
                type="button"
                onclick={() => toggleFilter('metal', m)}
                class="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-800 hover:border-zinc-400"
              >
                {m} ×
              </button>
            {/each}
            {#each $filters.clarity as cl (cl)}
              <button
                type="button"
                onclick={() => toggleFilter('clarity', cl)}
                class="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-800 hover:border-zinc-400"
              >
                Clarity: {cl} ×
              </button>
            {/each}
            {#each $filters.color as co (co)}
              <button
                type="button"
                onclick={() => toggleFilter('color', co)}
                class="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-800 hover:border-zinc-400"
              >
                Color: {co} ×
              </button>
            {/each}
            {#each $filters.stoneOrigin as o (o)}
              <button
                type="button"
                onclick={() => toggleFilter('stoneOrigin', o)}
                class="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-800 hover:border-zinc-400"
              >
                {o} ×
              </button>
            {/each}
            {#each $filters.stoneGroup as sg (sg)}
              <button
                type="button"
                onclick={() => toggleFilter('stoneGroup', sg)}
                class="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-800 hover:border-zinc-400"
              >
                {sg} ×
              </button>
            {/each}
            {#if $filters.priceMin !== null || $filters.priceMax !== null}
              <button
                type="button"
                onclick={() => setPriceRange(null, null)}
                class="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-zinc-800 hover:border-zinc-400"
              >
                {formatPrice(sliderValue[0])}–{formatPrice(sliderValue[1])} ×
              </button>
            {/if}
            {#if $filters.caratMin !== null || $filters.caratMax !== null}
              <button
                type="button"
                onclick={() => setCaratRange(null, null)}
                class="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-zinc-800 hover:border-zinc-400"
              >
                {caratSliderValue[0].toFixed(2)}–{caratSliderValue[1].toFixed(2)} ct ×
              </button>
            {/if}
            <button
              type="button"
              onclick={() => resetFilters()}
              class="ml-1 text-[11px] font-medium text-zinc-500 hover:text-zinc-950 hover:underline"
            >
              Clear all
            </button>
          </div>
        {/if}
      </div>

      <!-- States -->
      {#if loadError}
        <div class="rounded-xl border border-red-200 bg-red-50 p-6 text-xs text-red-700">
          {loadError}
        </div>
      {:else if loading}
        <div class="grid grid-cols-2 gap-4 md:grid-cols-3">
          {#each [1, 2, 3, 4, 5, 6, 7, 8, 9] as n (n)}
            <div class="aspect-[4/5] animate-pulse rounded-xl border border-zinc-200 bg-zinc-50"></div>
          {/each}
        </div>
      {:else if pagedItems.length === 0}
        <div class="flex flex-col items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50/50 px-6 py-16 text-center">
          <h3 class="text-sm font-semibold text-zinc-950">No pieces match these filters</h3>
          <p class="mt-1 text-xs text-zinc-500">Try widening your price or carat range, or clearing a cut/metal filter.</p>
          <button
            type="button"
            onclick={() => resetFilters()}
            class="mt-4 rounded-md bg-zinc-950 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
          >
            Reset All Filters
          </button>
        </div>
      {:else}
        <div class="grid grid-cols-2 gap-4 md:grid-cols-3">
          {#each pagedItems as item (item.slug)}
            <ProductCard {item} />
          {/each}
        </div>

        <!-- Pagination -->
        {#if totalPages > 1}
          <div class="flex items-center justify-between border-t border-zinc-200 pt-6">
            <button
              type="button"
              disabled={currentPage <= 1}
              onclick={() => handlePageChange(currentPage - 1)}
              class="rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-900 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ← Previous
            </button>

            <span class="font-mono text-xs text-zinc-500">
              Page <span class="font-semibold text-zinc-950">{currentPage}</span> of {totalPages}
            </span>

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onclick={() => handlePageChange(currentPage + 1)}
              class="rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-900 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        {/if}
      {/if}
    </div>
  </div>
</section>

<!-- Mobile Filter Drawer (Zag Dialog) -->
<ZagDialog
  open={$mobileFiltersOpen}
  onOpenChange={(open) => mobileFiltersOpen.set(open)}
  title="Filter Jewelry"
  description={`${filteredItems.length} matching pieces`}
  variant="drawer"
  side="left"
  maxWidthClass="max-w-sm"
>
  <div class="space-y-4 p-5">
    {@render filterControls()}
    <div class="flex gap-2 border-t border-zinc-200 pt-4">
      <button
        type="button"
        onclick={() => resetFilters()}
        class="flex-1 rounded-md border border-zinc-200 bg-white py-2.5 text-xs font-medium text-zinc-900"
      >
        Reset
      </button>
      <button
        type="button"
        onclick={() => mobileFiltersOpen.set(false)}
        class="flex-1 rounded-md bg-zinc-950 py-2.5 text-xs font-semibold text-white"
      >
        Show {filteredItems.length} Results
      </button>
    </div>
  </div>
</ZagDialog>
