<script lang="ts">
  import ZagDialog from '@/components/ui/ZagDialog.svelte';
  import { fetchCatalogIndex } from '@/lib/catalogClient';
  import { formatPrice } from '@/lib/pricing';
  import { withBase } from '@/lib/url';
  import type { CatalogIndexItem } from '@/lib/schemas';
  import {
    $wishlistDrawerOpen as wishlistOpen,
    $wishlistSlugs as wishlistSlugs,
    closeWishlistDrawer,
    toggleWishlist,
  } from '@/stores/wishlist';

  let allItems = $state<CatalogIndexItem[]>([]);
  let loading = $state(false);

  $effect(() => {
    if ($wishlistOpen && $wishlistSlugs.length > 0 && allItems.length === 0 && !loading) {
      loading = true;
      fetchCatalogIndex()
        .then((data) => {
          allItems = data.items;
        })
        .catch(() => {})
        .finally(() => {
          loading = false;
        });
    }
  });

  const savedItems = $derived.by(() => {
    if (allItems.length === 0) return [];
    const bySlug = new Map(allItems.map((i) => [i.slug, i]));
    return $wishlistSlugs
      .map((slug) => bySlug.get(slug))
      .filter((x): x is CatalogIndexItem => Boolean(x));
  });
</script>

<ZagDialog
  open={$wishlistOpen}
  onOpenChange={(open) => {
    if (!open) closeWishlistDrawer();
  }}
  title="Saved Pieces"
  description="Your curated shortlist across Aria Volo Demo"
  variant="drawer"
  side="right"
  maxWidthClass="max-w-md"
>
  <div class="flex h-full flex-col">
    {#if $wishlistSlugs.length === 0}
      <div class="flex flex-1 flex-col items-center justify-center p-8 text-center">
        <div class="flex h-12 w-12 items-center justify-center rounded-full border border-zinc-200 bg-zinc-50 text-zinc-400">
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
          </svg>
        </div>
        <h3 class="mt-4 text-sm font-semibold text-zinc-950">No saved pieces yet</h3>
        <p class="mt-1 text-xs text-zinc-500">Tap the heart icon on any piece to save it here.</p>
        <a
          href={withBase('/shop')}
          onclick={closeWishlistDrawer}
          class="mt-5 inline-flex items-center rounded-md bg-zinc-950 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
        >
          Explore Jewelry
        </a>
      </div>
    {:else if loading}
      <div class="space-y-4 p-5">
        {#each $wishlistSlugs as s (s)}
          <div class="h-20 animate-pulse rounded-lg border border-zinc-200 bg-zinc-50"></div>
        {/each}
      </div>
    {:else}
      <ul class="flex-1 divide-y divide-zinc-200 overflow-y-auto px-5">
        {#each savedItems as item (item.slug)}
          <li class="flex gap-4 py-4">
            <a
              href={withBase(`/products/${item.slug}`)}
              onclick={closeWishlistDrawer}
              class="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 p-1"
            >
              <img src={item.primaryImage} alt={item.title} class="h-full w-full object-contain" />
            </a>
            <div class="flex min-w-0 flex-1 flex-col justify-between">
              <div>
                <a
                  href={withBase(`/products/${item.slug}`)}
                  onclick={closeWishlistDrawer}
                  class="line-clamp-2 text-xs font-semibold text-zinc-950 hover:underline"
                >
                  {item.title}
                </a>
                <p class="mt-0.5 text-[11px] text-zinc-500">
                  {item.productType} · {item.variantCount} options
                </p>
              </div>
              <div class="mt-2 flex items-center justify-between">
                <span class="font-mono text-xs font-semibold text-zinc-950">
                  {item.minPrice === item.maxPrice
                    ? formatPrice(item.minPrice)
                    : `From ${formatPrice(item.minPrice)}`}
                </span>
                <div class="flex items-center gap-3">
                  <a
                    href={withBase(`/products/${item.slug}`)}
                    onclick={closeWishlistDrawer}
                    class="text-[11px] font-medium text-zinc-950 underline underline-offset-2"
                  >
                    Configure
                  </a>
                  <button
                    type="button"
                    onclick={() => toggleWishlist(item.slug)}
                    class="text-[11px] text-zinc-400 hover:text-red-600"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</ZagDialog>
