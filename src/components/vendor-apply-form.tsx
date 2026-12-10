"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFirebase } from "@/components/firebase-provider";
import { applyForVendor } from "@/lib/candy-db";

export function VendorApplyForm() {
  const { user, vendor, refreshProfile } = useFirebase();
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    setBusy(true);
    setMessage("");
    const f = new FormData(e.currentTarget);
    const storeName = String(f.get("storeName") ?? "");
    const description = String(f.get("description") ?? "");
    try {
      await applyForVendor(user.uid, storeName, description);
      await refreshProfile();
      setMessage("Application submitted. Await admin approval.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not submit application.");
    } finally {
      setBusy(false);
    }
  }

  if (vendor) {
    return (
      <div className="notice">
        Store <b>{vendor.storeName}</b> is already registered (status: <b>{vendor.status}</b>).
      </div>
    );
  }

  return (
    <form className="form" onSubmit={submit}>
      <label>
        Store name
        <input name="storeName" required minLength={3} maxLength={60} />
      </label>
      <label>
        About your store
        <textarea name="description" rows={4} maxLength={1000} />
      </label>
      <button className="btn" disabled={busy}>
        {busy ? "Submitting..." : "Submit application"}
      </button>
      {message && <p className="notice">{message}</p>}
    </form>
  );
}
