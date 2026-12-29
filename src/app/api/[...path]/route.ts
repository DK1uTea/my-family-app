import { type NextRequest, NextResponse } from "next/server";
import { API_URL } from "@/lib/constant";
import { apiError } from "@/app/api/_shared/error-response";
import { usesSecureCookies } from "@/app/api/_shared/proxy-cookies";

function setPreferenceCookies(body: ArrayBuffer, req: NextRequest, response: NextResponse) {
  try {
    const { data } = JSON.parse(new TextDecoder().decode(body));
    const settings = data?.settings;
    const locale = typeof settings?.preferredLanguage === "string"
      ? settings.preferredLanguage.toLowerCase()
      : undefined;
    const theme = settings?.appearance ?? settings?.theme;
    const appearance = typeof theme === "string" ? theme.toLowerCase() : undefined;
    const options = { secure: usesSecureCookies(req), path: "/", maxAge: 60 * 60 * 24 * 365 };

    if (locale === "en" || locale === "vi") {
      response.cookies.set("preferredLanguage", locale, { ...options, sameSite: "strict" });
      response.cookies.set("NEXT_LOCALE", locale, { ...options, sameSite: "lax", maxAge: options.maxAge * 10 });
    }

    if (appearance === "dark" || appearance === "light") {
      response.cookies.set("appearance", appearance, { ...options, sameSite: "lax" });
    }
  } catch {
    // A response without preferences still passes through unchanged.
  }
}

async function fetchUpstream(url: string, init: RequestInit, retry: boolean) {
  try {
    return await fetch(url, init);
  } catch (error) {
    if (!retry) throw error;
    return fetch(url, init);
  }
}

async function handler(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const targetPath = path.map(encodeURIComponent).join("/");
  const targetUrl = `${API_URL}/${targetPath}${req.nextUrl.search}`;
  const headers = new Headers();
  const accessToken = req.cookies.get("accessToken")?.value;

  for (const name of ["x-user-identifier", "x-lang", "content-type"]) {
    const value = req.headers.get(name);
    if (value !== null) headers.set(name, value);
  }

  const authorization = accessToken ? `Bearer ${accessToken}` : req.headers.get("authorization");
  if (authorization) headers.set("authorization", authorization);

  try {
    const upstream = await fetchUpstream(targetUrl, {
      method: req.method,
      headers,
      body: req.body === null ? undefined : await req.arrayBuffer(),
      cache: "no-store",
      redirect: "manual",
    }, req.method === "GET" || req.method === "HEAD");

    const syncPreferences = targetPath === "users/me" && req.method === "GET" && upstream.ok;
    const preferences = syncPreferences ? await upstream.arrayBuffer() : undefined;
    const response = new NextResponse(preferences ?? upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
    if (preferences) setPreferenceCookies(preferences, req, response);
    return response;
  } catch {
    return apiError(502, "BACKEND_UNREACHABLE");
  }
}

export const GET = handler;
export const HEAD = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
