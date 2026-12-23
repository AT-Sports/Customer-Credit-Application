import "server-only";

/** Cloudflare Turnstile (optional bot check), on when TURNSTILE_ENABLED=true. */
export function turnstileEnabled(): boolean {
  return process.env.TURNSTILE_ENABLED === "true" && Boolean(process.env.TURNSTILE_SECRET_KEY);
}

export async function verifyTurnstile(token: string | undefined, ip: string): Promise<boolean> {
  if (!token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({
        secret: process.env.TURNSTILE_SECRET_KEY ?? "",
        response: token,
        ...(ip !== "unknown" ? { remoteip: ip } : {}),
      }),
    });
    const result = (await res.json()) as { success?: boolean; "error-codes"?: string[] };
    if (!result.success) console.warn("[turnstile] rejected:", result["error-codes"]);
    return Boolean(result.success);
  } catch (error) {
    console.error("[turnstile] verification request failed", error);
    return false;
  }
}
