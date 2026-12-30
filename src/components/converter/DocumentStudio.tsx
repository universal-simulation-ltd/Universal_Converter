import {
  DEFAULT_PDF_SETTINGS,
  commonTargets,
  type DocFormat,
  type FontChoice,
  type PageMargin,
  type PaperSize,
} from '../../lib/doc'
import { useT, type MessageKey } from '../../i18n'
import { useConverterStore } from '../../stores/converterStore'
import OtherExports from './OtherExports'
import StudioActions from './StudioActions'
import StudioShell from './StudioShell'
import { Collapsible, Divider, Field, FormatChip, Panel, Segmented, Select, choiceLabel, choices, type Choice } from './PanelParts'

/**
 * The Files studio — documents in, PDF (or text, HTML, Markdown, CSV, JSON) out.
 *
 * The fourth tab, and the one that breaks the pattern the other three share:
 * audio, images and video each convert WITHIN a kind, and this one converts
 * BETWEEN them. A .docx and a .csv are not the same sort of thing at all, and
 * the panel says so — the format chips on offer change with what is in the
 * queue, because CSV and JSON are only reachable from a file that has rows in
 * it, and offering them for a Word document would be a promise the pipeline
 * cannot keep. See `targetsFor` in `lib/doc`.
 */

const TARGETS: { id: DocFormat; label: string; blurb: MessageKey }[] = [
  { id: 'pdf', label: 'PDF', blurb: 'doc.b_pdf' },
  { id: 'txt', label: 'TXT', blurb: 'doc.b_txt' },
  { id: 'html', label: 'HTML', blurb: 'doc.b_html' },
  { id: 'md', label: 'Markdown', blurb: 'doc.b_md' },
  { id: 'csv', label: 'CSV', blurb: 'doc.b_csv' },
  { id: 'json', label: 'JSON', blurb: 'doc.b_json' },
]

const PAPERS: Choice<PaperSize>[] = [
  { value: 'A4', label: 'A4 (210 × 297 mm)' },
  { value: 'Letter', label: (t) => t('doc.paper_letter') },
  { value: 'A5', label: 'A5 (148 × 210 mm)' },
  { value: 'A3', label: 'A3 (297 × 420 mm)' },
]

const FONTS: Choice<FontChoice>[] = [
  { value: 'sans', label: (t) => t('doc.font_sans') },
  { value: 'serif', label: (t) => t('doc.font_serif') },
]

const MARGINS: Choice<PageMargin>[] = [
  { value: 'narrow', label: (t) => t('doc.margin_narrow') },
  { value: 'normal', label: (t) => t('doc.margin_normal') },
  { value: 'wide', label: (t) => t('doc.margin_wide') },
]

const SIZES: Choice<number>[] = [
  { value: 9.5, label: (t) => t('doc.size_small') },
  { value: 11, label: (t) => t('doc.size_normal') },
  { value: 13, label: (t) => t('doc.size_large') },
]

/** The same sizes as the closed Fine-tune section names them. */
const SIZE_SUMMARIES: Choice<number>[] = [
  { value: 9.5, label: (t) => t('doc.sum_size_small') },
  { value: 11, label: (t) => t('doc.sum_size_normal') },
  { value: 13, label: (t) => t('doc.sum_size_large') },
]

export default function DocumentStudio() {
  const format = useConverterStore((s) => s.document.format)
  const target = TARGETS.find((t) => t.id === format) ?? TARGETS[0]

  return (
    <StudioShell
      kind="document"
      targetExt={target.id === 'md' ? 'md' : target.id}
      panel={
        <div className="flex flex-col gap-4">
          <DocumentPanel />
          <OtherExports kind="document" />
        </div>
      }
    />
  )
}

function DocumentPanel() {
  const t = useT()
  const settings = useConverterStore((s) => s.document)
  const running = useConverterStore((s) => s.running)
  const update = useConverterStore((s) => s.updateDocument)
  const items = useConverterStore((s) => s.items)

  // Which targets EVERY queued file can reach. A queue of one CSV can become
  // JSON; add a Word file to it and that stops being true, so the chip goes
  // unavailable rather than failing on one row halfway down the batch.
  const queued = items.filter((i) => i.kind === 'document' && i.status !== 'unsupported')
  const available = commonTargets(queued.map((i) => i.ext))
  const target = TARGETS.find((f) => f.id === settings.format) ?? TARGETS[0]
  const ready = available.includes(settings.format)
  // The one format with a word for a name.
  const nameOf = (f: { id: DocFormat; label: string }) => (f.id === 'txt' ? t('doc.t_txt') : f.label)

  // Only two targets have anything to set. Text, Markdown, HTML and CSV come out
  // of the readers as they are, so those get no disclosure at all rather than an
  // empty one — a chevron that opens onto nothing is worse than no chevron.
  const pdf = settings.pdf
  const advanced: string[] = []
  if (settings.format === 'pdf') {
    if (pdf.paper !== DEFAULT_PDF_SETTINGS.paper) advanced.push(pdf.paper)
    if (pdf.font !== DEFAULT_PDF_SETTINGS.font)
      advanced.push(choiceLabel(t, FONTS, pdf.font))
    if (nearestSize(pdf.fontSize) !== DEFAULT_PDF_SETTINGS.fontSize)
      advanced.push(choiceLabel(t, SIZE_SUMMARIES, nearestSize(pdf.fontSize)))
    if (pdf.margin !== DEFAULT_PDF_SETTINGS.margin) advanced.push(t(`doc.sum_margin_${pdf.margin}`))
    if (!pdf.pageNumbers) advanced.push(t('doc.no_page_numbers'))
  } else if (settings.format === 'json' && !settings.inferTypes) {
    advanced.push(t('doc.all_text'))
  }
  const hasAdvanced = settings.format === 'pdf' || settings.format === 'json'

  return (
    <>
      <Panel>
        <Field label={t('common.convert_to')}>
          <div className="flex flex-wrap gap-1.5">
            {TARGETS.map((f) => (
              <FormatChip
                key={f.id}
                label={nameOf(f)}
                selected={settings.format === f.id}
                ready={available.includes(f.id)}
                disabled={running}
                title={
                  available.includes(f.id)
                    ? undefined
                    : queued.length
                      ? t('doc.needs_rows_tip', { format: nameOf(f) })
                      : undefined
                }
                onSelect={() => update({ format: f.id })}
              />
            ))}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{t(target.blurb)}</p>
          {!ready && queued.length > 0 && (
            <p className="rounded-lg bg-amber-50 px-2.5 py-2 text-[11.5px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              {t('doc.needs_rows', { format: nameOf(target) })}
            </p>
          )}
        </Field>

        {/* ⚠️ The format's own limits stay OUTSIDE the disclosure. Everything
            after "Convert to" folded away on 2026-08-31 — everything that is a
            SETTING. These two are not: they say what this target cannot carry,
            which is the thing to know before you press Convert rather than
            after, and a warning behind a chevron is a warning nobody read. */}
        {settings.format === 'pdf' && (
          <p className="rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] leading-relaxed text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
            {t.rich('doc.pdf_fonts', {
              b: <span className="font-medium text-slate-700 dark:text-slate-300">{t('doc.pdf_fonts_b')}</span>,
            })}
          </p>
        )}

        {(settings.format === 'txt' || settings.format === 'md' || settings.format === 'html') && (
          <p className="rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] leading-relaxed text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
            {t('doc.no_pictures', { format: nameOf(target) })}
          </p>
        )}

        {hasAdvanced && (
          <>
            <Divider />

            <Collapsible
              label={t('common.fine_tune')}
              summary={
                advanced.length
                  ? advanced.join(' · ')
                  : settings.format === 'pdf'
                    ? `${pdf.paper} · ${t(`doc.sum_margin_${pdf.margin}`)}`
                    : t('doc.typed')
              }
            >
              {settings.format === 'pdf' && (
                <>
                  <Field label={t('doc.page')}>
                    <Select
                      options={choices(t, PAPERS)}
                      value={pdf.paper}
                      disabled={running}
                      onChange={(paper) => update({ pdf: { ...pdf, paper } })}
                    />
                  </Field>

                  <Field label={t('doc.text')}>
                    <Segmented
                      options={choices(t, FONTS)}
                      value={pdf.font}
                      disabled={running}
                      onChange={(font) => update({ pdf: { ...pdf, font } })}
                    />
                    <Segmented
                      options={choices(t, SIZES)}
                      value={nearestSize(pdf.fontSize)}
                      disabled={running}
                      onChange={(fontSize) => update({ pdf: { ...pdf, fontSize } })}
                    />
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                      {t('doc.text_hint')}
                    </p>
                  </Field>

                  {/* Margins and page numbers used to be a second disclosure
                      ("More") nested in this panel. With the whole panel now
                      shut by default that would be a chevron inside a chevron,
                      so they are flat here — the summary above names them. */}
                  <Field label={t('doc.margins')}>
                    <Segmented
                      options={choices(t, MARGINS)}
                      value={pdf.margin}
                      disabled={running}
                      onChange={(margin) => update({ pdf: { ...pdf, margin } })}
                    />
                  </Field>

                  <Field label={t('doc.page_numbers')}>
                    <Segmented
                      options={[
                        { value: 'on' as const, label: t('doc.show') },
                        { value: 'off' as const, label: t('doc.hide') },
                      ]}
                      value={pdf.pageNumbers ? 'on' : 'off'}
                      disabled={running}
                      onChange={(v) => update({ pdf: { ...pdf, pageNumbers: v === 'on' } })}
                    />
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                      {t('doc.page_numbers_hint')}
                    </p>
                  </Field>
                </>
              )}

              {settings.format === 'json' && (
                <Field label={t('doc.values')}>
                  <Segmented
                    options={[
                      { value: 'typed' as const, label: t('doc.typed') },
                      { value: 'text' as const, label: t('doc.all_text') },
                    ]}
                    value={settings.inferTypes ? 'typed' : 'text'}
                    disabled={running}
                    onChange={(v) => update({ inferTypes: v === 'typed' })}
                  />
                  <p className="text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {t.rich('doc.values_hint', {
                      n42: <code className="font-mono">42</code>,
                      n007: <code className="font-mono">007</code>,
                      plus: <code className="font-mono">+</code>,
                    })}
                  </p>
                </Field>
              )}
            </Collapsible>
          </>
        )}
      </Panel>

      <StudioActions kind="document" canConvert={ready} />
    </>
  )
}

/** The stored size is a number so it can be anything; the control snaps. */
function nearestSize(size: number): number {
  return SIZES.reduce((best, o) => (Math.abs(o.value - size) < Math.abs(best.value - size) ? o : best)).value
}
