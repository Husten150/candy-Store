"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useFirebase } from "@/components/firebase-provider";
import {
  getAdminDashboardData,
  seedSampleCatalogOnce,
  updateVendorModerationStatus,
  type OrderRecord,
  type VendorRecord,
  type VendorStatus,
} from "@/lib/candy-db";
import { formatNaira } from "@/lib/utils";

export default function AdminDashboard() {
  const { user, isAdmin, authReady } = useFirebase();
  const router = useRouter();
  const [counts, setCounts] = useState({
    users: 0,
    vendors: 0,
    pendingVendors: 0,
    products: 0,
    orders: 0,
    grossSalesKobo: 0,
  });
  const [vendors, setVendors] = useState<VendorRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [seedMessage, setSeedMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminDashboardData();
      setCounts(data.counts);
      setVendors(data.vendors);
      setOrders(data.orders);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!isAdmin) {
      router.replace("/account");
      return;
    }
    loadData();
  }, [authReady, user, isAdmin, router, loadData]);

  if (!authReady || !user || !isAdmin || loading) {
    return (
      <main className="container page">
        <div className="notice">Loading admin control...</div>
      </main>
    );
  }

  return (
    <main className="container page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
        <div>
          <span className="eyebrow">PLATFORM CONTROL</span>
          <h1 style={{ fontSize: 34 }}>Admin dashboard</h1>
        </div>
        <button
          type="button"
          className="btn"
          onClick={async () => {
            const res = await seedSampleCatalogOnce(user.uid);
            setSeedMessage(
              res.seeded
                ? "Seeded categories and 3 featured sample products."
                : "Catalog already has categories and products.",
            );
            await loadData();
          }}
        >
          Seed sample catalog
        </button>
      </div>
      {seedMessage && (
        <p className="notice" style={{ marginBottom: 16 }}>
          {seedMessage}
        </p>
      )}

      <div className="dashboard-grid">
        {[
          ["Customers", counts.users],
          ["Vendors", counts.vendors],
          ["Pending approvals", counts.pendingVendors],
          ["Products", counts.products],
          ["Orders", counts.orders],
          ["Gross sales", formatNaira(counts.grossSalesKobo)],
        ].map(([label, value]) => (
          <div className="stat" key={String(label)}>
            {label}
            <b>{value}</b>
          </div>
        ))}
      </div>

      <div className="panel table-wrap" style={{ marginTop: 28 }}>
        <h2>Vendor applications</h2>
        <table>
          <thead>
            <tr>
              <th>Store</th>
              <th>Status</th>
              <th>Commission</th>
              <th>Moderation</th>
            </tr>
          </thead>
          <tbody>
            {vendors.map((v) => (
              <tr key={v.id}>
                <td>{v.storeName}</td>
                <td>
                  <span className="pill">{v.status}</span>
                </td>
                <td>{v.commissionBps / 100}%</td>
                <td style={{ display: "flex", gap: 8 }}>
                  {(["APPROVED", "REJECTED", "SUSPENDED"] as VendorStatus[]).map((status) => (
                    <button
                      key={status}
                      type="button"
                      className="btn"
                      style={{
                        padding: "6px 10px",
                        background: status === "APPROVED" ? "var(--orange)" : "#34323b",
                      }}
                      onClick={async () => {
                        await updateVendorModerationStatus(v.id, status);
                        await loadData();
                      }}
                    >
                      {status}
                    </button>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!vendors.length && <p className="muted">No vendor applications yet.</p>}
      </div>

      <div className="panel table-wrap" style={{ marginTop: 24 }}>
        <h2>Recent orders</h2>
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Recipient</th>
              <th>Status</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>{o.orderNumber}</td>
                <td>{o.recipient}</td>
                <td>
                  <span className="pill">{o.status}</span>
                </td>
                <td>{formatNaira(o.totalKobo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!orders.length && <p className="muted">No orders placed yet.</p>}
      </div>
    </main>
  );
}
