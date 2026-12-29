import { type NextRequest, NextResponse } from "next/server";
import { apiError } from "@/app/api/_shared/error-response";
import { relayProxyCookies } from "@/app/api/_shared/proxy-cookies";
import { API_URL } from "@/lib/constant";

const forwardedHeaderNames = [
  "content-type",
  "cookie",
  "x-forwarded-for",
  "x-real-ip",
  "user-agent",
  "x-lang",
  "x-user-identifier",
];

export async function proxySession(req: NextRequest, action: "login" | "refresh-token" | "logout") {
  const headers = new Headers();
  for (const name of forwardedHeaderNames) {
    const value = req.headers.get(name);
    if (value !== null) headers.set(name, value);
  }

  try {
    const upstream = await fetch(`${API_URL}/auth/${action}`, {
      method: "POST",
      headers,
      body: req.body === null ? undefined : await req.text(),
      cache: "no-store",
      redirect: "manual",
    });
    const response = new NextResponse(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
    relayProxyCookies(req, upstream, response);
    return response;
  } catch {
    return apiError(502, "BACKEND_UNREACHABLE", {
      transportStatus: action === "login" ? 200 : undefined,
    });
  }
}
