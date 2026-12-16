import { persistentAtom } from '@nanostores/persistent';
import { atom, computed } from 'nanostores';

export const $wishlistSlugs = persistentAtom<string[]>('aria-volo:wishlist', [], {
  encode: JSON.stringify,
  decode: (str) => {
    try {
      const parsed = JSON.parse(str);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  },
});

export const $wishlistCount = computed($wishlistSlugs, (list) => list.length);
export const $wishlistDrawerOpen = atom(false);

export function toggleWishlist(slug: string): void {
  const current = $wishlistSlugs.get();
  if (current.includes(slug)) {
    $wishlistSlugs.set(current.filter((s) => s !== slug));
  } else {
    $wishlistSlugs.set([slug, ...current]);
  }
}

export function isWishlisted(slug: string): boolean {
  return $wishlistSlugs.get().includes(slug);
}

export function openWishlistDrawer(): void {
  $wishlistDrawerOpen.set(true);
}

export function closeWishlistDrawer(): void {
  $wishlistDrawerOpen.set(false);
}
