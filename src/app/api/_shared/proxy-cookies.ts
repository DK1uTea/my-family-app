import type { NextRequest, NextResponse } from "next/server";

export function usesSecureCookies(req: NextRequest) {
  const protocol = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  return req.nextUrl.protocol === "https:" || protocol === "https";
}

export function relayProxyCookies(req: NextRequest, upstream: Response, response: NextResponse) {
  const secure = usesSecureCookies(req);
  for (const cookie of upstream.headers.getSetCookie()) {
    // Bind the cookie to the frontend host and its public-facing protocol.
    const [pair, ...attributes] = cookie.split(";");
    const forwarded = attributes.filter((attribute) => !/^\s*(secure\s*$|domain\s*=)/i.test(attribute));
    if (secure) forwarded.push(" Secure");
    response.headers.append("set-cookie", [pair, ...forwarded].join(";"));
  }
}
