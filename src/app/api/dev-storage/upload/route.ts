/**
 * DEV ONLY: stands in for a Dropbox temporary upload link when Dropbox keys
 * aren't configured. Streams the request body into ./.local-dropbox.
 */
import { createWriteStream } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import { availableLocalPath, localPathFor } from "@/lib/storage/local";
import { verifyToken } from "@/lib/server/token";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") return new Response("Not found", { status: 404 });
  const claim = verifyToken<{ path: string }>("local-upload", new URL(request.url).searchParams.get("t"));
  if (!claim || !request.body) return new Response("Invalid upload link", { status: 403 });

  const target = await availableLocalPath(localPathFor(claim.path));
  await mkdir(path.dirname(target), { recursive: true });
  await pipeline(Readable.fromWeb(request.body as unknown as NodeReadableStream), createWriteStream(target));
  return Response.json({ name: path.basename(target) });
}
