<script lang="ts">
  import ZagDialog from '@/components/ui/ZagDialog.svelte';
  import { formatPrice, formatSnipcartPrice } from '@/lib/pricing';
  import { withBase } from '@/lib/url';
  import { handleAddToCart } from '@/stores/cart';
  import { $quickViewItem as quickViewItem, $quickViewOpen as quickViewOpen, closeQuickView } from '@/stores/quickview';
  import { $wishlistSlugs as wishlistSlugs, toggleWishlist } from '@/stores/wishlist';

  let selectedSwatchIdx = $state(0);

  $effect(() => {
    // Reset selected swatch when item changes
    if ($quickViewItem) {
      selectedSwatchIdx = 0;
    }
  });

  const activeSwatch = $derived(
    $quickViewItem?.metalSwatches[selectedSwatchIdx] ?? $quickViewItem?.metalSwatches[0]
  );

  const isSaved = $derived($quickViewItem ? $wishlistSlugs.includes($quickViewItem.slug) : false);
</script>

<ZagDialog
  open={$quickViewOpen}
  onOpenChange={(open) => {
    if (!open) closeQuickView();
  }}
  title={$quickViewItem?.title ?? 'Quick View'}
  description={$quickViewItem ? `${$quickViewItem.productType} · Series ${$quickViewItem.series}` : undefined}
  variant="modal"
  maxWidthClass="max-w-2xl"
>
  {#if $quickViewItem && activeSwatch}
    <div class="grid grid-cols-1 gap-6 p-5 sm:grid-cols-2 sm:p-6">
      <div class="relative flex aspect-square items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 p-6">
        <img
          src={activeSwatch.image}
          alt={$quickViewItem.title}
          class="max-h-full max-w-full object-contain transition-transform duration-300 hover:scale-105"
        />
        <span class="absolute left-3 top-3 rounded border border-zinc-200 bg-white/95 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-700">
          {activeSwatch.inStock ? 'READY TO SHIP' : `MADE TO ORDER · ${$quickViewItem.minLeadTimeDays}D`}
        </span>
      </div>

      <div class="flex flex-col justify-between space-y-5">
        <div class="space-y-3">
          <div class="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            <span>{$quickViewItem.productType}</span>
            <span>·</span>
            <span>SKU {activeSwatch.sku}</span>
          </div>

          <h3 class="text-lg font-semibold leading-snug tracking-tight text-zinc-950">
            {$quickViewItem.title}
          </h3>

          <div class="flex items-baseline gap-2.5">
            <span class="font-mono text-xl font-semibold text-zinc-950">
              {formatPrice(activeSwatch.price)}
            </span>
            {#if $quickViewItem.variantCount > 1}
              <span class="text-xs text-zinc-500">
                {$quickViewItem.variantCount} options available
              </span>
            {/if}
          </div>

          <div class="space-y-2 pt-2">
            <div class="flex items-center justify-between text-xs">
              <span class="font-medium text-zinc-700">Metal Finish</span>
              <span class="font-mono text-[11px] text-zinc-950">{activeSwatch.metal}</span>
            </div>
            <div class="flex flex-wrap gap-2">
              {#each $quickViewItem.metalSwatches as swatch, i (swatch.sku)}
                <button
                  type="button"
                  onclick={() => (selectedSwatchIdx = i)}
                  class={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-all ${
                    i === selectedSwatchIdx
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                  }`}
                >
                  <span
                    class="h-3 w-3 rounded-full border border-black/15"
                    style={`background-color: ${swatch.hex};`}
                  ></span>
                  <span>{swatch.metal}</span>
                </button>
              {/each}
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-[11px]">
            <div>
              <span class="text-zinc-500">Primary Stone</span>
              <p class="font-medium text-zinc-950">{$quickViewItem.primaryStone}</p>
            </div>
            <div>
              <span class="text-zinc-500">Origin</span>
              <p class="font-medium text-zinc-950">{$quickViewItem.stoneOrigin}</p>
            </div>
          </div>
        </div>

        <div class="space-y-2.5 pt-2">
          <div class="flex gap-2">
            <button
              type="button"
              class="snipcart-add-item flex flex-1 items-center justify-center rounded-md bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-zinc-800"
              data-item-id={activeSwatch.sku}
              data-item-price={formatSnipcartPrice(activeSwatch.price)}
              data-item-url={withBase(`/snipcart/${$quickViewItem.slug}.json`)}
              data-item-name={`${$quickViewItem.title} — ${activeSwatch.metal}`}
              data-item-image={activeSwatch.image}
              data-item-description={`${activeSwatch.metal} · ${$quickViewItem.primaryStone}`}
              onclick={() => {
                if (!$quickViewItem || !activeSwatch) return;
                closeQuickView();
                handleAddToCart({
                  sku: activeSwatch.sku,
                  slug: $quickViewItem.slug,
                  title: $quickViewItem.title,
                  metal: activeSwatch.metal,
                  specLabel: activeSwatch.metal,
                  price: activeSwatch.price,
                  image: activeSwatch.image,
                  leadTimeDays: $quickViewItem.minLeadTimeDays,
                  inStock: activeSwatch.inStock,
                });
              }}
            >
              Add to Bag · {formatPrice(activeSwatch.price)}
            </button>

            <button
              type="button"
              onclick={() => $quickViewItem && toggleWishlist($quickViewItem.slug)}
              aria-label={isSaved ? 'Remove from saved' : 'Save piece'}
              class={`inline-flex h-10 w-10 items-center justify-center rounded-md border transition-colors ${
                isSaved
                  ? 'border-zinc-950 bg-zinc-950 text-white'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-950'
              }`}
            >
              <svg
                class="h-4 w-4"
                viewBox="0 0 24 24"
                fill={isSaved ? 'currentColor' : 'none'}
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
              </svg>
            </button>
          </div>

          <a
            href={withBase(`/products/${$quickViewItem.slug}`)}
            onclick={closeQuickView}
            class="flex w-full items-center justify-center rounded-md border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-950 transition-colors hover:bg-zinc-50"
          >
            Select Carat, Size &amp; Full Specs →
          </a>
        </div>
      </div>
    </div>
  {/if}
</ZagDialog>
