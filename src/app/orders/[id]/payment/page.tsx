"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useFirebase } from "@/components/firebase-provider";
import {
  getOrderWithItems,
  type OrderItemRecord,
  type OrderRecord,
} from "@/lib/candy-db";
import { formatNaira } from "@/lib/utils";

export default function PaymentReturn() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { user, authReady } = useFirebase();
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [items, setItems] = useState<OrderItemRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authReady || !user || !id) {
      if (authReady) setLoading(false);
      return;
    }
    getOrderWithItems(id)
      .then((res) => {
        if (res) {
          setOrder(res.order);
          setItems(res.items);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [authReady, user, id]);

  return (
    <main className="container page">
      <div className="panel">
        <span className="eyebrow">ORDER &amp; PAYMENT</span>
        <h1 style={{ fontSize: 30 }}>
          {order ? `Order ${order.orderNumber}` : "We're confirming your order"}
        </h1>
        {loading ? (
          <p className="muted">Checking order details...</p>
        ) : order ? (
          <>
            <p className="muted">
              Status: <span className="pill">{order.status}</span> · Payment:{" "}
              <b>{order.paymentStatus}</b>
            </p>
            <p className="muted">
              Delivering to {order.recipient} ({order.shippingAddress})
            </p>
            {items.length > 0 && (
              <div style={{ margin: "16px 0" }}>
                {items.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "8px 0",
                      borderBottom: "1px solid var(--line)",
                    }}
                  >
                    <span className="muted">
                      {item.productName} × {item.quantity}
                    </span>
                    <b>{formatNaira(item.lineTotalKobo)}</b>
                  </div>
                ))}
              </div>
            )}
            <h2>Total: {formatNaira(order.totalKobo)}</h2>
          </>
        ) : (
          <p className="muted">
            Your order will update after payment confirmation. Check your account orders in a
            moment.
          </p>
        )}
        <Link className="btn" href="/account">
          View my orders
        </Link>
        <p className="muted" style={{ marginTop: 12 }}>
          Order reference: {id}
        </p>
      </div>
    </main>
  );
}
