import { persistentAtom } from '@nanostores/persistent';
import { atom, computed } from 'nanostores';
import { z } from 'zod';
import { SITE_CONFIG, isSnipcartConfigured } from '@/config/site';
import { CartItemSchema, type CartItem } from '@/lib/schemas';

const CartArraySchema = z.array(CartItemSchema);

export const $demoCartItems = persistentAtom<CartItem[]>('aria-volo:demo-cart', [], {
  encode: JSON.stringify,
  decode: (str) => {
    try {
      const parsed = CartArraySchema.safeParse(JSON.parse(str));
      return parsed.success ? parsed.data : [];
    } catch {
      return [];
    }
  },
});

export const $cartDrawerOpen = atom(false);
export const $snipcartReady = atom(false);
export const $snipcartCount = atom(0);
export const $snipcartSubtotal = atom(0);
export const $lastAddedSku = atom<string | null>(null);

export const $cartCount = computed(
  [$demoCartItems, $snipcartReady, $snipcartCount],
  (demoItems, snipReady, snipCount) => {
    if (isSnipcartConfigured() && snipReady) return snipCount;
    return demoItems.reduce((sum, item) => sum + item.quantity, 0);
  }
);

export const $cartSubtotal = computed(
  [$demoCartItems, $snipcartReady, $snipcartSubtotal],
  (demoItems, snipReady, snipSubtotal) => {
    if (isSnipcartConfigured() && snipReady) return snipSubtotal;
    return demoItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }
);

export const $freeShippingProgress = computed($cartSubtotal, (subtotal) => {
  const threshold = SITE_CONFIG.freeShippingThreshold;
  const remaining = Math.max(0, threshold - subtotal);
  const pct = Math.min(100, Math.round((subtotal / threshold) * 100));
  return {
    threshold,
    remaining,
    pct,
    unlocked: subtotal >= threshold,
  };
});

export function addToDemoCart(item: Omit<CartItem, 'quantity'>, qty = 1): void {
  const current = $demoCartItems.get();
  const idx = current.findIndex((x) => x.sku === item.sku);
  if (idx >= 0) {
    const updated = [...current];
    updated[idx] = {
      ...updated[idx],
      quantity: Math.min(99, updated[idx].quantity + qty),
    };
    $demoCartItems.set(updated);
  } else {
    const valid = CartItemSchema.safeParse({ ...item, quantity: qty });
    if (valid.success) {
      $demoCartItems.set([valid.data, ...current]);
    }
  }
  $lastAddedSku.set(item.sku);
  $cartDrawerOpen.set(true);
}

export function updateCartQty(sku: string, quantity: number): void {
  if (quantity <= 0) {
    removeCartItem(sku);
    return;
  }
  $demoCartItems.set(
    $demoCartItems.get().map((item) =>
      item.sku === sku ? { ...item, quantity: Math.min(99, quantity) } : item
    )
  );
}

export function removeCartItem(sku: string): void {
  $demoCartItems.set($demoCartItems.get().filter((item) => item.sku !== sku));
}

export function clearDemoCart(): void {
  $demoCartItems.set([]);
}

export function openCart(): void {
  if (isSnipcartConfigured() && typeof window !== 'undefined' && (window as any).Snipcart) {
    (window as any).Snipcart.api.theme.cart.open();
    return;
  }
  $cartDrawerOpen.set(true);
}

export function closeCart(): void {
  $cartDrawerOpen.set(false);
}

/**
 * Called by Add to Bag buttons:
 * - If Snipcart is configured, Snipcart handles `.snipcart-add-item` clicks natively.
 * - If Snipcart is not configured (demo mode), adds to the reactive Nanostores cart & opens drawer.
 */
export function handleAddToCart(item: Omit<CartItem, 'quantity'>, qty = 1): void {
  if (isSnipcartConfigured()) {
    // Snipcart's global click listener handles `.snipcart-add-item` natively
    return;
  }
  addToDemoCart(item, qty);
}

let snipcartBridgeInit = false;

export function initSnipcartBridge(): void {
  if (snipcartBridgeInit || typeof window === 'undefined' || !isSnipcartConfigured()) return;
  snipcartBridgeInit = true;

  const syncFromSnipcart = () => {
    const snipcart = (window as any).Snipcart;
    if (!snipcart?.store) return;
    $snipcartReady.set(true);
    const update = () => {
      const state = snipcart.store.getState();
      const cart = state?.cart;
      $snipcartCount.set(cart?.items?.count ?? 0);
      $snipcartSubtotal.set(cart?.subtotal ?? 0);
    };
    update();
    snipcart.store.subscribe(update);
  };

  if ((window as any).Snipcart?.store) {
    syncFromSnipcart();
  } else {
    document.addEventListener('snipcart.ready', syncFromSnipcart);
  }
}
