"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { listActiveProducts, type ProductRecord } from "@/lib/candy-db";
import { formatNaira } from "@/lib/utils";

const HERO_CATS = [
  { name: "Electronics", icon: "🎧", slug: "electronics" },
  { name: "Fashion", icon: "👟", slug: "fashion" },
  { name: "Home & Living", icon: "🛋️", slug: "home" },
  { name: "Beauty", icon: "🧴", slug: "beauty" },
  { name: "Kids & Baby", icon: "🧸", slug: "kids" },
];

export default function Home() {
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listActiveProducts({ max: 8 })
      .then((items) => setProducts(items))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main>
      <section className="container hero">
        <div className="hero-copy">
          <span className="eyebrow">THE GOOD STUFF IS HERE</span>
          <h1>
            Little things.
            <br />
            <em>Big happiness.</em>
          </h1>
          <p>
            Discover your next favourite thing. Shop delightful finds across tech, fashion, home
            and everything in between.
          </p>
          <Link className="btn" href="/shop">
            Explore the store →
          </Link>
        </div>
        <div className="hero-art">
          <img
            src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=85"
            alt="Red sneakers"
            width={500}
            height={500}
          />
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <div>
            <span className="eyebrow">FIND YOUR THING</span>
            <h2>Shop by category</h2>
          </div>
          <Link href="/shop">View all →</Link>
        </div>
        <div className="categories">
          {HERO_CATS.map((c) => (
            <Link className="category" href={`/shop?category=${c.slug}`} key={c.slug}>
              <span>{c.icon}</span>
              <b>{c.name}</b>
            </Link>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <div>
            <span className="eyebrow">A FEW GOOD FINDS</span>
            <h2>Popular right now</h2>
          </div>
          <Link href="/shop">Shop all →</Link>
        </div>
        {loading ? (
          <div className="notice">Loading products...</div>
        ) : products.length === 0 ? (
          <div className="notice">
            Our shelves are being stocked. Check back soon, or sign up as a vendor to list
            products.
          </div>
        ) : (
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
        )}
      </section>
    </main>
  );
}
