"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import type { Product } from "@/lib/products";
import { useStore } from "./StoreContext";

function money(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

export default function ProductCard({ product }: { product: Product }) {
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const wished = isWishlisted(product.id);
  const discountPct =
    product.compareAt && product.compareAt > product.price
      ? Math.round(((product.compareAt - product.price) / product.compareAt) * 100)
      : 0;

  return (
    <article className="product">
      <div className="productImage">
        <Link href={`/product/${product.id}`} className="productImageLink">
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width:700px) 50vw, 25vw"
          />
        </Link>
        {product.tag && <span className="tag">{product.tag}</span>}
        {discountPct > 0 && (
          <span className="discountPill">{discountPct}% OFF</span>
        )}
        <button
          type="button"
          className={`wish ${wished ? "wished" : ""}`}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          onClick={() => toggleWishlist(product)}
        >
          <Heart size={16} fill={wished ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="productInfo">
        <small>{product.category}</small>
        <Link href={`/product/${product.id}`}>
          <b>{product.name}</b>
        </Link>
        <div className="priceRow">
          <div className="price">
            {money(product.price)}{" "}
            {product.compareAt && product.compareAt > product.price && (
              <del>{money(product.compareAt)}</del>
            )}
          </div>
          <button
            type="button"
            className="quickBagBtn"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product, 1)}
          >
            <ShoppingBag size={13} />
            {product.stock > 0 ? "Add" : "Sold out"}
          </button>
        </div>
      </div>
    </article>
  );
}
