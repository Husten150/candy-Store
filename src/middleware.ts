// Route authorization is enforced in server components and route handlers using auth().
// Do not rely on client-side hiding for security.
import { NextResponse } from "next/server";

export function middleware() {
  return NextResponse.next();
}

export const config = {
  matcher: [],
};
