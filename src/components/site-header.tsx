"use client";

import Link from "next/link";
import { Search, ShoppingBag, UserRound, Store, ShieldCheck } from "lucide-react";
import { useFirebase } from "@/components/firebase-provider";

export function SiteHeader() {
  const { user, isAdmin, authReady } = useFirebase();

  return (
    <>
      <div className="announcement">
        ✦ Welcome to Candy Store — delightful finds, delivered to you
      </div>
      <header className="header">
        <div className="container header-row">
          <Link href="/" className="brand">
            <span className="brand-mark">c</span>
            <span>
              Candy<span>Store</span>
              <small>SHOP HAPPY.</small>
            </span>
          </Link>
          <form action="/shop" className="search">
            <Search size={18} />
            <input name="q" placeholder="Search products, brands and more..." />
            <button type="submit">Search</button>
          </form>
          <nav className="header-links">
            {authReady && user ? (
              <Link href="/account">
                <UserRound size={18} /> My account
              </Link>
            ) : (
              <Link href="/login">
                <UserRound size={18} /> Sign in
              </Link>
            )}
            <Link href="/cart">
              <ShoppingBag size={18} /> Cart
            </Link>
            <Link href="/vendor/apply">
              <Store size={18} /> Sell
            </Link>
            {authReady && isAdmin && (
              <Link href="/admin">
                <ShieldCheck size={18} /> Admin
              </Link>
            )}
          </nav>
        </div>
        <div className="category-bar">
          <div className="container category-row">
            <Link href="/shop">All products</Link>
            <Link href="/shop?category=electronics">Electronics</Link>
            <Link href="/shop?category=fashion">Fashion</Link>
            <Link href="/shop?category=home">Home &amp; Living</Link>
            <Link href="/shop?category=beauty">Beauty</Link>
            <Link href="/shop?category=groceries">Groceries</Link>
          </div>
        </div>
      </header>
    </>
  );
}
