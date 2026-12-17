"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, Menu, Search, ShoppingBag, X } from "lucide-react";
import { categories } from "@/lib/products";
import NavAuth from "./NavAuth";
import { useStore } from "./StoreContext";

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { cartCount, wishlistCount, isLoggedIn } = useStore();

  return (
    <>
      <div className="announcement">
        A LITTLE EXTRA SPARKLE — Use <b>WELCOME10</b> for 10% off · Free Pan-India shipping above ₹1,999
      </div>
      <header className="header">
        <button
          type="button"
          className="iconBtn mobileOnly"
          aria-label="Open menu"
          onClick={() => setMenuOpen(true)}
        >
          <Menu />
        </button>

        <Link href="/" className="brand">
          <span className="brandMark">AN</span>
          <span>
            <b>ANJEWELS</b>
          </span>
        </Link>

        <nav aria-label="Main navigation">
          <Link href="/category/bridal-jewellery">Bridal</Link>
          <Link href="/category/one-gram-gold-jewellery">One-Gram Gold</Link>
          <Link href="/category/temple-jewellery">Temple</Link>
          <Link href="/category/earrings">Earrings</Link>
          <Link href="/category/all">Shop All</Link>
          {isLoggedIn && <Link href="/orders">Track Order</Link>}
        </nav>

        <div className="headActions">
          <Link href="/search" aria-label="Search" className="iconBadgeLink">
            <Search />
          </Link>
          <Link
            href="/wishlist"
            aria-label="Wishlist"
            className="iconBadgeLink"
          >
            <Heart />
            {wishlistCount > 0 && (
              <span className="iconBadge">{wishlistCount}</span>
            )}
          </Link>
          <Link href="/cart" aria-label="Cart" className="iconBadgeLink">
            <ShoppingBag />
            {cartCount > 0 && <span className="iconBadge">{cartCount}</span>}
          </Link>
          <div className="headAuthDesktop">
            <NavAuth />
          </div>
        </div>

        <div className="mobileAuthBar">
          {isLoggedIn ? (
            <Link href="/orders" className="mobileAuthOrderLink">
              Track Order
            </Link>
          ) : (
            <Link href="/category/all" className="mobileAuthOrderLink">
              Shop All
            </Link>
          )}
          <NavAuth />
        </div>
      </header>

      {menuOpen && (
        <div
          className="mobileDrawerBackdrop"
          onClick={() => setMenuOpen(false)}
        >
          <aside
            className="mobileDrawer"
            onClick={(e) => e.stopPropagation()}
            aria-label="Mobile menu"
          >
            <div className="mobileDrawerHead">
              <span className="eyebrow">ANJEWELS</span>
              <button
                type="button"
                className="iconBtn"
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="mobileDrawerLinks">
              <Link href="/" onClick={() => setMenuOpen(false)}>
                Home
              </Link>
              <Link href="/category/all" onClick={() => setMenuOpen(false)}>
                Shop All Jewellery
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat}
                  href={`/category/${cat.toLowerCase().replaceAll(" ", "-")}`}
                  onClick={() => setMenuOpen(false)}
                >
                  {cat}
                </Link>
              ))}
              <hr />
              {isLoggedIn && (
                <Link href="/orders" onClick={() => setMenuOpen(false)}>
                  Track Order
                </Link>
              )}
              <Link href="/wishlist" onClick={() => setMenuOpen(false)}>
                Wishlist ({wishlistCount})
              </Link>
              <Link href="/cart" onClick={() => setMenuOpen(false)}>
                Shopping Bag ({cartCount})
              </Link>
              <Link href="/contact" onClick={() => setMenuOpen(false)}>
                Contact & WhatsApp
              </Link>
              <div
                style={{ paddingTop: 8 }}
                onClick={() => setMenuOpen(false)}
              >
                <NavAuth />
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
