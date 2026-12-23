/** Browser-side upload helpers: direct-to-Dropbox POSTs with progress, a small pool, and retries. */

export class UploadError extends Error {}

/** POST a file's bytes to a temporary upload link, reporting progress 0–100. */
export function uploadFile(url: string, file: File, onProgress: (percent: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.min(99, (e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new UploadError(`Upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new UploadError("Network error during upload"));
    xhr.ontimeout = () => reject(new UploadError("Upload timed out"));
    xhr.send(file);
  });
}

/** Upload with retries (2 retries = 3 attempts), waiting a little longer each time. */
export async function uploadWithRetry(
  url: string,
  file: File,
  onProgress: (percent: number) => void,
  retries = 2,
): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      onProgress(0);
      return await uploadFile(url, file, onProgress);
    } catch (error) {
      if (attempt >= retries) throw error;
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    }
  }
}

/** Run tasks with at most `limit` in flight. Resolves with each task's success. */
export async function runPool<T>(items: T[], limit: number, task: (item: T) => Promise<void>): Promise<boolean[]> {
  const results = new Array<boolean>(items.length).fill(false);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        try {
          await task(items[i]);
          results[i] = true;
        } catch {
          results[i] = false;
        }
      }
    }),
  );
  return results;
}

export async function postJson<T>(url: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("We couldn’t reach the server. Check your connection and try again.");
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error ?? `Something went wrong (${response.status}). Please try again.`);
  return payload as T;
}
