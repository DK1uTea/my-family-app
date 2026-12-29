import { API_URL } from "@/lib/constant";
import { type NextRequest, NextResponse } from "next/server";
import { apiError } from "@/app/api/_shared/error-response";
import { upstreamErrorResponse } from "./upstream-error";

export async function handleRegistrationToken(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return apiError(400, "AUTH_REGISTRATION_CREDENTIALS_MISSING");
    }

    const response = await fetch(`${API_URL}/auth/registration-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });

    const result = await response.json();
    const status = result?.status ?? response.status;
    if (status >= 400) return upstreamErrorResponse(result, status);

    const accessToken = result?.data?.accessToken ?? result?.accessToken;
    if (typeof accessToken !== "string" || !accessToken) {
      return apiError(401, "AUTH_LOGIN_INVALID_CREDENTIALS");
    }

    return NextResponse.json({ accessToken }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Registration token error:", error);
    return apiError(500, "INTERNAL_SERVER_ERROR");
  }
}
