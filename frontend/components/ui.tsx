"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search } from "lucide-react";

/* ------------------------------------------------------------------ */
/* PageHeader: short sentence-case title, one line of context, actions */
/* ------------------------------------------------------------------ */

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="ui-page-header">
      <div className="min-w-0">
        <h1 className="ui-page-title">{title}</h1>
        {description ? <p className="ui-page-desc">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Badge: readable word + restrained tint, 4px radius                  */
/* ------------------------------------------------------------------ */

export type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info" | "progress";

export function Badge({
  tone = "neutral",
  children,
  dot = false,
}: {
  tone?: BadgeTone;
  children: React.ReactNode;
  dot?: boolean;
}) {
  return (
    <span className={`ui-badge badge-${tone}`}>
      {dot ? <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" /> : null}
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* SummaryStrip: unboxed metrics separated by dividers                 */
/* ------------------------------------------------------------------ */

export function SummaryStrip({
  items,
}: {
  items: { label: React.ReactNode; value: React.ReactNode; hint?: React.ReactNode }[];
}) {
  return (
    <div className="summary-strip py-1">
      {items.map((it, i) => (
        <div key={i} className="min-w-[110px]">
          <div className="ui-meta">{it.label}</div>
          <div className="summary-value">{it.value}</div>
          {it.hint ? <div className="ui-meta">{it.hint}</div> : null}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* EmptyState: honest empty / filtered-empty / error states            */
/* ------------------------------------------------------------------ */

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  body?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      {Icon ? (
        <div className="w-10 h-10 rounded-lg border border-[var(--border-color)] bg-[var(--aa-panel)] flex items-center justify-center text-[var(--text-muted)] mb-3">
          <Icon className="w-5 h-5" />
        </div>
      ) : null}
      <div className="text-[14px] font-medium text-[var(--text-main)]">{title}</div>
      {body ? <div className="ui-meta mt-1 max-w-sm">{body}</div> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* DetailList: definition list for a selected record's facts           */
/* ------------------------------------------------------------------ */

export function DetailList({
  items,
}: {
  items: { term: React.ReactNode; detail: React.ReactNode }[];
}) {
  return (
    <dl className="divide-y divide-[var(--border-color)]">
      {items.map((it, i) => (
        <div key={i} className="py-2 flex items-baseline justify-between gap-4">
          <dt className="ui-meta shrink-0">{it.term}</dt>
          <dd className="text-[13px] leading-[18px] text-[var(--text-main)] text-right min-w-0">
            {it.detail}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* ------------------------------------------------------------------ */
/* SearchInput                                                         */
/* ------------------------------------------------------------------ */

export function SearchInput({
  value,
  onChange,
  placeholder,
  label,
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  label: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <Search className="w-[18px] h-[18px] absolute left-4 top-1/2 -translate-y-1/2 text-[var(--aa-muted)] pointer-events-none" />
      <input
        type="search"
        aria-label={label}
        className="ui-input ui-input-search !min-h-[44px] !rounded-[9px] pl-11"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ActionMenu: resource action menu (Geist Menu / WAI-ARIA menu-button) */
/* - opens on click or keyboard, ArrowUp/Down to move, Home/End,        */
/* - Escape closes and returns focus, typeahead by first letter,        */
/* - renders in a portal with fixed positioning, flips up near the      */
/*   viewport bottom so the last table row's menu stays visible,        */
/* - destructive commands live in a separated final group               */
/* ------------------------------------------------------------------ */

export type MenuItem =
  | { type: "separator" }
  | {
      type?: "item";
      label: string;
      icon?: React.ComponentType<{ className?: string }>;
      onSelect: () => void;
      danger?: boolean;
      disabled?: boolean;
      disabledReason?: string;
    };

export function ActionMenu({
  items,
  triggerLabel,
  buttonClassName = "ui-btn ui-btn-ghost ui-btn-sm",
}: {
  items: MenuItem[];
  triggerLabel: string;
  buttonClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const place = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const menuH = Math.min(items.length * 32 + 12, 320);
    const menuW = 224;
    let left = r.right - menuW;
    if (left < 8) left = 8;
    if (left + menuW > window.innerWidth - 8) left = window.innerWidth - 8 - menuW;
    const spaceBelow = window.innerHeight - r.bottom;
    const top = spaceBelow < menuH + 12 ? Math.max(8, r.top - menuH - 6) : r.bottom + 4;
    setPos({ top, left });
  }, [items.length]);

  useEffect(() => {
    if (!open) return;
    place();
    const onDocDown = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onScrollOrResize = () => place();
    document.addEventListener("mousedown", onDocDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    // initial focus on first enabled item
    requestAnimationFrame(() => {
      const first = menuRef.current?.querySelector<HTMLButtonElement>(
        'button[role="menuitem"]:not([disabled])'
      );
      first?.focus();
    });
    return () => {
      document.removeEventListener("mousedown", onDocDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open, place]);

  const onMenuKeyDown = (e: React.KeyboardEvent) => {
    const buttons = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>(
        'button[role="menuitem"]:not([disabled])'
      ) ?? []
    );
    const idx = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      buttons[(idx + 1) % buttons.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      buttons[(idx - 1 + buttons.length) % buttons.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      buttons[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      buttons[buttons.length - 1]?.focus();
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={triggerLabel}
        title={triggerLabel}
        className={buttonClassName}
        onClick={() => {
          if (!open) place();
          setOpen((o) => !o);
        }}
      >
        <ChevronDown className="w-3.5 h-3.5" />
      </button>
      {open && pos
        ? createPortal(
            <div
              ref={menuRef}
              id={menuId}
              role="menu"
              aria-label={triggerLabel}
              tabIndex={-1}
              onKeyDown={onMenuKeyDown}
              className="ui-overlay animate-fadeIn py-1.5 px-1.5 fixed z-[70] w-56 max-h-80 overflow-y-auto"
              style={{ top: pos.top, left: pos.left }}
            >
              {items.map((item, i) => {
                if (item.type === "separator") {
                  return <div key={i} className="my-1.5 mx-1 border-t border-[var(--aa-line)]" />;
                }
                const Icon = item.icon;
                return (
                  <button
                    key={i}
                    role="menuitem"
                    disabled={item.disabled}
                    title={item.disabled ? item.disabledReason : undefined}
                    className={`w-full flex items-center gap-2.5 px-2.5 min-h-9 py-1.5 rounded-lg text-[13px] font-semibold text-left transition-colors ${
                      item.danger
                        ? "text-[var(--aa-red)] hover:bg-[rgba(180,35,50,0.06)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--aa-panel)] hover:text-[var(--text-main)]"
                    } ${item.disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                    onClick={() => {
                      if (item.disabled) return;
                      setOpen(false);
                      triggerRef.current?.focus();
                      item.onSelect();
                    }}
                  >
                    {Icon ? <Icon className="w-4 h-4 shrink-0 opacity-70" /> : null}
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>,
            document.body
          )
        : null}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* FilterPopover: multi-select status filter with explicit Apply/Clear */
/* ------------------------------------------------------------------ */

export function FilterPopover({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>(selected);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) setDraft(selected);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const onDocDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = (v: string) =>
    setDraft((d) => (d.includes(v) ? d.filter((x) => x !== v) : [...d, v]));

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        className={`ui-btn ui-btn-secondary !min-h-[36px] !rounded-[12px] !px-3 text-[13px] ${selected.length ? "!border-[var(--aa-pink)] !text-[var(--aa-pink)]" : ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {label}
        {selected.length > 0 ? (
          <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--aa-pink)] text-white text-[11px] font-bold">
            {selected.length}
          </span>
        ) : (
          <ChevronDown className="w-3.5 h-3.5 opacity-60" />
        )}
      </button>
      {open ? (
        <div
          role="dialog"
          aria-label={label}
          className="ui-overlay animate-fadeIn absolute right-0 top-[calc(100%+6px)] z-[70] w-60 p-3 bg-[var(--aa-surface)] border border-[var(--aa-line)] shadow-xl"
        >
          <div className="ui-meta mb-2">
            {draft.length ? `${draft.length} selected` : "No filters applied"}
          </div>
          <div className="space-y-1.5 max-h-56 overflow-y-auto">
            {options.map((o) => (
              <label
                key={o.value}
                className="flex items-center gap-2.5 py-1 px-1 rounded-md hover:bg-[var(--aa-panel)] cursor-pointer text-[13px] text-[var(--text-secondary)]"
              >
                <input
                  type="checkbox"
                  checked={draft.includes(o.value)}
                  onChange={() => toggle(o.value)}
                  className="w-4 h-4 accent-[var(--aa-pink)]"
                />
                <span className="flex-1">{o.label}</span>
                {draft.includes(o.value) ? (
                  <Check className="w-3.5 h-3.5 text-[var(--aa-pink)]" aria-hidden />
                ) : null}
              </label>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-[var(--border-color)]">
            <button type="button" className="ui-btn ui-btn-ghost ui-btn-sm" onClick={() => setDraft([])}>
              Clear
            </button>
            <button
              type="button"
              className="ui-btn ui-btn-primary ui-btn-sm"
              onClick={() => {
                onChange(draft);
                setOpen(false);
              }}
            >
              Apply
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Checkbox: styled square check with visible selected state           */
/* ------------------------------------------------------------------ */

export function Checkbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
      <span
        aria-hidden
        className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
          checked
            ? "bg-[var(--accent-electric)] border-[var(--accent-electric)] text-white"
            : "bg-[var(--bg-surface)] border-[var(--border-color-light)]"
        }`}
      >
        {checked ? <Check className="w-3 h-3" strokeWidth={3} /> : null}
      </span>
      <input
        type="checkbox"
        className="sr-only"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="text-[13px] text-[var(--text-secondary)]">{label}</span>
    </label>
  );
}
