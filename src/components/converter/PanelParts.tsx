import { createContext, useContext, useId, useState, type ReactNode } from 'react'
import { ChipToggle } from '@unisim/sdk'
import { useT, type Translator } from '../../i18n'

// The settings-panel vocabulary, shared by the audio and image studios so the
// two tabs are the same instrument with different strings.

/** One choice in a settings table: a label that is the same everywhere, or one read from the language. */
export interface Choice<T> {
  value: T
  label: string | ((t: Translator) => string)
}

/** The table's rows as the controls take them, in the language on screen. */
export function choices<T>(t: Translator, rows: readonly Choice<T>[]): { value: T; label: string }[] {
  return rows.map((o) => ({ value: o.value, label: typeof o.label === 'string' ? o.label : o.label(t) }))
}

/** The label of one value, for a closed section's summary. */
export function choiceLabel<T>(t: Translator, rows: readonly Choice<T>[], value: T): string {
  return choices(t, rows).find((o) => o.value === value)?.label ?? ''
}

export function Panel({ children }: { children: ReactNode }) {
  const t = useT()
  return (
    <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <span className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100">{t('panel.title')}</span>
        <span className="ml-auto font-mono text-[11px] text-slate-500 dark:text-slate-400">{t('panel.applies')}</span>
      </div>
      <div className="flex flex-col gap-4 p-4">{children}</div>
    </div>
  )
}

/**
 * The id of the enclosing `Field`'s label, so a control inside it can name
 * itself by it — the label was a bare <span> nothing pointed at, so every
 * select met a screen reader as an unnamed combo box.
 */
const FieldLabel = createContext<string | undefined>(undefined)

export function Field({ label, children }: { label: string; children: ReactNode }) {
  const id = useId()
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-2">
      <span id={id} className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-slate-600 dark:text-slate-300">{label}</span>
      <FieldLabel.Provider value={id}>{children}</FieldLabel.Provider>
    </div>
  )
}

export function Divider() {
  return <div className="h-px bg-slate-200 dark:bg-slate-800" />
}

// A disclosure for settings most people never touch. `summary` keeps the panel
// honest while it's shut: whatever is folded away is still readable at a glance,
// so a stray trim or a mono downmix can't apply invisibly.
export function Collapsible({
  label,
  summary,
  defaultOpen = false,
  children,
}: {
  label: string
  summary?: string
  defaultOpen?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  const panelId = useId()

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 text-left focus:outline-none focus-visible:outline-2 focus-visible:outline-orange-600"
      >
        <span className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-slate-600 dark:text-slate-300">{label}</span>
        {!open && summary && (
          <span className="min-w-0 flex-1 truncate text-[10.5px] text-slate-500 dark:text-slate-400">{summary}</span>
        )}
        <svg
          viewBox="0 0 12 12"
          aria-hidden="true"
          className={`ml-auto h-3 w-3 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        >
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && <div id={panelId} className="flex flex-col gap-4">{children}</div>}
    </div>
  )
}

export function FormatChip({
  label,
  selected,
  ready,
  disabled,
  title,
  onSelect,
}: {
  label: string
  selected: boolean
  ready: boolean
  disabled: boolean
  title?: string
  onSelect: () => void
}) {
  return (
    <ChipToggle selected={selected} disabled={disabled} onClick={onSelect} title={title}>
      {label}
      {!ready && <span className="align-middle text-[9px]">•</span>}
    </ChipToggle>
  )
}

export function Segmented<T extends string | number>({
  options,
  value,
  disabled,
  onChange,
  unavailable,
  unavailableTitle,
}: {
  options: { value: T; label: string }[]
  value: T
  disabled: boolean
  onChange: (value: T) => void
  /** Options the current encoder will refuse — struck through, not hidden. */
  unavailable?: T[]
  unavailableTitle?: string
}) {
  return (
    <div className="u-tabs flex w-full">
      {options.map((o) => {
        const off = unavailable?.includes(o.value) ?? false
        return (
          <button
            key={String(o.value)}
            type="button"
            disabled={disabled || off}
            title={off ? unavailableTitle : undefined}
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={`u-tab flex-1 justify-center px-2 py-1.5 text-[11.5px] disabled:opacity-50 ${off ? 'line-through' : ''}`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function Select<T extends string | number>({
  options,
  value,
  disabled,
  onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  disabled: boolean
  onChange: (value: T) => void
}) {
  const labelledBy = useContext(FieldLabel)
  return (
    <select
      aria-labelledby={labelledBy}
      value={String(value)}
      disabled={disabled}
      onChange={(e) => {
        const picked = options.find((o) => String(o.value) === e.target.value)
        if (picked) onChange(picked.value)
      }}
      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px] text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 focus:outline-none focus-visible:outline-2 focus-visible:outline-orange-600 disabled:opacity-50"
    >
      {options.map((o) => (
        <option key={String(o.value)} value={String(o.value)}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

export function Toggle({
  label,
  hint,
  on,
  disabled,
  onChange,
}: {
  label: string
  hint: string
  on: boolean
  disabled: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className="flex w-full items-center justify-between gap-3 text-left focus:outline-none focus-visible:outline-2 focus-visible:outline-orange-600 disabled:opacity-50"
    >
      <span>
        <span className="block text-[12px] font-semibold text-slate-900 dark:text-slate-100">{label}</span>
        <span className="block text-[10.5px] text-slate-500 dark:text-slate-400">{hint}</span>
      </span>
      <span
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
          on ? 'bg-gradient-to-br from-[#FE8C01] to-[#E05504]' : 'bg-slate-300 dark:bg-slate-600'
        }`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-[left] ${on ? 'left-4.5' : 'left-0.5'}`} />
      </span>
    </button>
  )
}
