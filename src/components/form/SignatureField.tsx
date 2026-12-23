"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useController } from "react-hook-form";
import SignaturePad from "signature_pad";
import type { CreditFormValues } from "@/lib/schema";
import { ErrorText, RequiredMark } from "./fields";

/**
 * Draw-to-sign pad (mouse, touch, stylus). The form value is a PNG data URL,
 * or "" when empty. Strokes are rescaled when the pad resizes (e.g. phone rotation).
 */
type SignaturePath = `${"signer1" | "signer2" | "guarantor1" | "guarantor2"}.signature`;

export function SignatureField({ name, label }: { name: SignaturePath; label: string }) {
  const id = useId();
  const { field, fieldState } = useController<CreditFormValues, SignaturePath>({ name });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const padRef = useRef<SignaturePad | null>(null);
  const [empty, setEmpty] = useState(true);

  // Keep the latest RHF callbacks without re-creating the pad.
  const onChangeRef = useRef(field.onChange);
  const onBlurRef = useRef(field.onBlur);
  onChangeRef.current = field.onChange;
  onBlurRef.current = field.onBlur;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const pad = new SignaturePad(canvas, {
      penColor: "#202528",
      minWidth: 0.8,
      maxWidth: 2.6,
      backgroundColor: "rgba(0,0,0,0)",
    });
    padRef.current = pad;
    let size = { w: 0, h: 0 };

    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height || (width === size.w && height === size.h)) return;
      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      const data = pad.toData();
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.getContext("2d")!.scale(ratio, ratio);
      pad.clear();
      if (data.length && size.w) {
        const sx = width / size.w;
        const sy = height / size.h;
        pad.fromData(
          data.map((group) => ({
            ...group,
            points: group.points.map((p) => ({ ...p, x: p.x * sx, y: p.y * sy })),
          })),
        );
      }
      size = { w: width, h: height };
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const onEnd = () => {
      const isEmpty = pad.isEmpty();
      setEmpty(isEmpty);
      onChangeRef.current(isEmpty ? "" : pad.toDataURL("image/png"));
      onBlurRef.current();
    };
    pad.addEventListener("endStroke", onEnd);

    return () => {
      observer.disconnect();
      pad.removeEventListener("endStroke", onEnd);
      pad.off();
      padRef.current = null;
    };
  }, []);

  // If the form is reset elsewhere (e.g. "Start over"), wipe the pad too.
  useEffect(() => {
    if (!field.value && padRef.current && !padRef.current.isEmpty()) {
      padRef.current.clear();
      setEmpty(true);
    }
  }, [field.value]);

  const clear = () => {
    padRef.current?.clear();
    setEmpty(true);
    field.onChange("");
    canvasRef.current?.focus();
  };

  const error = fieldState.error?.message;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p id={`${id}-label`} className="text-base font-semibold text-charcoal">
          {label}
          <RequiredMark required />
        </p>
        <button
          type="button"
          onClick={clear}
          disabled={empty}
          className="shrink-0 rounded px-1 text-sm font-semibold text-deep-navy underline underline-offset-2 hover:text-modern-blue disabled:cursor-not-allowed disabled:text-steel-blue disabled:no-underline"
        >
          Clear<span className="sr-only"> signature</span>
        </button>
      </div>
      <p id={`${id}-hint`} className="mt-1 text-sm text-steel-blue">
        Sign with your finger, a stylus, or your mouse.
      </p>
      <div
        className={[
          "relative mt-1.5 aspect-[2/1] w-full max-w-lg overflow-hidden rounded-lg border-[1.5px] bg-white",
          "has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-modern-blue",
          error ? "border-error" : "border-light-blue-gray",
        ].join(" ")}
      >
        {/* Signature line (behind the canvas) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-5 bottom-[22%] flex items-end gap-2">
          <span className="text-lg leading-none text-steel-blue">×</span>
          <span className="mb-0.5 h-px flex-1 bg-light-blue-gray" />
        </div>
        {empty && (
          <p
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[30%] text-center text-base text-steel-blue"
          >
            Sign here
          </p>
        )}
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="img"
          data-field={name}
          aria-describedby={[`${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ")}
          aria-invalid={error ? true : undefined}
          aria-roledescription="signature pad"
          aria-label={`${label} pad, ${empty ? "empty" : "signed"}`}
          className="absolute inset-0 size-full cursor-crosshair touch-none focus-visible:outline-none"
        />
      </div>
      <ErrorText id={`${id}-error`} message={error} />
    </div>
  );
}
