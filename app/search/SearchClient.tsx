"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { categories, type Product } from "@/lib/products";
import ProductCard from "@/app/components/ProductCard";

export default function SearchClient({ products }: { products: Product[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [maxPrice, setMaxPrice] = useState<string>("all");

  const hits = useMemo(() => {
    const query = q.trim().toLowerCase();
    return products.filter((p) => {
      if (cat !== "all" && p.category !== cat) return false;
      if (maxPrice !== "all" && p.price > Number(maxPrice)) return false;
      if (!query) return true;
      return `${p.name} ${p.category} ${p.material} ${p.finish} ${p.occasion}`
        .toLowerCase()
        .includes(query);
    });
  }, [products, q, cat, maxPrice]);

  return (
    <main className="catalog">
      <Link href="/" className="back">
        ← Back
      </Link>
      <p className="eyebrow">FIND YOUR FAVOURITE</p>
      <h1>Search jewellery</h1>

      <div className="filterBar">
        <div>
          <label htmlFor="s-query">Keyword</label>
          <input
            id="s-query"
            className="searchInput"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Try “bridal”, “jhumka”, “kundan”, “gold”…"
          />
        </div>
        <div>
          <label htmlFor="s-cat">Category</label>
          <select
            id="s-cat"
            value={cat}
            onChange={(e) => setCat(e.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="s-price">Max price</label>
          <select
            id="s-price"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          >
            <option value="all">Any price</option>
            <option value="1500">Up to ₹1,500</option>
            <option value="3000">Up to ₹3,000</option>
            <option value="6000">Up to ₹6,000</option>
            <option value="10000">Up to ₹10,000</option>
          </select>
        </div>
      </div>

      <p className="muted" style={{ marginTop: 16 }}>
        {hits.length} matching {hits.length === 1 ? "piece" : "pieces"}
      </p>

      <div className="products" style={{ marginTop: 22 }}>
        {hits.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </main>
  );
}
