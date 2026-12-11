import io

p = "components/BatchList.tsx"
s = io.open(p, encoding="utf-8").read()

old_table = '''            <>
              {/* Desktop table */}
              <div className="ui-framed !p-3 sm:!p-4 overflow-x-auto hidden md:block">
                <table className="ui-table">
                  <thead>
                    <tr>
                      <th>{language === "hi" ? "बैच" : "Batch"}</th>
                      <th>{language === "hi" ? "स्रोत" : "Source"}</th>
                      <th className="num">{language === "hi" ? "मात्रा" : "Quantity"}</th>
                      <th>{language === "hi" ? "स्थिति" : "Status"}</th>
                      <th className="w-10"><span className="sr-only">{language === "hi" ? "क्रियाएँ" : "Actions"}</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((b) => {
                      const isSelected = selected?.id === b.id;
                      return (
                        <tr
                          key={b.id}
                          className={`cursor-pointer ${isSelected ? "is-selected" : ""}`}
                          onClick={() => setSelectedId(b.id)}
                        >
                          <td>
                            <button
                              type="button"
                              className="ui-id text-[var(--accent-electric)] hover:underline text-left"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedId(b.id);
                              }}
                            >
                              {b.id}
                            </button>
                            <div className="cell-sub truncate max-w-[200px]">{b.food_name}</div>
                          </td>
                          <td>
                            <div className="cell-main truncate max-w-[170px]">{b.donor_name || "—"}</div>
                            <div className="cell-sub">
                              {b.vegetarian ? (t.vegLabel || "Veg") : (t.nonVegLabel || "Non-veg")}
                            </div>
                          </td>
                          <td className="num !px-2">
                            <span className="cell-main ui-numeric">{(b.estimated_meals ?? 0).toLocaleString()}</span>
                            <span className="cell-sub"> {t.mealsCountLabel || "meals"}</span>
                          </td>
                          <td className="!px-2">
                            <Badge tone={statusTone(b.status)} dot>
                              {statusLabel(b.status, t)}
                            </Badge>
                            <div className="cell-sub mt-0.5 whitespace-nowrap">{windowRemaining(b, language)}</div>
                          </td>
                          <td onClick={(e) => e.stopPropagation()} className="!px-2">
                            <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                              <button
                                type="button"
                                className="ui-btn ui-btn-ghost ui-btn-sm"
                                onClick={() => setSelectedId(b.id)}
                                aria-label={`${language === "hi" ? "देखें" : "View"} ${b.id}`}
                              >
                                {language === "hi" ? "देखें" : "View"}
                              </button>
                              <ActionMenu
                                triggerLabel={`${language === "hi" ? "क्रियाएँ" : "Actions for"} ${b.id}`}
                                items={[
                                  {
                                    label: language === "hi" ? "बैच देखें" : "View batch",
                                    icon: Package,
                                    onSelect: () => setSelectedId(b.id),
                                  },
                                  {
                                    label: language === "hi" ? "रिसीवर मैच करें" : "Match receivers",
                                    icon: GitMerge,
                                    disabled: !["REPORTED", "MATCHED"].includes(b.status),
                                    disabledReason:
                                      b.status === "DISPATCHED"
                                        ? "Already dispatched"
                                        : b.status === "DELIVERED"
                                        ? "Already delivered"
                                        : undefined,
                                    onSelect: () => onSelectBatchForAction?.(b.id, "matching"),
                                  },
                                  {
                                    label: language === "hi" ? "डिस्पैच करें" : "Dispatch",
                                    icon: Truck,
                                    disabled: b.status !== "MATCHED",
                                    disabledReason:
                                      b.status === "MATCHED"
                                        ? undefined
                                        : b.status === "DISPATCHED"
                                        ? "Already dispatched"
                                        : "Match a receiver first",
                                    onSelect: () => onSelectBatchForAction?.(b.id, "dispatch"),
                                  },
                                  { type: "separator" },
                                  {
                                    label: language === "hi" ? "फूड पासपोर्ट" : "Food passport",
                                    icon: QrCode,
                                    onSelect: () => onSelectBatchForAction?.(b.id, "passport"),
                                  },
                                ]}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>'''

new_table = '''            <>
              {/* Desktop table — compact operational reference (spec F) */}
              <div className="hidden md:block rounded-2xl border border-[var(--aa-line)] bg-[var(--aa-workspace)] overflow-hidden">
                <table className="w-full border-collapse" style={{ fontFamily: "var(--font-ui), var(--font-manrope), sans-serif" }}>
                  <colgroup>
                    <col style={{ width: "32%" }} />
                    <col style={{ width: "25%" }} />
                    <col style={{ width: "12%" }} />
                    <col style={{ width: "18%" }} />
                    <col />
                  </colgroup>
                  <thead>
                    <tr>
                      {[
                        language === "hi" ? "बैच" : "Batch",
                        language === "hi" ? "स्रोत" : "Source",
                        language === "hi" ? "मात्रा" : "Quantity",
                        language === "hi" ? "स्थिति" : "Status",
                        language === "hi" ? "क्रिया" : "Action",
                      ].map((h, i) => (
                        <th
                          key={i}
                          scope="col"
                          className={`text-[12px] font-semibold text-[var(--aa-muted)] text-left px-4 border-b border-[var(--aa-line)] ${i === 2 ? "text-right" : ""} ${i === 4 ? "text-right" : ""}`}
                          style={{ height: 54 }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((b) => {
                      const isSelected = selected?.id === b.id;
                      return (
                        <tr
                          key={b.id}
                          tabIndex={0}
                          aria-selected={isSelected}
                          onClick={() => setSelectedId(b.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelectedId(b.id);
                            }
                          }}
                          className={`cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-[var(--aa-pink)] -outline-offset-2 transition-colors duration-100 ${isSelected ? "bg-[var(--aa-pink-soft)]" : "hover:bg-[var(--aa-panel)]"}`}
                          style={isSelected ? { boxShadow: "inset 2px 0 0 var(--aa-pink)" } : undefined}
                        >
                          <td className="px-4 align-middle border-b border-[var(--aa-line)]" style={{ height: 72 }}>
                            <div className="ui-id text-[var(--text-secondary)]">{b.id}</div>
                            <div className="text-[14px] leading-5 font-semibold text-[var(--aa-ink)] truncate max-w-[260px]">
                              {b.food_name}
                            </div>
                          </td>
                          <td className="px-4 align-middle border-b border-[var(--aa-line)]">
                            <div className="text-[13px] leading-5 font-medium text-[var(--text-secondary)] truncate max-w-[220px]">
                              {b.donor_name || "—"}
                            </div>
                            <div className="text-[12px] leading-[18px] text-[var(--aa-muted)]">
                              {b.vegetarian ? (t.vegLabel || "Veg") : (t.nonVegLabel || "Non-veg")}
                            </div>
                          </td>
                          <td className="px-4 align-middle border-b border-[var(--aa-line)] text-right">
                            <span className="text-[15px] font-semibold text-[var(--aa-ink)] ui-numeric">
                              {(b.estimated_meals ?? 0).toLocaleString()}
                            </span>{" "}
                            <span className="text-[12px] text-[var(--aa-muted)]">{t.mealsCountLabel || "meals"}</span>
                          </td>
                          <td className="px-4 align-middle border-b border-[var(--aa-line)]">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ background: statusDotColor(b.status) }}
                                aria-hidden
                              />
                              <span className="text-[13px] leading-5 text-[var(--aa-ink)] whitespace-nowrap">
                                {statusLabel(b.status, t)}
                              </span>
                            </div>
                            <div className="text-[12px] leading-[18px] text-[var(--aa-muted)] whitespace-nowrap mt-0.5">
                              {windowRemaining(b, language)}
                            </div>
                          </td>
                          <td onClick={(e) => e.stopPropagation()} className="px-4 align-middle border-b border-[var(--aa-line)]">
                            <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                              <button
                                type="button"
                                className="inline-flex items-center gap-0.5 text-[13px] font-semibold text-[var(--aa-ink)] hover:text-[var(--aa-pink)] bg-transparent border-0 cursor-pointer p-0"
                                onClick={() => setSelectedId(b.id)}
                                aria-label={`${language === "hi" ? "देखें" : "View"} ${b.id}`}
                              >
                                {language === "hi" ? "देखें" : "View"}
                                <ChevronRight className="w-3.5 h-3.5" aria-hidden />
                              </button>
                              <ActionMenu
                                triggerLabel={`${language === "hi" ? "क्रियाएँ" : "Actions for"} ${b.id}`}
                                buttonClassName="ui-btn ui-btn-ghost ui-btn-sm"
                                items={[
                                  {
                                    label: language === "hi" ? "बैच देखें" : "View batch",
                                    icon: Package,
                                    onSelect: () => setSelectedId(b.id),
                                  },
                                  {
                                    label: language === "hi" ? "रिसीवर मैच करें" : "Match receivers",
                                    icon: GitMerge,
                                    disabled: !["REPORTED", "MATCHED"].includes(b.status),
                                    disabledReason:
                                      b.status === "DISPATCHED"
                                        ? "Already dispatched"
                                        : b.status === "DELIVERED"
                                        ? "Already delivered"
                                        : undefined,
                                    onSelect: () => onSelectBatchForAction?.(b.id, "matching"),
                                  },
                                  {
                                    label: language === "hi" ? "डिस्पैच करें" : "Dispatch",
                                    icon: Truck,
                                    disabled: b.status !== "MATCHED",
                                    disabledReason:
                                      b.status === "MATCHED"
                                        ? undefined
                                        : b.status === "DISPATCHED"
                                        ? "Already dispatched"
                                        : "Match a receiver first",
                                    onSelect: () => onSelectBatchForAction?.(b.id, "dispatch"),
                                  },
                                  { type: "separator" },
                                  {
                                    label: language === "hi" ? "फूड पासपोर्ट" : "Food passport",
                                    icon: QrCode,
                                    onSelect: () => onSelectBatchForAction?.(b.id, "passport"),
                                  },
                                ]}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>'''

assert old_table in s, "table anchor missing"
s = s.replace(old_table, new_table)
io.open(p, "w", encoding="utf-8").write(s)
print("table rebuilt; len", len(s))
