"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFirebase } from "@/components/firebase-provider";
import { listUserOrders, type OrderRecord } from "@/lib/candy-db";
import { formatNaira } from "@/lib/utils";

export default function Account() {
  const { user, profile, vendor, authReady, signOutUser } = useFirebase();
  const router = useRouter();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    listUserOrders(user.uid)
      .then((list) => setOrders(list))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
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
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
        <div>
          <span className="eyebrow">YOUR CANDY ACCOUNT</span>
          <h1 style={{ fontSize: 34 }}>Hello, {profile?.name ?? user.displayName ?? "Shopper"}</h1>
        </div>
        <button
          type="button"
          className="btn"
          style={{ background: "#34323b" }}
          onClick={async () => {
            await signOutUser();
            router.push("/");
          }}
        >
          Sign out
        </button>
      </div>

      <div className="dashboard-grid">
        <div className="stat">
          Your orders<b>{orders.length}</b>
        </div>
        <div className="stat">
          Account type<b>{profile?.role ?? "CUSTOMER"}</b>
        </div>
        <div className="stat">
          Vendor status<b style={{ fontSize: 15 }}>{vendor?.status ?? "Not registered"}</b>
        </div>
      </div>

      <div className="section-head" style={{ marginTop: 35 }}>
        <h2>Recent orders</h2>
        <Link href="/shop">Continue shopping →</Link>
      </div>
      <div className="panel table-wrap">
        {loading ? (
          <p className="muted">Loading orders...</p>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link href={`/orders/${o.id}/payment`} style={{ color: "var(--orange)" }}>
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td>
                      {o.createdAt && typeof o.createdAt.toDate === "function"
                        ? o.createdAt.toDate().toLocaleDateString()
                        : "Just now"}
                    </td>
                    <td>
                      <span className="pill">{o.status}</span>
                    </td>
                    <td>{formatNaira(o.totalKobo)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!orders.length && <p className="muted">You haven&apos;t placed an order yet.</p>}
          </>
        )}
      </div>
    </main>
  );
}
