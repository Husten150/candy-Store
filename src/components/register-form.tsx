"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useFirebase } from "@/components/firebase-provider";

export function RegisterForm() {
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
      setError(e instanceof Error ? e.message : "Account creation failed.");
      setBusy(false);
    }
  }

  return (
    <div className="form">
      <p className="muted">
        Create your Candy Store account in one click with Google.
      </p>
      {error && <p className="notice">{error}</p>}
      <button type="button" className="btn" disabled={busy} onClick={handleGoogle}>
        {busy ? "Creating account..." : "Sign up with Google"}
      </button>
    </div>
  );
}
