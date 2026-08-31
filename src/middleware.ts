import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const secret = new TextEncoder().encode(process.env.JWT_SECRET ?? "");

export async function middleware(request: NextRequest) {
  const token = request.cookies.get("opsflow_session")?.value;
  const loginUrl = new URL("/login", request.url);

  if (!token) return NextResponse.redirect(loginUrl);

  try {
    await jwtVerify(token, secret);
    return NextResponse.next();
  } catch {
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete("opsflow_session");
    return response;
  }
}

export const config = {
  matcher: ["/dashboard/:path*"]
};
