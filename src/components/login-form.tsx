"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useFirebase } from "@/components/firebase-provider";

export function LoginForm() {
  const { user, authReady, signInWithGoogle } = useFirebase();
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (authReady && user) {
      router.replace("/account");
    }
  }, [authReady, user, router]);

  async function handleGoogle() {
    setBusy(true);
    setError("");
    try {
      await signInWithGoogle();
      router.push("/account");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sign in with Google.");
      setBusy(false);
    }
  }

  return (
    <div className="form">
      <p className="muted">
        Sign in securely with your Google account to shop, track orders, and manage your store.
      </p>
      {error && <p className="notice">{error}</p>}
      <button type="button" className="btn" disabled={busy} onClick={handleGoogle}>
        {busy ? "Signing in..." : "Continue with Google"}
      </button>
    </div>
  );
}
