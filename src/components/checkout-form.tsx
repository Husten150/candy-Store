"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFirebase } from "@/components/firebase-provider";
import {
  attachOrderPaymentReference,
  createAddress,
  placeOrder,
  type AddressRecord,
  type CartItemRecord,
} from "@/lib/candy-db";

export function CheckoutForm({
  addresses: initialAddresses,
  cartItems,
  onAddressAdded,
}: {
  addresses: AddressRecord[];
  cartItems: CartItemRecord[];
  onAddressAdded: (addr: AddressRecord) => void;
}) {
  const { user } = useFirebase();
  const router = useRouter();
  const [selected, setSelected] = useState(initialAddresses[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [showNew, setShowNew] = useState(initialAddresses.length === 0);

  async function addAddress(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setMessage("");
    const f = new FormData(e.currentTarget);
    try {
      const created = await createAddress(user.uid, {
        recipient: String(f.get("recipient") ?? ""),
        phone: String(f.get("phone") ?? ""),
        line1: String(f.get("line1") ?? ""),
        line2: String(f.get("line2") ?? ""),
        city: String(f.get("city") ?? ""),
        state: String(f.get("state") ?? ""),
        isDefault: initialAddresses.length === 0,
      });
      onAddressAdded(created);
      setSelected(created.id);
      setShowNew(false);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save address.");
    } finally {
      setBusy(false);
    }
  }

  async function pay() {
    if (!user) return;
    const addr = initialAddresses.find((a) => a.id === selected);
    if (!addr) {
      setMessage("Choose or add a delivery address.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const order = await placeOrder(user.uid, addr, cartItems);
      const idToken = await user.getIdToken();
      const payRes = await fetch("/api/payments/initialize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ orderId: order.id }),
      });
      if (payRes.ok) {
        const payData = (await payRes.json()) as {
          authorizationUrl?: string;
          reference?: string;
        };
        if (payData.reference) {
          await attachOrderPaymentReference(order.id, payData.reference);
        }
        if (payData.authorizationUrl) {
          window.location.href = payData.authorizationUrl;
          return;
        }
      }
      router.push(`/orders/${order.id}/payment`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Checkout failed");
      setBusy(false);
    }
  }

  return (
    <div className="form">
      {initialAddresses.length > 0 && !showNew && (
        <>
          <label>
            Saved addresses
            <select value={selected} onChange={(e) => setSelected(e.target.value)}>
              {initialAddresses.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.recipient} — {a.line1}, {a.city}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn"
            style={{ background: "#34323b" }}
            onClick={() => setShowNew(true)}
          >
            ＋ Add another address
          </button>
          <button type="button" className="btn" onClick={pay} disabled={busy}>
            {busy ? "Preparing order..." : "Place order & continue to payment →"}
          </button>
        </>
      )}
      {showNew && (
        <form className="form" onSubmit={addAddress}>
          <label>
            Recipient name
            <input name="recipient" required minLength={2} maxLength={100} />
          </label>
          <label>
            Phone number
            <input name="phone" required minLength={7} maxLength={25} />
          </label>
          <label>
            Street address
            <input name="line1" required minLength={4} maxLength={180} />
          </label>
          <label>
            Apartment / landmark
            <input name="line2" maxLength={180} />
          </label>
          <label>
            City
            <input name="city" required minLength={2} maxLength={80} />
          </label>
          <label>
            State
            <input name="state" required minLength={2} maxLength={80} />
          </label>
          <button className="btn" disabled={busy}>
            {busy ? "Saving..." : "Save delivery address"}
          </button>
          {initialAddresses.length > 0 && (
            <button type="button" onClick={() => setShowNew(false)}>
              Use saved address
            </button>
          )}
        </form>
      )}
      {message && <p className="notice">{message}</p>}
    </div>
  );
}
