import path from "node:path";
import { NextResponse } from "next/server";

const BUCKET = "product-images";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ name: string }> }
) {
  const { name } = await params;
  const safeName = path.basename(name);
  if (!safeName || safeName !== name || safeName.includes("..")) {
    return NextResponse.json({ error: "Invalid filename." }, { status: 400 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!baseUrl) {
    return NextResponse.json(
      { error: "Storage URL not configured." },
      { status: 503 }
    );
  }

  const publicUrl = `${baseUrl}/storage/v1/object/public/${BUCKET}/${encodeURIComponent(safeName)}`;
  return NextResponse.redirect(publicUrl, 302);
}
