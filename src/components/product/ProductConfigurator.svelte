<script lang="ts">
  import { onMount } from 'svelte';
  import ZagRadioGroup from '@/components/ui/ZagRadioGroup.svelte';
  import ZagSelect from '@/components/ui/ZagSelect.svelte';
  import ZagTabs from '@/components/ui/ZagTabs.svelte';
  import { SITE_CONFIG } from '@/config/site';
  import { formatPrice, formatSnipcartPrice } from '@/lib/pricing';
  import type { ProductFamily, ProductVariant } from '@/lib/schemas';
  import { withBase } from '@/lib/url';
  import { handleAddToCart } from '@/stores/cart';
  import { $wishlistSlugs as wishlistSlugs, toggleWishlist } from '@/stores/wishlist';

  interface Props {
    product: ProductFamily;
  }

  let { product }: Props = $props();

  let selectedMetal = $state(product.variants[0].metal);
  let selectedSku = $state(product.variants[0].sku);
  let activeImageIdx = $state(0);
  let showStickyBar = $state(false);
  let ctaContainer: HTMLDivElement | undefined = $state();

  const metalOptions = $derived.by(() => {
    const seen = new Map<string, { value: string; label: string; swatchHex: string; inStock: boolean }>();
    for (const v of product.variants) {
      const prev = seen.get(v.metal);
      if (!prev) {
        seen.set(v.metal, {
          value: v.metal,
          label: v.metal,
          swatchHex: v.metalColorHex,
          inStock: v.inStock,
        });
      } else if (v.inStock && !prev.inStock) {
        prev.inStock = true;
      }
    }
    return [...seen.values()];
  });

  const variantsForMetal = $derived(
    product.variants.filter((v) => v.metal === selectedMetal)
  );

  const activeVariant = $derived<ProductVariant>(
    product.variants.find((v) => v.sku === selectedSku) ?? variantsForMetal[0] ?? product.variants[0]
  );

  const specOptions = $derived(
    variantsForMetal.map((v) => ({
      value: v.sku,
      label: v.specLabel,
      badge: formatPrice(v.price),
    }))
  );

  const isSaved = $derived($wishlistSlugs.includes(product.slug));
  const qualifiesFreeShipping = $derived(activeVariant.price >= SITE_CONFIG.freeShippingThreshold);
  const specEntries = $derived(Object.entries(activeVariant.specs));

  function handleMetalChange(nextMetal: string) {
    const currentSpec = activeVariant.specLabel;
    selectedMetal = nextMetal;
    const candidates = product.variants.filter((v) => v.metal === nextMetal);
    const sameSpec = candidates.find((v) => v.specLabel === currentSpec);
    const nextVariant = sameSpec ?? candidates.find((v) => v.inStock) ?? candidates[0];
    if (nextVariant) {
      selectedSku = nextVariant.sku;
      activeImageIdx = 0;
    }
  }

  function handleSpecChange(nextSku: string) {
    selectedSku = nextSku;
    activeImageIdx = 0;
  }

  function addCurrentToCart() {
    handleAddToCart({
      sku: activeVariant.sku,
      slug: product.slug,
      title: product.title,
      metal: activeVariant.metal,
      specLabel: activeVariant.specLabel,
      price: activeVariant.price,
      image: activeVariant.images[0],
      leadTimeDays: activeVariant.leadTimeDays,
      inStock: activeVariant.inStock,
    });
  }

  onMount(() => {
    if (!ctaContainer) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        showStickyBar = !entry.isIntersecting;
      },
      { threshold: 0.1 }
    );
    observer.observe(ctaContainer);
    return () => observer.disconnect();
  });
</script>

<div class="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
  <!-- Left: Studio Image Gallery -->
  <div class="space-y-4 lg:col-span-7">
    <div class="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50/70 p-8 sm:p-12">
      <img
        src={activeVariant.images[activeImageIdx] ?? activeVariant.images[0]}
        alt={`${product.title} in ${activeVariant.metal}`}
        class="max-h-full max-w-full object-contain transition-transform duration-300 hover:scale-105"
      />

      <div class="absolute left-4 top-4 flex flex-wrap items-center gap-2">
        <span class="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white/95 px-2.5 py-1 font-mono text-[11px] font-medium text-zinc-800">
          <span class={`h-1.5 w-1.5 rounded-full ${activeVariant.inStock ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
          {activeVariant.inStock ? 'IN STOCK · SHIPS IN 1 DAY' : `MADE TO ORDER · ${activeVariant.leadTimeDays} DAYS`}
        </span>
      </div>

      {#if activeVariant.video}
        <a
          href={activeVariant.video}
          target="_blank"
          rel="noopener noreferrer"
          class="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white/95 px-3 py-1.5 text-xs font-medium text-zinc-900 shadow-xs hover:bg-zinc-100"
        >
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
          <span>360° Video</span>
        </a>
      {/if}
    </div>

    {#if activeVariant.images.length > 1}
      <div class="grid grid-cols-5 gap-3 sm:grid-cols-6">
        {#each activeVariant.images as imgUrl, idx (imgUrl)}
          <button
            type="button"
            onclick={() => (activeImageIdx = idx)}
            aria-label={`View angle ${idx + 1}`}
            class={`aspect-square overflow-hidden rounded-lg border bg-zinc-50 p-2 transition-all ${
              idx === activeImageIdx
                ? 'border-zinc-950 ring-1 ring-zinc-950'
                : 'border-zinc-200 opacity-75 hover:border-zinc-400 hover:opacity-100'
            }`}
          >
            <img src={imgUrl} alt="" class="h-full w-full object-contain" />
          </button>
        {/each}
      </div>
    {/if}
  </div>

  <!-- Right: Configuration & Conversion Column -->
  <div class="space-y-6 lg:col-span-5">
    <div class="space-y-3 border-b border-zinc-200 pb-6">
      <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
        <span>{product.line}</span>
        <span>·</span>
        <span>Series {product.series}</span>
        <span>·</span>
        <span>SKU {activeVariant.sku}</span>
      </div>

      <h1 class="text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl">
        {product.title}
      </h1>

      <div class="flex flex-wrap items-baseline gap-3">
        <span class="font-mono text-2xl font-semibold text-zinc-950">
          {formatPrice(activeVariant.price)}
        </span>
        {#if qualifiesFreeShipping}
          <span class="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700">
            Free Insured Express Shipping
          </span>
        {/if}
      </div>

      <p class="text-xs leading-relaxed text-zinc-500">
        {activeVariant.title}
      </p>
    </div>

    <!-- Variant Selectors (Zag.js) -->
    <div class="space-y-5">
      <ZagRadioGroup
        label="Metal Finish"
        selectedLabel={selectedMetal}
        options={metalOptions}
        value={selectedMetal}
        variant="swatch"
        onValueChange={handleMetalChange}
      />

      {#if specOptions.length > 1}
        {#if specOptions.length <= 8}
          <ZagRadioGroup
            label="Specification / Size"
            selectedLabel={activeVariant.specLabel}
            options={specOptions}
            value={activeVariant.sku}
            variant="pill"
            onValueChange={handleSpecChange}
          />
        {:else}
          <ZagSelect
            label="Specification / Size"
            options={specOptions}
            value={activeVariant.sku}
            onValueChange={handleSpecChange}
          />
        {/if}
      {/if}
    </div>

    <!-- Primary Conversion CTA -->
    <div bind:this={ctaContainer} class="space-y-3 pt-2">
      <div class="flex gap-2.5">
        <button
          type="button"
          class="snipcart-add-item flex flex-1 items-center justify-center gap-2 rounded-md bg-zinc-950 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-zinc-800"
          data-item-id={activeVariant.sku}
          data-item-price={formatSnipcartPrice(activeVariant.price)}
          data-item-url={withBase(`/snipcart/${product.slug}.json`)}
          data-item-name={`${product.title} — ${activeVariant.metal} (${activeVariant.specLabel})`}
          data-item-image={activeVariant.images[0]}
          data-item-description={activeVariant.title}
          onclick={addCurrentToCart}
        >
          <span>Add to Bag</span>
          <span class="font-mono">· {formatPrice(activeVariant.price)}</span>
        </button>

        <button
          type="button"
          onclick={() => toggleWishlist(product.slug)}
          aria-label={isSaved ? 'Remove from saved pieces' : 'Save piece'}
          class={`inline-flex w-12 items-center justify-center rounded-md border transition-colors ${
            isSaved
              ? 'border-zinc-950 bg-zinc-950 text-white'
              : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-950'
          }`}
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill={isSaved ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2">
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
          </svg>
        </button>
      </div>

      <!-- Trust Micro-Grid -->
      <div class="grid grid-cols-3 gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-center text-[11px] text-zinc-600">
        <div>
          <p class="font-semibold text-zinc-950">{activeVariant.inStock ? '1-Day Dispatch' : `${activeVariant.leadTimeDays}-Day Craft`}</p>
          <p class="text-[10px] text-zinc-500">{activeVariant.status}</p>
        </div>
        <div class="border-x border-zinc-200 px-1">
          <p class="font-semibold text-zinc-950">30-Day Returns</p>
          <p class="text-[10px] text-zinc-500">Insured transit</p>
        </div>
        <div>
          <p class="font-semibold text-zinc-950">Hallmarked</p>
          <p class="text-[10px] text-zinc-500">{activeVariant.metalCode || activeVariant.metal}</p>
        </div>
      </div>
    </div>

    <!-- Structured Specs & Policies (Zag Tabs) -->
    <div class="pt-2">
      {#snippet specsTab()}
        <dl class="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
          {#each specEntries as [key, val] (key)}
            <div class="border-b border-zinc-100 pb-2">
              <dt class="text-[11px] text-zinc-500">{key}</dt>
              <dd class="mt-0.5 font-mono text-xs font-medium text-zinc-950">{val}</dd>
            </div>
          {/each}
        </dl>
      {/snippet}

      {#snippet craftTab()}
        <div class="space-y-2.5 text-xs leading-relaxed text-zinc-600">
          <p>
            Crafted to fine-jewelry tolerances in <strong class="font-medium text-zinc-950">{activeVariant.metal}</strong>.
            {#if product.primaryStone !== 'Metal Only'}
              Set with <strong class="font-medium text-zinc-950">{product.primaryStone}</strong> ({product.stoneOrigin}).
            {/if}
          </p>
          <p>
            Every Aria Volo Demo piece undergoes multi-point prong, clasp, and finish inspection prior to insured dispatch.
          </p>
        </div>
      {/snippet}

      {#snippet shippingTab()}
        <ul class="space-y-2 text-xs leading-relaxed text-zinc-600">
          <li>• Complimentary insured express shipping on orders over ${SITE_CONFIG.freeShippingThreshold}.</li>
          <li>• {activeVariant.inStock ? 'In-stock pieces ship within 1 business day.' : `Made-to-order pieces are crafted and dispatched in approximately ${activeVariant.leadTimeDays} business days.`}</li>
          <li>• Easy {SITE_CONFIG.returnDays}-day returns and exchanges in original unworn condition.</li>
        </ul>
      {/snippet}

      <ZagTabs
        defaultValue="specs"
        items={[
          { value: 'specs', label: 'Specifications', content: specsTab },
          { value: 'craft', label: 'Materials & Care', content: craftTab },
          { value: 'shipping', label: 'Shipping & Returns', content: shippingTab },
        ]}
      />
    </div>
  </div>
</div>

<!-- Sticky Bottom ATC Bar -->
{#if showStickyBar}
  <div class="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur-md shadow-[0_-8px_24px_rgba(9,9,11,0.06)]">
    <div class="mx-auto flex max-w-7xl items-center justify-between gap-4">
      <div class="flex min-w-0 items-center gap-3">
        <img
          src={activeVariant.images[0]}
          alt={product.title}
          class="hidden h-10 w-10 rounded-md border border-zinc-200 bg-zinc-50 object-contain p-0.5 sm:block"
        />
        <div class="min-w-0">
          <p class="truncate text-xs font-semibold text-zinc-950">{product.title}</p>
          <p class="truncate font-mono text-[11px] text-zinc-500">
            {activeVariant.metal} · {activeVariant.specLabel}
          </p>
        </div>
      </div>

      <button
        type="button"
        class="snipcart-add-item shrink-0 rounded-md bg-zinc-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800"
        data-item-id={activeVariant.sku}
        data-item-price={formatSnipcartPrice(activeVariant.price)}
        data-item-url={withBase(`/snipcart/${product.slug}.json`)}
        data-item-name={`${product.title} — ${activeVariant.metal} (${activeVariant.specLabel})`}
        data-item-image={activeVariant.images[0]}
        data-item-description={activeVariant.title}
        onclick={addCurrentToCart}
      >
        Add to Bag · {formatPrice(activeVariant.price)}
      </button>
    </div>
  </div>
{/if}
