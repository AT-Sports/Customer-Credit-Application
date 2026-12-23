"use client";

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { postJson, runPool, uploadWithRetry } from "@/lib/client/upload";
import type { CreditData } from "@/lib/schema";
import type { CompleteResponse, InitResponse } from "@/lib/submission-api";
import type { PickedFile } from "./AttachmentsField";

export type SubmitPhase = "idle" | "preparing" | "uploading" | "finishing" | "done" | "error";

type Session = { token: string; submissionId: string; company: string };

const UPLOAD_CONCURRENCY = 3;
const UPLOAD_RETRIES = 2;

/**
 * Drives a submission: /init → direct uploads → /complete.
 * Pressing Submit again after a failure resumes: files already uploaded are
 * kept, and only the missing ones are retried (in the same Dropbox folder).
 */
export function useSubmission(files: PickedFile[], setFiles: Dispatch<SetStateAction<PickedFile[]>>) {
  const [phase, setPhase] = useState<SubmitPhase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CompleteResponse | null>(null);
  const session = useRef<Session | null>(null);
  const uploadUrls = useRef(new Map<string, string>());
  const inFlight = useRef(false);

  const busy = phase === "preparing" || phase === "uploading" || phase === "finishing";

  // Warn before closing the tab mid-upload.
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  const patch = useCallback(
    (id: string, changes: Partial<PickedFile>) =>
      setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...changes } : f))),
    [setFiles],
  );

  const submit = useCallback(
    async (data: CreditData, turnstileToken?: string | null) => {
      if (inFlight.current) return; // no double submits
      inFlight.current = true;
      setError(null);
      try {
        setPhase("preparing");
        const current = session.current;
        const sameSession = !!current && current.company === data.company;

        if (!sameSession) {
          // New submission (or company changed): everything goes into a fresh folder.
          uploadUrls.current.clear();
          setFiles((prev) => prev.map((f) => ({ ...f, status: "ready", progress: 0 })));
        }
        const pending = sameSession ? files.filter((f) => f.status !== "done") : files;
        const needLinks = pending.filter((f) => !uploadUrls.current.has(f.id));

        if (!sameSession || needLinks.length > 0) {
          const res = await postJson<InitResponse>("/api/submissions/init", {
            company: data.company,
            files: needLinks.map((f) => ({ id: f.id, name: f.file.name, size: f.file.size, type: f.file.type })),
            token: sameSession ? current!.token : undefined,
            website: data.website,
            turnstileToken: turnstileToken ?? undefined,
          });
          session.current = {
            token: res.token,
            submissionId: res.submissionId,
            company: data.company,
          };
          for (const u of res.uploads) uploadUrls.current.set(u.id, u.url);
        }

        if (pending.length > 0) {
          setPhase("uploading");
          const ok = await runPool(pending, UPLOAD_CONCURRENCY, async (f) => {
            patch(f.id, { status: "uploading", progress: 0 });
            try {
              await uploadWithRetry(uploadUrls.current.get(f.id)!, f.file, (p) => patch(f.id, { progress: p }), UPLOAD_RETRIES);
              patch(f.id, { status: "done", progress: 100 });
            } catch (e) {
              uploadUrls.current.delete(f.id); // get a fresh link next time
              patch(f.id, { status: "error" });
              throw e;
            }
          });
          const failed = pending.filter((_, i) => !ok[i]);
          if (failed.length > 0) {
            const list = failed.map((f) => `“${f.file.name}”`).join(", ");
            const one = failed.length === 1;
            setError(
              `${one ? "1 file" : `${failed.length} files`} couldn’t be uploaded: ${list}. ` +
                `Check your connection and press Try again, or remove ${one ? "it" : "them"} and choose a different file.`,
            );
            setPhase("error");
            return;
          }
        }

        setPhase("finishing");
        const done = await postJson<CompleteResponse>("/api/submissions/complete", {
          token: session.current!.token,
          data,
        });
        setResult(done);
        setPhase("done");
      } catch (e) {
        const message = e instanceof Error ? e.message : "Something went wrong. Please try again.";
        if (/expired/i.test(message)) session.current = null;
        setError(message);
        setPhase("error");
      } finally {
        inFlight.current = false;
      }
    },
    [files, patch, setFiles],
  );

  return { phase, busy, error, result, submit, submissionId: session.current?.submissionId ?? null };
}
