import { atom } from 'nanostores';
import type { CatalogIndexItem } from '@/lib/schemas';

export const $quickViewOpen = atom(false);
export const $quickViewItem = atom<CatalogIndexItem | null>(null);
export const $searchDialogOpen = atom(false);

export function openQuickView(item: CatalogIndexItem): void {
  $quickViewItem.set(item);
  $quickViewOpen.set(true);
}

export function closeQuickView(): void {
  $quickViewOpen.set(false);
}

export function openSearchDialog(): void {
  $searchDialogOpen.set(true);
}

export function closeSearchDialog(): void {
  $searchDialogOpen.set(false);
}
