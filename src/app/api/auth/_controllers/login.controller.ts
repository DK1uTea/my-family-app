import type { NextRequest } from "next/server";
import { proxySession } from "./session-proxy";

export function handleLogin(req: NextRequest) {
  return proxySession(req, "login");
}
