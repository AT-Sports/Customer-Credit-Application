/** DEV ONLY: the application PDF with sample data. Add ?masked=1 for the applicant's copy. 404 in production. */
import { renderCreditApplicationPdf } from "@/lib/pdf/render";
import { sampleProps } from "@/lib/pdf/sample";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (process.env.NODE_ENV === "production") return new Response("Not found", { status: 404 });
  const masked = new URL(request.url).searchParams.has("masked");
  const pdf = await renderCreditApplicationPdf({ ...sampleProps(), masked });
  return new Response(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": "inline", "Cache-Control": "no-store" },
  });
}
