"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [isErr, setIsErr] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setIsErr(false);
    setBusy(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsErr(true);
        setMsg(data.error || "Unable to subscribe right now.");
        return;
      }
      setMsg(data.message);
      setEmail("");
    } catch {
      setIsErr(true);
      setMsg("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form onSubmit={submit}>
        <input
          type="email"
          placeholder="Your email address"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button className="button dark" type="submit" disabled={busy}>
          {busy ? "Joining..." : "Subscribe"} <ArrowRight size={16} />
        </button>
      </form>
      {msg && (
        <p className={isErr ? "authError" : "authInfo"} style={{ marginTop: 14 }}>
          {msg}
        </p>
      )}
    </>
  );
}
