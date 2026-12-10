"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getProductBySlug, type ProductRecord } from "@/lib/candy-db";
import { formatNaira } from "@/lib/utils";
import { AddToCart } from "@/components/add-to-cart";

export default function ProductPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? "";
  const [product, setProduct] = useState<ProductRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }
    getProductBySlug(slug)
      .then((item) => setProduct(item))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <main className="container page">
        <div className="notice">Loading product...</div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="container page">
        <div className="panel">
          <span className="eyebrow">NOT FOUND</span>
          <h1 style={{ fontSize: 30 }}>Product not found</h1>
          <Link className="btn" href="/shop">
            Browse all products →
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="container page">
      <div className="panel" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 30 }}>
        <div>
          <img
            src={product.images[0]}
            alt={product.name}
            width={700}
            height={600}
            style={{ width: "100%", height: "auto", borderRadius: 12 }}
          />
        </div>
        <div>
          <span className="eyebrow">{product.categoryName}</span>
          <h1 style={{ fontSize: 32, letterSpacing: -1 }}>{product.name}</h1>
          <p className="muted">Sold by {product.vendorStoreName}</p>
          <h2>{formatNaira(product.priceKobo)}</h2>
          <p className="muted">{product.description}</p>
          <p className="muted">
            {product.stock > 0 ? `${product.stock} available` : "Out of stock"}
          </p>
          <AddToCart product={product} disabled={product.stock < 1} />
        </div>
      </div>
    </main>
  );
}
