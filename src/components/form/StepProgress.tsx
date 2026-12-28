"use client";

import type { SectionMeta } from "./sections";

export type StepStatus = { complete: boolean; errorCount: number };

type State = "active" | "complete" | "error" | "upcoming";

/**
 * Five-step progress indicator. Desktop/tablet: numbered circles joined by thin
 * lines. Phones: "Step X of 6", the step title, and a thin progress bar.
 */
export function StepProgress({
  steps,
  current,
  status,
  onSelect,
  disabled,
}: {
  steps: SectionMeta[];
  current: number;
  status: Record<string, StepStatus>;
  onSelect: (index: number) => void;
  disabled?: boolean;
}) {
  const stateOf = (i: number): State => {
    if (i === current) return "active";
    const s = status[steps[i].id];
    if (s?.errorCount) return "error";
    return s?.complete ? "complete" : "upcoming";
  };

  return (
    <nav aria-label="Application progress">
      {/* Tablet and up */}
      <ol className="hidden grid-cols-5 sm:grid">
        {steps.map((step, i) => {
          const state = stateOf(i);
          return (
            <li key={step.id} className="relative">
              {i < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`absolute left-[calc(50%+1.25rem)] right-[calc(-50%+1.25rem)] top-4 h-px ${
                    i < current ? "bg-modern-blue" : "bg-light-blue-gray"
                  }`}
                />
              )}
              <button
                type="button"
                onClick={() => onSelect(i)}
                disabled={disabled}
                aria-current={state === "active" ? "step" : undefined}
                className="group relative flex w-full flex-col items-center gap-1.5 rounded-md px-1 pb-1 focus-visible:outline-offset-4 disabled:cursor-default"
              >
                <Circle state={state} number={step.number} />
                <span
                  className={[
                    "text-center text-xs leading-tight md:text-sm",
                    state === "active" && "font-semibold text-charcoal",
                    state === "complete" && "text-charcoal group-hover:text-deep-navy",
                    state === "error" && "font-medium text-error",
                    state === "upcoming" && "text-steel-blue group-hover:text-charcoal",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {step.short}
                </span>
                <span className="sr-only">
                  {`, step ${step.number} of ${steps.length}: ${step.title}`}
                  {state === "complete" && ", complete"}
                  {state === "error" && ", needs attention"}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* Phones */}
      <div className="sm:hidden">
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <p className="font-semibold text-steel-blue">
            Step {current + 1} of {steps.length}
          </p>
          <p className="text-steel-blue">
            {steps.filter((s, i) => i !== current && status[s.id]?.complete).length} complete
          </p>
        </div>
        <p className="mt-0.5 text-lg font-bold tracking-tight text-charcoal">{steps[current].title}</p>
        <div
          role="progressbar"
          aria-label="Application progress"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={current + 1}
          aria-valuetext={`Step ${current + 1} of ${steps.length}`}
          className="mt-2 h-1.5 overflow-hidden rounded-sm bg-light-blue-gray/60"
        >
          <div
            className="h-full bg-modern-blue transition-[width] duration-300"
            style={{ width: `${((current + 1) / steps.length) * 100}%` }}
          />
        </div>
      </div>
    </nav>
  );
}

function Circle({ state, number }: { state: State; number: number }) {
  const base =
    "relative flex size-8 shrink-0 items-center justify-center rounded-full border text-sm font-semibold tabular-nums transition-colors";
  if (state === "complete") {
    return (
      <span aria-hidden="true" className={`${base} border-modern-blue bg-modern-blue text-white group-hover:bg-deep-navy`}>
        <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.75}>
          <path d="M4.5 10.5l3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  const styles: Record<Exclude<State, "complete">, string> = {
    active: "border-2 border-modern-blue bg-white font-bold text-deep-navy ring-4 ring-modern-blue/15",
    error: "border-2 border-error bg-white text-error",
    upcoming: "border-light-blue-gray bg-white text-steel-blue group-hover:border-steel-blue",
  };
  return (
    <span aria-hidden="true" className={`${base} ${styles[state]}`}>
      {number}
    </span>
  );
}
