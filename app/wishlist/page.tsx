"use client";

import Link from "next/link";
import { ShoppingBag, Trash2 } from "lucide-react";
import { useStore } from "@/app/components/StoreContext";

function money(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

export default function WishlistPage() {
  const { wishlist, addToCart, toggleWishlist } = useStore();

  return (
    <main className="catalog">
      <Link href="/category/all" className="back">
        ← Back to shop
      </Link>
      <p className="eyebrow">SAVED WITH LOVE</p>
      <h1>Your wishlist</h1>

      {wishlist.length === 0 ? (
        <div className="emptyState">
          <p>You have not saved any pieces yet. Tap the heart on any jewel to keep it here.</p>
          <Link className="button dark" href="/category/all">
            Explore jewellery →
          </Link>
        </div>
      ) : (
        <div className="products" style={{ marginTop: 28 }}>
          {wishlist.map((p) => (
            <article className="product" key={p.id}>
              <Link href={`/product/${p.id}`} className="productImage">
                <img
                  src={p.image}
                  alt={p.name}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              </Link>
              <div className="productInfo">
                <small>{p.category}</small>
                <Link href={`/product/${p.id}`}>
                  <b>{p.name}</b>
                </Link>
                <div className="price">
                  {money(p.price)}{" "}
                  {p.compareAt && p.compareAt > p.price && (
                    <del>{money(p.compareAt)}</del>
                  )}
                </div>
                <div className="authActions" style={{ marginTop: 12 }}>
                  <button
                    type="button"
                    className="quickBagBtn"
                    onClick={() => addToCart(p, 1)}
                  >
                    <ShoppingBag size={13} /> Move to bag
                  </button>
                  <button
                    type="button"
                    className="authTextBtn adminDangerLink"
                    onClick={() => toggleWishlist(p)}
                  >
                    <Trash2 size={12} style={{ verticalAlign: "middle" }} /> Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
