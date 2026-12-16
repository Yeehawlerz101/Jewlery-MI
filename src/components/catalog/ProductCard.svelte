<script lang="ts">
  import { formatPrice } from '@/lib/pricing';
  import type { CatalogIndexItem } from '@/lib/schemas';
  import { withBase } from '@/lib/url';
  import { openQuickView } from '@/stores/quickview';
  import { $wishlistSlugs as wishlistSlugs, toggleWishlist } from '@/stores/wishlist';

  interface Props {
    item: CatalogIndexItem;
  }

  let { item }: Props = $props();
  let swatchIdx = $state(0);
  let imgFailed = $state(false);

  const activeSwatch = $derived(item.metalSwatches[swatchIdx] ?? item.metalSwatches[0]);
  const displayImage = $derived(activeSwatch?.image ?? item.primaryImage);
  const hasSwatchSelected = $derived(swatchIdx > 0);
  const displayPrice = $derived(hasSwatchSelected ? (activeSwatch?.price ?? item.minPrice) : item.minPrice);
  const isSaved = $derived($wishlistSlugs.includes(item.slug));
  const showHoverSwap = $derived(swatchIdx === 0 && item.secondaryImage !== item.primaryImage && !imgFailed);

  $effect(() => {
    // Reset error flag if swatch image changes
    void displayImage;
    imgFailed = false;
  });
</script>

<article class="group relative flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white transition-all duration-200 hover:border-zinc-300 hover:shadow-[0_6px_20px_-6px_rgba(9,9,11,0.08)]">
  <!-- Media Frame -->
  <div class="relative aspect-square overflow-hidden border-b border-zinc-100 bg-zinc-50/70">
    <a href={withBase(`/products/${item.slug}`)} class="flex h-full w-full items-center justify-center p-5">
      {#if imgFailed}
        <div class="flex flex-col items-center justify-center gap-2 text-zinc-300">
          <svg class="h-12 w-12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25">
            <path d="M12 2 2 9l10 13L22 9Z" />
            <path d="M2 9h20" />
          </svg>
          <span class="font-mono text-[10px] text-zinc-400">{item.series}</span>
        </div>
      {:else}
        <img
          src={displayImage}
          alt={item.title}
          loading="lazy"
          decoding="async"
          onerror={() => (imgFailed = true)}
          class={`h-full w-full object-contain transition-all duration-300 ${
            showHoverSwap ? 'group-hover:opacity-0' : 'group-hover:scale-105'
          }`}
        />
      {/if}
      {#if showHoverSwap}
        <img
          src={item.secondaryImage}
          alt={`${item.title} alternate view`}
          loading="lazy"
          decoding="async"
          onerror={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
          class="absolute inset-0 h-full w-full object-contain p-5 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
      {/if}
    </a>

    <!-- Status Pill -->
    <div class="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-md border border-zinc-200/90 bg-white/95 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-700 backdrop-blur-xs">
      <span class={`h-1.5 w-1.5 rounded-full ${item.readyToShip ? 'bg-emerald-500' : 'bg-zinc-400'}`}></span>
      <span>{item.readyToShip ? 'READY' : `${item.minLeadTimeDays}D`}</span>
    </div>

    <!-- Wishlist + Quick View -->
    <div class="absolute right-2.5 top-2.5 flex flex-col gap-1.5">
      <button
        type="button"
        onclick={(e) => {
          e.preventDefault();
          toggleWishlist(item.slug);
        }}
        aria-label={isSaved ? 'Remove from saved' : 'Save piece'}
        class={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
          isSaved
            ? 'border-zinc-950 bg-zinc-950 text-white'
            : 'border-zinc-200/90 bg-white/95 text-zinc-500 hover:border-zinc-400 hover:text-zinc-950'
        }`}
      >
        <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill={isSaved ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2">
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        </svg>
      </button>

      <button
        type="button"
        onclick={(e) => {
          e.preventDefault();
          openQuickView(item);
        }}
        aria-label={`Quick view ${item.title}`}
        class="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200/90 bg-white/95 text-zinc-500 opacity-0 transition-all hover:border-zinc-400 hover:text-zinc-950 group-hover:opacity-100 focus:opacity-100"
      >
        <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      </button>
    </div>
  </div>

  <!-- Body -->
  <div class="flex flex-1 flex-col justify-between gap-3 p-4">
    <div class="space-y-2">
      <!-- Live Metal Swatches -->
      {#if item.metalSwatches.length > 0}
        <div class="flex items-center gap-1.5">
          {#each item.metalSwatches.slice(0, 5) as swatch, idx (swatch.sku)}
            <button
              type="button"
              onclick={() => (swatchIdx = idx)}
              title={swatch.metal}
              aria-label={`Preview ${swatch.metal}`}
              class={`h-3.5 w-3.5 rounded-full border transition-transform ${
                idx === swatchIdx
                  ? 'scale-110 border-zinc-950 ring-1 ring-zinc-950 ring-offset-1'
                  : 'border-black/15 hover:scale-110'
              }`}
              style={`background-color: ${swatch.hex};`}
            ></button>
          {/each}
          {#if item.metalSwatches.length > 5}
            <span class="font-mono text-[10px] text-zinc-400">+{item.metalSwatches.length - 5}</span>
          {/if}
        </div>
      {/if}

      <div class="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
        <span class="truncate">{item.productType}</span>
        <span class="shrink-0">{item.stoneOrigin === 'Metal Only' ? 'Solid Metal' : item.stoneOrigin}</span>
      </div>

      <h3 class="line-clamp-2 text-xs font-semibold leading-snug text-zinc-950">
        <a href={withBase(`/products/${item.slug}`)} class="hover:underline underline-offset-2">
          {item.title}
        </a>
      </h3>
    </div>

    <div class="flex items-baseline justify-between gap-2 border-t border-zinc-100 pt-2.5">
      <span class="font-mono text-sm font-semibold text-zinc-950">
        {#if !hasSwatchSelected && item.minPrice < item.maxPrice}
          <span class="font-sans text-[11px] font-normal text-zinc-500">From </span>{formatPrice(displayPrice)}
        {:else}
          {formatPrice(displayPrice)}
        {/if}
      </span>
      <span class="font-mono text-[10px] text-zinc-500">
        {item.variantCount === 1 ? activeSwatch?.metal ?? '' : `${item.variantCount} options`}
      </span>
    </div>
  </div>
</article>
