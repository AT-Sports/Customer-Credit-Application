/** Fictional applicant for the dev-only previews. */
import { deflateSync, crc32 } from "node:zlib";
import type { CreditData } from "@/lib/schema";

/** A small scribble PNG standing in for a signature. */
function scribble(): string {
  const w = 300, h = 100;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let i = 0; i < 4000; i++) {
    const t = i / 4000;
    const x = Math.round(20 + t * 250), y = Math.round(50 + Math.sin(t * 40) * 26 * (1 - t * 0.7));
    for (let dx = 0; dx < 3; dx++) for (let dy = 0; dy < 3; dy++) {
      const o = (y + dy) * (w * 4 + 1) + 1 + (x + dx) * 4;
      raw.set([32, 37, 40, 255], o);
    }
  }
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 6, 0, 0, 0], 8);
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", head), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0)),
  ]);
  return `data:image/png;base64,${png.toString("base64")}`;
}

export function sampleProps() {
  const signature = scribble();
  const ref = (n: number) => ({ name: `Sample Supplier ${n}`, address: `${n}00 Market St`, city: "Atlanta", state: "GA", zip: "30303", phone: "(555) 555-0110", fax: "" });
  const data: CreditData = {
    company: "Example Court Builders LLC", tradeNames: "Example Courts", street: "100 Sample Road", poBox: "",
    city: "Atlanta", state: "GA", zip: "30303", contactName: "Jordan Sample", phone: "(555) 555-0100", fax: "", email: "jordan@example.com",
    organizationType: "LLC", ein: "00-1234567", duns: "", yearEstablished: "2014",
    owner1: { name: "Jordan Sample", title: "Managing Member" }, extraOwners: [{ name: "Casey Sample", title: "Member" }, { name: "Riley Sample", title: "Officer" }],
    taxStatus: "Tax Exempt", taxFileCount: 1, poRequired: "Yes", authorizedBuyers: "Jordan Sample, Casey Sample",
    courts: { Tennis: "12", Pickleball: "30", Basketball: "4", Other: "" }, creditAmount: "25,000",
    bankName: "Sample Bank", bankAddress: "1 Bank Plaza", bankCity: "Atlanta", bankState: "GA", bankZip: "30303", bankPhone: "(555) 555-0120", bankFax: "", bankAccount: "000123456789", bankOfficer: "",
    reference1: ref(1), reference2: ref(2), reference3: ref(3),
    agreeTerms: true, agreeEsign: true,
    signer1: { printedName: "Jordan Sample", title: "Managing Member", signature }, hasSigner2: false,
    signer2: { printedName: "", title: "", signature: "" },
    addGuaranty: true, guarantor1: { printedName: "Jordan Sample", title: "", signature }, hasGuarantor2: false,
    guarantor2: { printedName: "", title: "", signature: "" },
  };
  return {
    data,
    submissionId: "CR-20261222-7K3Q",
    submittedAt: new Date("2026-12-22T20:58:00Z"),
    attachments: [{ name: "Tax Exempt Form - CR-20261222-7K3Q - GA-ST5.pdf", kind: "document" as const }],
    ip: "203.0.113.10",
  };
}
