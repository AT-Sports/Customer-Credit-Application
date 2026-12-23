import { sanitizeName } from "@/lib/names";

export function joinPath(...parts: string[]): string {
  return "/" + parts.flatMap((p) => p.split("/")).filter(Boolean).join("/");
}

/** Throw unless `path` is strictly inside `root` (case-insensitive, like Dropbox). */
export function assertInsideRoot(path: string, root: string): void {
  const segments = path.split("/");
  const inside = path.toLowerCase().startsWith(root.toLowerCase() + "/");
  if (!inside || segments.some((s) => s === "." || s === "..")) {
    throw new Error(`Refusing to use a path outside the root folder: ${path}`);
  }
}

/** "2026-09-22_Riverside Park Tennis Center_7K3Q" */
export function submissionFolderName(isoDate: string, projectName: string, shortId: string): string {
  return sanitizeName(`${isoDate}_${sanitizeName(projectName, 60)}_${shortId}`, 100);
}

/** Sanitize a file name, keeping its extension. */
export function sanitizeFileName(name: string): string {
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot + 1).replace(/[^A-Za-z0-9]/g, "").slice(0, 10) : "";
  const base = sanitizeName(dot > 0 ? name.slice(0, dot) : name, 90);
  return ext ? `${base}.${ext}` : base;
}

/**
 * Sanitize and de-duplicate names case-insensitively (Dropbox is case-insensitive):
 * photo.jpg, photo.jpg → photo.jpg, photo-1.jpg. `taken` names are avoided too.
 */
export function uniqueFileNames(names: string[], taken: Iterable<string> = []): string[] {
  const used = new Set(Array.from(taken, (n) => n.toLowerCase()));
  return names.map((raw) => {
    const clean = sanitizeFileName(raw);
    const dot = clean.lastIndexOf(".");
    const base = dot > 0 ? clean.slice(0, dot) : clean;
    const ext = dot > 0 ? clean.slice(dot) : "";
    let candidate = clean;
    for (let n = 1; used.has(candidate.toLowerCase()); n++) candidate = `${base}-${n}${ext}`;
    used.add(candidate.toLowerCase());
    return candidate;
  });
}
