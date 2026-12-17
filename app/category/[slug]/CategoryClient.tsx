"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { categories, type Product } from "@/lib/products";
import ProductCard from "@/app/components/ProductCard";

type PriceBand = "all" | "under1500" | "1500to3500" | "3500to6000" | "above6000";
type SortMode = "featured" | "price-asc" | "price-desc" | "name";

export default function CategoryClient({
  products,
  initialSlug,
  pageTitle,
}: {
  products: Product[];
  initialSlug: string;
  pageTitle: string;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>(
    initialSlug === "all" ? "all" : initialSlug
  );
  const [priceBand, setPriceBand] = useState<PriceBand>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortMode>("featured");

  const filtered = useMemo(() => {
    let list = products.filter((p) => {
      if (selectedCategory !== "all") {
        const slug = p.category.toLowerCase().replaceAll(" ", "-");
        if (slug !== selectedCategory) return false;
      }

      if (priceBand === "under1500" && p.price >= 1500) return false;
      if (priceBand === "1500to3500" && (p.price < 1500 || p.price > 3500))
        return false;
      if (priceBand === "3500to6000" && (p.price < 3500 || p.price > 6000))
        return false;
      if (priceBand === "above6000" && p.price <= 6000) return false;

      if (typeFilter !== "all") {
        const hay = `${p.occasion} ${p.finish} ${p.material} ${p.category}`.toLowerCase();
        if (!hay.includes(typeFilter.toLowerCase())) return false;
      }

      return true;
    });

    if (sortBy === "price-asc") {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (sortBy === "name") {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  }, [products, selectedCategory, priceBand, typeFilter, sortBy]);

  return (
    <main className="catalog">
      <Link href="/" className="back">
        ← ANJEWELS
      </Link>
      <p className="eyebrow">THE ANJEWELS COLLECTION</p>
      <h1>{pageTitle}</h1>
      <p className="muted">
        Discover pieces chosen to make every occasion feel special.
      </p>

      <div className="filterBar" aria-label="Product filters">
        <div>
          <label htmlFor="f-cat">Category</label>
          <select
            id="f-cat"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c.toLowerCase().replaceAll(" ", "-")}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="f-price">Price range</label>
          <select
            id="f-price"
            value={priceBand}
            onChange={(e) => setPriceBand(e.target.value as PriceBand)}
          >
            <option value="all">All prices</option>
            <option value="under1500">Under ₹1,500</option>
            <option value="1500to3500">₹1,500 – ₹3,500</option>
            <option value="3500to6000">₹3,500 – ₹6,000</option>
            <option value="above6000">Above ₹6,000</option>
          </select>
        </div>

        <div>
          <label htmlFor="f-type">Jewellery style</label>
          <select
            id="f-type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">All styles & occasions</option>
            <option value="bridal">Bridal & Wedding</option>
            <option value="festive">Festive</option>
            <option value="daily">Daily & Everyday</option>
            <option value="gold">One-Gram & Gold</option>
            <option value="antique">Antique</option>
            <option value="kundan">Kundan</option>
          </select>
        </div>

        <div>
          <label htmlFor="f-sort">Sort by</label>
          <select
            id="f-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortMode)}
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
      </div>

      <p className="muted" style={{ marginTop: 14 }}>
        Showing {filtered.length} {filtered.length === 1 ? "piece" : "pieces"}
      </p>

      <div className="products" style={{ marginTop: 22 }}>
        {filtered.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="emptyState">
          <p>No jewellery matches the selected filters.</p>
          <button
            type="button"
            className="button outline"
            onClick={() => {
              setSelectedCategory("all");
              setPriceBand("all");
              setTypeFilter("all");
            }}
          >
            Reset filters
          </button>
        </div>
      )}
    </main>
  );
}
