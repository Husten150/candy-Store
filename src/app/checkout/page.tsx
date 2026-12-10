"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFirebase } from "@/components/firebase-provider";
import {
  listAddresses,
  listCartItems,
  type AddressRecord,
  type CartItemRecord,
} from "@/lib/candy-db";
import { formatNaira } from "@/lib/utils";
import { CheckoutForm } from "@/components/checkout-form";

export default function CheckoutPage() {
  const { user, authReady } = useFirebase();
  const router = useRouter();
  const [items, setItems] = useState<CartItemRecord[]>([]);
  const [addresses, setAddresses] = useState<AddressRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    Promise.all([listCartItems(user.uid), listAddresses(user.uid)])
      .then(([cartList, addrList]) => {
        setItems(cartList);
        setAddresses(addrList);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [authReady, user, router]);

  if (!authReady || !user || loading) {
    return (
      <main className="container page">
        <div className="notice">Preparing checkout...</div>
      </main>
    );
  }

  const total = items.reduce((sum, item) => sum + item.priceKobo * item.quantity, 0);

  return (
    <main className="container page">
      <span className="eyebrow">ALMOST YOURS</span>
      <h1 style={{ fontSize: 34 }}>Checkout</h1>
      {!items.length ? (
        <div className="notice">
          Your cart is empty. <Link href="/shop">Browse the store →</Link>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1.1fr .9fr", gap: 22 }}>
          <div className="panel">
            <h2>Delivery address</h2>
            <CheckoutForm
              addresses={addresses}
              cartItems={items}
              onAddressAdded={(addr) => setAddresses((prev) => [addr, ...prev])}
            />
          </div>
          <div className="panel">
            <h2>Order summary</h2>
            {items.map((i) => (
              <div
                key={i.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                  padding: "10px 0",
                  borderBottom: "1px solid var(--line)",
                }}
              >
                <span className="muted">
                  {i.productName} × {i.quantity}
                </span>
                <b>{formatNaira(i.priceKobo * i.quantity)}</b>
              </div>
            ))}
            <h2>Total: {formatNaira(total)}</h2>
            <p className="muted">
              Delivery charges, if applicable, will be confirmed before launch. This demo currently
              uses ₦0 shipping.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
