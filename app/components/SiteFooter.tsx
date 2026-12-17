"use client";

import Link from "next/link";
import { Instagram, MessageCircle } from "lucide-react";
import { useStore } from "./StoreContext";

const WHATSAPP_RAW =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919876543210";
const WHATSAPP_NUM = WHATSAPP_RAW.replace(/\D/g, "") || "919876543210";

export default function SiteFooter() {
  const { isLoggedIn } = useStore();
  const waHref = `https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(
    "Hello ANJEWELS, I would like assistance with your jewellery collection."
  )}`;

  return (
    <>
      <footer>
        <div className="footerTop">
          <div>
            <Link href="/" className="brand">
              <span className="brandMark">AN</span>
              <span>
                <b>ANJEWELS</b>
              </span>
            </Link>
            <p>
              Imitation, one-gram gold & bridal jewellery
              <br />
              for every chapter of your story.
            </p>
          </div>
          <div>
            <b>EXPLORE</b>
            <Link href="/category/all">Shop all</Link>
            <Link href="/category/bridal-jewellery">Bridal edit</Link>
            <Link href="/category/one-gram-gold-jewellery">One-gram gold</Link>
            <Link href="/category/imitation-jewellery">Imitation jewellery</Link>
            <Link href="/category/temple-jewellery">Temple jewellery</Link>
            {isLoggedIn && <Link href="/orders">Track order</Link>}
          </div>
          <div>
            <b>HELP & POLICIES</b>
            <Link href="/about">About us</Link>
            <Link href="/contact">Contact us</Link>
            <Link href="/faq">FAQs</Link>
            <Link href="/shipping">Shipping policy</Link>
            <Link href="/returns">Returns & exchanges</Link>
            <Link href="/privacy">Privacy policy</Link>
            <Link href="/terms">Terms & conditions</Link>
          </div>
          <div>
            <b>CONNECT</b>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
            >
              Instagram <Instagram size={14} />
            </a>
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noreferrer"
            >
              Facebook
            </a>
            <a href={waHref} target="_blank" rel="noreferrer">
              WhatsApp chat
            </a>
            <Link href="/admin">Admin dashboard</Link>
          </div>
        </div>
        <div className="footerBottom">
          © 2026 ANJEWELS. All rights reserved.{" "}
          <span>Made with care in India ✳</span>
        </div>
      </footer>

      <a
        href={waHref}
        target="_blank"
        rel="noreferrer"
        className="whatsappFloat"
        aria-label="Chat on WhatsApp"
      >
        <MessageCircle size={20} />
        <span>WhatsApp</span>
      </a>
    </>
  );
}
