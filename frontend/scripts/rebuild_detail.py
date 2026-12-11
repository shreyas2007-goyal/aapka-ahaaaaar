import io

p = "components/BatchList.tsx"
s = io.open(p, encoding="utf-8").read()

# ---- A. Grid: 2fr / minmax(340px, .95fr), gap 16px (spec §3) ----
old_grid = '      {/* 4 + 5. Table and selected-batch detail */}\n      <div className="xl:flex xl:gap-8">'
new_grid = '      {/* 4 + 5. Table and selected-batch detail — 2fr / detail grid (spec 3) */}\n      <div className="xl:grid xl:grid-cols-[minmax(0,2fr)_minmax(340px,0.95fr)] xl:gap-4">'
assert old_grid in s, "grid anchor"
s = s.replace(old_grid, new_grid)

# ---- B. Detail panel: sticky, radius 18, padding 26-30, max ~430 (spec 3) ----
old_aside = '''        {selected ? (
          <aside className="hidden xl:block w-80 shrink-0 border-l border-[var(--border-color)] pl-8">
            <div className="sticky top-20">'''
new_aside = '''        {selected ? (
          <aside className="hidden xl:block min-w-0">
            <div className="sticky top-20 max-w-[430px]">'''
assert old_aside in s, "aside anchor"
s = s.replace(old_aside, new_aside)

# ---- C. Toolbar: search 50px/16px radius; refresh square compact ----
s = s.replace('className="ui-input ui-input-search pl-9"',
              'className="ui-input ui-input-search !min-h-[50px] !rounded-2xl pl-11"')
s = s.replace('<Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--aa-muted)] pointer-events-none" />',
              '<Search className="w-[18px] h-[18px] absolute left-4 top-1/2 -translate-y-1/2 text-[var(--aa-muted)] pointer-events-none" />')
s = s.replace('className="w-full sm:w-72"', 'className="w-full sm:w-80"')
s = s.replace('className="ui-btn ui-btn-ghost ui-btn-sm"\n          onClick={loadBatches}',
              'className="ui-btn ui-btn-secondary !min-h-[50px] !w-[50px] !px-0"\n          onClick={loadBatches}')

# ---- D. BatchDetail: Strong hierarchy + tracker + warning + overflow menu ----
old_detail = s[s.index("const BatchDetail: React.FC<{"):]
new_detail = '''const WORKFLOW: { key: string; label: string; labelHi: string }[] = [
  { key: "REPORTED", label: "Reported", labelHi: "रिपोर्ट" },
  { key: "MATCHING", label: "Matching", labelHi: "मिलान" },
  { key: "MATCHED", label: "Matched", labelHi: "मेल" },
  { key: "DISPATCHED", label: "In transit", labelHi: "रास्ते में" },
  { key: "DELIVERED", label: "Delivered", labelHi: "पहुँच गया" },
];

function workflowIndex(status: string): number {
  const i = WORKFLOW.findIndex((w) => w.key === status);
  return i === -1 ? 0 : i;
}

const BatchDetail: React.FC<{
  batch: any;
  language: string;
  t: any;
  action: { label: string; icon: React.ComponentType<{ className?: string }>; run: () => void } | null;
  onSelectBatchForAction?: (batchId: string, actionType: string) => void;
}> = ({ batch: b, language, t, action, onSelectBatchForAction }) => {
  const hi = language === "hi";
  const Icon = action?.icon;
  const wfIdx = workflowIndex(b.status);
  const expired =
    b.status !== "DELIVERED" &&
    b.rescue_deadline &&
    new Date(b.rescue_deadline).getTime() < Date.now();

  return (
    <section
      aria-label={hi ? "बैच विवरण" : "Batch details"}
      className="rounded-[18px] border border-[var(--aa-line)] bg-[var(--aa-white)] p-7"
      style={{ fontFamily: "var(--font-ui), var(--font-manrope), sans-serif" }}
    >
      {/* Top: batch ID + overflow menu */}
      <div className="flex items-center justify-between gap-2">
        <span className="ui-id text-[var(--aa-pink)]">{b.id}</span>
        <ActionMenu
          triggerLabel={(hi ? "क्रियाएँ" : "Actions for") + " " + b.id}
          buttonClassName="ui-btn ui-btn-ghost ui-btn-sm"
          items={[
            {
              label: hi ? "रिसीवर मैच करें" : "Match receivers",
              icon: GitMerge,
              disabled: !["REPORTED", "MATCHED"].includes(b.status),
              onSelect: () => onSelectBatchForAction?.(b.id, "matching"),
            },
            {
              label: hi ? "डिस्पैच करें" : "Dispatch",
              icon: Truck,
              disabled: b.status !== "MATCHED",
              onSelect: () => onSelectBatchForAction?.(b.id, "dispatch"),
            },
            { type: "separator" },
            {
              label: hi ? "फूड पासपोर्ट" : "Food passport",
              icon: QrCode,
              onSelect: () => onSelectBatchForAction?.(b.id, "passport"),
            },
          ]}
        />
      </div>

      {/* Main title + source */}
      <h3 className="text-[20px] leading-7 font-bold text-[var(--aa-ink)] mt-1" style={{ letterSpacing: "-0.015em" }}>
        {b.food_name}
      </h3>
      <p className="text-[13px] leading-5 text-[var(--text-secondary)] mt-0.5">
        {b.donor_name || (hi ? "दर्ज नहीं" : "Not recorded")}
      </p>
      <span className="inline-flex items-center gap-1 mt-1.5 text-[12px] leading-[18px] text-[var(--text-secondary)] border border-[var(--aa-line)] rounded-md px-1.5 py-0.5">
        <UtensilsCrossed className="w-3 h-3" aria-hidden />
        {b.vegetarian ? t.vegLabel || "Veg" : t.nonVegLabel || "Non-veg"}
      </span>

      {/* Quantity group */}
      <div className="mt-5">
        <div className="ui-meta">{hi ? "मात्रा" : "Quantity"}</div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-[30px] leading-9 font-bold text-[var(--aa-ink)] ui-numeric">
            {(b.estimated_meals ?? 0).toLocaleString()}
          </span>
          <span className="text-[13px] text-[var(--aa-muted)]">{t.mealsCountLabel || "meals"}</span>
        </div>
      </div>

      {/* Current status block */}
      <div className="mt-4 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: statusDotColor(b.status) }} aria-hidden />
        <span className="text-[13px] font-semibold text-[var(--aa-ink)]">{statusLabel(b.status, t)}</span>
        <span className="text-[12px] text-[var(--aa-muted)]">{windowRemaining(b, language)}</span>
      </div>

      {/* Workflow tracker — real states only (spec J) */}
      <ol className="mt-5 space-y-0">
        {WORKFLOW.map((w, i) => {
          const done = i < wfIdx;
          const current = i === wfIdx;
          return (
            <li key={w.key} className="flex items-stretch gap-3" aria-current={current ? "step" : undefined}>
              <div className="flex flex-col items-center pt-0.5" aria-hidden>
                <span
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center text-[9px] font-bold ${
                    done
                      ? "bg-[var(--aa-pink)] border-[var(--aa-pink)] text-white"
                      : current
                      ? "border-[var(--aa-pink)] text-[var(--aa-pink)]"
                      : "border-[var(--border-color-light)] text-[var(--aa-muted)]"
                  }`}
                >
                  {done ? "✓" : ""}
                </span>
                {i < WORKFLOW.length - 1 ? (
                  <span
                    className={`w-px flex-1 min-h-[16px] my-0.5 ${done ? "bg-[var(--aa-pink)]" : "bg-[var(--aa-line)]"}`}
                  />
                ) : null}
              </div>
              <span
                className={`text-[12px] leading-5 pb-3 ${
                  current ? "font-semibold text-[var(--aa-ink)]" : done ? "text-[var(--text-secondary)]" : "text-[var(--aa-muted)]"
                }`}
              >
                {hi ? w.labelHi : w.label}
              </span>
            </li>
          );
        })}
      </ol>

      {/* Contextual warning — quiet, factual (spec D) */}
      {expired ? (
        <div className="mt-2 rounded-xl border border-[rgba(180,35,50,0.3)] bg-[rgba(180,35,50,0.04)] px-4 py-3" role="status">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--aa-red)]">
            <AlertTriangle className="w-4 h-4" aria-hidden />
            {hi ? "समय-सीमा समाप्त" : "Window passed"}
          </div>
          <p className="text-[12px] leading-[18px] text-[var(--text-secondary)] mt-1">
            {hi
              ? "इस बैच के लिए पिकअप/डिलीवरी विंडो समाप्त हो गई है।"
              : "The pickup/delivery window has passed for this batch."}
          </p>
        </div>
      ) : null}

      {/* Actions: primary + secondary */}
      <div className="mt-5 space-y-2.5">
        {action ? (
          <button type="button" className="ui-btn ui-btn-primary w-full !min-h-[50px]" onClick={action.run}>
            {Icon ? <Icon className="w-4 h-4" /> : null}
            {action.label}
            <ArrowRight className="w-4 h-4 ui-arrow" aria-hidden />
          </button>
        ) : null}
        <button
          type="button"
          className="ui-btn ui-btn-secondary w-full !min-h-[50px]"
          onClick={() => onSelectBatchForAction?.(b.id, "passport")}
        >
          {hi ? "फूड पासपोर्ट" : "Food passport"}
        </button>
      </div>

      {/* Facts kept out of the hierarchy: details in the passport and matching views */}
      <p className="ui-meta mt-4">
        {hi
          ? "आहार, सुरक्षा, चैनल और एआई विश्वास मिलान व फूड पासपोर्ट में उपलब्ध हैं।"
          : "Diet, safety, channel, and AI confidence are available in Matching and the Food passport."}
      </p>
    </section>
  );
};
'''

s = s[:s.index("const BatchDetail: React.FC<{")] + new_detail

# mobile detail wrapper also uses BatchDetail — keep. Mobile list rows: keep.
io.open(p, "w", encoding="utf-8").write(s)
print("detail rebuilt; len", len(s))
