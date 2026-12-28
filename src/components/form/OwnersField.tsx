"use client";

import { useFieldArray, useFormContext } from "react-hook-form";
import { MAX_EXTRA_OWNERS, type CreditFormValues } from "@/lib/schema";
import { TextField } from "./fields";

/** The first owner is required; a small + button adds as many more as needed. */
export function OwnersField({ disabled }: { disabled?: boolean }) {
  const { control } = useFormContext<CreditFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: "extraOwners" });

  return (
    <fieldset className="space-y-5">
      <legend className="text-base font-bold text-deep-navy">Owners, Partners or Officers</legend>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="owner1.name" label="Name" autoComplete="off" required />
        <TextField name="owner1.title" label="Title" autoComplete="off" required />
      </div>
      {fields.map((field, i) => (
        <div key={field.id} role="group" aria-label={`Additional person ${i + 1}`} className="relative grid gap-5 sm:grid-cols-2">
          <TextField name={`extraOwners.${i}.name`} label="Name" autoComplete="off" required />
          <TextField name={`extraOwners.${i}.title`} label="Title" autoComplete="off" required />
          <button
            type="button"
            onClick={() => remove(i)}
            disabled={disabled}
            aria-label={`Remove additional person ${i + 1}`}
            className="absolute -top-2 right-0 px-1 py-2 text-sm font-semibold text-deep-navy underline underline-offset-2 hover:text-modern-blue"
          >
            Remove
          </button>
        </div>
      ))}
      {fields.length < MAX_EXTRA_OWNERS && (
        <button
          type="button"
          onClick={() => append({ name: "", title: "" })}
          disabled={disabled}
          aria-label="Add an additional owner, partner or officer (optional)"
          className="group flex min-h-11 items-center gap-2 text-sm font-semibold text-deep-navy hover:text-modern-blue"
        >
          <span className="flex size-7 items-center justify-center rounded-full border border-modern-blue text-modern-blue transition-colors group-hover:bg-modern-blue group-hover:text-white">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          Add additional <span className="-ml-1 font-normal text-steel-blue">(optional)</span>
        </button>
      )}
    </fieldset>
  );
}
