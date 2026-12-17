"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function NavAuth() {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setLoggedIn(Boolean(data.session));
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setLoggedIn(Boolean(session));
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogout() {
    setBusy(true);
    try {
      await supabase.auth.signOut();
      setLoggedIn(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  if (loggedIn) {
    return (
      <div className="navAuth">
        <button
          type="button"
          className="navAuthBtn"
          onClick={handleLogout}
          disabled={busy}
        >
          {busy ? "Logging out..." : "Logout"}
        </button>
      </div>
    );
  }

  return (
    <div className="navAuth">
      <Link href="/login" className="navAuthLink">
        Login
      </Link>
      <Link href="/login?mode=signup" className="navAuthBtn">
        Sign up
      </Link>
    </div>
  );
}
