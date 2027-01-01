import { cookies } from "next/headers";

export const runtime = "nodejs";

const SESSION_COOKIE = "appguard_access";
const PUBLIC_PATHS = new Set([
  "auth/register",
  "auth/login",
  "auth/forgot-password",
  "auth/reset-password",
]);
const FORWARDED_HEADERS = [
  "accept",
  "content-type",
  "content-length",
  "idempotency-key",
  "x-request-id",
  "range",
] as const;

type RouteContext = { params: Promise<{ path: string[] }> };

function jsonError(status: number, code: string, message: string): Response {
  return Response.json(
    { error: { code, message } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function apiBase(): URL {
  const configured =
    process.env.APPGUARD_API_URL ??
    process.env.PUBLIC_API_URL ??
    "http://127.0.0.1:4000/api/v1";
  const url = new URL(configured);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error("APPGUARD_API_URL must be an HTTP(S) API base URL without credentials.");
  }
  return url;
}

function sessionToken(cookieHeader: string | null): string | undefined {
  const value = cookieHeader
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
  return value ? decodeURIComponent(value) : undefined;
}

function clearSession(response: Response): Response {
  response.headers.append(
    "Set-Cookie",
    `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${
      process.env.NODE_ENV === "production" ? "; Secure" : ""
    }`,
  );
  return response;
}

async function proxy(request: Request, context: RouteContext): Promise<Response> {
  const method = request.method.toUpperCase();
  const { path } = await context.params;
  if (
    path.length === 0 ||
    path.some((part) => !part || part === "." || part === ".." || /[/\\\0]/.test(part)) ||
    path[0] === "internal"
  ) {
    return jsonError(404, "RESOURCE_NOT_FOUND", "The requested resource was not found.");
  }

  const routePath = path.join("/");
  const publicRoute = PUBLIC_PATHS.has(routePath);
  const isUpload = method === "PUT" && /^uploads\/[0-9a-f-]{36}\/content$/i.test(routePath);
  if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
    const origin = request.headers.get("origin");
    if (!origin || origin !== new URL(request.url).origin) {
      return jsonError(403, "ORIGIN_NOT_ALLOWED", "The request origin is not allowed.");
    }
  }

  const cookieStore = await cookies();
  const token =
    sessionToken(request.headers.get("cookie")) ??
    cookieStore.get(SESSION_COOKIE)?.value;
  const uploadAuthorization = request.headers.get("authorization");
  if (!publicRoute && !isUpload && !token) {
    return jsonError(401, "AUTHENTICATION_REQUIRED", "Sign in to continue.");
  }
  if (isUpload && !/^Upload [A-Za-z0-9_-]{32,}$/.test(uploadAuthorization ?? "")) {
    return jsonError(401, "AUTHENTICATION_REQUIRED", "A valid upload capability is required.");
  }

  const upstreamUrl = apiBase();
  upstreamUrl.pathname = `${upstreamUrl.pathname.replace(/\/$/, "")}/${path
    .map(encodeURIComponent)
    .join("/")}`;
  upstreamUrl.search = new URL(request.url).search;

  const headers = new Headers();
  for (const name of FORWARDED_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (token && !publicRoute && !isUpload) {
    headers.set("Authorization", `Bearer ${token}`);
  } else if (isUpload) {
    headers.set("Authorization", uploadAuthorization!);
  }

  let upstream: Response;
  try {
    const init: RequestInit & { duplex?: "half" } = {
      method,
      headers,
      cache: "no-store",
    };
    if (method !== "GET" && method !== "HEAD" && request.body) {
      init.body = request.body;
      init.duplex = "half";
    }
    upstream = await fetch(upstreamUrl, init);
  } catch {
    return jsonError(503, "API_UNAVAILABLE", "The AppGuard API is temporarily unavailable.");
  }

  const responseHeaders = new Headers({ "Cache-Control": "no-store" });
  for (const name of ["content-type", "content-disposition", "x-request-id"] as const) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }

  if (routePath === "auth/login" && upstream.ok) {
    let body: Record<string, unknown>;
    try {
      body = (await upstream.json()) as Record<string, unknown>;
    } catch {
      return jsonError(502, "INVALID_API_RESPONSE", "The authentication service returned an invalid response.");
    }
    const data =
      body.data && typeof body.data === "object"
        ? (body.data as Record<string, unknown>)
        : undefined;
    const accessToken = data?.accessToken;
    const expiresIn = data?.expiresIn;
    if (
      typeof accessToken !== "string" ||
      typeof expiresIn !== "number" ||
      !Number.isInteger(expiresIn) ||
      expiresIn < 1 ||
      expiresIn > 3600
    ) {
      return jsonError(502, "INVALID_API_RESPONSE", "The authentication service returned an invalid session.");
    }
    const safeData = { ...data };
    delete safeData.accessToken;
    const response = Response.json(
      { ...body, data: safeData },
      { status: upstream.status, headers: responseHeaders },
    );
    response.headers.append(
      "Set-Cookie",
      `${SESSION_COOKIE}=${encodeURIComponent(accessToken)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${expiresIn}${
        process.env.NODE_ENV === "production" ? "; Secure" : ""
      }`,
    );
    return response;
  }

  if (routePath === "auth/logout") {
    return clearSession(
      new Response(upstream.body, {
        status: upstream.status,
        headers: responseHeaders,
      }),
    );
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export const GET = proxy;
export const HEAD = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
