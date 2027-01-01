export type PageResult<T> = {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
};

type ApiEnvelope<T> = { data: T; meta?: { requestId?: string } };
type ApiError = { error?: { message?: string; code?: string } };

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const normalizedPath = path.replace(/^\/+/, "");
  if (!normalizedPath || normalizedPath.split("/").some((part) => part === "..")) {
    throw new Error("Invalid API path.");
  }

  let response: Response;
  try {
    response = await fetch(`/api/backend/${normalizedPath}`, {
      ...init,
      cache: "no-store",
      credentials: "same-origin",
    });
  } catch {
    throw new Error("Could not reach AppGuard. Check your connection and try again.");
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as ApiError | null;
    throw new Error(
      payload?.error?.message ??
        `The request failed with status ${response.status}.`,
    );
  }
  if (response.status === 204) return undefined as T;

  const payload = (await response.json()) as ApiEnvelope<T>;
  if (!payload || !("data" in payload)) {
    throw new Error("The AppGuard API returned an invalid response.");
  }
  return payload.data;
}
