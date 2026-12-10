"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useFirebase } from "@/components/firebase-provider";
import { VendorApplyForm } from "@/components/vendor-apply-form";

export default function VendorApply() {
  const { user, authReady } = useFirebase();
  const router = useRouter();

  useEffect(() => {
    if (authReady && !user) {
      router.replace("/login");
    }
  }, [authReady, user, router]);

  if (!authReady || !user) {
    return (
      <main className="container page">
        <div className="notice">Checking your account...</div>
      </main>
    );
  }

  return (
    <main className="container page">
      <div className="panel" style={{ maxWidth: 600, margin: "auto" }}>
        <span className="eyebrow">GROW WITH CANDY</span>
        <h1 style={{ fontSize: 32 }}>Open your store</h1>
        <p className="muted">
          Submit your store details. An administrator must approve your application before you can
          publish products.
        </p>
        <VendorApplyForm />
      </div>
    </main>
  );
}
