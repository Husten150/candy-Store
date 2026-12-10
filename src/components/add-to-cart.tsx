"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFirebase } from "@/components/firebase-provider";
import { addToCart, type ProductRecord } from "@/lib/candy-db";

export function AddToCart({
  product,
  disabled,
}: {
  product: ProductRecord;
  disabled?: boolean;
}) {
  const { user } = useFirebase();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function add() {
    if (!user) {
      router.push("/login");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await addToCart(user.uid, product, 1);
      setMessage("Added to your cart.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not add item.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" className="btn" disabled={disabled || busy} onClick={add}>
        {busy ? "Adding..." : "Add to cart"}
      </button>
      {message && <p className="muted">{message}</p>}
    </div>
  );
}
