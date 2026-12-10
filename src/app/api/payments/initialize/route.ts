import { NextResponse } from "next/server";
import { randomUUID } from "crypto";

const FIREBASE_PROJECT_ID = "candy-store-85e1e";
const FIRESTORE_DATABASE_ID = "(default)";

interface FirestoreDoc {
  fields?: {
    orderNumber?: { stringValue?: string };
    status?: { stringValue?: string };
    totalKobo?: { integerValue?: string };
    paymentStatus?: { stringValue?: string };
    paymentReference?: { stringValue?: string };
  };
}

export async function POST(req: Request) {
  if (!process.env.PAYSTACK_SECRET_KEY || process.env.PAYSTACK_SECRET_KEY.includes("replace_me")) {
    return NextResponse.json({ error: "Payment gateway is not configured" }, { status: 503 });
  }

  const authHeader = req.headers.get("authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as { orderId?: string } | null;
  if (!body?.orderId || !/^[a-zA-Z0-9_-]+$/.test(body.orderId)) {
    return NextResponse.json({ error: "orderId is required" }, { status: 400 });
  }

  const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents/orders/${body.orderId}`;
  const docRes = await fetch(firestoreUrl, {
    headers: { Authorization: authHeader },
  });
  if (!docRes.ok) {
    return NextResponse.json(
      { error: "Order not found or unauthorized" },
      { status: docRes.status === 403 ? 403 : 404 },
    );
  }

  const orderDoc = (await docRes.json()) as FirestoreDoc;
  const status = orderDoc.fields?.status?.stringValue;
  const paymentStatus = orderDoc.fields?.paymentStatus?.stringValue;
  const totalKobo = Number(orderDoc.fields?.totalKobo?.integerValue ?? 0);
  const orderNumber = orderDoc.fields?.orderNumber?.stringValue ?? body.orderId;

  if (status !== "PENDING") {
    return NextResponse.json({ error: "Order is not payable" }, { status: 409 });
  }
  if (paymentStatus === "SUCCESSFUL") {
    return NextResponse.json({ error: "Order already paid" }, { status: 409 });
  }

  // Decode email from Firebase ID token payload (verified by Firestore REST call above)
  const token = authHeader.slice("Bearer ".length);
  let email = "customer@candystore.local";
  try {
    const payload = JSON.parse(
      Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"),
    ) as { email?: string };
    if (payload.email) email = payload.email;
  } catch {
    // ignore malformed JWT payload
  }

  const reference =
    orderDoc.fields?.paymentReference?.stringValue ??
    `candy_${randomUUID().replaceAll("-", "")}`;
  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      amount: totalKobo,
      currency: "NGN",
      reference,
      callback_url: `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/orders/${body.orderId}/payment`,
      metadata: { orderId: body.orderId, orderNumber },
    }),
  });
  const data = await response.json();
  if (!response.ok || !data.status) {
    return NextResponse.json(
      { error: data.message ?? "Unable to initialize payment" },
      { status: 502 },
    );
  }

  return NextResponse.json({
    authorizationUrl: data.data.authorization_url,
    reference,
  });
}
