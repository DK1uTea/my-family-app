import type { NextRequest } from "next/server";
import { proxySession } from "./session-proxy";

export function handleRefreshToken(req: NextRequest) {
  return proxySession(req, "refresh-token");
}
