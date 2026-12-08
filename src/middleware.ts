import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

// First gate only: bounces logged-out visitors before a dashboard page renders.
// The real check (org exists, is active, owns the event) happens in lib/auth.ts on every request.
export async function middleware(req: NextRequest) {
  const token = req.cookies.get("gp_session")?.value;
  const wantAdmin = req.nextUrl.pathname.startsWith("/admin");
  let role: unknown = null;
  if (token) {
    try {
      const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.SESSION_SECRET));
      role = payload.role;
    } catch {}
  }
  if (wantAdmin && role !== "admin") return NextResponse.redirect(new URL("/admin/login", req.url));
  if (!wantAdmin && role !== "org") return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(req.nextUrl.pathname)}`, req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*", "/admin", "/admin/((?!login).*)"] };
