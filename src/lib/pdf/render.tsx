import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { renderToBuffer } from "@react-pdf/renderer";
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

/** e.g. "Credit Application - Acme Courts - CR-20260922-7K3Q.pdf" */
export function creditApplicationFileName(company: string, submissionId: string): string {
  return `Credit Application - ${sanitizeName(company, 80)} - ${submissionId}.pdf`;
}

/** True for the application PDF saved under this reference number. */
export function isApplicationPdf(fileName: string, submissionId: string): boolean {
  return fileName.startsWith("Credit Application - ") && fileName.includes(` - ${submissionId}`);
}
