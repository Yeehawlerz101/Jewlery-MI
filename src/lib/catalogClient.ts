import type { CatalogIndexFile } from './schemas';
import { withBase } from './url';

let cachedPromise: Promise<CatalogIndexFile> | null = null;

export function fetchCatalogIndex(): Promise<CatalogIndexFile> {
  if (!cachedPromise) {
    cachedPromise = fetch(withBase('/data/catalog-index.json'))
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load catalog index (${res.status})`);
        return res.json() as Promise<CatalogIndexFile>;
      })
      .catch((err) => {
        cachedPromise = null;
        throw err;
      });
  }
  return cachedPromise;
}
