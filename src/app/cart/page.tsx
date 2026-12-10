"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFirebase } from "@/components/firebase-provider";
import {
  listCartItems,
  removeFromCart,
  updateCartQuantity,
  type CartItemRecord,
} from "@/lib/candy-db";
import { formatNaira } from "@/lib/utils";

export default function CartPage() {
  const { user, authReady } = useFirebase();
  const router = useRouter();
  const [items, setItems] = useState<CartItemRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCart = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await listCartItems(user.uid);
      setItems(list);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    loadCart();
  }, [authReady, user, router, loadCart]);

  if (!authReady || !user || loading) {
    return (
      <main className="container page">
        <div className="notice">Loading your cart...</div>
      </main>
    );
  }

  const total = items.reduce((s, i) => s + i.priceKobo * i.quantity, 0);

  return (
    <main className="container page">
      <h1 style={{ fontSize: 34 }}>Your shopping cart</h1>
      {items.length ? (
        <div className="panel">
          {items.map((i) => (
            <div
              key={i.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 15,
                padding: "12px 0",
                borderBottom: "1px solid var(--line)",
              }}
            >
              <div style={{ display: "flex", gap: 15, alignItems: "center" }}>
                <img
                  src={i.imageUrl}
                  alt={i.productName}
                  width={90}
                  height={80}
                  style={{ objectFit: "cover", borderRadius: 8 }}
                />
                <div>
                  <b>{i.productName}</b>
                  <p className="muted">Qty: {i.quantity}</p>
                  {formatNaira(i.priceKobo * i.quantity)}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="btn"
                  style={{ background: "#34323b", padding: "6px 12px" }}
                  onClick={async () => {
                    await updateCartQuantity(user.uid, i.productId, i.quantity - 1);
                    await loadCart();
                  }}
                >
                  −
                </button>
                <button
                  type="button"
                  className="btn"
                  style={{ background: "#34323b", padding: "6px 12px" }}
                  onClick={async () => {
                    await updateCartQuantity(user.uid, i.productId, i.quantity + 1);
                    await loadCart();
                  }}
                >
                  +
                </button>
                <button
                  type="button"
                  className="btn"
                  style={{ padding: "6px 12px" }}
                  onClick={async () => {
                    await removeFromCart(user.uid, i.productId);
                    await loadCart();
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          <h2>Subtotal: {formatNaira(total)}</h2>
          <Link className="btn" href="/checkout">
            Continue to checkout →
          </Link>
        </div>
      ) : (
        <div className="notice">
          Your cart is empty. <Link href="/shop">Browse products →</Link>
        </div>
      )}
    </main>
  );
}
