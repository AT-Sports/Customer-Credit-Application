import "server-only";
import { Dropbox, DropboxResponseError } from "dropbox";
import { env, refreshTokenHint } from "@/lib/server/env";
import type { Storage, StoredFile } from "./types";

const UPLOAD_LINK_SECONDS = 4 * 60 * 60; // Dropbox maximum

let clientPromise: Promise<Dropbox> | null = null;

/**
 * Dropbox client using the long-lived refresh token (the SDK refreshes access
 * tokens itself). On team accounts, API paths default to the member's own
 * folder, so we switch to the team root to reach shared folders such as
 * "/AT Sports Sales".
 */
function client(): Promise<Dropbox> {
  clientPromise ??= (async () => {
    const options = {
      clientId: env.dropboxAppKey,
      clientSecret: env.dropboxAppSecret,
      refreshToken: env.dropboxRefreshToken,
      fetch: globalThis.fetch.bind(globalThis),
    };
    const base = new Dropbox(options);
    const { result: account } = await base.usersGetCurrentAccount();
    const root = account.root_info;
    if (root.root_namespace_id !== root.home_namespace_id) {
      return new Dropbox({
        ...options,
        pathRoot: JSON.stringify({ ".tag": "root", root: root.root_namespace_id }),
      });
    }
    return base;
  })().catch((error) => {
    clientPromise = null; // retry on the next request
    if (/invalid_grant/.test(JSON.stringify((error as { error?: unknown })?.error ?? ""))) {
      console.error(`[dropbox] DROPBOX_REFRESH_TOKEN was rejected: ${refreshTokenHint()}.`);
    }
    throw error;
  });
  return clientPromise;
}

function summary(error: unknown): string {
  if (error instanceof DropboxResponseError) {
    const e = error.error as { error_summary?: string } | string;
    return typeof e === "string" ? e : (e?.error_summary ?? String(error.status));
  }
  return error instanceof Error ? error.message : String(error);
}

const isNotFound = (error: unknown) => /not_found/.test(summary(error));
const isConflict = (error: unknown) => /conflict/.test(summary(error));

export function createDropboxStorage(): Storage {
  return {
    kind: "dropbox",
    root: env.dropboxRootPath,

    async ensureFolder(path) {
      const dbx = await client();
      try {
        const { result } = await dbx.filesGetMetadata({ path });
        if (result[".tag"] !== "folder") throw new Error(`${path} exists but is not a folder`);
        return result.path_display ?? path;
      } catch (error) {
        if (!isNotFound(error)) throw new Error(`Dropbox: could not read ${path}: ${summary(error)}`);
      }
      try {
        const { result } = await dbx.filesCreateFolderV2({ path, autorename: false });
        return result.metadata.path_display ?? path;
      } catch (error) {
        // Someone else created it a moment ago: use theirs.
        if (isConflict(error)) {
          const { result } = await dbx.filesGetMetadata({ path });
          return result.path_display ?? path;
        }
        throw new Error(`Dropbox: could not create ${path}: ${summary(error)}`);
      }
    },

    async createUploadLink(path) {
      const dbx = await client();
      const { result } = await dbx.filesGetTemporaryUploadLink({
        commit_info: { path, mode: { ".tag": "add" }, autorename: true, mute: true },
        duration: UPLOAD_LINK_SECONDS,
      });
      return result.link;
    },

    async upload(path, contents) {
      const dbx = await client();
      const { result } = await dbx.filesUpload({ path, contents, mode: { ".tag": "add" }, autorename: true, mute: true });
      return result.path_display ?? path;
    },

    async listFiles(folder) {
      const dbx = await client();
      const files: StoredFile[] = [];
      let page = (await dbx.filesListFolder({ path: folder, limit: 200 })).result;
      for (;;) {
        for (const entry of page.entries) {
          if (entry[".tag"] === "file") files.push({ name: entry.name, size: entry.size });
        }
        if (!page.has_more) break;
        page = (await dbx.filesListFolderContinue({ cursor: page.cursor })).result;
      }
      return files.sort((a, b) => a.name.localeCompare(b.name));
    },

    /**
     * A plain dropbox.com link, never a shared link: these folders hold bank and tax
     * details, so only people who already have access to the folder can open it.
     */
    async folderLink(path) {
      return `https://www.dropbox.com/home${path.split("/").map(encodeURIComponent).join("/")}`;
    },
  };
}
