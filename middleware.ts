import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === "/Resume.pdf") {
    return NextResponse.redirect(new URL("/resume.pdf", request.url), 308);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/Resume.pdf"],
};
