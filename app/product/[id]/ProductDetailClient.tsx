"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, ShoppingBag } from "lucide-react";
import type { Product } from "@/lib/products";
import { useStore } from "@/app/components/StoreContext";
import ProductCard from "@/app/components/ProductCard";
import { supabase } from "@/lib/supabase";

export default function ProductDetailClient({
  product,
  related,
}: {
  product: Product;
  related: Product[];
}) {
  const router = useRouter();
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const gallery =
    product.images && product.images.length > 0
      ? product.images
      : [product.image];

  const [activeImage, setActiveImage] = useState(gallery[0]);
  const [qty, setQty] = useState(1);

  const wished = isWishlisted(product.id);
  const discountPct =
    product.compareAt && product.compareAt > product.price
      ? Math.round(
          ((product.compareAt - product.price) / product.compareAt) * 100
        )
      : 0;

  async function handleBuyNow() {
    if (product.stock <= 0) return;
    addToCart(product, qty);
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      router.push("/checkout");
    } else {
      router.push("/login?next=%2Fcheckout");
    }
  }

  return (
    <main className="detail">
      <Link href="/category/all" className="back">
        ← Back to ANJEWELS
      </Link>

      <div className="detailGrid">
        <div>
          <div className="detailPhoto">
            <Image
              src={activeImage}
              alt={product.name}
              fill
              sizes="(max-width:700px) 100vw, 50vw"
            />
          </div>
          {gallery.length > 1 && (
            <div className="detailThumbs">
              {gallery.map((img, i) => (
                <button
                  type="button"
                  key={`${img}-${i}`}
                  className={`detailThumbBtn ${
                    activeImage === img ? "active" : ""
                  }`}
                  onClick={() => setActiveImage(img)}
                  aria-label={`View photo ${i + 1}`}
                >
                  <img src={img} alt={`${product.name} view ${i + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <small className="eyebrow">{product.category}</small>
          <h1>{product.name}</h1>
          <div className="detailPrice">
            ₹{product.price.toLocaleString("en-IN")}{" "}
            {product.compareAt && product.compareAt > product.price && (
              <>
                <del>₹{product.compareAt.toLocaleString("en-IN")}</del>
                <span className="saveTag">Save {discountPct}%</span>
              </>
            )}
          </div>

          <p>{product.description}</p>

          <p className="stock">
            {product.stock > 0
              ? `In stock · ${product.stock} available`
              : "Currently unavailable"}
          </p>

          <div className="specs">
            <div>
              Material <b>{product.material}</b>
            </div>
            <div>
              Finish <b>{product.finish}</b>
            </div>
            <div>
              Occasion <b>{product.occasion}</b>
            </div>
          </div>

          <div className="qtyRow">
            <span>Quantity</span>
            <div className="qtyControl">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span>{qty}</span>
              <button
                type="button"
                onClick={() =>
                  setQty((q) => Math.min(Math.max(1, product.stock), q + 1))
                }
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </div>

          <div className="detailActions">
            <button
              type="button"
              className="button dark"
              disabled={product.stock <= 0}
              onClick={() => addToCart(product, qty)}
            >
              <ShoppingBag size={15} />
              {product.stock > 0 ? "Add to cart" : "Out of stock"}
            </button>
            <button
              type="button"
              className="button outline"
              disabled={product.stock <= 0}
              onClick={handleBuyNow}
            >
              Buy now
            </button>
            <button
              type="button"
              className="button outline"
              onClick={() => toggleWishlist(product)}
              aria-label={wished ? "Saved in wishlist" : "Save to wishlist"}
            >
              <Heart size={15} fill={wished ? "currentColor" : "none"} />
              {wished ? "Wishlisted" : "Wishlist"}
            </button>
          </div>

          <p className="muted" style={{ marginTop: 14 }}>
            Secure online payment (UPI, Cards & Net Banking) · Cash on delivery
            unavailable
          </p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="relatedSection">
          <p className="eyebrow">YOU MAY ALSO LOVE</p>
          <h2>
            Related <i>pieces</i>
          </h2>
          <div className="products" style={{ marginTop: 22 }}>
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
