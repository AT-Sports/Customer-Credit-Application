"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { emptyFormValues, type CreditData, type CreditFormValues } from "@/lib/schema";

/**
 * Saves answers to localStorage as the customer types (never files,
 * signatures, consents, the tax ID or the bank account number) and restores them on the next visit, so a dropped connection or
 * closed tab doesn't lose their work.
 */
const STORAGE_KEY = "atsports-credit-application:v1";
const SAVE_DELAY_MS = 500;
/** Drafts older than this are ignored. */
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

type Draft = { savedAt: number; values: Partial<CreditFormValues> };

/** Sensitive or must-redo answers: these never touch the browser's storage. */
const NOT_SAVED: (keyof CreditFormValues)[] = [
  "ein", "bankAccount", "taxFileCount", "agreeTerms", "agreeEsign",
  "signer1", "signer2", "guarantor1", "guarantor2", "website",
];

function read(): Draft | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const draft = JSON.parse(raw) as Draft;
    if (!draft || typeof draft.savedAt !== "number" || typeof draft.values !== "object") return null;
    if (Date.now() - draft.savedAt > MAX_AGE_MS) return null;
    return draft;
  } catch {
    return null;
  }
}

function write(values: object) {
  try {
    const copy: Record<string, unknown> = { ...values };
    for (const key of NOT_SAVED) delete copy[key];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ savedAt: Date.now(), values: copy }));
  } catch {
    // Private browsing / storage full: autosave is a convenience, carry on without it.
  }
}

export function hasDraft(): boolean {
  return read() !== null;
}

export function clearDraft() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

/** Merge a saved draft over empty values, keeping only known fields of the right type. */
function merge(saved: Partial<CreditFormValues>): CreditFormValues {
  const base = emptyFormValues();
  const out: Record<string, unknown> = { ...base };
  for (const [key, empty] of Object.entries(base)) {
    const value = (saved as Record<string, unknown>)[key];
    if (value === undefined || NOT_SAVED.includes(key as keyof CreditFormValues)) continue;
    if (empty && typeof empty === "object" && !Array.isArray(empty)) {
      // Nested section (product details, court counts): merge field by field.
      out[key] = { ...empty, ...(typeof value === "object" && value ? value : {}) };
    } else if (Array.isArray(empty) ? Array.isArray(value) : typeof value === typeof empty) {
      out[key] = value;
    }
  }
  return out as CreditFormValues;
}

/** True when the draft has anything the customer actually typed or picked. */
function hasContent(values: object): boolean {
  const ignore = new Set<string>(NOT_SAVED);
  const check = (v: unknown): boolean =>
    Array.isArray(v) ? v.length > 0 : v && typeof v === "object" ? Object.values(v).some(check) : Boolean(v);
  return Object.entries(values).some(([k, v]) => !ignore.has(k) && check(v));
}

export function useAutosave(methods: UseFormReturn<CreditFormValues, unknown, CreditData>) {
  const { control, reset } = methods;
  const [restoredAt, setRestoredAt] = useState<Date | null>(null);
  const ready = useRef(false);
  const values = useWatch({ control });

  // Restore once, after hydration (localStorage isn't available on the server).
  useEffect(() => {
    const draft = read();
    if (draft && hasContent(draft.values)) {
      reset(merge(draft.values));
      setRestoredAt(new Date(draft.savedAt));
    }
    ready.current = true;
  }, [reset]);

  // Save shortly after the customer stops typing.
  useEffect(() => {
    if (!ready.current) return;
    const timer = window.setTimeout(() => write(values), SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [values]);

  const startOver = useCallback(() => {
    clearDraft();
    reset(emptyFormValues());
    setRestoredAt(null);
  }, [reset]);

  return { restoredAt, startOver, hasContent: hasContent(values) };
}
