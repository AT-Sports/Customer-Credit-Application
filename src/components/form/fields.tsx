"use client";

import { useId, type ReactNode } from "react";
import { get, useFormContext, useWatch, type FieldError, type Path } from "react-hook-form";
import type { CreditFormValues } from "@/lib/schema";

type FieldName = Path<CreditFormValues>;

function useFieldError(name: FieldName): string | undefined {
  const {
    formState: { errors },
  } = useFormContext<CreditFormValues>();
  return (get(errors, name) as FieldError | undefined)?.message;
}

function describedBy(...ids: unknown[]) {
  const value = ids.filter(Boolean).join(" ");
  return value || undefined;
}

export function RequiredMark({ required }: { required?: boolean }) {
  if (!required) {
    return <span className="ml-1.5 text-sm font-normal text-steel-blue">(optional)</span>;
  }
  return (
    <>
      <span aria-hidden="true" className="ml-0.5 text-modern-blue">
        *
      </span>
      <span className="sr-only"> (required)</span>
    </>
  );
}

export function ErrorText({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-error">
      <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-0.5 size-4 shrink-0" fill="currentColor">
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 100-16 8 8 0 000 16zm-.75-11.5a.75.75 0 011.5 0v4a.75.75 0 01-1.5 0v-4zM10 14.75a1 1 0 100-2 1 1 0 000 2z"
          clipRule="evenodd"
        />
      </svg>
      {message}
    </p>
  );
}

export function HintText({ id, children }: { id: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1 text-sm text-steel-blue">
      {children}
    </p>
  );
}

// ---------------------------------------------------------------------------

type TextFieldProps = {
  name: FieldName;
  label: string;
  required?: boolean;
  hint?: ReactNode;
  type?: "text" | "email" | "tel" | "number" | "date";
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  placeholder?: string;
  className?: string;
  min?: number | string;
  max?: number | string;
  /** Leave out the “(optional)” tag when the group heading already says it. */
  hideOptional?: boolean;
};

export function TextField({
  name,
  label,
  required,
  hint,
  type = "text",
  autoComplete,
  inputMode,
  placeholder,
  className,
  min,
  max,
  hideOptional,
}: TextFieldProps) {
  const { register } = useFormContext<CreditFormValues>();
  const id = useId();
  const error = useFieldError(name);
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-base font-semibold text-charcoal">
        {label}
        {(required || !hideOptional) && <RequiredMark required={required} />}
      </label>
      <HintText id={`${id}-hint`}>{hint}</HintText>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        inputMode={inputMode}
        placeholder={placeholder}
        min={min}
        max={max}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint && `${id}-hint`, error && `${id}-error`)}
        className="field-input mt-1.5"
        // Stop the mouse wheel from silently changing number inputs.
        onWheel={type === "number" ? (e) => e.currentTarget.blur() : undefined}
        {...register(name)}
      />
      <ErrorText id={`${id}-error`} message={error} />
    </div>
  );
}

type TextAreaFieldProps = Omit<TextFieldProps, "type" | "inputMode" | "min" | "max" | "hideOptional"> & {
  rows?: number;
  footer?: ReactNode;
};

export function TextAreaField({
  name,
  label,
  required,
  hint,
  autoComplete,
  placeholder,
  className,
  rows = 3,
  footer,
}: TextAreaFieldProps) {
  const { register } = useFormContext<CreditFormValues>();
  const id = useId();
  const error = useFieldError(name);
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-base font-semibold text-charcoal">
        {label}
        <RequiredMark required={required} />
      </label>
      <HintText id={`${id}-hint`}>{hint}</HintText>
      <textarea
        id={id}
        rows={rows}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint && `${id}-hint`, error && `${id}-error`)}
        className="field-input mt-1.5 resize-y leading-relaxed"
        {...register(name)}
      />
      <div className="flex items-start justify-between gap-3">
        <ErrorText id={`${id}-error`} message={error} />
        {footer}
      </div>
    </div>
  );
}

type SelectFieldProps = {
  name: FieldName;
  label: string;
  required?: boolean;
  hint?: ReactNode;
  placeholder: string;
  options: readonly { value: string; label: string }[];
  autoComplete?: string;
  className?: string;
  /** Visually hide the label (it's still read by screen readers). */
  srOnlyLabel?: boolean;
};

export function SelectField({
  name,
  label,
  required,
  hint,
  placeholder,
  options,
  autoComplete,
  className,
  srOnlyLabel,
}: SelectFieldProps) {
  const { register } = useFormContext<CreditFormValues>();
  const id = useId();
  const error = useFieldError(name);
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className={srOnlyLabel ? "sr-only" : "block text-base font-semibold text-charcoal"}
      >
        {label}
        {!srOnlyLabel && <RequiredMark required={required} />}
      </label>
      <HintText id={`${id}-hint`}>{hint}</HintText>
      <select
        id={id}
        autoComplete={autoComplete}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint && `${id}-hint`, error && `${id}-error`)}
        className={`field-input ${srOnlyLabel ? "" : "mt-1.5"}`}
        {...register(name)}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ErrorText id={`${id}-error`} message={error} />
    </div>
  );
}

// ---------------------------------------------------------------------------

type ChoiceGroupProps = {
  name: FieldName;
  legend: string;
  options: readonly string[];
  required?: boolean;
  /** Leave the "(optional)" tag off, e.g. when the hint already explains what's needed. */
  hideOptionalTag?: boolean;
  hint?: ReactNode;
  /** Grid columns at the sm breakpoint and up. Always 2 columns on phones unless `stack`. */
  columns?: 2 | 3 | 4 | 5;
  /** One option per row on phones (for long labels). */
  stack?: boolean;
  className?: string;
  /** Optional smaller supporting text shown under an option. */
  descriptions?: Partial<Record<string, string>>;
};

const smColumns = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-4", 5: "sm:grid-cols-5" };

const optionClass = (error: string | undefined) =>
  [
    "flex min-h-12 cursor-pointer select-none items-center gap-3 rounded-lg border-[1.5px] bg-white px-3.5 py-2.5 text-base text-charcoal transition-colors",
    "hover:border-steel-blue",
    "has-checked:border-modern-blue has-checked:bg-off-white has-checked:font-semibold has-checked:ring-1 has-checked:ring-modern-blue",
    "has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-modern-blue",
    error ? "border-error" : "border-light-blue-gray",
  ].join(" ");

function ChoiceGroup({
  kind,
  name,
  legend,
  options,
  required,
  hideOptionalTag,
  hint,
  columns = 2,
  stack,
  className,
  descriptions,
  action,
}: ChoiceGroupProps & { kind: "radio" | "checkbox"; action?: ReactNode }) {
  const { register } = useFormContext<CreditFormValues>();
  const id = useId();
  const error = useFieldError(name);
  return (
    <fieldset
      className={className}
      aria-describedby={describedBy(hint && `${id}-hint`, error && `${id}-error`)}
      aria-required={required || undefined}
    >
      <div className="flex items-baseline justify-between gap-3">
        <legend className="text-base font-semibold text-charcoal">
          {legend}
          {(required || !hideOptionalTag) && <RequiredMark required={required} />}
        </legend>
        {action}
      </div>
      <HintText id={`${id}-hint`}>{hint}</HintText>
      <div className={`mt-2 grid gap-2.5 ${stack ? "grid-cols-1" : "grid-cols-2"} ${smColumns[columns]}`}>
        {options.map((option) => (
          <label key={option} className={optionClass(error)}>
            <input
              type={kind}
              value={option}
              aria-invalid={error ? true : undefined}
              className="size-5 shrink-0 cursor-pointer accent-modern-blue focus-visible:outline-none"
              {...register(name)}
            />
            {descriptions?.[option] ? (
              <span className="flex flex-col leading-tight">
                <span>{option}</span>
                <span className="mt-0.5 text-xs font-normal text-steel-blue">{descriptions[option]}</span>
              </span>
            ) : (
              <span>{option}</span>
            )}
          </label>
        ))}
      </div>
      <ErrorText id={`${id}-error`} message={error} />
    </fieldset>
  );
}

type RadioGroupFieldProps = ChoiceGroupProps & {
  /** Show a "Clear" button once something is selected (for optional groups). */
  clearable?: boolean;
};

export function RadioGroupField({ clearable, ...props }: RadioGroupFieldProps) {
  const { control, setValue, formState } = useFormContext<CreditFormValues>();
  const value = useWatch({ control, name: props.name });
  const action =
    clearable && value ? (
      <button
        type="button"
        onClick={() => setValue(props.name, "", { shouldDirty: true, shouldValidate: formState.isSubmitted })}
        className="shrink-0 rounded px-1 text-sm font-semibold text-deep-navy underline underline-offset-2 hover:text-modern-blue"
      >
        Clear<span className="sr-only"> {props.legend} selection</span>
      </button>
    ) : undefined;
  return <ChoiceGroup kind="radio" action={action} {...props} />;
}

/** Multi-select group; the field value is an array of the checked options. */
export function CheckboxGroupField(props: ChoiceGroupProps) {
  return <ChoiceGroup kind="checkbox" {...props} />;
}

type CheckboxFieldProps = {
  name: FieldName;
  label: ReactNode;
  required?: boolean;
};

export function CheckboxField({ name, label, required }: CheckboxFieldProps) {
  const { register } = useFormContext<CreditFormValues>();
  const id = useId();
  const error = useFieldError(name);
  return (
    <div>
      <label
        htmlFor={id}
        className={[
          "flex cursor-pointer items-start gap-3 rounded-lg border-[1.5px] bg-white p-3.5 text-base text-charcoal transition-colors",
          "has-checked:border-modern-blue has-checked:bg-off-white",
          "has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-modern-blue",
          error ? "border-error" : "border-light-blue-gray",
        ].join(" ")}
      >
        <input
          id={id}
          type="checkbox"
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 size-5 shrink-0 cursor-pointer accent-modern-blue focus-visible:outline-none"
          {...register(name)}
        />
        <span>
          {label}
          {required && <RequiredMark required />}
        </span>
      </label>
      <ErrorText id={`${id}-error`} message={error} />
    </div>
  );
}

/** Read-only value displayed like a field (e.g. auto-computed answers). */
export function ReadOnlyField({ label, value, hint }: { label: string; value: string; hint?: ReactNode }) {
  const id = useId();
  return (
    <div>
      <p id={`${id}-label`} className="text-base font-semibold text-charcoal">
        {label}
      </p>
      <p
        role="status"
        aria-labelledby={`${id}-label`}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-1.5 inline-flex min-h-12 items-center rounded-lg border-[1.5px] border-dashed border-light-blue-gray bg-off-white px-3.5 text-base font-semibold text-charcoal"
      >
        {value}
      </p>
      <HintText id={`${id}-hint`}>{hint}</HintText>
    </div>
  );
}
