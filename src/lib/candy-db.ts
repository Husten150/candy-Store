"use client";

import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";
import { handleFirestoreError, OperationType } from "./firestore-errors";
import { slugify } from "./utils";

export type UserRole = "CUSTOMER" | "VENDOR" | "ADMIN";
export type VendorStatus = "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
export type ProductStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";
export type OrderStatus =
  | "PENDING"
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";
export type PaymentStatus = "INITIATED" | "SUCCESSFUL" | "FAILED" | "REFUNDED";

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  icon: string;
  createdAt?: Timestamp | null;
}

export interface VendorRecord {
  id: string;
  userId: string;
  storeName: string;
  slug: string;
  description?: string;
  logoUrl?: string;
  status: VendorStatus;
  commissionBps: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ProductRecord {
  id: string;
  vendorId: string;
  vendorStoreName: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  name: string;
  slug: string;
  description: string;
  priceKobo: number;
  compareKobo?: number;
  stock: number;
  status: ProductStatus;
  images: string[];
  featured: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CartItemRecord {
  id: string;
  userId: string;
  productId: string;
  vendorId: string;
  productName: string;
  productSlug: string;
  imageUrl: string;
  priceKobo: number;
  quantity: number;
}

export interface AddressRecord {
  id: string;
  userId: string;
  recipient: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode?: string;
  isDefault: boolean;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  addressId: string;
  recipient: string;
  phone: string;
  shippingAddress: string;
  status: OrderStatus;
  subtotalKobo: number;
  shippingKobo: number;
  totalKobo: number;
  currency: "NGN";
  customerNote?: string;
  paymentStatus: PaymentStatus;
  paymentReference?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface OrderItemRecord {
  id: string;
  orderId: string;
  userId: string;
  productId: string;
  vendorId: string;
  productName: string;
  unitPriceKobo: number;
  quantity: number;
  lineTotalKobo: number;
  vendorNetKobo: number;
  platformFeeKobo: number;
}

export const DEFAULT_CATEGORIES: CategoryRecord[] = [
  { id: "electronics", name: "Electronics", slug: "electronics", icon: "🎧" },
  { id: "fashion", name: "Fashion", slug: "fashion", icon: "👟" },
  { id: "home", name: "Home & Living", slug: "home", icon: "🛋️" },
  { id: "beauty", name: "Beauty", slug: "beauty", icon: "🧴" },
  { id: "groceries", name: "Groceries", slug: "groceries", icon: "🧺" },
  { id: "kids", name: "Kids & Baby", slug: "kids", icon: "🧸" },
];

function toMillis(ts?: Timestamp | null): number {
  if (!ts || typeof ts.toMillis !== "function") return 0;
  return ts.toMillis();
}

export async function listCategories(): Promise<CategoryRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, "categories"), limit(20)));
    if (snap.empty) return DEFAULT_CATEGORIES;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryRecord, "id">) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "categories");
  }
}

export async function listActiveProducts(opts?: {
  category?: string;
  q?: string;
  max?: number;
}): Promise<ProductRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, "products"), where("status", "==", "ACTIVE"), limit(60)),
    );
    let items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ProductRecord, "id">),
    }));
    if (opts?.category) {
      const cat = opts.category.toLowerCase();
      items = items.filter((p) => p.categorySlug.toLowerCase() === cat);
    }
    if (opts?.q) {
      const qLower = opts.q.trim().toLowerCase().slice(0, 80);
      if (qLower) {
        items = items.filter(
          (p) =>
            p.name.toLowerCase().includes(qLower) ||
            p.categoryName.toLowerCase().includes(qLower) ||
            p.vendorStoreName.toLowerCase().includes(qLower),
        );
      }
    }
    items.sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return toMillis(b.createdAt) - toMillis(a.createdAt);
    });
    return opts?.max ? items.slice(0, opts.max) : items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "products");
  }
}

export async function getProductBySlug(slug: string): Promise<ProductRecord | null> {
  const cleanSlug = slug.trim();
  if (!cleanSlug || !/^[a-zA-Z0-9_-]+$/.test(cleanSlug)) return null;
  try {
    const snap = await getDoc(doc(db, "products", cleanSlug));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<ProductRecord, "id">) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `products/${cleanSlug}`);
  }
}

export async function applyForVendor(
  userId: string,
  storeName: string,
  description?: string,
): Promise<VendorRecord> {
  const cleanName = storeName.trim().slice(0, 60);
  if (cleanName.length < 3) {
    throw new Error("Store name must be at least 3 characters.");
  }
  const cleanDesc = description?.trim().slice(0, 1000);
  const slug = `${slugify(cleanName) || "store"}-${userId.slice(0, 5).toLowerCase()}`.slice(0, 80);
  const path = `vendors/${userId}`;
  try {
    const payload = {
      userId,
      storeName: cleanName,
      slug,
      ...(cleanDesc ? { description: cleanDesc } : {}),
      status: "PENDING" as const,
      commissionBps: 1000,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, "vendors", userId), payload);
    return {
      id: userId,
      userId,
      storeName: cleanName,
      slug,
      ...(cleanDesc ? { description: cleanDesc } : {}),
      status: "PENDING",
      commissionBps: 1000,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listVendorProducts(vendorId: string): Promise<ProductRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, "products"), where("vendorId", "==", vendorId), limit(50)),
    );
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ProductRecord, "id">),
    }));
    items.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "products");
  }
}

export async function createVendorProduct(
  vendor: VendorRecord,
  input: {
    name: string;
    description: string;
    categoryId: string;
    priceNaira: number;
    stock: number;
    imageUrl: string;
    status?: ProductStatus;
  },
): Promise<ProductRecord> {
  const cleanName = input.name.trim().slice(0, 120);
  const cleanDesc = input.description.trim().slice(0, 5000);
  const category =
    DEFAULT_CATEGORIES.find((c) => c.id === input.categoryId) ?? DEFAULT_CATEGORIES[0];
  const priceKobo = Math.max(100, Math.round(input.priceNaira * 100));
  const stock = Math.max(0, Math.min(100000, Math.floor(input.stock)));
  const cleanImage = input.imageUrl.trim().slice(0, 500);
  const suffix = Math.random().toString(36).slice(2, 7);
  const slug = `${slugify(cleanName) || "product"}-${suffix}`.slice(0, 140);
  const status: ProductStatus = input.status === "ACTIVE" ? "ACTIVE" : "DRAFT";

  if (cleanName.length < 3) throw new Error("Product name must be at least 3 characters.");
  if (cleanDesc.length < 10) throw new Error("Description must be at least 10 characters.");
  if (!cleanImage) throw new Error("Provide a valid image URL.");

  const path = `products/${slug}`;
  try {
    await setDoc(doc(db, "products", slug), {
      vendorId: vendor.userId,
      vendorStoreName: vendor.storeName.slice(0, 60),
      categoryId: category.id,
      categoryName: category.name,
      categorySlug: category.slug,
      name: cleanName,
      slug,
      description: cleanDesc,
      priceKobo,
      stock,
      status,
      images: [cleanImage],
      featured: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: slug,
      vendorId: vendor.userId,
      vendorStoreName: vendor.storeName,
      categoryId: category.id,
      categoryName: category.name,
      categorySlug: category.slug,
      name: cleanName,
      slug,
      description: cleanDesc,
      priceKobo,
      stock,
      status,
      images: [cleanImage],
      featured: false,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateVendorProductStatus(
  productId: string,
  status: ProductStatus,
): Promise<void> {
  const path = `products/${productId}`;
  try {
    await updateDoc(doc(db, "products", productId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function listCartItems(userId: string): Promise<CartItemRecord[]> {
  const path = `users/${userId}/cart`;
  try {
    const snap = await getDocs(query(collection(db, "users", userId, "cart"), limit(50)));
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<CartItemRecord, "id">),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addToCart(
  userId: string,
  product: ProductRecord,
  quantity = 1,
): Promise<void> {
  const path = `users/${userId}/cart/${product.id}`;
  const ref = doc(db, "users", userId, "cart", product.id);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const currentQty = Number((existing.data() as { quantity?: number }).quantity ?? 1);
      await updateDoc(ref, {
        quantity: Math.min(20, currentQty + quantity),
        priceKobo: Math.round(product.priceKobo),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId,
        productId: product.id,
        vendorId: product.vendorId,
        productName: product.name.slice(0, 120),
        productSlug: product.slug.slice(0, 140),
        imageUrl: (
          product.images[0] ||
          "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=85"
        ).slice(0, 500),
        priceKobo: Math.round(product.priceKobo),
        quantity: Math.min(20, Math.max(1, Math.floor(quantity))),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateCartQuantity(
  userId: string,
  productId: string,
  quantity: number,
): Promise<void> {
  const path = `users/${userId}/cart/${productId}`;
  try {
    if (quantity <= 0) {
      await deleteDoc(doc(db, "users", userId, "cart", productId));
      return;
    }
    await updateDoc(doc(db, "users", userId, "cart", productId), {
      quantity: Math.min(20, Math.max(1, Math.floor(quantity))),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function removeFromCart(userId: string, productId: string): Promise<void> {
  const path = `users/${userId}/cart/${productId}`;
  try {
    await deleteDoc(doc(db, "users", userId, "cart", productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function listAddresses(userId: string): Promise<AddressRecord[]> {
  const path = `users/${userId}/addresses`;
  try {
    const snap = await getDocs(query(collection(db, "users", userId, "addresses"), limit(20)));
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AddressRecord, "id">),
    }));
    items.sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createAddress(
  userId: string,
  input: {
    recipient: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode?: string;
    isDefault?: boolean;
  },
): Promise<AddressRecord> {
  const addressId = `addr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `users/${userId}/addresses/${addressId}`;
  const cleanLine2 = input.line2?.trim().slice(0, 180);
  const cleanPostal = input.postalCode?.trim().slice(0, 20);
  const record = {
    userId,
    recipient: input.recipient.trim().slice(0, 100),
    phone: input.phone.trim().slice(0, 25),
    line1: input.line1.trim().slice(0, 180),
    ...(cleanLine2 ? { line2: cleanLine2 } : {}),
    city: input.city.trim().slice(0, 80),
    state: input.state.trim().slice(0, 80),
    ...(cleanPostal ? { postalCode: cleanPostal } : {}),
    isDefault: Boolean(input.isDefault),
  };
  try {
    await setDoc(doc(db, "users", userId, "addresses", addressId), {
      ...record,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: addressId, ...record };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function placeOrder(
  userId: string,
  address: AddressRecord,
  cartItems: CartItemRecord[],
  customerNote?: string,
): Promise<OrderRecord> {
  if (!cartItems.length) throw new Error("Your cart is empty.");
  const orderId = `ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const orderNumber = `CND-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;
  const subtotalKobo = cartItems.reduce(
    (sum, item) => sum + Math.round(item.priceKobo) * item.quantity,
    0,
  );
  const shippingKobo = 0;
  const totalKobo = subtotalKobo + shippingKobo;
  const shippingAddress = [address.line1, address.line2, address.city, address.state]
    .filter(Boolean)
    .join(", ")
    .slice(0, 400);
  const cleanNote = customerNote?.trim().slice(0, 500);

  const batch = writeBatch(db);
  batch.set(doc(db, "orders", orderId), {
    orderNumber,
    userId,
    addressId: address.id,
    recipient: address.recipient.slice(0, 100),
    phone: address.phone.slice(0, 25),
    shippingAddress,
    status: "PENDING",
    subtotalKobo,
    shippingKobo,
    totalKobo,
    currency: "NGN",
    ...(cleanNote ? { customerNote: cleanNote } : {}),
    paymentStatus: "INITIATED",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  for (const item of cartItems) {
    const unitPriceKobo = Math.round(item.priceKobo);
    const lineTotalKobo = unitPriceKobo * item.quantity;
    const platformFeeKobo = Math.round((lineTotalKobo * 1000) / 10000);
    const vendorNetKobo = lineTotalKobo - platformFeeKobo;
    batch.set(doc(db, "orders", orderId, "items", item.productId), {
      orderId,
      userId,
      productId: item.productId,
      vendorId: item.vendorId,
      productName: item.productName.slice(0, 120),
      unitPriceKobo,
      quantity: item.quantity,
      lineTotalKobo,
      vendorNetKobo,
      platformFeeKobo,
      createdAt: serverTimestamp(),
    });
    batch.delete(doc(db, "users", userId, "cart", item.productId));
  }

  try {
    await batch.commit();
    return {
      id: orderId,
      orderNumber,
      userId,
      addressId: address.id,
      recipient: address.recipient,
      phone: address.phone,
      shippingAddress,
      status: "PENDING",
      subtotalKobo,
      shippingKobo,
      totalKobo,
      currency: "NGN",
      ...(cleanNote ? { customerNote: cleanNote } : {}),
      paymentStatus: "INITIATED",
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `orders/${orderId}`);
  }
}

export async function listUserOrders(userId: string): Promise<OrderRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, "orders"), where("userId", "==", userId), limit(30)),
    );
    const orders = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<OrderRecord, "id">),
    }));
    orders.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    return orders;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "orders");
  }
}

export async function getOrderWithItems(
  orderId: string,
): Promise<{ order: OrderRecord; items: OrderItemRecord[] } | null> {
  const path = `orders/${orderId}`;
  try {
    const snap = await getDoc(doc(db, "orders", orderId));
    if (!snap.exists()) return null;
    const itemsSnap = await getDocs(query(collection(db, "orders", orderId, "items"), limit(50)));
    return {
      order: { id: snap.id, ...(snap.data() as Omit<OrderRecord, "id">) },
      items: itemsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<OrderItemRecord, "id">),
      })),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function attachOrderPaymentReference(
  orderId: string,
  paymentReference: string,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, "orders", orderId), {
      paymentReference: paymentReference.slice(0, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function getAdminDashboardData(): Promise<{
  counts: {
    users: number;
    vendors: number;
    pendingVendors: number;
    products: number;
    orders: number;
    grossSalesKobo: number;
  };
  vendors: VendorRecord[];
  orders: OrderRecord[];
}> {
  try {
    const [usersCount, vendorsSnap, productsCount, ordersSnap] = await Promise.all([
      getCountFromServer(collection(db, "users")),
      getDocs(query(collection(db, "vendors"), limit(50))),
      getCountFromServer(collection(db, "products")),
      getDocs(query(collection(db, "orders"), limit(50))),
    ]);

    const vendors = vendorsSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<VendorRecord, "id">),
    }));
    const orders = ordersSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<OrderRecord, "id">),
    }));
    orders.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));

    const paidStatuses: OrderStatus[] = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"];
    const grossSalesKobo = orders
      .filter((o) => paidStatuses.includes(o.status))
      .reduce((sum, o) => sum + o.totalKobo, 0);

    return {
      counts: {
        users: usersCount.data().count,
        vendors: vendors.length,
        pendingVendors: vendors.filter((v) => v.status === "PENDING").length,
        products: productsCount.data().count,
        orders: orders.length,
        grossSalesKobo,
      },
      vendors,
      orders,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "admin-overview");
  }
}

export async function updateVendorModerationStatus(
  vendorId: string,
  status: VendorStatus,
): Promise<void> {
  const path = `vendors/${vendorId}`;
  try {
    await updateDoc(doc(db, "vendors", vendorId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function seedSampleCatalogOnce(adminUid: string): Promise<{ seeded: boolean }> {
  try {
    const existingCats = await getCountFromServer(collection(db, "categories"));
    const existingProds = await getCountFromServer(collection(db, "products"));
    if (existingCats.data().count > 0 && existingProds.data().count > 0) {
      return { seeded: false };
    }

    const batch = writeBatch(db);
    for (const cat of DEFAULT_CATEGORIES) {
      batch.set(doc(db, "categories", cat.id), {
        name: cat.name,
        slug: cat.slug,
        icon: cat.icon,
        createdAt: serverTimestamp(),
      });
    }

    const sampleProducts = [
      {
        id: "crimson-runner-sneakers",
        categoryId: "fashion",
        categoryName: "Fashion",
        categorySlug: "fashion",
        name: "Crimson Runner Sneakers",
        slug: "crimson-runner-sneakers",
        description:
          "Lightweight cushioned everyday running sneakers in bold crimson knit with breathable mesh upper.",
        priceKobo: 4850000,
        stock: 24,
        featured: true,
        images: ["https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=85"],
      },
      {
        id: "studio-wireless-headphones",
        categoryId: "electronics",
        categoryName: "Electronics",
        categorySlug: "electronics",
        name: "Studio Wireless Headphones",
        slug: "studio-wireless-headphones",
        description:
          "Active noise-cancelling over-ear Bluetooth headphones with 40-hour battery life and warm acoustic tuning.",
        priceKobo: 8200000,
        stock: 15,
        featured: true,
        images: ["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&q=85"],
      },
      {
        id: "velvet-glow-serum-kit",
        categoryId: "beauty",
        categoryName: "Beauty",
        categorySlug: "beauty",
        name: "Velvet Glow Serum Kit",
        slug: "velvet-glow-serum-kit",
        description:
          "Hydrating vitamin C and hyaluronic skincare trio formulated for radiant everyday glow.",
        priceKobo: 2450000,
        stock: 30,
        featured: true,
        images: ["https://images.unsplash.com/photo-1556228720-195a672e8a03?w=900&q=85"],
      },
    ];

    for (const item of sampleProducts) {
      batch.set(doc(db, "products", item.id), {
        vendorId: adminUid,
        vendorStoreName: "Candy Flagship",
        categoryId: item.categoryId,
        categoryName: item.categoryName,
        categorySlug: item.categorySlug,
        name: item.name,
        slug: item.slug,
        description: item.description,
        priceKobo: item.priceKobo,
        stock: item.stock,
        status: "ACTIVE",
        images: item.images,
        featured: item.featured,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return { seeded: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, "seed-catalog");
  }
}
