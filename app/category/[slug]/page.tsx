import { getCatalogProducts } from "@/lib/catalog";
import CategoryClient from "./CategoryClient";

export const dynamic = "force-dynamic";

export default async function Category({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const products = await getCatalogProducts();
  const title =
    slug === "all"
      ? "All Jewellery"
      : slug
          .split("-")
          .map((x) => (x[0] ? x[0].toUpperCase() + x.slice(1) : ""))
          .join(" ");

  return (
    <CategoryClient products={products} initialSlug={slug} pageTitle={title} />
  );
}
