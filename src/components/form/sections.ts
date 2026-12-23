import type { CreditFormValues } from "@/lib/schema";

export type SectionMeta = {
  id: string;
  number: number;
  title: string;
  /** Compact label for the progress indicator. */
  short: string;
  /** One-line intro shown under the step title. */
  description: string;
  /** Top-level form keys owned by this step (validation on Next, errors, completion). */
  fields: (keyof CreditFormValues)[];
};

export const SECTIONS: SectionMeta[] = [
  {
    id: "company",
    number: 1,
    title: "Company Information",
    short: "Company",
    description: "Tell us about the company applying for credit.",
    fields: ["company", "tradeNames", "street", "poBox", "city", "state", "zip", "contactName", "phone", "fax", "email"],
  },
  {
    id: "organization",
    number: 2,
    title: "Organization Details",
    short: "Organization",
    description: "How the business is set up and who owns or runs it.",
    fields: ["organizationType", "ein", "duns", "yearEstablished", "owner1", "owner2"],
  },
  {
    id: "tax",
    number: 3,
    title: "Tax Status & Ordering",
    short: "Tax & Orders",
    description: "Your sales tax status, purchase order rules and the credit you need.",
    fields: ["taxStatus", "taxFileCount", "poRequired", "authorizedBuyers", "courts", "creditAmount"],
  },
  {
    id: "bank",
    number: 4,
    title: "Banking Information",
    short: "Bank",
    description: "The bank we can contact as a credit reference.",
    fields: ["bankName", "bankAddress", "bankPhone", "bankFax", "bankAccount", "bankOfficer"],
  },
  {
    id: "references",
    number: 5,
    title: "Trade References",
    short: "References",
    description: "Three suppliers or vendors you buy from on account.",
    fields: ["reference1", "reference2", "reference3"],
  },
  {
    id: "agreement",
    number: 6,
    title: "Agreement & Signature",
    short: "Sign",
    description: "Read the terms, then sign. An authorized officer, owner or manager member must sign.",
    fields: ["agreeTerms", "agreeEsign", "signer1", "hasSigner2", "signer2", "addGuaranty", "guarantor1", "hasGuarantor2", "guarantor2"],
  },
];

export const LAST_STEP = SECTIONS.length - 1;
