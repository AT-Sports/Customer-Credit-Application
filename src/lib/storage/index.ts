import "server-only";
import { dropboxConfigured, env } from "@/lib/server/env";
import { createDropboxStorage } from "./dropbox";
import { createLocalStorage } from "./local";
import type { Storage } from "./types";

let storage: Storage | null = null;

export function getStorage(): Storage {
  if (storage) return storage;
  if (dropboxConfigured()) {
    storage = createDropboxStorage();
  } else if (!env.isProduction) {
    console.warn("Dropbox keys not set: saving submissions to ./.local-dropbox (development only).");
    storage = createLocalStorage();
  } else {
    throw new Error("Dropbox is not configured (DROPBOX_APP_KEY, DROPBOX_APP_SECRET, DROPBOX_REFRESH_TOKEN, DROPBOX_ROOT_PATH).");
  }
  return storage;
}

export type { Storage, StoredFile } from "./types";
export { assertInsideRoot, joinPath, submissionFolderName, uniqueFileNames } from "./paths";
