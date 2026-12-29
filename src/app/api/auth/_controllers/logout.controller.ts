import { type NextRequest, NextResponse } from "next/server";
import { proxySession } from "./session-proxy";

export async function handleLogout(req: NextRequest) {
  const upstream = await proxySession(req, "logout");
  if (upstream.ok) return upstream;

  // Sign the browser out even when the gateway cannot revoke the session.
  const response = NextResponse.json({ status: 200, message: "OK" });
  response.cookies.delete("accessToken");
  response.cookies.delete("refreshToken");
  return response;
}
