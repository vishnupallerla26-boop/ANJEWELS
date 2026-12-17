"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";

const WHATSAPP_NUM =
  (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919876543210").replace(/\D/g, "") ||
  "919876543210";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus("");
    setErr("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Unable to send message.");
        return;
      }
      setStatus("Thank you! Our jewellery concierge will reply shortly.");
      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
    } catch {
      setErr("Network error. Please try WhatsApp or retry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="catalog">
      <Link href="/" className="back">
        ← Home
      </Link>
      <p className="eyebrow">WE’RE HERE TO HELP</p>
      <h1>Contact ANJEWELS</h1>
      <p>
        Have a question about bridal styling, sizing, bulk gifting or an active
        order? Chat instantly on WhatsApp or leave us a message below.
      </p>

      <div className="authActions" style={{ marginBottom: 28 }}>
        <a
          className="button dark"
          href={`https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(
            "Hello ANJEWELS team, I have a question about a jewellery piece."
          )}`}
          target="_blank"
          rel="noreferrer"
        >
          <MessageCircle size={15} /> Chat on WhatsApp
        </a>
        <Link href="/orders" className="button outline">
          Track an order
        </Link>
      </div>

      <form className="authForm" onSubmit={submit} style={{ maxWidth: 520 }}>
        <label htmlFor="ct-name">Your name *</label>
        <input
          id="ct-name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your full name"
        />
        <label htmlFor="ct-email">Email address *</label>
        <input
          id="ct-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
        <label htmlFor="ct-phone">Phone / WhatsApp number</label>
        <input
          id="ct-phone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Optional"
        />
        <label htmlFor="ct-msg">Message *</label>
        <textarea
          id="ct-msg"
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="How can we help?"
          style={{
            padding: 15,
            border: "1px solid var(--line)",
            font: "inherit",
            width: "100%",
          }}
        />
        <button type="submit" className="button dark" disabled={busy}>
          {busy ? "Sending..." : "Send message"}
        </button>
      </form>
      {err && <p className="authError">{err}</p>}
      {status && <p className="authInfo">{status}</p>}
    </main>
  );
}
