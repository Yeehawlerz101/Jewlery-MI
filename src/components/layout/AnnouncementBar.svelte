<script lang="ts">
  import { SITE_CONFIG } from '@/config/site';
  import { formatPrice } from '@/lib/pricing';
  import { $cartCount as cartCount, $freeShippingProgress as shipping } from '@/stores/cart';
</script>

<div class="border-b border-zinc-200 bg-zinc-950 px-4 py-2 text-center text-[11px] font-medium tracking-wide text-white">
  {#if $cartCount > 0}
    {#if $shipping.unlocked}
      <span>
        <span class="font-mono text-emerald-400">UNLOCKED</span> · Complimentary insured express shipping on your order
      </span>
    {:else}
      <span>
        Add <span class="font-mono font-semibold text-white">{formatPrice($shipping.remaining)}</span> more for complimentary insured shipping ({SITE_CONFIG.returnDays}-day returns)
      </span>
    {/if}
  {:else}
    <span>
      Complimentary insured shipping over <span class="font-mono">{formatPrice(SITE_CONFIG.freeShippingThreshold)}</span> · Solid 14K/18K Gold &amp; Platinum · {SITE_CONFIG.returnDays}-Day Returns
    </span>
  {/if}
</div>
