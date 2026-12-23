import { NextResponse } from "next/server";

// The shared layout normally loads every product. Admin documents use their own data.
export function proxy(request) {
  const headers = new Headers(request.headers);
  headers.set("x-nk-admin-document", "1");
  return NextResponse.next({ request: { headers } });
}
export const config = { matcher: ["/admin"] };
