import { getCatalogProducts } from "@/lib/catalog";
import SearchClient from "./SearchClient";

export const dynamic = "force-dynamic";

export default async function SearchPage() {
  const products = await getCatalogProducts();
  return <SearchClient products={products} />;
}
