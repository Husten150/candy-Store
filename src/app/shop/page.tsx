"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { listActiveProducts, type ProductRecord } from "@/lib/candy-db";
import { formatNaira } from "@/lib/utils";

function ShopContent() {
  const searchParams = useSearchParams();
  const q = searchParams.get("q") ?? undefined;
  const category = searchParams.get("category") ?? undefined;
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    listActiveProducts({ q, category })
      .then((items) => setProducts(items))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [q, category]);

  return (
    <main className="container page">
      <div className="section-head">
        <div>
          <span className="eyebrow">THE CANDY COLLECTION</span>
          <h2>Discover something lovely</h2>
        </div>
        <span className="muted">{loading ? "Loading..." : `${products.length} products`}</span>
      </div>
      {loading ? (
        <div className="notice">Loading catalog...</div>
      ) : products.length ? (
        <div className="product-grid">
          {products.map((p) => (
            <Link className="product" href={`/product/${p.slug}`} key={p.id}>
              <img
                src={p.images[0] || "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=85"}
                alt={p.name}
                width={500}
                height={350}
              />
              <div className="product-info">
                <small>
                  {p.categoryName} · {p.vendorStoreName}
                </small>
                <h3>{p.name}</h3>
                <span className="price">{formatNaira(p.priceKobo)}</span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="notice">No products found. Try another category or search.</div>
      )}
    </main>
  );
}

export default function Shop() {
  return (
    <Suspense
      fallback={
        <main className="container page">
          <div className="notice">Loading catalog...</div>
        </main>
      }
    >
      <ShopContent />
    </Suspense>
  );
}
