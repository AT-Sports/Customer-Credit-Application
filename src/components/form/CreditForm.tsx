"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { FormProvider, useForm, useWatch, type FieldErrors, type Path, type Resolver } from "react-hook-form";
import { AUTHORIZATION_TEXT, ESIGN_TEXT, GOVERNING_LAW_TEXT, GUARANTY_TEXT, PAYMENT_POLICY } from "@/lib/agreement";
import {
  COURT_TYPES,
  ORGANIZATION_TYPES,
  PAYMENT_TERMS,
  REVIEW_TIME,
  TAX_NOTE,
  TAX_STATUSES,
  US_STATES,
  YES_NO,
} from "@/lib/options";
import {
  creditSchema,
  emptyFormValues,
  guarantyIncluded,
  guarantyRequired,
  type CreditData,
  type CreditFormValues,
} from "@/lib/schema";
import {
  CheckboxField,
  RadioGroupField,
  ReadOnlyField,
  SelectField,
  TextAreaField,
  TextField,
} from "./fields";
import { AttachmentsField, type PickedFile } from "./AttachmentsField";
import { OwnersField } from "./OwnersField";
import { SectionCard } from "./SectionCard";
import { LAST_STEP, SECTIONS } from "./sections";
import { StepProgress, type StepStatus } from "./StepProgress";
import { Confirmation } from "./Confirmation";
import { SignatureField } from "./SignatureField";
import { Turnstile } from "./Turnstile";
import { clearDraft, hasDraft, useAutosave } from "./useAutosave";
import { useSubmission, type SubmitPhase } from "./useSubmission";

const resolver = zodResolver(creditSchema) as unknown as Resolver<CreditFormValues, unknown, CreditData>;

const stateOptions = US_STATES.map((s) => ({ value: s.code, label: s.name }));

const section = (id: string) => SECTIONS.find((s) => s.id === id)!;
const stepIndex = (id: string) => SECTIONS.findIndex((s) => s.id === id);

const STEP_KEY = "atsports-credit-application:step:v2";
const NO_FILES: PickedFile[] = [];
const FIELD_SELECTOR = "input[name], select[name], textarea[name], [data-field]";

/** Count leaf error messages in an RHF errors object (nested product sections included). */
function countErrors(node: unknown): number {
  if (!node || typeof node !== "object") return 0;
  if (typeof (node as { message?: unknown }).message === "string") return 1;
  return Object.entries(node).reduce((n, [key, child]) => (key === "ref" ? n : n + countErrors(child)), 0);
}

export function CreditForm({ turnstileSiteKey }: { turnstileSiteKey?: string | null }) {
  const methods = useForm<CreditFormValues, unknown, CreditData>({
    resolver,
    defaultValues: emptyFormValues(),
    mode: "onTouched",
    shouldFocusError: false, // we scroll/focus in DOM order ourselves (see onInvalid)
  });
  const { control, handleSubmit, setValue, formState } = methods;
  const formRef = useRef<HTMLFormElement>(null);
  const [attachments, setAttachments] = useState<PickedFile[]>([]);
  const [submitted, setSubmitted] = useState<CreditData | null>(null);
  const submitErrorRef = useRef<HTMLDivElement>(null);
  const autosave = useAutosave(methods);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [step, setStep] = useState(0);
  const progressRef = useRef<HTMLDivElement>(null);

  // Remember which step the customer was on, alongside the autosaved answers.
  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(STEP_KEY));
      if (hasDraft() && saved > 0 && saved <= LAST_STEP) setStep(saved);
    } catch {
      // storage unavailable: start at step 1
    }
  }, []);
  useEffect(() => {
    try {
      window.localStorage.setItem(STEP_KEY, String(step));
    } catch {
      // ignore
    }
  }, [step]);

  const values = useWatch({ control });
  // Clear a field's error as soon as it's fixed, not only when the applicant leaves the field.
  useEffect(() => {
    const sub = methods.watch((_, { name, type }) => {
      if (type === "change" && name && methods.getFieldState(name).error) void methods.trigger(name);
    });
    return () => sub.unsubscribe();
  }, [methods]);

  const llc = guarantyRequired(values);
  const withGuaranty = guarantyIncluded(values);
  const taxExempt = values.taxStatus === "Tax Exempt";
  // Files only count while the company is tax exempt.
  const taxFiles = taxExempt ? attachments : NO_FILES;
  const submission = useSubmission(taxFiles, setAttachments);

  // Let the shared schema see how many tax exempt files are attached.
  useEffect(() => {
    if (methods.getValues("taxFileCount") === attachments.length) return;
    setValue("taxFileCount", attachments.length, { shouldValidate: attachments.length > 0 });
  }, [attachments.length, values.taxFileCount, setValue, methods]);

  const sectionStatus = useMemo(() => {
    const parsed = creditSchema.safeParse(values);
    const incomplete = new Set(parsed.success ? [] : parsed.error.issues.map((i) => String(i.path[0])));
    return Object.fromEntries(
      SECTIONS.map((s) => [
        s.id,
        {
          complete: !s.fields.some((f) => incomplete.has(f)),
          errorCount: s.fields.reduce((n, f) => n + countErrors(formState.errors[f]), 0),
        } satisfies StepStatus,
      ]),
    );
  }, [values, formState.errors]);

  const totalErrors = Object.values(sectionStatus).reduce((n, s) => n + s.errorCount, 0);

  const onValid = async (data: CreditData) => {
    setSubmitted(data);
    await submission.submit(data, turnstileToken);
    if (turnstileSiteKey) setTurnstileReset((n) => n + 1); // tokens are single-use
  };

  // Submitted: the saved draft is no longer needed.
  useEffect(() => {
    if (submission.phase === "done") clearDraft();
  }, [submission.phase]);

  const startOver = () => {
    if (!window.confirm("Clear all answers, files and signatures, and start a new application?")) return;
    autosave.startOver();
    attachments.forEach((f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl));
    setAttachments([]);
    setStep(0);
    window.scrollTo({ top: 0 });
  };

  // Bring a submission error into view.
  useEffect(() => {
    if (submission.phase === "error") submitErrorRef.current?.focus();
  }, [submission.phase]);

  // Overall upload progress, weighted by file size.
  const uploadTotal = taxFiles.reduce((n, f) => n + f.file.size, 0);
  const uploadDone = taxFiles.reduce((n, f) => n + (f.file.size * f.progress) / 100, 0);
  const uploadPercent = uploadTotal ? Math.round((uploadDone / uploadTotal) * 100) : 0;

  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Focus the first field with an error inside step `i` (in page order). */
  const focusFirstError = (i: number) => {
    const root = document.getElementById(SECTIONS[i].id);
    const first = Array.from(root?.querySelectorAll<HTMLElement>(FIELD_SELECTOR) ?? []).find((el) => {
      const name = el.getAttribute("name") ?? el.dataset.field;
      return name ? Boolean(methods.getFieldState(name as Path<CreditFormValues>).error) : false;
    });
    if (!first) return;
    first.scrollIntoView({ block: "center", behavior: reduceMotion() ? "auto" : "smooth" });
    first.focus({ preventScroll: true });
  };

  /** Show step `i`, bring the progress bar into view, and move focus for keyboard/screen-reader users. */
  const showStep = (i: number, focus: "heading" | "error" = "heading") => {
    flushSync(() => setStep(i)); // render the step now so it can be focused
    if (focus === "error") return focusFirstError(i);
    const top = progressRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) window.scrollTo({ top: window.scrollY + top - 16, behavior: reduceMotion() ? "auto" : "smooth" });
    document.getElementById(`${SECTIONS[i].id}-heading`)?.focus({ preventScroll: true });
  };

  /** Validate one step's fields with the shared schema (same rules as Submit). */
  const validateStep = (i: number) => methods.trigger(SECTIONS[i].fields as Path<CreditFormValues>[]);

  /** Go to a step. Going back is always allowed; going forward validates each step on the way. */
  const goToStep = async (target: number) => {
    if (submission.busy || target === step) return;
    if (target < step) return showStep(target);
    for (let i = step; i < target; i++) {
      if (!(await validateStep(i))) {
        if (i === step) focusFirstError(i);
        else showStep(i, "error");
        return;
      }
    }
    showStep(target);
  };

  const onInvalid = (errors: FieldErrors<CreditFormValues>) => {
    const first = SECTIONS.findIndex((s) => s.fields.some((f) => errors[f]));
    if (first !== -1) showStep(first, "error");
  };

  // Enter / Next on earlier steps advances; only the last step actually submits.
  const onFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    if (step < LAST_STEP) {
      e.preventDefault();
      void goToStep(step + 1);
      return;
    }
    return handleSubmit(onValid, onInvalid)(e);
  };

  if (submission.phase === "done" && submission.result && submitted) {
    return <Confirmation result={submission.result} data={submitted} onStartOver={() => window.location.reload()} />;
  }

  const isLast = step === LAST_STEP;
  const next = SECTIONS[step + 1];

  return (
    <FormProvider {...methods}>
      <form
        ref={formRef}
        noValidate
        onSubmit={onFormSubmit}
        aria-describedby="form-intro"
        className="mx-auto max-w-5xl px-4 pb-12 pt-6 sm:px-6 sm:pt-8"
      >
        {/* Intro */}
        <div id="form-intro" className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold uppercase tracking-tight text-charcoal sm:text-[1.75rem] sm:leading-9">
              Credit Application
            </h1>
            <p className="mt-1 text-base text-steel-blue">
              Apply for an open credit account with AT Sports. {REVIEW_TIME}
            </p>
            <p className="mt-1.5 text-sm text-charcoal">
              <span className="font-semibold">Have ready:</span> Federal Tax ID, bank details, three trade references and,
              if you’re tax exempt, your state tax exempt forms.
            </p>
          </div>
          <button
            type="button"
            onClick={startOver}
            disabled={submission.busy || !(autosave.hasContent || attachments.length > 0)}
            title="Clear all answers and start a new application"
            className="mt-0.5 flex shrink-0 items-center gap-1.5 rounded-md border border-light-blue-gray bg-white px-2.5 py-1.5 text-sm font-semibold text-deep-navy transition-colors hover:border-steel-blue hover:text-charcoal disabled:cursor-not-allowed disabled:border-light-blue-gray/60 disabled:text-steel-blue/70"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 2.64-6.36L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            Start over
          </button>
        </div>

        {autosave.restoredAt && (
          <div role="status" className="mt-5 flex items-start gap-3 rounded-md border border-modern-blue bg-white p-3.5 text-sm text-charcoal">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-px size-5 shrink-0 text-modern-blue" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" />
            </svg>
            <p>
              We restored the answers you saved{" "}
              {autosave.restoredAt.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}.
              {" "}For your security, your tax ID, bank account number, files and signatures aren’t saved, so please add them again.{" "}
              <button type="button" onClick={startOver} className="font-semibold text-deep-navy underline underline-offset-2 hover:text-modern-blue">
                Start over
              </button>
            </p>
          </div>
        )}

        {/* Progress */}
        <div ref={progressRef} className="mt-6 sm:mt-8">
          <StepProgress
            steps={SECTIONS}
            current={step}
            status={sectionStatus}
            onSelect={(i) => void goToStep(i)}
            disabled={submission.busy}
          />
        </div>

        {/* Honeypot: hidden from people and assistive tech; bots tend to fill it. */}
        <div aria-hidden="true" className="absolute -left-[10000px] top-auto size-px overflow-hidden">
          <label>
            Website
            <input type="text" tabIndex={-1} autoComplete="off" {...methods.register("website")} />
          </label>
        </div>

        {/* Current step. All steps stay mounted (just hidden) so answers, attachments and the
            signature persist between steps. Locked while submitting so nothing changes mid-upload. */}
        <fieldset disabled={submission.busy} className="mt-5 min-w-0 sm:mt-6">
          <SectionCard section={section("company")} hidden={step !== stepIndex("company")}>
            <TextField name="company" label="Company name" autoComplete="organization" required />
            <TextAreaField name="tradeNames" label="Trade names" hint="List all trade names, d/b/a’s, divisions or subsidiaries." rows={2} />
            <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_12rem]">
              <TextField name="street" label="Street address" autoComplete="street-address" required />
              <TextField name="poBox" label="P.O. Box" autoComplete="off" />
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-x-3 gap-y-5 sm:grid-cols-[minmax(0,1fr)_12rem_9rem] sm:gap-x-5">
              <TextField name="city" label="City" autoComplete="address-level2" className="col-span-2 sm:col-span-1" required />
              <SelectField name="state" label="State" placeholder="Select…" options={stateOptions} autoComplete="address-level1" required />
              <TextField name="zip" label="ZIP" inputMode="numeric" autoComplete="postal-code" placeholder="12345" required />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField name="contactName" label="Account contact" autoComplete="name" required />
              <TextField name="email" label="Company email" type="email" inputMode="email" autoComplete="email" placeholder="name@company.com" required />
              <TextField name="phone" label="Company phone" type="tel" inputMode="tel" placeholder="(555) 555-5555" autoComplete="tel" required />
              <TextField name="fax" label="Company fax" type="tel" inputMode="tel" placeholder="(555) 555-5555" autoComplete="off" />
            </div>
            <RadioGroupField name="organizationType" legend="Organization type" options={ORGANIZATION_TYPES} columns={3} stack required />
            <div className="grid items-end gap-5 sm:grid-cols-3">
              <TextField name="ein" label="Federal Tax ID" hint="Not a Social Security number." inputMode="numeric" autoComplete="off" placeholder="12-3456789" required />
              <TextField name="duns" label="DUNS number" inputMode="numeric" autoComplete="off" />
              <TextField name="yearEstablished" label="Year established" inputMode="numeric" autoComplete="off" placeholder="YYYY" required />
            </div>
            <div className="border-t border-light-blue-gray pt-6">
              <OwnersField disabled={submission.busy} />
            </div>
          </SectionCard>
          <SectionCard section={section("tax")} hidden={step !== stepIndex("tax")}>
            <RadioGroupField name="taxStatus" legend="Tax status" hint={TAX_NOTE} options={TAX_STATUSES} className="sm:max-w-md" required />
            {taxExempt && (
              <div className="rounded-lg border-l-4 border-modern-blue bg-off-white p-4 sm:p-5">
                <AttachmentsField
                  files={attachments}
                  onChange={setAttachments}
                  disabled={submission.busy}
                  error={formState.errors.taxFileCount?.message}
                />
              </div>
            )}
            <RadioGroupField name="poRequired" legend="Purchase order number required?" options={YES_NO} className="sm:max-w-md" required />
            {values.poRequired === "Yes" && (
              <TextAreaField name="authorizedBuyers" label="Name(s) authorized to order" rows={2} required />
            )}
            <fieldset>
              <legend>
                <span className="block text-base font-bold text-deep-navy">Annual Projects</span>
                <span className="block text-base font-semibold text-charcoal">
                  Number of courts <span className="ml-0.5 text-sm font-normal text-steel-blue">(optional)</span>
                </span>
              </legend>
              <div className="mt-3 grid grid-cols-2 gap-5 sm:grid-cols-4">
                {COURT_TYPES.map((type) => (
                  <TextField key={type} name={`courts.${type}`} label={type} hideOptional inputMode="numeric" autoComplete="off" placeholder="0" />
                ))}
              </div>
            </fieldset>
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField name="creditAmount" label="Credit amount requested ($)" inputMode="decimal" autoComplete="off" placeholder="25,000" required />
              <ReadOnlyField label="Terms" value={PAYMENT_TERMS} />
            </div>
          </SectionCard>
          <SectionCard section={section("bank")} hidden={step !== stepIndex("bank")}>
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField name="bankName" label="Name of bank" autoComplete="off" required />
              <TextField name="bankOfficer" label="Bank officer" autoComplete="off" />
            </div>
            <AddressFields
              label="Bank address"
              names={{ address: "bankAddress", city: "bankCity", state: "bankState", zip: "bankZip" }}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField name="bankPhone" label="Bank phone" type="tel" inputMode="tel" placeholder="(555) 555-5555" autoComplete="off" required />
              <TextField name="bankFax" label="Bank fax" type="tel" inputMode="tel" placeholder="(555) 555-5555" autoComplete="off" />
            </div>
            <TextField
              name="bankAccount"
              label="Account number"
              hint="Used only to verify your bank reference. It isn’t saved in this browser or included in email."
              inputMode="numeric"
              autoComplete="off"
              className="sm:max-w-md"
              required
            />
          </SectionCard>
          <SectionCard section={section("references")} hidden={step !== stepIndex("references")}>
            {([1, 2, 3] as const).map((n) => (
              <fieldset key={n} className="space-y-5 border-t border-light-blue-gray/70 pt-6 first:border-t-0 first:pt-0">
                <legend className="float-left mb-4 w-full text-base font-bold text-deep-navy">Reference {n}</legend>
                <TextField name={`reference${n}.name`} label="Company name" autoComplete="off" className="clear-both" required />
                <AddressFields
                  label="Address"
                  names={{
                    address: `reference${n}.address`,
                    city: `reference${n}.city`,
                    state: `reference${n}.state`,
                    zip: `reference${n}.zip`,
                  }}
                />
                <div className="grid gap-5 sm:grid-cols-2">
                  <TextField name={`reference${n}.phone`} label="Phone" type="tel" inputMode="tel" placeholder="(555) 555-5555" autoComplete="off" required />
                  <TextField name={`reference${n}.fax`} label="Fax" type="tel" inputMode="tel" placeholder="(555) 555-5555" autoComplete="off" />
                </div>
              </fieldset>
            ))}
          </SectionCard>
          <SectionCard section={section("agreement")} hidden={step !== stepIndex("agreement")}>
            <div>
              <h3 className="text-base font-bold text-deep-navy">Credit terms and payment policy</h3>
              <dl className="mt-2 divide-y divide-light-blue-gray/70 rounded-lg border border-light-blue-gray">
                {PAYMENT_POLICY.map((p) => (
                  <div key={p.title} className="px-4 py-2.5 text-sm sm:flex sm:gap-4">
                    <dt className="w-40 shrink-0 font-semibold text-charcoal">{p.title}</dt>
                    <dd className="text-charcoal">{p.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <LegalText title="Authorization, governing law and jurisdiction" paragraphs={[AUTHORIZATION_TEXT, GOVERNING_LAW_TEXT]} />
            <CheckboxField name="agreeTerms" label="I have read and agree to the terms above, and I have authority to sign for the company." required />
            <CheckboxField name="agreeEsign" label={ESIGN_TEXT} required />

            <SignerFields name="signer1" heading="Company representative" withTitle />
            <CheckboxField name="hasSigner2" label="Add a second company representative" />
            {values.hasSigner2 && <SignerFields name="signer2" heading="Second company representative" withTitle />}

            <div className="space-y-6 border-t border-light-blue-gray pt-6">
              <div>
                <h3 className="text-lg font-bold text-charcoal">Personal guaranty</h3>
                <p className="mt-1 text-base text-steel-blue">
                  {llc ? "Required because your company is an LLC." : "Required for LLCs only. Other companies can choose to include one."}
                </p>
              </div>
              {!llc && <CheckboxField name="addGuaranty" label="Include a personal guaranty" />}
              {withGuaranty && (
                <>
                  <LegalText title="Guaranty terms" paragraphs={[GUARANTY_TEXT]} />
                  <SignerFields name="guarantor1" heading="Guarantor" />
                  <p className="text-sm text-steel-blue">
                    Please don’t enter a Social Security number anywhere on this form. If we need it, our finance team will call you.
                  </p>
                  <CheckboxField name="hasGuarantor2" label="Add a second guarantor" />
                  {values.hasGuarantor2 && <SignerFields name="guarantor2" heading="Second guarantor" />}
                </>
              )}
            </div>
          </SectionCard>
        </fieldset>

        {/* Actions */}
        <div className="mt-5 space-y-4">
          {isLast && formState.isSubmitted && totalErrors > 0 && (
            <div role="alert" className="rounded-md border border-error bg-white p-3.5 text-sm text-error">
              <p className="font-semibold">
                Please fix {totalErrors} {totalErrors === 1 ? "field" : "fields"} before submitting.
              </p>
              <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                {SECTIONS.filter((s) => sectionStatus[s.id].errorCount > 0).map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => showStep(stepIndex(s.id), "error")}
                      className="underline underline-offset-2"
                    >
                      {s.number}. {s.title} ({sectionStatus[s.id].errorCount})
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {submission.phase === "error" && submission.error && (
            <div
              ref={submitErrorRef}
              tabIndex={-1}
              role="alert"
              className="rounded-lg border-[1.5px] border-error bg-white p-3.5 text-base text-error focus:outline-none"
            >
              <p className="font-semibold">Your application hasn’t been submitted yet.</p>
              <p className="mt-1 text-sm">{submission.error}</p>
            </div>
          )}

          {submission.busy && (
            <div aria-live="polite" className="space-y-2">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <p className="font-semibold text-charcoal">{phaseLabel(submission.phase, taxFiles)}</p>
                {submission.phase === "uploading" && (
                  <p className="font-semibold text-charcoal tabular-nums">{uploadPercent}%</p>
                )}
              </div>
              <div
                role="progressbar"
                aria-label="Submission progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={submission.phase === "uploading" ? uploadPercent : undefined}
                className="h-2 overflow-hidden rounded-full bg-light-blue-gray/50"
              >
                <div
                  className={`h-full rounded-full bg-modern-blue transition-[width] duration-300 ${submission.phase === "uploading" ? "" : "animate-pulse"}`}
                  style={{ width: submission.phase === "uploading" ? `${uploadPercent}%` : submission.phase === "finishing" ? "100%" : "8%" }}
                />
              </div>
              {submission.phase === "uploading" && (
                <p className="text-sm text-steel-blue">Please keep this page open until the upload finishes.</p>
              )}
            </div>
          )}

          {isLast && turnstileSiteKey && (
            <Turnstile siteKey={turnstileSiteKey} onToken={setTurnstileToken} resetKey={turnstileReset} />
          )}

          <div className="flex items-center justify-between gap-3">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => void goToStep(step - 1)}
                disabled={submission.busy}
                className="flex min-h-12 items-center gap-2 rounded-md border border-light-blue-gray bg-white px-4 text-base font-semibold text-charcoal transition-colors hover:border-steel-blue disabled:cursor-not-allowed disabled:text-steel-blue sm:px-5"
              >
                <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5l-5 5 5 5" />
                </svg>
                Back
              </button>
            ) : (
              <span />
            )}

            {isLast ? (
              <button
                type="submit"
                disabled={submission.busy}
                aria-disabled={submission.busy}
                className="flex min-h-12 flex-1 items-center justify-center gap-2.5 rounded-md bg-modern-blue px-6 text-[1.1875rem] font-bold text-white transition-colors hover:bg-deep-navy focus-visible:bg-deep-navy disabled:cursor-wait disabled:bg-deep-navy sm:min-w-56 sm:flex-none"
              >
                {submission.busy && <Spinner />}
                {submission.busy ? "Submitting…" : submission.phase === "error" ? "Try again" : "Submit application"}
              </button>
            ) : (
              <button
                type="submit"
                className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md bg-modern-blue px-6 text-[1.1875rem] font-bold text-white transition-colors hover:bg-deep-navy focus-visible:bg-deep-navy sm:min-w-56 sm:flex-none"
              >
                <span>
                  Next<span className="hidden sm:inline">: {next.short}</span>
                </span>
                <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 5l5 5-5 5" />
                </svg>
              </button>
            )}
          </div>

          {isLast && <p className="text-sm text-steel-blue">Your signatures are dated automatically when you submit.</p>}
        </div>
      </form>
    </FormProvider>
  );
}

/** Scrollable legal copy; focusable so keyboard users can scroll it. */
function LegalText({ title, paragraphs }: { title: string; paragraphs: string[] }) {
  return (
    <div>
      <h3 className="text-base font-bold text-deep-navy">{title}</h3>
      <div
        role="region"
        aria-label={title}
        tabIndex={0}
        className="mt-2 max-h-72 space-y-3 overflow-y-auto rounded-lg border border-light-blue-gray bg-off-white p-4 text-sm leading-relaxed text-charcoal"
      >
        {paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    </div>
  );
}

/** Street address, city, state and ZIP for someone other than the applicant (no autofill). */
function AddressFields({
  label,
  names,
}: {
  label: string;
  names: Record<"address" | "city" | "state" | "zip", Path<CreditFormValues>>;
}) {
  return (
    <>
      <TextField name={names.address} label={label} autoComplete="off" required />
      <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-x-3 gap-y-5 sm:grid-cols-[minmax(0,1fr)_12rem_9rem] sm:gap-x-5">
        <TextField name={names.city} label="City" autoComplete="off" className="col-span-2 sm:col-span-1" required />
        <SelectField name={names.state} label="State" placeholder="Select…" options={stateOptions} autoComplete="off" required />
        <TextField name={names.zip} label="ZIP" inputMode="numeric" autoComplete="off" placeholder="12345" required />
      </div>
    </>
  );
}

function SignerFields({
  name,
  heading,
  withTitle,
}: {
  name: "signer1" | "signer2" | "guarantor1" | "guarantor2";
  heading: string;
  withTitle?: boolean;
}) {
  return (
    <div className="space-y-5">
      <h3 className="text-base font-bold text-deep-navy">{heading}</h3>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name={`${name}.printedName`} label="Printed name" autoComplete="off" required />
        {withTitle && <TextField name={`${name}.title`} label="Title" autoComplete="off" required />}
      </div>
      <SignatureField name={`${name}.signature`} label="Signature" />
    </div>
  );
}

function phaseLabel(phase: SubmitPhase, files: PickedFile[]): string {
  if (phase === "preparing") return "Preparing your submission…";
  if (phase === "finishing") return "Saving your application…";
  const done = files.filter((f) => f.status === "done").length;
  return `Uploading files (${done} of ${files.length} done)…`;
}

function Spinner() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 animate-spin" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.35" strokeWidth="3" />
      <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
