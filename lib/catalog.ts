import "server-only";
import { products as seedProducts, type Product } from "./products";
import {
  DatabaseUnavailableError,
  getSupabaseAdmin,
  isSupabaseAdminConfigured,
} from "./supabaseAdmin";

export const DEFAULT_PRODUCT_IMAGE =
  "https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=900&q=85";

let warnedCatalogFallback = false;
function warnCatalogOnce(msg: string) {
  if (!warnedCatalogFallback) {
    warnedCatalogFallback = true;
    console.warn(`[catalog] ${msg}`);
  }
}

type ProductRow = {
  id: string;
  name: string;
  category: string;
  price: number;
  compare_at: number | null;
  image: string;
  images: unknown;
  description: string;
  stock: number;
  material: string;
  finish: string;
  occasion: string;
  featured: boolean;
  tag: string | null;
};

function rowToProduct(row: ProductRow): Product {
  const gallery = Array.isArray(row.images)
    ? row.images.filter((x): x is string => typeof x === "string" && x.length > 0)
    : [];
  const primary = row.image || gallery[0] || DEFAULT_PRODUCT_IMAGE;
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    ...(typeof row.compare_at === "number" && row.compare_at > 0
      ? { compareAt: row.compare_at }
      : {}),
    image: primary,
    images: gallery.length > 0 ? gallery : [primary],
    description: row.description,
    stock: row.stock,
    material: row.material,
    finish: row.finish,
    occasion: row.occasion,
    featured: row.featured,
    ...(row.tag ? { tag: row.tag } : {}),
  };
}

function productToRow(p: Product): Omit<ProductRow, "created_at"> {
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    price: p.price,
    compare_at: p.compareAt ?? null,
    image: p.image,
    images: p.images,
    description: p.description,
    stock: p.stock,
    material: p.material,
    finish: p.finish,
    occasion: p.occasion,
    featured: Boolean(p.featured),
    tag: p.tag ?? null,
  };
}

function normalizeImages(image?: string, images?: string[]): string[] {
  const list = [
    ...(image?.trim() ? [image.trim()] : []),
    ...(images || []).map((x) => x.trim()).filter(Boolean),
  ];
  const unique = Array.from(new Set(list));
  return unique.length > 0 ? unique : [DEFAULT_PRODUCT_IMAGE];
}

export async function getCatalogProducts(): Promise<Product[]> {
  if (!isSupabaseAdminConfigured()) {
    return [...seedProducts];
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("store_products")
      .select(
        "id,name,category,price,compare_at,image,images,description,stock,material,finish,occasion,featured,tag"
      )
      .order("created_at", { ascending: false });

    if (error) {
      warnCatalogOnce(`Supabase read unavailable (${error.message}); using local seed data.`);
      return [...seedProducts];
    }

    if (!data || data.length === 0) {
      const { error: seedErr } = await supabase
        .from("store_products")
        .upsert(seedProducts.map(productToRow), {
          onConflict: "id",
          ignoreDuplicates: true,
        });
      if (seedErr) {
        warnCatalogOnce(`Seed upsert skipped: ${seedErr.message}`);
      }
      return [...seedProducts];
    }

    return (data as ProductRow[]).map(rowToProduct);
  } catch (err) {
    warnCatalogOnce(
      `Supabase read unavailable (${err instanceof Error ? err.message : "error"}); using local seed data.`
    );
    return [...seedProducts];
  }
}

export async function getCatalogProductById(
  id: string
): Promise<Product | undefined> {
  if (!isSupabaseAdminConfigured()) {
    return seedProducts.find((p) => p.id === id);
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("store_products")
      .select(
        "id,name,category,price,compare_at,image,images,description,stock,material,finish,occasion,featured,tag"
      )
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error("[catalog] getCatalogProductById failed:", error.message);
      return seedProducts.find((p) => p.id === id);
    }
    return data ? rowToProduct(data as ProductRow) : undefined;
  } catch {
    return seedProducts.find((p) => p.id === id);
  }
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

export async function createCatalogProduct(
  input: CreateProductInput
): Promise<Product> {
  const supabase = getSupabaseAdmin();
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

  const { data, error } = await supabase
    .from("store_products")
    .insert(productToRow(product))
    .select(
      "id,name,category,price,compare_at,image,images,description,stock,material,finish,occasion,featured,tag"
    )
    .single();

  if (error || !data) {
    throw new DatabaseUnavailableError(
      `Failed to save jewel to database: ${error?.message || "unknown error"}`
    );
  }

  return rowToProduct(data as ProductRow);
}

export type UpdateProductInput = Partial<CreateProductInput>;

export async function updateCatalogProduct(
  id: string,
  patch: UpdateProductInput
): Promise<Product | null> {
  const supabase = getSupabaseAdmin();
  const { data: existingRow, error: fetchErr } = await supabase
    .from("store_products")
    .select(
      "id,name,category,price,compare_at,image,images,description,stock,material,finish,occasion,featured,tag"
    )
    .eq("id", id)
    .maybeSingle();

  if (fetchErr) {
    throw new DatabaseUnavailableError(
      `Database read failed: ${fetchErr.message}`
    );
  }
  if (!existingRow) return null;

  const existing = rowToProduct(existingRow as ProductRow);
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

  const nextTag =
    patch.tag !== undefined
      ? patch.tag.trim().toUpperCase() || null
      : existing.tag || null;

  const nextCompareAt =
    patch.compareAt !== undefined
      ? patch.compareAt && patch.compareAt > 0
        ? Math.round(patch.compareAt)
        : null
      : existing.compareAt ?? null;

  const updatePayload = {
    name: patch.name !== undefined ? patch.name.trim() : existing.name,
    category:
      patch.category !== undefined ? patch.category.trim() : existing.category,
    price:
      patch.price !== undefined ? Math.round(patch.price) : existing.price,
    compare_at: nextCompareAt,
    image: nextPrimary,
    images: nextImages,
    description:
      patch.description !== undefined
        ? patch.description.trim()
        : existing.description,
    stock:
      patch.stock !== undefined
        ? Math.max(0, Math.round(patch.stock))
        : existing.stock,
    material:
      patch.material !== undefined ? patch.material.trim() : existing.material,
    finish: patch.finish !== undefined ? patch.finish.trim() : existing.finish,
    occasion:
      patch.occasion !== undefined ? patch.occasion.trim() : existing.occasion,
    featured:
      patch.featured !== undefined ? patch.featured : Boolean(existing.featured),
    tag: nextTag,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("store_products")
    .update(updatePayload)
    .eq("id", id)
    .select(
      "id,name,category,price,compare_at,image,images,description,stock,material,finish,occasion,featured,tag"
    )
    .single();

  if (error || !data) {
    throw new DatabaseUnavailableError(
      `Failed to update jewel: ${error?.message || "unknown error"}`
    );
  }

  return rowToProduct(data as ProductRow);
}

export async function deleteCatalogProduct(id: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("store_products")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) {
    throw new DatabaseUnavailableError(
      `Failed to delete jewel: ${error.message}`
    );
  }
  return Boolean(data && data.length > 0);
}

export async function deductCatalogStock(
  lineItems: { productId: string; quantity: number }[]
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.rpc("deduct_store_stock", {
    p_items: lineItems,
  });

  if (error) {
    const msg = error.message || "";
    if (
      msg.includes("available") ||
      msg.includes("Invalid order item")
    ) {
      return { ok: false, error: msg };
    }
    throw new DatabaseUnavailableError(
      `Failed to reserve stock in database: ${msg}`
    );
  }
  return { ok: true };
}
