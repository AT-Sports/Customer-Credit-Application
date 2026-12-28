"use client";

import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import {
  ACCEPT,
  ALLOWED_DESCRIPTION,
  MAX_FILE_BYTES,
  MAX_FILES,
  attachmentKind,
  checkAttachment,
  extensionOf,
  formatBytes,
  type AttachmentKind,
} from "@/lib/attachments";

import { ErrorText, RequiredMark } from "./fields";

export type PickedFile = {
  id: string;
  file: File;
  kind: AttachmentKind;
  /** Object URL for image thumbnails. */
  previewUrl?: string;
  /** Upload state (driven by the submit flow in a later step). */
  status: "ready" | "uploading" | "done" | "error";
  progress: number;
};

type Props = {
  files: PickedFile[];
  onChange: (files: PickedFile[]) => void;
  disabled?: boolean;
  /** Validation message from the form. */
  error?: string;
};

let nextId = 0;

export function AttachmentsField({ files, onChange, disabled, error }: Props) {
  const id = useId();
  const browseRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);

  // Revoke thumbnail URLs when the component goes away.
  const filesRef = useRef(files);
  filesRef.current = files;
  useEffect(
    () => () => filesRef.current.forEach((f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl)),
    [],
  );

  function addFiles(list: FileList | File[]) {
    const next = [...files];
    const found: string[] = [];
    let overLimit = 0;
    for (const file of Array.from(list)) {
      const duplicate = next.some(
        (f) => f.file.name === file.name && f.file.size === file.size && f.file.lastModified === file.lastModified,
      );
      if (duplicate) {
        found.push(`“${file.name}” is already attached.`);
        continue;
      }
      const problem = checkAttachment(file.name, file.size);
      if (problem === "type") {
        found.push(`“${file.name}” isn’t a supported file type. You can attach ${ALLOWED_DESCRIPTION}.`);
        continue;
      }
      if (problem === "empty") {
        found.push(`“${file.name}” is empty.`);
        continue;
      }
      if (problem === "size") {
        found.push(
          `“${file.name}” is ${formatBytes(file.size)}. Files must be ${formatBytes(MAX_FILE_BYTES)} or smaller.`,
        );
        continue;
      }
      if (next.length >= MAX_FILES) {
        overLimit++;
        continue;
      }
      const kind = attachmentKind(file.name)!;
      next.push({
        id: `f${++nextId}`,
        file,
        kind,
        previewUrl: kind === "image" ? URL.createObjectURL(file) : undefined,
        status: "ready",
        progress: 0,
      });
    }
    if (overLimit) {
      found.push(
        `You can attach up to ${MAX_FILES} files, so ${overLimit} ${overLimit === 1 ? "file wasn’t" : "files weren’t"} added.`,
      );
    }
    setProblems(found);
    if (next.length !== files.length) onChange(next);
  }

  function remove(target: PickedFile) {
    if (target.previewUrl) URL.revokeObjectURL(target.previewUrl);
    onChange(files.filter((f) => f.id !== target.id));
    setProblems([]);
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (!disabled && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  };

  const totalBytes = files.reduce((n, f) => n + f.file.size, 0);
  const full = files.length >= MAX_FILES;

  return (
    <div>
      <p id={`${id}-label`} className="text-base font-semibold text-charcoal">
        State tax exempt forms
        <RequiredMark required />
      </p>
      <p id={`${id}-hint`} className="mt-1 text-sm text-steel-blue">
        {ALLOWED_DESCRIPTION[0].toUpperCase() + ALLOWED_DESCRIPTION.slice(1)}. Up to {MAX_FILES} files, {formatBytes(MAX_FILE_BYTES)} each.
      </p>

      {/* Hidden native inputs */}
      <input
        ref={browseRef}
        type="file"
        multiple
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          if (e.target.files?.length) addFiles(e.target.files);
          e.target.value = ""; // allow picking the same file again after removing it
        }}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          if (e.target.files?.length) addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div
        role="button"
        data-field="taxFileCount"
        tabIndex={disabled || full ? -1 : 0}
        aria-labelledby={`${id}-label ${id}-cta`}
        aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
        aria-disabled={disabled || full || undefined}
        onClick={() => !disabled && !full && browseRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !disabled && !full) {
            e.preventDefault();
            browseRef.current?.click();
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false);
        }}
        onDrop={onDrop}
        className={[
          "mt-2 flex min-h-36 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors",
          disabled || full
            ? "cursor-not-allowed border-light-blue-gray bg-off-white opacity-60"
            : dragging
              ? "cursor-copy border-modern-blue bg-white"
              : "cursor-pointer border-light-blue-gray bg-off-white hover:border-modern-blue hover:bg-white",
        ].join(" ")}
      >
        <UploadIcon className={`size-8 ${dragging ? "text-modern-blue" : "text-steel-blue"}`} />
        <p id={`${id}-cta`} className="text-base font-semibold text-charcoal">
          {full ? (
            "File limit reached"
          ) : (
            <>
              <span className="inline-flex min-h-11 items-center rounded-md bg-modern-blue px-5 font-bold text-white">
                Upload tax exempt forms
              </span>
              <span className="mt-2 hidden text-center text-sm font-normal text-steel-blue sm:block">or drag files here</span>
            </>
          )}
        </p>
        {files.length > 0 && (
          <p className="text-sm text-steel-blue">
            {files.length} of {MAX_FILES} files · {formatBytes(totalBytes)}
          </p>
        )}
      </div>

      <ErrorText id={`${id}-error`} message={error} />

      {/* Phones: go straight to the camera. */}
      <button
        type="button"
        disabled={disabled || full}
        onClick={() => cameraRef.current?.click()}
        className="mt-2.5 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border-[1.5px] border-modern-blue bg-white px-4 text-base font-semibold text-deep-navy transition-colors hover:bg-off-white disabled:cursor-not-allowed disabled:border-light-blue-gray disabled:text-steel-blue sm:hidden"
      >
        <CameraIcon className="size-5" />
        Take a photo of the form
      </button>

      {problems.length > 0 && (
        <div role="alert" className="mt-3 rounded-lg border-[1.5px] border-error bg-white p-3 text-sm text-error">
          <div className="flex items-start justify-between gap-3">
            <ul className="space-y-1">
              {problems.map((p, i) => (
                <li key={i} className="font-medium">
                  {p}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setProblems([])}
              className="-m-1 shrink-0 rounded p-1 text-charcoal hover:text-error"
              aria-label="Dismiss file messages"
            >
              <CloseIcon className="size-4" />
            </button>
          </div>
        </div>
      )}

      {files.length > 0 && (
        <ul aria-label="Attached files" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {files.map((f) => (
            <FileTile key={f.id} item={f} onRemove={() => remove(f)} disabled={disabled} />
          ))}
        </ul>
      )}
    </div>
  );
}

function FileTile({ item, onRemove, disabled }: { item: PickedFile; onRemove: () => void; disabled?: boolean }) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const showThumb = item.kind === "image" && item.previewUrl && !thumbFailed;
  const ext = extensionOf(item.file.name).toUpperCase() || "FILE";
  const showProgress = item.status === "uploading" || item.status === "done";

  return (
    <li className="relative overflow-hidden rounded-lg border border-light-blue-gray bg-white">
      <div className="relative flex aspect-[4/3] items-center justify-center bg-off-white">
        {showThumb ? (
          // eslint-disable-next-line @next/next/no-img-element -- local object URL
          <img
            src={item.previewUrl}
            alt=""
            className="size-full object-cover"
            onError={() => setThumbFailed(true)} // e.g. HEIC in browsers that can't display it
          />
        ) : (
          <div className="flex flex-col items-center gap-1 text-steel-blue">
            <FileIcon className="size-9" />
            <span className="text-xs font-bold tracking-wide">{ext}</span>
          </div>
        )}
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled || item.status === "done" || item.status === "uploading"}
          aria-label={`Remove ${item.file.name}`}
          className="absolute right-1 top-1 flex size-11 items-center justify-center rounded-full disabled:hidden"
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-charcoal/85 text-off-white shadow transition-colors hover:bg-charcoal">
            <CloseIcon className="size-4" />
          </span>
        </button>
      </div>
      <div className="px-2.5 py-2">
        <p className="truncate text-sm font-medium text-charcoal" title={item.file.name}>
          {item.file.name}
        </p>
        <p className="text-xs text-steel-blue">
          {formatBytes(item.file.size)}
          {item.status === "done" && " · Uploaded"}
          {item.status === "error" && <span className="font-semibold text-error"> · Upload failed</span>}
        </p>
      </div>
      {showProgress && (
        <div
          role="progressbar"
          aria-label={`Uploading ${item.file.name}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(item.progress)}
          className="h-1.5 bg-light-blue-gray/50"
        >
          <div className="h-full bg-modern-blue transition-[width]" style={{ width: `${item.progress}%` }} />
        </div>
      )}
    </li>
  );
}

// --- Icons (inline so there's no icon dependency) ----------------------------

type IconProps = { className?: string };
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function UploadIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} {...stroke}>
      <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
    </svg>
  );
}
function CameraIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} {...stroke}>
      <path d="M4 8h3l2-3h6l2 3h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}
function FileIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} {...stroke}>
      <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z" />
      <path d="M14 3v5h5" />
    </svg>
  );
}
function CloseIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round">
      <path d="M5.5 5.5l9 9m0-9l-9 9" />
    </svg>
  );
}
