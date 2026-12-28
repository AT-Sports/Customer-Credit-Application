/**
 * Shared validation schema for the AT Sports Credit Application.
 * Imported by the client form (via zodResolver) and by the API routes, so the
 * rules are defined exactly once.
 */
import { z } from "zod";
import { ORGANIZATION_TYPES, TAX_STATUSES, US_STATES, YES_NO } from "./options";

const text = (label: string, max = 200) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, { error: `${label} is required` })
    .max(max, { error: `${label} must be ${max} characters or fewer` });

const optionalText = (label: string, max = 200) =>
  z.string().trim().max(max, { error: `${label} must be ${max} characters or fewer` }).default("");

const choice = <T extends readonly [string, ...string[]]>(options: T, message: string) =>
  z.enum(options, { error: message });

const hasAreaCode = (v: string) => v.replace(/\D/g, "").length >= 10;
const phone = (label: string) =>
  text(label, 40).refine(hasAreaCode, { error: "Enter a phone number with area code" });
const optionalPhone = (label: string) =>
  optionalText(label, 40).refine((v) => v === "" || hasAreaCode(v), { error: "Enter a number with area code" });

/** Optional whole number of courts. */
const courtCount = z.string().trim().regex(/^\d{0,5}$/, { error: "Enter a whole number" }).default("");

const stateCode = choice(US_STATES.map((s) => s.code) as unknown as readonly [string, ...string[]], "Select a state");
const zipCode = z.string().trim().regex(/^\d{5}(-\d{4})?$/, { error: "Enter a 5-digit ZIP code" });

const reference = (n: number) =>
  z.object({
    name: text(`Reference ${n} name`, 120),
    address: text(`Reference ${n} address`, 250),
    city: text(`Reference ${n} city`, 100),
    state: stateCode,
    zip: zipCode,
    phone: phone(`Reference ${n} phone`),
    fax: optionalPhone(`Reference ${n} fax`),
  });

/** A signer. Which ones are required is decided below, so blanks are allowed here. */
const signer = z.object({
  printedName: optionalText("Printed name", 120),
  title: optionalText("Title", 120),
  // PNG data URL from the signature pad.
  signature: z
    .string()
    .max(800_000, { error: "Signature image is too large. Clear it and sign again." })
    .regex(/^(|data:image\/png;base64,[A-Za-z0-9+/=]+)$/, { error: "Please sign in the box above" })
    .default(""),
});

/** Owners, partners or officers beyond the first. */
export const MAX_EXTRA_OWNERS = 9;

const baseSchema = z.object({
  // 1. Company
  company: text("Company name", 100),
  tradeNames: optionalText("Trade names", 400),
  street: text("Street address", 200),
  poBox: optionalText("P.O. Box", 40),
  city: text("City", 100),
  state: stateCode,
  zip: zipCode,
  contactName: text("Account contact", 120),
  phone: phone("Company phone"),
  fax: optionalPhone("Company fax"),
  email: z
    .string()
    .trim()
    .min(1, { error: "Company email is required" })
    .pipe(z.email({ error: "Enter a valid email address" })),

  // 2. Organization
  organizationType: choice(ORGANIZATION_TYPES, "Select an organization type"),
  ein: z.string().trim().regex(/^\d{2}-?\d{7}$/, { error: "Enter the 9-digit Federal Tax ID, like 12-3456789" }),
  duns: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{9}$/.test(v.replace(/[-\s]/g, "")), { error: "A DUNS number has 9 digits" })
    .default(""),
  yearEstablished: z
    .string()
    .trim()
    .regex(/^\d{4}$/, { error: "Enter a 4-digit year" })
    .refine((v) => Number(v) >= 1700 && Number(v) <= new Date().getFullYear() + 1, { error: "Enter a valid year" }),
  owner1: z.object({ name: text("Name", 120), title: text("Title", 120) }),
  extraOwners: z
    .array(
      z
        .object({ name: optionalText("Name", 120), title: optionalText("Title", 120) })
        // A row that was added but left blank is fine: it's dropped below.
        .refine((o) => Boolean(o.name) || !o.title, { path: ["name"], error: "Name is required" })
        .refine((o) => Boolean(o.title) || !o.name, { path: ["title"], error: "Title is required" }),
    )
    .max(MAX_EXTRA_OWNERS)
    .default([]),

  // 3. Tax status and ordering
  taxStatus: choice(TAX_STATUSES, "Select Taxable or Tax Exempt"),
  /** How many tax exempt files are attached. The server also counts the files it received. */
  taxFileCount: z.number().int().min(0).default(0),
  poRequired: choice(YES_NO, "Select Yes or No"),
  authorizedBuyers: optionalText("Authorized names", 500),
  courts: z.object({ Tennis: courtCount, Pickleball: courtCount, Basketball: courtCount, Other: courtCount }),
  creditAmount: z
    .string()
    .trim()
    .regex(/^\$?\s?(\d{1,3}(,\d{3})+|\d{1,9})(\.\d{2})?$/, { error: "Enter a dollar amount, like 25,000" })
    .refine((v) => Number(v.replace(/[^\d.]/g, "")) > 0, { error: "Enter an amount greater than 0" }),

  // 4. Bank
  bankName: text("Name of bank", 120),
  bankAddress: text("Bank address", 250),
  bankCity: text("Bank city", 100),
  bankState: stateCode,
  bankZip: zipCode,
  bankPhone: phone("Bank phone"),
  bankFax: optionalPhone("Bank fax"),
  bankAccount: z.string().trim().regex(/^[\d\s-]{4,34}$/, { error: "Enter the account number (digits only)" }),
  bankOfficer: optionalText("Bank officer", 120),

  // 5. Trade references
  reference1: reference(1),
  reference2: reference(2),
  reference3: reference(3),

  // 6. Agreement and signatures
  agreeTerms: z.literal(true, { error: "Please confirm you have read and agree to the terms" }),
  agreeEsign: z.literal(true, { error: "Please agree to sign electronically" }),
  signer1: signer,
  hasSigner2: z.boolean().default(false),
  signer2: signer,
  addGuaranty: z.boolean().default(false),
  guarantor1: signer,
  hasGuarantor2: z.boolean().default(false),
  guarantor2: signer,

  // Honeypot: real users never see or fill this.
  website: z.string().max(0).optional(),
});

type Loose = {
  organizationType?: string;
  addGuaranty?: boolean;
  hasSigner2?: boolean;
  hasGuarantor2?: boolean;
};

/** Every LLC signs the personal guaranty; other companies can choose to. */
export const guarantyRequired = (v: Loose) => v?.organizationType === "LLC";
export const guarantyIncluded = (v: Loose) => guarantyRequired(v) || Boolean(v?.addGuaranty);

const SIGNERS = {
  signer1: { on: () => true, title: true },
  signer2: { on: (v: Loose) => Boolean(v?.hasSigner2), title: true },
  guarantor1: { on: guarantyIncluded, title: false },
  guarantor2: { on: (v: Loose) => guarantyIncluded(v) && Boolean(v?.hasGuarantor2), title: false },
} as const;
type SignerKey = keyof typeof SIGNERS;

const always = { when: () => true };

let schema = baseSchema
  .refine((v) => v?.taxStatus !== "Tax Exempt" || (v?.taxFileCount ?? 0) > 0, {
    ...always,
    path: ["taxFileCount"],
    error: "Attach your state tax exempt forms",
  })
  .refine((v) => v?.poRequired !== "Yes" || Boolean(v?.authorizedBuyers), {
    ...always,
    path: ["authorizedBuyers"],
    error: "List the name(s) authorized to order",
  });

for (const key of Object.keys(SIGNERS) as SignerKey[]) {
  const { on, title } = SIGNERS[key];
  const need = (field: "printedName" | "title" | "signature", error: string) => {
    schema = schema.refine((v) => !on(v) || Boolean(v?.[key]?.[field]), { ...always, path: [key, field], error });
  };
  need("printedName", "Printed name is required");
  if (title) need("title", "Title is required");
  need("signature", "Please sign in the box above");
}

const blankSigner = () => ({ printedName: "", title: "", signature: "" });

/** Drops answers that no longer apply, so a hidden signature can never reach the PDF. */
export const creditSchema = schema.transform((v) => ({
  ...v,
  authorizedBuyers: v.poRequired === "Yes" ? v.authorizedBuyers : "",
  extraOwners: v.extraOwners.filter((o) => o.name),
  addGuaranty: guarantyIncluded(v),
  signer2: SIGNERS.signer2.on(v) ? v.signer2 : blankSigner(),
  guarantor1: SIGNERS.guarantor1.on(v) ? v.guarantor1 : blankSigner(),
  guarantor2: SIGNERS.guarantor2.on(v) ? v.guarantor2 : blankSigner(),
}));

export type CreditData = z.output<typeof creditSchema>;

/** What react-hook-form holds: "" or false until answered. */
type FormShape<T> = {
  [K in keyof T]-?: NonNullable<T[K]> extends boolean
    ? boolean
    : NonNullable<T[K]> extends number
      ? number
      : NonNullable<T[K]> extends string
        ? string
        : FormShape<NonNullable<T[K]>>;
};
export type CreditFormValues = FormShape<z.input<typeof baseSchema>>;

export function emptyFormValues(): CreditFormValues {
  const ref = () => ({ name: "", address: "", city: "", state: "", zip: "", phone: "", fax: "" });
  return {
    company: "", tradeNames: "", street: "", poBox: "", city: "", state: "", zip: "",
    contactName: "", phone: "", fax: "", email: "",
    organizationType: "", ein: "", duns: "", yearEstablished: "",
    owner1: { name: "", title: "" }, extraOwners: [],
    taxStatus: "", taxFileCount: 0, poRequired: "", authorizedBuyers: "",
    courts: { Tennis: "", Pickleball: "", Basketball: "", Other: "" }, creditAmount: "",
    bankName: "", bankAddress: "", bankCity: "", bankState: "", bankZip: "", bankPhone: "", bankFax: "", bankAccount: "", bankOfficer: "",
    reference1: ref(), reference2: ref(), reference3: ref(),
    agreeTerms: false, agreeEsign: false,
    signer1: blankSigner(), hasSigner2: false, signer2: blankSigner(),
    addGuaranty: false, guarantor1: blankSigner(), hasGuarantor2: false, guarantor2: blankSigner(),
    website: "",
  };
}
