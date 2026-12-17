import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/adminAuth";
import { createCatalogProduct, getCatalogProducts } from "@/lib/catalog";
import { DatabaseUnavailableError } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export async function GET() {
  const products = await getCatalogProducts();
  return NextResponse.json({ products });
}

export async function POST(req: Request) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const category =
    typeof body.category === "string" ? body.category.trim() : "";
  const price = Number(body.price);
  const compareAt =
    body.compareAt !== undefined && body.compareAt !== "" && body.compareAt !== null
      ? Number(body.compareAt)
      : undefined;
  const stock =
    body.stock !== undefined && body.stock !== "" && body.stock !== null
      ? Number(body.stock)
      : 10;

  if (!name) {
    return NextResponse.json(
      { error: "Jewel name is required." },
      { status: 400 }
    );
  }
  if (!category) {
    return NextResponse.json(
      { error: "Category is required." },
      { status: 400 }
    );
  }
  if (!Number.isFinite(price) || price < 0) {
    return NextResponse.json(
      { error: "Cost / price must be a valid non-negative number." },
      { status: 400 }
    );
  }
  if (
    compareAt !== undefined &&
    (!Number.isFinite(compareAt) || compareAt < 0)
  ) {
    return NextResponse.json(
      { error: "Compare-at price must be a valid non-negative number." },
      { status: 400 }
    );
  }
  if (!Number.isFinite(stock) || stock < 0) {
    return NextResponse.json(
      { error: "Stock must be a valid non-negative number." },
      { status: 400 }
    );
  }

  try {
    const product = await createCatalogProduct({
      name,
      category,
      price,
      compareAt,
      stock,
      image: typeof body.image === "string" ? body.image : undefined,
      images: Array.isArray(body.images)
        ? body.images.filter((x): x is string => typeof x === "string")
        : undefined,
      description:
        typeof body.description === "string" ? body.description : undefined,
      material: typeof body.material === "string" ? body.material : undefined,
      finish: typeof body.finish === "string" ? body.finish : undefined,
      occasion: typeof body.occasion === "string" ? body.occasion : undefined,
      tag: typeof body.tag === "string" ? body.tag : undefined,
      featured: typeof body.featured === "boolean" ? body.featured : true,
    });

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/search");
    revalidatePath("/category/[slug]", "page");
    revalidatePath("/product/[id]", "page");

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    if (err instanceof DatabaseUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unable to create jewel." },
      { status: 500 }
    );
  }
}
