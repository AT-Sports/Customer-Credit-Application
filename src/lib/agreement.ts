/**
 * Legal text, word for word from page 4 of the AT Sports Credit Application PDF.
 * Shown before signing and printed in the saved PDF. Change it only with approved wording.
 */
export const AUTHORIZATION_TEXT =
  "The Company representative(s) signing below, represent(s) that he (she or they) has(have) full authority on behalf of the Company to authorize, and does hereby so authorize, the following: 1) Stegas, Inc. may investigate the Company’s credit standing; 2) any credit granted by Stegas, Inc. shall be paid in accordance with applicable terms (Net 30, Net 60 only on first order) and conditions, 3) Stegas, Inc. may add 1-1/2% per month interest to any outstanding balance owed; 4) in the event of a default, the Company agrees to pay reasonable collection charges , any returned check charges and attorney’s fees; and 5) Company purchases on credit will be for business, and not personal, use.";

export const GOVERNING_LAW_TEXT =
  "The terms and any disputes arising under this Agreement shall be governed by the laws of the State of Georgia. All Parties to this Agreement including, but not limited to, any and all persons or entities identified as a personal guarantor therein, hereby acknowledge and unconditionally agree that, in executing this Agreement, he/she/they: (a) have sought to conduct, and are conducting, business in the State of Georgia for purposes of this Agreement, as well as, any and all purchases of materials/supplies from AT Sports, Inc.; (b) have intentionally and purposefully availed themselves of the laws of the State of Georgia for purposes of this Agreement, as well as, any and all purchases of materials/supplies from AT Sports, Inc.; and (c) have created and maintained sufficient contacts with the State of Georgia such that they reasonably expect to be subject to jurisdiction in the State of Georgia for any claims arising in connection with this Agreement or any purchases of materials/supplies from AT Sports, Inc. Further, for purposes any civil action in connection with this Agreement, or related to the purchase or provision of any supplies or materials from AT Sports, Inc., all parties hereto unequivocally, unconditionally, and voluntarily: (a) consent to personal jurisdiction in the State of Georgia.; (b) consent to venue in the State or Superior Courts in Lowndes County, Georgia or Fulton County, Georgia; (c) waive any challenges to jurisdiction or venue (including, but not limited to, challenges on the basis of forum non conveniens) in the State or Superior Courts in Lowndes County, Georgia or Fulton County, Georgia; and (d) waive any right to remove, to any Federal Court, any action filed against them in connection with this Agreement, or related to the purchase or provision of any supplies or materials from AT Sports, Inc. The parties hereto further acknowledge that the foregoing is a material provision of this Agreement, and that AT Sports, Inc. has detrimentally relied upon the counter party’s (parties’) consent to the foregoing terms in consummating this Agreement.";

export const GUARANTY_TEXT =
  "For and in consideration of the Seller extending credit to the Applicant, the Guarantor hereby personally guarantees the payment of any obligation of the Applicant to the Seller. Therefore, Guarantor hereby agrees to pay the Seller on demand, without offset, any sum due to the Seller by the Applicant if and when Applicant fails to pay such amount. Guarantor further agrees to pay all costs of collection including reasonable attorney’s fees. This Guaranty shall be continuing and irrevocable guaranty and indemnity for indebtedness of the Applicant. The Guarantor hereby agrees non-payment, dishonor and protest. Furthermore, Guarantor consents to waive notice of any modification, amendment or extension of the terms of the credit agreement hereby guaranteed.";

/** Payment policy, from page 1 of the PDF. */
export const PAYMENT_POLICY: { title: string; text: string }[] = [
  { title: "Payment terms", text: "All invoices are due within 30 days from the date of the invoice." },
  { title: "Late payments", text: "Invoices unpaid after 30 days will incur a 1.5% monthly late fee on the outstanding balance." },
  { title: "Checks", text: "A $50 fee will be applied to any returned checks." },
  { title: "Credit cards", text: "A 3% fee applies to all credit card payments, regardless of timing." },
  { title: "ACH / wire", text: "Contact melissa@atsports.com for instructions. 5 day hold." },
  {
    title: "Credit limit and holds",
    text: "A maximum credit limit will be assigned to your account. Your account will be governed by both Net 30 terms and the assigned credit limit. If your account reaches either the Net 30 threshold or exceeds the credit limit with any unpaid balance, it will be placed on credit hold until the balance is resolved.",
  },
];

export const ESIGN_TEXT =
  "I agree to sign this application electronically, and that my electronic signature has the same effect as a handwritten one. The date, time and IP address of this submission are recorded with it.";
