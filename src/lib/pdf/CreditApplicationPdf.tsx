/**
 * Server-side PDF of a submitted Credit Application (@react-pdf/renderer).
 * Follows the order of the original PDF form; choices render as checked/empty boxes.
 */
import { Document, Image, Line, Page, Rect, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import type { AttachmentKind } from "@/lib/attachments";
import { BRAND, FORM_TITLE } from "@/lib/brand";
import { formatISODate, formatTimestamp, isoDateInNewYork } from "@/lib/format";
import { AUTHORIZATION_TEXT, ESIGN_TEXT, GOVERNING_LAW_TEXT, GUARANTY_TEXT, PAYMENT_POLICY } from "@/lib/agreement";
import {
  COMPANY_ADDRESS,
  COMPANY_EMAIL,
  COMPANY_PHONE,
  COURT_TYPES,
  ORGANIZATION_TYPES,
  PAYMENT_TERMS,
  TAX_STATUSES,
  US_STATES,
  YES_NO,
} from "@/lib/options";
import type { CreditData } from "@/lib/schema";

export type CreditApplicationPdfProps = {
  data: CreditData;
  submissionId: string;
  submittedAt: Date;
  attachments: { name: string; kind: AttachmentKind }[];
  /** Network address the application was sent from, printed with the signatures. */
  ip: string;
  /** Applicant's copy: show only the last digits of the tax ID and account number. */
  masked?: boolean;
  /** PNG/JPEG bytes or data URL for the header logo; falls back to a wordmark. */
  logo?: Buffer | string | null;
};

const LABEL_WIDTH = 132;

const s = StyleSheet.create({
  page: {
    paddingTop: 36,
    paddingBottom: 64,
    paddingHorizontal: 40,
    fontFamily: "Helvetica",
    fontSize: 9.5,
    color: BRAND.charcoal,
    // No page-level lineHeight: react-pdf drops `render` (page number) text when one is inherited.
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: BRAND.modernBlue,
    marginBottom: 14,
  },
  wordmark: { fontWeight: "bold", fontSize: 18, letterSpacing: 3, color: BRAND.charcoal },
  logo: { height: 42, width: 63, objectFit: "contain" },
  title: { fontWeight: "bold", fontSize: 16, lineHeight: 1.2, color: BRAND.charcoal, textAlign: "right", marginBottom: 3 },
  meta: { fontSize: 8.5, lineHeight: 1.3, color: BRAND.steelBlue, textAlign: "right" },
  metaStrong: { fontWeight: "bold", color: BRAND.charcoal },

  section: { marginBottom: 12 },
  sectionBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BRAND.deepNavy,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 2,
    marginBottom: 8,
  },
  sectionNumber: { fontWeight: "bold", fontSize: 10.5, color: BRAND.offWhite, marginRight: 6 },
  sectionTitle: { fontWeight: "bold", fontSize: 10.5, color: BRAND.offWhite },
  sectionBody: { paddingHorizontal: 4 },

  row: { flexDirection: "row", marginBottom: 7 },
  field: { paddingRight: 10 },
  label: { fontSize: 7.5, color: BRAND.steelBlue, fontWeight: "bold", marginBottom: 1.5, letterSpacing: 0.3 },
  value: { fontSize: 10, lineHeight: 1.35, color: BRAND.charcoal },
  empty: { fontSize: 10, color: BRAND.lightBlueGray },

  choiceRow: {
    flexDirection: "row",
    paddingVertical: 4,
    borderBottomWidth: 0.75,
    borderBottomColor: BRAND.lightBlueGray,
  },
  choiceLabel: { width: LABEL_WIDTH, fontWeight: "bold", fontSize: 9, lineHeight: 1.35, paddingTop: 1, paddingRight: 8 },
  choiceOptions: { flex: 1, flexDirection: "row", flexWrap: "wrap" },
  option: { flexDirection: "row", alignItems: "center", marginRight: 12, marginVertical: 1.5 },
  optionText: { fontSize: 9.5, lineHeight: 1.35, marginLeft: 4 },
  optionTextChecked: { fontSize: 9.5, lineHeight: 1.35, marginLeft: 4, fontWeight: "bold" },

  detailBox: {
    marginTop: 6,
    padding: 8,
    paddingTop: 6,
    borderWidth: 0.75,
    borderColor: BRAND.lightBlueGray,
    borderRadius: 2,
  },
  detailTitle: { fontWeight: "bold", fontSize: 9.5, color: BRAND.deepNavy, marginBottom: 2 },

  textBox: {
    borderWidth: 0.75,
    borderColor: BRAND.lightBlueGray,
    borderRadius: 2,
    padding: 8,
    fontSize: 10,
    lineHeight: 1.45,
  },

  fileRow: { flexDirection: "row", paddingVertical: 2.5 },
  fileName: { flexGrow: 1, flexShrink: 1 },
  fileIndex: { width: 18, color: BRAND.steelBlue },
  fileKind: { width: 52, color: BRAND.steelBlue, fontSize: 8.5, paddingTop: 1 },

  signatureBox: {
    height: 70,
    borderBottomWidth: 1,
    borderBottomColor: BRAND.charcoal,
    justifyContent: "flex-end",
    paddingBottom: 2,
  },
  signature: { height: 64, objectFit: "contain", objectPositionX: 0 },

  footer: {
    position: "absolute",
    left: 40,
    right: 40,
    bottom: 24,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingTop: 6,
    borderTopWidth: 0.75,
    borderTopColor: BRAND.lightBlueGray,
  },
  disclaimer: { flex: 1, fontSize: 7.5, color: BRAND.steelBlue, paddingRight: 24, lineHeight: 1.3 },
  footerRight: { alignItems: "flex-end" },
  pageNumber: { fontSize: 8, fontWeight: "bold", color: BRAND.charcoal, textAlign: "right", marginBottom: 1.5 },
  footerId: { fontSize: 7, color: BRAND.steelBlue, textAlign: "right" },
});

// ---------------------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------------------

function Box({ checked }: { checked: boolean }) {
  return (
    <Svg width={9} height={9} viewBox="0 0 9 9">
      <Rect x={0.5} y={0.5} width={8} height={8} stroke={BRAND.charcoal} strokeWidth={0.9} fill="none" />
      {checked && <Line x1={2} y1={2} x2={7} y2={7} stroke={BRAND.charcoal} strokeWidth={1.2} />}
      {checked && <Line x1={7} y1={2} x2={2} y2={7} stroke={BRAND.charcoal} strokeWidth={1.2} />}
    </Svg>
  );
}

function Section({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <View style={s.section}>
      {/* Keep a heading from being stranded at the bottom of a page. */}
      <View style={s.sectionBar} minPresenceAhead={70} wrap={false}>
        <Text style={s.sectionNumber}>{number}.</Text>
        <Text style={s.sectionTitle}>{title}</Text>
      </View>
      <View style={s.sectionBody}>{children}</View>
    </View>
  );
}

function Field({ label, value, width = "100%" }: { label: string; value?: string; width?: string }) {
  return (
    <View style={[s.field, { width }]}>
      <Text style={s.label}>{label.toUpperCase()}</Text>
      {value ? <Text style={s.value}>{value}</Text> : <Text style={s.empty}>—</Text>}
    </View>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <View style={s.row} wrap={false}>{children}</View>;
}

/** A labelled list of every option, with the selected one(s) checked — like the paper form. */
function Choices({
  label,
  options,
  selected,
  describe,
}: {
  label: string;
  options: readonly string[];
  selected: string | readonly string[];
  /** Extra text after an option, e.g. a court count. */
  describe?: (option: string) => string | undefined;
}) {
  const isChecked = (o: string) => (typeof selected === "string" ? selected === o : selected.includes(o));
  return (
    <View style={s.choiceRow} wrap={false}>
      <Text style={s.choiceLabel}>{label}</Text>
      <View style={s.choiceOptions}>
        {options.map((o) => {
          const checked = isChecked(o);
          const extra = checked ? describe?.(o) : undefined;
          return (
            <View key={o} style={s.option}>
              <Box checked={checked} />
              <Text style={checked ? s.optionTextChecked : s.optionText}>
                {o}
                {extra ? ` ${extra}` : ""}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** "12-3456789" → "ending in 6789" */
function maskNumber(value: string): string {
  return `ending in ${value.replace(/\D/g, "").slice(-4)}`;
}

/** Two per line. */
function pairs<T>(items: T[]): T[][] {
  return items.flatMap((_, i) => (i % 2 ? [] : [items.slice(i, i + 2)]));
}

type Signer = CreditData["signer1"];

function SignatureBlock({ heading, signer, date, withTitle }: { heading: string; signer: Signer; date: string; withTitle?: boolean }) {
  return (
    <View wrap={false} style={{ marginBottom: 12 }}>
      <Text style={s.detailTitle}>{heading}</Text>
      <View style={[s.signatureBox, { width: "60%", marginBottom: 5 }]}>
        {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
        <Image src={signer.signature} style={s.signature} />
      </View>
      <Row>
        <Field label="Printed name" value={signer.printedName} width="40%" />
        {withTitle && <Field label="Title" value={signer.title} width="35%" />}
        <Field label="Date" value={date} width="25%" />
      </Row>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Document
// ---------------------------------------------------------------------------

export function CreditApplicationPdf({ data, submissionId, submittedAt, attachments, ip, masked, logo }: CreditApplicationPdfProps) {
  const stateName = US_STATES.find((x) => x.code === data.state)?.name ?? data.state;
  const signedOn = formatISODate(isoDateInNewYork(submittedAt));
  const secret = (v: string) => (masked ? maskNumber(v) : v);
  const amount = `$${data.creditAmount.replace(/^\$\s?/, "")}`;
  const legal = [s.textBox, { fontSize: 8, marginBottom: 10 }];

  return (
    <Document
      title={`${FORM_TITLE} – ${data.company} – ${submissionId}`}
      author={data.contactName}
      subject={FORM_TITLE}
      creator="AT Sports"
      producer="AT Sports"
    >
      <Page size="LETTER" style={s.page}>
        <View style={s.header}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
          {logo ? <Image src={logo} style={s.logo} /> : <Text style={s.wordmark}>AT SPORTS</Text>}
          <View>
            <Text style={s.title}>{FORM_TITLE}</Text>
            <Text style={s.meta}>
              Reference <Text style={s.metaStrong}>{submissionId}</Text>
            </Text>
            <Text style={s.meta}>Submitted {formatTimestamp(submittedAt)}</Text>
          </View>
        </View>

        <Section number={1} title="Company Information">
          <Row>
            <Field label="Company name" value={data.company} width="50%" />
            <Field label="Trade names, d/b/a's, divisions or subsidiaries" value={data.tradeNames} width="50%" />
          </Row>
          <Row>
            <Field label="Street address" value={data.street} width="70%" />
            <Field label="P.O. Box" value={data.poBox} width="30%" />
          </Row>
          <Row>
            <Field label="City" value={data.city} width="50%" />
            <Field label="State" value={stateName} width="30%" />
            <Field label="ZIP" value={data.zip} width="20%" />
          </Row>
          <Row>
            <Field label="Account contact" value={data.contactName} width="50%" />
            <Field label="Email" value={data.email} width="50%" />
          </Row>
          <Row>
            <Field label="Phone" value={data.phone} width="50%" />
            <Field label="Fax" value={data.fax} width="50%" />
          </Row>
          <Choices label="Organization type" options={ORGANIZATION_TYPES} selected={data.organizationType} />
          <View style={{ marginTop: 7 }}>
            <Row>
              <Field label="Federal Tax I.D. #" value={secret(data.ein)} width="34%" />
              <Field label="DUNS #" value={data.duns} width="33%" />
              <Field label="Year business established" value={data.yearEstablished} width="33%" />
            </Row>
            {pairs([data.owner1, ...data.extraOwners]).map((pair, i) => (
              <Row key={i}>
                {pair.map((o, n) => (
                  <Field key={n} label="Owner, partner or officer" value={`${o.name}, ${o.title}`} width="50%" />
                ))}
              </Row>
            ))}
          </View>
        </Section>

        <Section number={2} title="Tax Status and Ordering">
          <Choices label="Tax status" options={TAX_STATUSES} selected={data.taxStatus} />
          {attachments.length > 0 && (
            <View style={s.choiceRow}>
              <Text style={s.choiceLabel}>State tax exempt forms</Text>
              <View style={{ flex: 1 }}>
                {attachments.map((a) => (
                  <Text key={a.name} style={s.value}>{a.name}</Text>
                ))}
              </View>
            </View>
          )}
          <Choices label="P.O. number required?" options={YES_NO} selected={data.poRequired} />
          <View style={{ marginTop: 7 }}>
            {data.poRequired === "Yes" && (
              <Row>
                <Field label="Name(s) authorized to order" value={data.authorizedBuyers} />
              </Row>
            )}
            <Row>
              {COURT_TYPES.map((t) => (
                <Field key={t} label={`${t} courts / year`} value={data.courts[t]} width="25%" />
              ))}
            </Row>
            <Row>
              <Field label="Credit amount requested" value={amount} width="50%" />
              <Field label="Terms" value={PAYMENT_TERMS} width="50%" />
            </Row>
          </View>
        </Section>

        <View wrap={false}>
        <Section number={3} title="Banking Information">
          <Row>
            <Field label="Name of bank" value={data.bankName} width="50%" />
            <Field label="Address" value={`${data.bankAddress}, ${data.bankCity}, ${data.bankState} ${data.bankZip}`} width="50%" />
          </Row>
          <Row>
            <Field label="Account #" value={secret(data.bankAccount)} width="50%" />
            <Field label="Officer" value={data.bankOfficer} width="50%" />
          </Row>
          <Row>
            <Field label="Phone" value={data.bankPhone} width="50%" />
            <Field label="Fax" value={data.bankFax} width="50%" />
          </Row>
        </Section>
        </View>

        <Section number={4} title="Trade References">
          {[data.reference1, data.reference2, data.reference3].map((r, i) => (
            <View key={i} wrap={false} style={{ marginBottom: 4 }}>
              <Row>
                <Field label={`${i + 1}. Name`} value={r.name} width="50%" />
                <Field label="Address" value={`${r.address}, ${r.city}, ${r.state} ${r.zip}`} width="50%" />
              </Row>
              <Row>
                <Field label="Phone" value={r.phone} width="50%" />
                <Field label="Fax" value={r.fax} width="50%" />
              </Row>
            </View>
          ))}
        </Section>

        <Section number={5} title="Open Account Agreement">
          <Text style={s.detailTitle}>Credit terms and payment policy</Text>
          <View style={legal}>
            {PAYMENT_POLICY.map((p) => (
              <Text key={p.title} style={{ marginBottom: 2 }}>
                <Text style={{ fontWeight: "bold" }}>{p.title}: </Text>
                {p.text}
              </Text>
            ))}
          </View>
          <Text style={s.detailTitle}>Authorization</Text>
          <Text style={legal}>{AUTHORIZATION_TEXT}</Text>
          <Text style={s.detailTitle}>Governing law and jurisdiction</Text>
          <Text style={legal}>{GOVERNING_LAW_TEXT}</Text>
          <Text style={[s.value, { fontSize: 8.5, marginBottom: 12 }]}>
            The signer checked: “I have read and agree to the terms above, and I have authority to sign for the company.”
            {"\n"}
            The signer checked: “{ESIGN_TEXT}”
          </Text>
          <SignatureBlock heading="Company representative" signer={data.signer1} date={signedOn} withTitle />
          {data.hasSigner2 && (
            <SignatureBlock heading="Second company representative" signer={data.signer2} date={signedOn} withTitle />
          )}
        </Section>

        {data.addGuaranty && (
          <Section number={6} title="Personal Guaranty">
            <Text style={legal}>{GUARANTY_TEXT}</Text>
            <SignatureBlock heading="Guarantor" signer={data.guarantor1} date={signedOn} />
            {data.hasGuarantor2 && <SignatureBlock heading="Second guarantor" signer={data.guarantor2} date={signedOn} />}
          </Section>
        )}

        <Text style={s.meta}>
          Signed electronically {formatTimestamp(submittedAt)} from IP address {ip}
        </Text>

        <View style={s.footer} fixed>
          <Text style={s.disclaimer}>
            AT Sports · {COMPANY_ADDRESS} · {COMPANY_PHONE} · {COMPANY_EMAIL}
          </Text>
          <View style={s.footerRight}>
            <Text style={s.pageNumber} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
            <Text style={s.footerId}>{submissionId}</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}
