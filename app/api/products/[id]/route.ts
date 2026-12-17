import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/adminAuth";
import {
  deleteCatalogProduct,
  updateCatalogProduct,
  type UpdateProductInput,
} from "@/lib/catalog";
import { DatabaseUnavailableError } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const patch: UpdateProductInput = {};

  if (body.name !== undefined) {
    if (typeof body.name !== "string" || !body.name.trim()) {
      return NextResponse.json(
        { error: "Jewel name cannot be empty." },
        { status: 400 }
      );
    }
    patch.name = body.name;
  }

  if (body.category !== undefined) {
    if (typeof body.category !== "string" || !body.category.trim()) {
      return NextResponse.json(
        { error: "Category cannot be empty." },
        { status: 400 }
      );
    }
    patch.category = body.category;
  }

  if (body.price !== undefined) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0) {
      return NextResponse.json(
        { error: "Cost / price must be a valid non-negative number." },
        { status: 400 }
      );
    }
    patch.price = price;
  }

  if (body.compareAt !== undefined) {
    if (body.compareAt === "" || body.compareAt === null) {
      patch.compareAt = 0;
    } else {
      const compareAt = Number(body.compareAt);
      if (!Number.isFinite(compareAt) || compareAt < 0) {
        return NextResponse.json(
          { error: "Compare-at price must be a valid non-negative number." },
          { status: 400 }
        );
      }
      patch.compareAt = compareAt;
    }
  }

  if (body.stock !== undefined) {
    const stock = Number(body.stock);
    if (!Number.isFinite(stock) || stock < 0) {
      return NextResponse.json(
        { error: "Stock must be a valid non-negative number." },
        { status: 400 }
      );
    }
    patch.stock = stock;
  }

  if (typeof body.image === "string") patch.image = body.image;
  if (Array.isArray(body.images)) {
    patch.images = body.images.filter((x): x is string => typeof x === "string");
  }
  if (typeof body.description === "string") patch.description = body.description;
  if (typeof body.material === "string") patch.material = body.material;
  if (typeof body.finish === "string") patch.finish = body.finish;
  if (typeof body.occasion === "string") patch.occasion = body.occasion;
  if (typeof body.tag === "string") patch.tag = body.tag;
  if (typeof body.featured === "boolean") patch.featured = body.featured;

  try {
    const updated = await updateCatalogProduct(id, patch);
    if (!updated) {
      return NextResponse.json({ error: "Jewel not found." }, { status: 404 });
    }

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/search");
    revalidatePath("/category/[slug]", "page");
    revalidatePath("/product/[id]", "page");

    return NextResponse.json({ product: updated });
  } catch (err) {
    if (err instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unable to update jewel." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  try {
    const deleted = await deleteCatalogProduct(id);
    if (!deleted) {
      return NextResponse.json({ error: "Jewel not found." }, { status: 404 });
    }

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/search");
    revalidatePath("/category/[slug]", "page");
    revalidatePath("/product/[id]", "page");

    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unable to delete jewel." },
      { status: 500 }
    );
  }
}
