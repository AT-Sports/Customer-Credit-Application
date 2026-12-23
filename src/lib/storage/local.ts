import "server-only";
import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/server/env";
import { signToken } from "@/lib/server/token";
import type { Storage } from "./types";

/**
 * Development stand-in for Dropbox: mirrors the same folder structure under
 * ./.local-dropbox so the whole submit flow can be tried before Dropbox keys exist.
 */
export const LOCAL_ROOT_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), ".local-dropbox");

/** Dropbox-style path → absolute local path. */
export function localPathFor(dropboxPath: string): string {
  const abs = path.join(/* turbopackIgnore: true */ LOCAL_ROOT_DIR, ...dropboxPath.split("/").filter(Boolean));
  if (!abs.startsWith(LOCAL_ROOT_DIR + path.sep)) throw new Error("Path escapes local storage");
  return abs;
}

/** Existing entry in `dir` matching `name` case-insensitively, like Dropbox. */
async function findCaseInsensitive(dir: string, name: string): Promise<string | null> {
  try {
    return (await readdir(dir)).find((n) => n.toLowerCase() === name.toLowerCase()) ?? null;
  } catch {
    return null;
  }
}

/** "photo.jpg" → "photo (1).jpg" … until unused (Dropbox autorename style). */
export async function availableLocalPath(abs: string): Promise<string> {
  const dir = path.dirname(abs);
  const ext = path.extname(abs);
  const base = path.basename(abs, ext);
  let candidate = path.basename(abs);
  for (let n = 1; await findCaseInsensitive(dir, candidate); n++) candidate = `${base} (${n})${ext}`;
  return path.join(/* turbopackIgnore: true */ dir, candidate);
}

export function createLocalStorage(): Storage {
  return {
    kind: "local",
    root: env.dropboxRootPath,

    async ensureFolder(dropboxPath) {
      let current = LOCAL_ROOT_DIR;
      const actual: string[] = [];
      for (const segment of dropboxPath.split("/").filter(Boolean)) {
        const existing = await findCaseInsensitive(current, segment);
        const name = existing ?? segment;
        current = path.join(/* turbopackIgnore: true */ current, name);
        if (!existing) await mkdir(current, { recursive: true });
        actual.push(name);
      }
      return "/" + actual.join("/");
    },

    async createUploadLink(dropboxPath) {
      const token = signToken("local-upload", { path: dropboxPath }, 4 * 60 * 60 * 1000);
      return `/api/dev-storage/upload?t=${encodeURIComponent(token)}`;
    },

    async upload(dropboxPath, contents) {
      const target = await availableLocalPath(localPathFor(dropboxPath));
      await writeFile(target, contents);
      return "/" + path.relative(LOCAL_ROOT_DIR, target).split(path.sep).join("/");
    },

    async listFiles(folder) {
      const dir = localPathFor(folder);
      const names = await readdir(dir);
      const files = await Promise.all(
        names.map(async (name) => ({ name, info: await stat(path.join(/* turbopackIgnore: true */ dir, name)) })),
      );
      return files
        .filter((f) => f.info.isFile() && !f.name.startsWith("."))
        .map((f) => ({ name: f.name, size: f.info.size }))
        .sort((a, b) => a.name.localeCompare(b.name));
    },

    async folderLink(dropboxPath) {
      return `file://${localPathFor(dropboxPath)}`;
    },
  };
}
