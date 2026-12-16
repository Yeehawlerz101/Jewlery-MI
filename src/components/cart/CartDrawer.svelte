<script lang="ts">
  import ZagDialog from '@/components/ui/ZagDialog.svelte';
  import { isSnipcartConfigured } from '@/config/site';
  import { formatPrice } from '@/lib/pricing';
  import { withBase } from '@/lib/url';
  import {
    $cartDrawerOpen as cartDrawerOpen,
    $cartSubtotal as cartSubtotal,
    $demoCartItems as demoCartItems,
    $freeShippingProgress as shipping,
    clearDemoCart,
    closeCart,
    removeCartItem,
    updateCartQty,
  } from '@/stores/cart';

  let checkoutDone = $state(false);
  const snipcartConfigured = isSnipcartConfigured();

  function handleDemoCheckout() {
    checkoutDone = true;
    setTimeout(() => {
      clearDemoCart();
    }, 350);
  }
</script>

<ZagDialog
  open={$cartDrawerOpen}
  onOpenChange={(open) => {
    if (!open) {
      checkoutDone = false;
      closeCart();
    }
  }}
  title="Your Jewelry Bag"
  description={snipcartConfigured ? 'Insured express checkout' : 'Demo bag preview'}
  variant="drawer"
  side="right"
  maxWidthClass="max-w-md"
>
  <div class="flex h-full flex-col">
    <!-- Free Shipping Progress -->
    <div class="border-b border-zinc-200 bg-zinc-50 px-5 py-3.5">
      <div class="flex items-center justify-between text-xs">
        {#if $shipping.unlocked}
          <span class="font-medium text-emerald-700">Complimentary insured shipping unlocked</span>
        {:else}
          <span class="text-zinc-600">
            Add <span class="font-mono font-semibold text-zinc-950">{formatPrice($shipping.remaining)}</span> for free shipping
          </span>
        {/if}
        <span class="font-mono text-[11px] text-zinc-500">{$shipping.pct}%</span>
      </div>
      <div class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
        <div
          class={`h-full transition-all duration-300 ${$shipping.unlocked ? 'bg-emerald-600' : 'bg-zinc-950'}`}
          style={`width: ${$shipping.pct}%`}
        ></div>
      </div>
    </div>

    {#if checkoutDone}
      <div class="flex flex-1 flex-col items-center justify-center p-8 text-center">
        <div class="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600">
          <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </div>
        <h3 class="mt-4 text-base font-semibold text-zinc-950">Demo Order Confirmed</h3>
        <p class="mt-1.5 text-xs leading-relaxed text-zinc-500">
          Thank you for previewing Aria Volo Demo. No payment was processed and no real order was placed.
        </p>
        <button
          type="button"
          onclick={() => {
            checkoutDone = false;
            closeCart();
          }}
          class="mt-6 rounded-md bg-zinc-950 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
        >
          Continue Browsing
        </button>
      </div>
    {:else if $demoCartItems.length === 0}
      <div class="flex flex-1 flex-col items-center justify-center p-8 text-center">
        <div class="flex h-12 w-12 items-center justify-center rounded-full border border-zinc-200 bg-zinc-50 text-zinc-400">
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
            <path d="M3 6h18" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
        </div>
        <h3 class="mt-4 text-sm font-semibold text-zinc-950">Your bag is empty</h3>
        <p class="mt-1 text-xs text-zinc-500">Explore solid gold, platinum, and certified diamond pieces.</p>
        <a
          href={withBase('/shop')}
          onclick={closeCart}
          class="mt-5 inline-flex items-center rounded-md bg-zinc-950 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
        >
          Browse Catalog
        </a>
      </div>
    {:else}
      <ul class="flex-1 divide-y divide-zinc-200 overflow-y-auto px-5">
        {#each $demoCartItems as item (item.sku)}
          <li class="flex gap-4 py-4">
            <a
              href={withBase(`/products/${item.slug}`)}
              onclick={closeCart}
              class="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 p-1"
            >
              <img src={item.image} alt={item.title} class="h-full w-full object-contain" />
            </a>

            <div class="flex min-w-0 flex-1 flex-col justify-between">
              <div>
                <div class="flex items-start justify-between gap-2">
                  <a
                    href={withBase(`/products/${item.slug}`)}
                    onclick={closeCart}
                    class="line-clamp-2 text-xs font-semibold text-zinc-950 hover:underline"
                  >
                    {item.title}
                  </a>
                  <span class="shrink-0 font-mono text-xs font-semibold text-zinc-950">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </div>
                <p class="mt-0.5 text-[11px] text-zinc-500">
                  {item.metal} · {item.specLabel}
                </p>
                <p class="mt-0.5 font-mono text-[10px] text-zinc-400">
                  SKU {item.sku} · {item.inStock ? 'Ships in 1 day' : `Ships in ${item.leadTimeDays} days`}
                </p>
              </div>

              <div class="mt-2 flex items-center justify-between">
                <div class="inline-flex items-center rounded-md border border-zinc-200 bg-white">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onclick={() => updateCartQty(item.sku, item.quantity - 1)}
                    class="px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950"
                  >
                    −
                  </button>
                  <span class="min-w-6 text-center font-mono text-xs text-zinc-950">{item.quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onclick={() => updateCartQty(item.sku, item.quantity + 1)}
                    class="px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onclick={() => removeCartItem(item.sku)}
                  class="text-[11px] font-medium text-zinc-400 hover:text-red-600"
                >
                  Remove
                </button>
              </div>
            </div>
          </li>
        {/each}
      </ul>

      <div class="border-t border-zinc-200 bg-zinc-50 p-5">
        <div class="flex items-center justify-between text-sm">
          <span class="font-medium text-zinc-600">Estimated Subtotal</span>
          <span class="font-mono text-base font-semibold text-zinc-950">{formatPrice($cartSubtotal)}</span>
        </div>
        <p class="mt-0.5 text-[11px] text-zinc-500">Insured transit &amp; signature presentation box included.</p>

        <button
          type="button"
          onclick={handleDemoCheckout}
          class="mt-4 flex w-full items-center justify-center rounded-md bg-zinc-950 px-4 py-3 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-zinc-800"
        >
          Complete Demo Checkout · {formatPrice($cartSubtotal)}
        </button>
      </div>
    {/if}
  </div>
</ZagDialog>
