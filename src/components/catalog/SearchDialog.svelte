<script lang="ts">
  import ZagDialog from '@/components/ui/ZagDialog.svelte';
  import { fetchCatalogIndex } from '@/lib/catalogClient';
  import { formatPrice } from '@/lib/pricing';
  import { withBase } from '@/lib/url';
  import type { CatalogIndexItem } from '@/lib/schemas';
  import { $searchDialogOpen as searchOpen, closeSearchDialog } from '@/stores/quickview';

  let query = $state('');
  let allItems = $state<CatalogIndexItem[]>([]);
  let loading = $state(false);
  let inputEl: HTMLInputElement | undefined = $state();

  $effect(() => {
    if ($searchOpen) {
      if (allItems.length === 0 && !loading) {
        loading = true;
        fetchCatalogIndex()
          .then((d) => {
            allItems = d.items;
          })
          .catch(() => {})
          .finally(() => {
            loading = false;
          });
      }
      setTimeout(() => inputEl?.focus(), 30);
    }
  });

  const matches = $derived.by(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 8);
    const terms = q.split(/\s+/);
    const results: CatalogIndexItem[] = [];
    for (const item of allItems) {
      const hay = `${item.title} ${item.series} ${item.productType} ${item.primaryStone} ${item.metals.join(' ')}`.toLowerCase();
      if (terms.every((t) => hay.includes(t))) {
        results.push(item);
        if (results.length >= 12) break;
      }
    }
    return results;
  });

  function goToFullSearch(e: SubmitEvent) {
    e.preventDefault();
    const q = query.trim();
    closeSearchDialog();
    window.location.href = withBase(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  }
</script>

<ZagDialog
  open={$searchOpen}
  onOpenChange={(open) => {
    if (!open) closeSearchDialog();
  }}
  title="Search Aria Volo Demo"
  description="Search fine jewelry by stone, metal, style, or series"
  variant="modal"
  maxWidthClass="max-w-xl"
  hideHeader={true}
>
  <form onsubmit={goToFullSearch} class="border-b border-zinc-200 px-4 py-3">
    <div class="flex items-center gap-3">
      <svg class="h-4 w-4 shrink-0 text-zinc-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <input
        bind:this={inputEl}
        bind:value={query}
        type="search"
        placeholder="Search diamond studs, 14K omega chain, emerald ring, series..."
        class="w-full bg-transparent text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
      />
      <button
        type="button"
        onclick={closeSearchDialog}
        class="rounded border border-zinc-200 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 hover:bg-zinc-100"
      >
        ESC
      </button>
    </div>
  </form>

  <div class="max-h-[60vh] overflow-y-auto p-2">
    {#if loading}
      <div class="space-y-2 p-2">
        {#each [1, 2, 3, 4] as n (n)}
          <div class="h-14 animate-pulse rounded-lg bg-zinc-100"></div>
        {/each}
      </div>
    {:else if matches.length === 0}
      <div class="px-4 py-10 text-center text-xs text-zinc-500">
        No pieces matching <span class="font-semibold text-zinc-900">"{query}"</span>.
      </div>
    {:else}
      <div class="px-2 py-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
        {query.trim() ? 'Matching Pieces' : 'Featured Pieces'}
      </div>
      <ul class="space-y-1">
        {#each matches as item (item.slug)}
          <li>
            <a
              href={withBase(`/products/${item.slug}`)}
              onclick={closeSearchDialog}
              class="flex items-center gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-zinc-100"
            >
              <img
                src={item.primaryImage}
                alt={item.title}
                class="h-11 w-11 shrink-0 rounded-md border border-zinc-200 bg-white object-contain p-0.5"
              />
              <div class="min-w-0 flex-1">
                <p class="truncate text-xs font-semibold text-zinc-950">{item.title}</p>
                <p class="truncate text-[11px] text-zinc-500">
                  {item.productType} · {item.primaryStone} · {item.variantCount} options
                </p>
              </div>
              <span class="shrink-0 font-mono text-xs font-semibold text-zinc-950">
                {formatPrice(item.minPrice)}
              </span>
            </a>
          </li>
        {/each}
      </ul>
    {/if}
  </div>

  <div class="flex items-center justify-between border-t border-zinc-200 bg-zinc-50 px-4 py-2.5 text-[11px] text-zinc-500">
    <span>Press Enter to view all filterable results</span>
    <a
      href={withBase(query.trim() ? `/shop?q=${encodeURIComponent(query.trim())}` : '/shop')}
      onclick={closeSearchDialog}
      class="font-medium text-zinc-950 hover:underline"
    >
      Open Catalog →
    </a>
  </div>
</ZagDialog>
