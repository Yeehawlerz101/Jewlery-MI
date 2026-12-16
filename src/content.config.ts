import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';
import fs from 'node:fs';
import path from 'node:path';

const VariantZod = z.object({
  id: z.string(),
  sku: z.string(),
  title: z.string(),
  price: z.number().positive(),
  status: z.string(),
  inStock: z.boolean(),
  onHand: z.number().int().nonnegative(),
  leadTimeDays: z.number().int().nonnegative(),
  metal: z.string(),
  metalCode: z.string(),
  metalFamily: z.string(),
  metalColorHex: z.string(),
  gramWeight: z.number().nonnegative(),
  unitOfSale: z.string(),
  ringSizable: z.boolean(),
  ringSize: z.string(),
  stoneSize: z.string(),
  stoneShape: z.string(),
  caratWeight: z.string(),
  diamondClarity: z.string(),
  diamondColor: z.string(),
  length: z.string(),
  width: z.string(),
  claspOrClosure: z.string(),
  finish: z.string(),
  specLabel: z.string(),
  images: z.array(z.string()).min(1),
  video: z.string().nullable(),
  specs: z.record(z.string(), z.string()),
});

const ProductFamilyZod = z.object({
  slug: z.string(),
  series: z.string(),
  title: z.string(),
  groupDescription: z.string(),
  productType: z.string(),
  line: z.string(),
  subCategory: z.string(),
  styleTag: z.string(),
  primaryStone: z.string(),
  stoneOrigin: z.enum(['Natural', 'Lab-Grown', 'Cultured', 'Metal Only', 'Other']),
  stoneGroup: z.string(),
  stoneShapes: z.array(z.string()),
  clarityGrades: z.array(z.string()),
  colorGrades: z.array(z.string()),
  minCarat: z.number().nonnegative().nullable(),
  maxCarat: z.number().nonnegative().nullable(),
  minPrice: z.number().positive(),
  maxPrice: z.number().positive(),
  inStockCount: z.number().int().nonnegative(),
  readyToShip: z.boolean(),
  ringSizable: z.boolean(),
  hasVideo: z.boolean(),
  minLeadTimeDays: z.number().int().nonnegative(),
  metals: z.array(z.string()),
  metalSwatches: z.array(
    z.object({
      metal: z.string(),
      metalFamily: z.string(),
      hex: z.string(),
      price: z.number().positive(),
      image: z.string(),
      sku: z.string(),
      inStock: z.boolean(),
    })
  ),
  defaultSku: z.string(),
  primaryImage: z.string(),
  secondaryImage: z.string(),
  variantCount: z.number().int().positive(),
  variants: z.array(VariantZod).min(1),
});

const products = defineCollection({
  loader: async () => {
    const filePath = path.resolve('src/data/products.json');
    const raw = fs.readFileSync(filePath, 'utf8');
    const items = JSON.parse(raw) as Array<{ slug: string } & Record<string, unknown>>;
    return items.map((item) => ({
      id: item.slug,
      ...item,
    }));
  },
  schema: ProductFamilyZod,
});

const curatedCollections = defineCollection({
  loader: file('src/data/collections.json'),
  schema: z.object({
    id: z.string(),
    slug: z.string(),
    title: z.string(),
    eyebrow: z.string(),
    description: z.string(),
    filterQuery: z.string(),
  }),
});

export const collections = {
  products,
  collections: curatedCollections,
};
