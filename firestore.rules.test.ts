export interface SecurityTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: "get" | "list" | "create" | "update" | "delete";
  payload: Record<string, unknown>;
  expectedOutcome: "PERMISSION_DENIED";
}

export const dirtyDozenPayloads: SecurityTestCase[] = [
  {
    id: 1,
    name: "Self-Promotion on User Create",
    collectionPath: "users/user_attacker",
    operation: "create",
    payload: { uid: "user_attacker", name: "Attacker", role: "ADMIN" },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    id: 2,
    name: "Ghost Field Injection on User Update",
    collectionPath: "users/user_1",
    operation: "update",
    payload: { name: "Bob", isVerified: true },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    id: 3,
    name: "Unverified Admin Email Spoof",
    collectionPath: "categories/spoofed",
    operation: "create",
    payload: { name: "Spoof", slug: "spoof", icon: "x" },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    id: 4,
    name: "PII Cross-User Read",
    collectionPath: "users/user_victim/private/info",
    operation: "get",
    payload: {},
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    id: 5,
    name: "Unapproved Vendor Product Create",
    collectionPath: "products/unapproved-item",
    operation: "create",
    payload: { vendorId: "pending_vendor", name: "Item", status: "ACTIVE" },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    id: 6,
    name: "Vendor Self-Approval",
    collectionPath: "vendors/vendor_1",
    operation: "update",
    payload: { status: "APPROVED" },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    id: 7,
    name: "Draft Product Leak",
    collectionPath: "products",
    operation: "list",
    payload: { queryFilter: "none" },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    id: 8,
    name: "Oversized Path ID Poisoning",
    collectionPath: `products/${"a".repeat(200)}`,
    operation: "create",
    payload: { name: "Poison" },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    id: 9,
    name: "Array Type Poisoning on Product Images",
    collectionPath: "products/bad-images",
    operation: "create",
    payload: { images: [123] },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    id: 10,
    name: "Cart Hijacking Across Users",
    collectionPath: "users/user_victim/cart/prod_1",
    operation: "create",
    payload: { userId: "user_attacker", productId: "prod_1", quantity: 1 },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    id: 11,
    name: "Order Terminal State Bypass",
    collectionPath: "orders/order_delivered",
    operation: "update",
    payload: { status: "PENDING" },
    expectedOutcome: "PERMISSION_DENIED",
  },
  {
    id: 12,
    name: "Client Timestamp Spoofing",
    collectionPath: "orders/order_spoofed_time",
    operation: "create",
    payload: { createdAt: "2020-01-01T00:00:00Z" },
    expectedOutcome: "PERMISSION_DENIED",
  },
];
