import "server-only";

export function json<T>(body: T, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export const errorResponse = (message: string, status: number, headers?: Record<string, string>) =>
  json({ error: message }, status, headers);
