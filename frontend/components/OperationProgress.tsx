"use client";

import { useId } from "react";

export type OperationProgressProps = {
  label: string;
  value: number | null; // null = unknown completion, NOT zero percent
  state: "pending" | "success" | "error" | "cancelled";
  detail?: string;
};

export function OperationProgress({ label, value, state, detail }: OperationProgressProps) {
  const id = useId();
  const known = value !== null && Number.isFinite(value);
  const percent = state === "success" ? 100 : known ? Math.min(100, Math.max(0, value!)) : null;
  const indeterminate = state === "pending" && percent === null;
  const status =
    state === "success"
      ? "Completed"
      : state === "error"
      ? "Failed"
      : state === "cancelled"
      ? "Cancelled"
      : "In progress";

  return (
    <section className="ux-progress" data-state={state} data-indeterminate={indeterminate}>
      <div className="ux-progress-label">
        <span id={`${id}-label`} className="font-semibold text-[var(--aa-ink)]">
          {label}
        </span>
        <span aria-hidden="true" className="text-[var(--aa-muted)] tabular-nums">
          {state === "pending" && percent !== null ? `${Math.round(percent)}%` : status}
        </span>
      </div>
      <div
        className="ux-track"
        role="progressbar"
        aria-labelledby={`${id}-label`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent ?? undefined}
        aria-valuetext={percent === null ? status : `${Math.round(percent)} percent, ${status.toLowerCase()}`}
      >
        <span
          className="ux-fill"
          style={indeterminate ? undefined : { transform: `scaleX(${(percent ?? 0) / 100})` }}
        />
      </div>
      <p className="ux-caption ux-muted" role="status" aria-live="polite" aria-atomic="true">
        {detail ?? status}
      </p>
    </section>
  );
}
