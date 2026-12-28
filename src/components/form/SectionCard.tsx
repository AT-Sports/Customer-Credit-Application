import type { ReactNode } from "react";
import type { SectionMeta } from "./sections";

const HEADER = "border-b border-light-blue-gray/70 px-5 py-4 sm:px-8 sm:py-5";

/** White content card for one step. Hidden steps stay mounted so their answers and state persist. */
export function SectionCard({
  section,
  hidden,
  children,
}: {
  section: SectionMeta;
  hidden?: boolean;
  children: ReactNode;
}) {
  const headingId = `${section.id}-heading`;
  return (
    <section
      id={section.id}
      aria-labelledby={headingId}
      hidden={hidden}
      className="rounded-lg border border-light-blue-gray bg-white shadow-[0_1px_2px_rgb(32_37_40/0.05)]"
    >
      <header className={section.description ? HEADER : `max-sm:sr-only ${HEADER}`}>
        {/* On phones the progress block above already shows the step title. */}
        <h2
          id={headingId}
          tabIndex={-1}
          className="sr-only text-xl font-bold tracking-tight text-charcoal focus:outline-none sm:not-sr-only sm:block"
        >
          {section.title}
        </h2>
        {section.description && <p className="text-base text-steel-blue sm:mt-1">{section.description}</p>}
      </header>
      <div className="space-y-6 px-5 py-6 sm:px-8 sm:py-7">{children}</div>
    </section>
  );
}
