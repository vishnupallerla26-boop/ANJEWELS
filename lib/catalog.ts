import fs from "node:fs/promises";
import path from "node:path";
import { products as seedProducts, type Product } from "./products";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "products.json");

export const DEFAULT_PRODUCT_IMAGE =
  "https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=900&q=85";

let writeQueue: Promise<unknown> = Promise.resolve();

function runSerialized<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function ensureDataFile(): Promise<Product[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Initialize catalog storage from seed data on first read
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(seedProducts, null, 2), "utf8");
  return [...seedProducts];
}

async function saveAll(items: Product[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempFile = `${DATA_FILE}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(items, null, 2), "utf8");
  await fs.rename(tempFile, DATA_FILE);
}

export async function getCatalogProducts(): Promise<Product[]> {
  return ensureDataFile();
}

export async function getCatalogProductById(
  id: string
): Promise<Product | undefined> {
  const all = await getCatalogProducts();
  return all.find((p) => p.id === id);
}

export type CreateProductInput = {
  name: string;
  category: string;
  price: number;
  compareAt?: number;
  image?: string;
  images?: string[];
  description?: string;
  stock?: number;
  material?: string;
  finish?: string;
  occasion?: string;
  featured?: boolean;
  tag?: string;
};

function normalizeImages(image?: string, images?: string[]): string[] {
  const list = [
    ...(image?.trim() ? [image.trim()] : []),
    ...(images || []).map((x) => x.trim()).filter(Boolean),
  ];
  const unique = Array.from(new Set(list));
  return unique.length > 0 ? unique : [DEFAULT_PRODUCT_IMAGE];
}

export async function createCatalogProduct(
  input: CreateProductInput
): Promise<Product> {
  return runSerialized(async () => {
    const all = await ensureDataFile();
    const slugBase = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 32);
    const id = `${slugBase || "jewel"}-${Date.now().toString(36)}`;
    const gallery = normalizeImages(input.image, input.images);

    const product: Product = {
      id,
      name: input.name.trim(),
      category: input.category.trim(),
      price: Math.round(input.price),
      ...(typeof input.compareAt === "number" && input.compareAt > 0
        ? { compareAt: Math.round(input.compareAt) }
        : {}),
      image: gallery[0],
      images: gallery,
      description:
        input.description?.trim() ||
        "Handpicked ANJEWELS piece crafted for timeless celebrations.",
      stock:
        typeof input.stock === "number" && input.stock >= 0
          ? Math.round(input.stock)
          : 10,
      material: input.material?.trim() || "Premium alloy",
      finish: input.finish?.trim() || "Gold tone",
      occasion: input.occasion?.trim() || "Festive & celebration",
      featured: input.featured ?? true,
      ...(input.tag?.trim() ? { tag: input.tag.trim().toUpperCase() } : {}),
    };

    const next = [product, ...all];
    await saveAll(next);
    return product;
  });
}

export type UpdateProductInput = Partial<CreateProductInput>;

export async function updateCatalogProduct(
  id: string,
  patch: UpdateProductInput
): Promise<Product | null> {
  return runSerialized(async () => {
    const all = await ensureDataFile();
    const index = all.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const existing = all[index];
    let nextImages = existing.images;
    let nextPrimary = existing.image;

    if (patch.images !== undefined || patch.image !== undefined) {
      const gallery = normalizeImages(
        patch.image !== undefined ? patch.image : existing.image,
        patch.images !== undefined
          ? patch.images
          : existing.images.filter((img) => img !== existing.image)
      );
      nextImages = gallery;
      nextPrimary = gallery[0];
    }

    const updated: Product = {
      ...existing,
      ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
      ...(patch.category !== undefined
        ? { category: patch.category.trim() }
        : {}),
      ...(patch.price !== undefined ? { price: Math.round(patch.price) } : {}),
      ...(patch.description !== undefined
        ? { description: patch.description.trim() }
        : {}),
      ...(patch.stock !== undefined
        ? { stock: Math.max(0, Math.round(patch.stock)) }
        : {}),
      ...(patch.material !== undefined
        ? { material: patch.material.trim() }
        : {}),
      ...(patch.finish !== undefined ? { finish: patch.finish.trim() } : {}),
      ...(patch.occasion !== undefined
        ? { occasion: patch.occasion.trim() }
        : {}),
      ...(patch.featured !== undefined ? { featured: patch.featured } : {}),
      image: nextPrimary,
      images: nextImages,
    };

    if (patch.compareAt !== undefined) {
      if (patch.compareAt && patch.compareAt > 0) {
        updated.compareAt = Math.round(patch.compareAt);
      } else {
        delete updated.compareAt;
      }
    }

    if (patch.tag !== undefined) {
      const trimmedTag = patch.tag.trim();
      if (trimmedTag) {
        updated.tag = trimmedTag.toUpperCase();
      } else {
        delete updated.tag;
      }
    }

    all[index] = updated;
    await saveAll(all);
    return updated;
  });
}

export async function deleteCatalogProduct(id: string): Promise<boolean> {
  return runSerialized(async () => {
    const all = await ensureDataFile();
    const filtered = all.filter((p) => p.id !== id);
    if (filtered.length === all.length) return false;
    await saveAll(filtered);
    return true;
  });
}

export async function deductCatalogStock(
  lineItems: { productId: string; quantity: number }[]
): Promise<{ ok: true } | { ok: false; error: string }> {
  return runSerialized(async () => {
    const all = await ensureDataFile();
    for (const item of lineItems) {
      const found = all.find((p) => p.id === item.productId);
      if (!found) {
        return { ok: false, error: "One of the items is no longer available." };
      }
      if (found.stock < item.quantity) {
        return {
          ok: false,
          error: `Only ${found.stock} unit(s) available for ${found.name}.`,
        };
      }
    }
    for (const item of lineItems) {
      const found = all.find((p) => p.id === item.productId);
      if (found) {
        found.stock = Math.max(0, found.stock - item.quantity);
      }
    }
    await saveAll(all);
    return { ok: true };
  });
}
