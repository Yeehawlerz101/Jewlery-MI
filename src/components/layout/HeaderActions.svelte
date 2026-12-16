<script lang="ts">
  import { onMount } from 'svelte';
  import { $cartCount as cartCount, initSnipcartBridge, openCart } from '@/stores/cart';
  import { openSearchDialog } from '@/stores/quickview';
  import { $wishlistCount as wishlistCount, openWishlistDrawer } from '@/stores/wishlist';

  onMount(() => {
    initSnipcartBridge();
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearchDialog();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });
</script>

<div class="flex items-center gap-2">
  <button
    type="button"
    onclick={openSearchDialog}
    aria-label="Search catalog"
    class="inline-flex h-9 items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:bg-white hover:text-zinc-950"
  >
    <svg class="h-3.5 w-3.5 text-zinc-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
    <span class="hidden sm:inline">Search</span>
    <kbd class="hidden rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 md:inline">
      ⌘K
    </kbd>
  </button>

  <button
    type="button"
    onclick={openWishlistDrawer}
    aria-label="Saved pieces"
    class="relative inline-flex h-9 items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950"
  >
    <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
    {#if $wishlistCount > 0}
      <span class="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-zinc-950 px-1 font-mono text-[10px] font-semibold text-white">
        {$wishlistCount}
      </span>
    {/if}
  </button>

  <button
    type="button"
    onclick={openCart}
    aria-label="Open bag"
    class="snipcart-checkout inline-flex h-9 items-center gap-2 rounded-md border border-zinc-950 bg-zinc-950 px-3 text-xs font-medium text-white shadow-sm transition-colors hover:bg-zinc-800"
  >
    <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
    <span>Bag</span>
    <span class="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-white/15 px-1.5 font-mono text-[10px] font-semibold text-white">
      {$cartCount}
    </span>
  </button>
</div>
