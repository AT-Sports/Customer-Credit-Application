export type StoredFile = { name: string; size: number };

/** Where submissions are saved. Dropbox in production; a local folder in development without Dropbox keys. */
export interface Storage {
  readonly kind: "dropbox" | "local";
  /** Configured root folder, e.g. "/Finance/Credit Applications". */
  readonly root: string;
  /**
   * Return the folder at `path`, creating it if needed. Matching is
   * case-insensitive and the existing folder's own spelling is returned.
   */
  ensureFolder(path: string): Promise<string>;
  /** A URL the browser can POST the file bytes to (no credentials needed). Never overwrites. */
  createUploadLink(path: string): Promise<string>;
  /** Upload bytes from the server. Never overwrites; returns the final path. */
  upload(path: string, contents: Buffer): Promise<string>;
  /** Files (not folders) directly inside `folder`. */
  listFiles(folder: string): Promise<StoredFile[]>;
  /** A link to open the folder (needs a Dropbox sign-in with access). */
  folderLink(path: string): Promise<string>;
}
