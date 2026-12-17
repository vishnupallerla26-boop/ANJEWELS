import { getCatalogProducts } from "@/lib/catalog";
import AdminClient from "./AdminClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const initialProducts = await getCatalogProducts();
  return <AdminClient initialProducts={initialProducts} />;
}
