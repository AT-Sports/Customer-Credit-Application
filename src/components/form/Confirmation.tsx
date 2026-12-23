"use client";

import { useEffect, useMemo, useRef } from "react";
import { PAYMENT_TERMS, REVIEW_TIME } from "@/lib/options";
import type { CreditData } from "@/lib/schema";
import type { CompleteResponse } from "@/lib/submission-api";

/** Shown after a successful submission: reference number, summary, and the customer's PDF copy. */
export function Confirmation({
  result,
  data,
  onStartOver,
}: {
  result: CompleteResponse;
  data: CreditData;
  onStartOver: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  const pdfUrl = useMemo(() => {
    const bytes = Uint8Array.from(atob(result.pdfBase64), (c) => c.charCodeAt(0));
    return URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  }, [result.pdfBase64]);
  useEffect(() => () => URL.revokeObjectURL(pdfUrl), [pdfUrl]);

  // Move focus to the confirmation so screen readers announce it.
  useEffect(() => {
    window.scrollTo({ top: 0 });
    headingRef.current?.focus();
  }, []);

  const summary: [string, string][] = [
    ["Company", data.company],
    ["Contact", data.contactName],
    ["Tax status", data.taxStatus],
    ...(data.taxStatus === "Non-Taxable"
      ? ([["Tax form", result.attachmentCount === 1 ? "1 file received" : `${result.attachmentCount} files received`]] as [string, string][])
      : []),
    ["Terms", PAYMENT_TERMS],
  ];

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="overflow-hidden rounded-xl border border-light-blue-gray bg-white shadow-[0_1px_2px_rgb(32_37_40/0.06)]">
        <div className="flex items-center gap-3 bg-deep-navy px-5 py-4 sm:px-6">
          <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-modern-blue text-white">
            <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.5}>
              <path d="M4.5 10.5l3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <h1 ref={headingRef} tabIndex={-1} className="text-xl font-bold text-off-white focus:outline-none">
            Thank you. Your application was submitted.
          </h1>
        </div>

        <div className="space-y-6 px-5 py-6 sm:px-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-steel-blue">Reference number</p>
            <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-charcoal">{result.submissionId}</p>
            <p className="mt-1 text-sm text-steel-blue">Please keep this number for any follow-up with AT Sports.</p>
          </div>

          <dl className="divide-y divide-light-blue-gray rounded-lg border border-light-blue-gray">
            {summary.map(([label, value]) => (
              <div key={label} className="flex gap-4 px-4 py-2.5 text-base">
                <dt className="w-32 shrink-0 text-steel-blue">{label}</dt>
                <dd className="min-w-0 font-medium text-charcoal [overflow-wrap:anywhere]">{value}</dd>
              </div>
            ))}
          </dl>

          <p className="text-base text-charcoal">
            {REVIEW_TIME} We’ll contact you if we need anything else, at{" "}
            <span className="font-semibold [overflow-wrap:anywhere]">{data.email}</span>.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href={pdfUrl}
              download={result.pdfFileName}
              className="flex min-h-14 items-center justify-center gap-2 rounded-lg bg-modern-blue px-6 text-[1.1875rem] font-bold text-white transition-colors hover:bg-deep-navy focus-visible:bg-deep-navy"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" />
              </svg>
              Download a copy (PDF)
            </a>
            <button
              type="button"
              onClick={onStartOver}
              className="flex min-h-14 items-center justify-center rounded-lg border-[1.5px] border-modern-blue bg-white px-6 text-base font-semibold text-deep-navy transition-colors hover:bg-off-white"
            >
              Start another application
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
