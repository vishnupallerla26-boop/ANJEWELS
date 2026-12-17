"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Mode = "signin" | "signup";

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    const requestedMode = new URLSearchParams(window.location.search).get(
      "mode"
    );
    if (requestedMode === "signup") {
      setMode("signup");
    }

    async function syncSession() {
      const { data } = await supabase.auth.getSession();
      if (!active) return;
      const session = data.session;
      setSignedInEmail(session?.user?.email ?? null);
      if (session?.access_token) {
        try {
          const res = await fetch("/api/admin/me", {
            headers: { Authorization: `Bearer ${session.access_token}` },
          });
          const meData = await res.json().catch(() => ({ isAdmin: false }));
          if (active) setIsAdmin(Boolean(res.ok && meData.isAdmin));
        } catch {
          if (active) setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
      }
    }

    syncSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setSignedInEmail(session?.user?.email ?? null);
      if (session?.access_token) {
        fetch("/api/admin/me", {
          headers: { Authorization: `Bearer ${session.access_token}` },
        })
          .then(async (r) => {
            const meData = await r.json().catch(() => ({ isAdmin: false }));
            if (active) setIsAdmin(Boolean(r.ok && meData.isAdmin));
          })
          .catch(() => {
            if (active) setIsAdmin(false);
          });
      } else {
        setIsAdmin(false);
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  function switchMode(next: Mode) {
    setMode(next);
    setErrorMsg("");
    setInfoMsg("");
  }

  function getNextPath(): string {
    if (typeof window === "undefined") return "/";
    const raw = new URLSearchParams(window.location.search).get("next") || "/";
    return raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setLoading(true);

    try {
      const trimmedEmail = email.trim();
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        setInfoMsg("Signed in successfully.");
        router.push(getNextPath());
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: { role: "customer" },
          },
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        if (data.user) {
          await fetch("/api/auth/register-profile", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(data.session?.access_token
                ? { Authorization: `Bearer ${data.session.access_token}` }
                : {}),
            },
            body: JSON.stringify({
              userId: data.user.id,
              email: trimmedEmail,
            }),
          }).catch(() => undefined);
        }
        if (data.session) {
          setInfoMsg("Account created and signed in.");
          router.push(getNextPath());
          router.refresh();
        } else {
          setInfoMsg(
            "Account created. Please check your email to confirm your account before signing in."
          );
        }
      }
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    setLoading(true);
    setErrorMsg("");
    setInfoMsg("");
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      setSignedInEmail(null);
      setInfoMsg("Signed out.");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  if (signedInEmail) {
    const nextPath = getNextPath();
    return (
      <main className="catalog">
        <Link href="/" className="back">
          ← ANJEWELS
        </Link>
        <p className="eyebrow">ACCOUNT</p>
        <h1>Welcome back</h1>
        <p>
          Signed in as <b>{signedInEmail}</b>.
        </p>
        <div className="authActions">
          {nextPath !== "/" && (
            <Link href={nextPath} className="button dark">
              Continue →
            </Link>
          )}
          <Link
            href="/orders"
            className={nextPath !== "/" ? "button outline" : "button dark"}
          >
            My orders
          </Link>
          {isAdmin && (
            <Link href="/admin" className="button outline">
              Admin dashboard
            </Link>
          )}
          <Link href="/" className="button outline">
            Continue shopping
          </Link>
          <button
            type="button"
            className="button outline"
            onClick={signOut}
            disabled={loading}
          >
            {loading ? "Signing out..." : "Sign out"}
          </button>
        </div>
        {errorMsg && <p className="authError">{errorMsg}</p>}
        {infoMsg && <p className="authInfo">{infoMsg}</p>}
      </main>
    );
  }

  return (
    <main className="catalog">
      <Link href="/" className="back">
        ← ANJEWELS
      </Link>
      <p className="eyebrow">
        {mode === "signin" ? "WELCOME BACK" : "JOIN ANJEWELS"}
      </p>
      <h1>{mode === "signin" ? "Sign in" : "Create account"}</h1>

      <form className="authForm" onSubmit={submit}>
        <label htmlFor="email">Email address</label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />

        <div className="authLabelRow">
          <label htmlFor="password">Password</label>
          <button
            type="button"
            className="authTextBtn"
            onClick={() => setShowPassword((prev) => !prev)}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <input
          id="password"
          type={showPassword ? "text" : "password"}
          required
          minLength={6}
          autoComplete={
            mode === "signin" ? "current-password" : "new-password"
          }
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={
            mode === "signin" ? "Enter your password" : "At least 6 characters"
          }
        />

        <button className="button dark" type="submit" disabled={loading}>
          {loading
            ? mode === "signin"
              ? "Signing in..."
              : "Creating account..."
            : mode === "signin"
            ? "Sign in"
            : "Create account"}
        </button>
      </form>

      {errorMsg && <p className="authError">{errorMsg}</p>}
      {infoMsg && <p className="authInfo">{infoMsg}</p>}

      <p className="authSwitch">
        {mode === "signin" ? (
          <>
            New to ANJEWELS?{" "}
            <button
              type="button"
              className="authTextBtn"
              onClick={() => switchMode("signup")}
            >
              Create an account
            </button>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <button
              type="button"
              className="authTextBtn"
              onClick={() => switchMode("signin")}
            >
              Sign in
            </button>
          </>
        )}
      </p>
    </main>
  );
}
