"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFirebase } from "@/components/firebase-provider";
import { listUserOrders, type OrderRecord } from "@/lib/candy-db";
import { formatNaira } from "@/lib/utils";

export default function OrdersPage() {
  const { user, authReady } = useFirebase();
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

  if (!authReady || !user || loading) {
    return (
      <main className="container page">
        <div className="notice">Loading your orders...</div>
      </main>
    );
  }

  return (
    <main className="container page">
      <span className="eyebrow">YOUR PURCHASES</span>
      <h1 style={{ fontSize: 34 }}>Your orders</h1>
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Recipient</th>
              <th>Payment</th>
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
                <td>{o.recipient}</td>
                <td>{o.paymentStatus}</td>
                <td>
                  <span className="pill">{o.status}</span>
                </td>
                <td>{formatNaira(o.totalKobo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!orders.length && (
          <p className="muted">
            No orders yet. <Link href="/shop">Start shopping →</Link>
          </p>
        )}
      </div>
    </main>
  );
}
