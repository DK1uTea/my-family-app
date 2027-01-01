import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { apiError } from "@/app/api/_shared/error-response";
import { API_URL } from "@/lib/constant";

function socketTokenError(status: number, key: string) {
  const response = apiError(status, key);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function handleSocketToken() {
  const cookieStore = await cookies();
  const token = cookieStore.get("accessToken")?.value;

  if (!token) {
    return socketTokenError(401, "AUTH_SESSION_INVALID");
  }

  try {
    const upstream = await fetch(`${API_URL}/auth/socket-token`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}`, "Cache-Control": "no-store" },
      cache: "no-store",
      redirect: "manual",
    });
    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return socketTokenError(502, "BACKEND_UNREACHABLE");
  }
}
