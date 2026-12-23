import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { renderToBuffer } from "@react-pdf/renderer";
import { isoDateInNewYork } from "@/lib/format";
import { sanitizeName } from "@/lib/names";
import { CreditApplicationPdf, type CreditApplicationPdfProps } from "./CreditApplicationPdf";

const LOGO_PATH = path.join(process.cwd(), "public", "at-sports-logo-black.png");

async function loadLogo(): Promise<Buffer | null> {
  try {
    return await readFile(LOGO_PATH);
  } catch {
    return null; // no logo file yet → wordmark
  }
}

export async function renderCreditApplicationPdf(props: Omit<CreditApplicationPdfProps, "logo">): Promise<Buffer> {
  const logo = await loadLogo();
  return renderToBuffer(<CreditApplicationPdf {...props} logo={logo} />);
}

/** e.g. "Credit Application - Acme Courts - 2026-09-22.pdf" */
export function creditApplicationFileName(company: string, submittedAt: Date): string {
  return `Credit Application - ${sanitizeName(company, 80)} - ${isoDateInNewYork(submittedAt)}.pdf`;
}
