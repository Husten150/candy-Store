"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFirebase } from "@/components/firebase-provider";
import {
  createVendorProduct,
  DEFAULT_CATEGORIES,
  listVendorProducts,
  updateVendorProductStatus,
  type ProductRecord,
  type ProductStatus,
} from "@/lib/candy-db";
import { formatNaira } from "@/lib/utils";

export default function VendorDashboard() {
  const { user, vendor, authReady } = useFirebase();
  const router = useRouter();
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const loadProducts = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await listVendorProducts(user.uid);
      setProducts(list);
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
    if (vendor) {
      loadProducts();
    } else {
      setLoading(false);
    }
  }, [authReady, user, vendor, router, loadProducts]);

  if (!authReady || !user) {
    return (
      <main className="container page">
        <div className="notice">Loading seller centre...</div>
      </main>
    );
  }

  if (!vendor) {
    return (
      <main className="container page">
        <div className="panel">
          <h1>Start selling on Candy Store</h1>
          <Link className="btn" href="/vendor/apply">
            Apply to become a vendor
          </Link>
        </div>
      </main>
    );
  }

  async function handleCreateProduct(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!vendor) return;
    setBusy(true);
    setMessage("");
    const f = new FormData(e.currentTarget);
    const formEl = e.currentTarget;
    try {
      await createVendorProduct(vendor, {
        name: String(f.get("name") ?? ""),
        description: String(f.get("description") ?? ""),
        categoryId: String(f.get("categoryId") ?? "electronics"),
        priceNaira: Number(f.get("priceNaira") ?? 0),
        stock: Number(f.get("stock") ?? 0),
        imageUrl: String(f.get("imageUrl") ?? ""),
        status: (String(f.get("status") ?? "ACTIVE") as ProductStatus) || "ACTIVE",
      });
      formEl.reset();
      setMessage("Product saved.");
      await loadProducts();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not create product.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container page">
      <span className="eyebrow">SELLER CENTRE</span>
      <h1 style={{ fontSize: 34 }}>{vendor.storeName}</h1>
      <p className="muted">
        Application status: <span className="pill">{vendor.status}</span>
      </p>
      <div className="dashboard-grid">
        <div className="stat">
          Products<b>{products.length}</b>
        </div>
        <div className="stat">
          Active listings<b>{products.filter((p) => p.status === "ACTIVE").length}</b>
        </div>
        <div className="stat">
          Commission<b>{vendor.commissionBps / 100}%</b>
        </div>
      </div>

      {vendor.status === "APPROVED" ? (
        <div style={{ display: "grid", gap: 24, marginTop: 28 }}>
          <div className="panel">
            <h2>Add a product</h2>
            <form className="form" onSubmit={handleCreateProduct}>
              <label>
                Product name
                <input name="name" required minLength={3} maxLength={120} />
              </label>
              <label>
                Category
                <select name="categoryId" defaultValue="electronics">
                  {DEFAULT_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Price (NGN)
                <input name="priceNaira" type="number" min={1} step="1" required />
              </label>
              <label>
                Stock quantity
                <input name="stock" type="number" min={0} max={100000} defaultValue={10} required />
              </label>
              <label>
                Image URL
                <input
                  name="imageUrl"
                  type="url"
                  required
                  defaultValue="https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900&q=85"
                />
              </label>
              <label>
                Listing status
                <select name="status" defaultValue="ACTIVE">
                  <option value="ACTIVE">Publish immediately (ACTIVE)</option>
                  <option value="DRAFT">Save as draft (DRAFT)</option>
                </select>
              </label>
              <label>
                Description
                <textarea name="description" rows={3} required minLength={10} maxLength={5000} />
              </label>
              <button className="btn" disabled={busy}>
                {busy ? "Saving..." : "Save product"}
              </button>
              {message && <p className="notice">{message}</p>}
            </form>
          </div>

          <div className="panel table-wrap">
            <h2>Your catalog</h2>
            {loading ? (
              <p className="muted">Loading products...</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td>{p.name}</td>
                      <td>{p.categoryName}</td>
                      <td>{formatNaira(p.priceKobo)}</td>
                      <td>{p.stock}</td>
                      <td>
                        <span className="pill">{p.status}</span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn"
                          style={{ padding: "6px 12px" }}
                          onClick={async () => {
                            const next: ProductStatus = p.status === "ACTIVE" ? "DRAFT" : "ACTIVE";
                            await updateVendorProductStatus(p.id, next);
                            await loadProducts();
                          }}
                        >
                          {p.status === "ACTIVE" ? "Unpublish" : "Publish"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : (
        <p className="notice" style={{ marginTop: 20 }}>
          Your store must be approved by an administrator before you can publish products.
        </p>
      )}
    </main>
  );
}
