import Image from "next/image";
import { CreditForm } from "@/components/form/CreditForm";
import { COMPANY_ADDRESS, COMPANY_EMAIL, COMPANY_PHONE } from "@/lib/options";

export default function Home() {
  const turnstileSiteKey =
    process.env.TURNSTILE_ENABLED === "true" ? (process.env.TURNSTILE_SITE_KEY ?? null) : null;
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#form-intro"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-charcoal"
      >
        Skip to form
      </a>
      <header className="bg-charcoal">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Image src="/at-sports-logo-white.png" alt="AT Sports" width={51} height={34} priority style={{ height: 34, width: "auto" }} />
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-off-white/75">Finance Department</span>
        </div>
      </header>

      <main className="flex-1">
        <CreditForm turnstileSiteKey={turnstileSiteKey} />
      </main>

      <footer className="bg-charcoal">
        <div className="mx-auto max-w-5xl space-y-1 px-4 py-6 text-sm text-off-white/85 sm:px-6">
          <p>{COMPANY_ADDRESS}</p>
          <p>
            <a href={`tel:${COMPANY_PHONE}`} className="hover:underline">{COMPANY_PHONE}</a>
            {" · "}
            <a href={`mailto:${COMPANY_EMAIL}`} className="hover:underline">{COMPANY_EMAIL}</a>
          </p>
          <p className="text-off-white/70">© {new Date().getFullYear()} AT Sports</p>
        </div>
      </footer>
    </div>
  );
}
