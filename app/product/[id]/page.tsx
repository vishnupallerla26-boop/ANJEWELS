import { getCatalogProducts } from "@/lib/catalog";
import ProductDetailClient from "./ProductDetailClient";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const products = await getCatalogProducts();
  const product = products.find((x) => x.id === id) || products[0];
  const related = products
    .filter((p) => p.id !== product.id && p.category === product.category)
    .concat(products.filter((p) => p.id !== product.id && p.category !== product.category))
    .slice(0, 4);

  return <ProductDetailClient product={product} related={related} />;
}
