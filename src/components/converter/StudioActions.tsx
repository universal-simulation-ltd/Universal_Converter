import { DropAnywhere, DropRing, useFileDrop, ValueChip, buttonClass } from '@unisim/sdk'
import { useT } from '../../i18n'
import { DROP_COPY } from '../../lib/formats'
import { canPickSaveLocation } from '../../lib/download'
import { formatBytes } from '../../lib/humanise'
import { kindTotals, savingPercent, useConverterStore } from '../../stores/converterStore'
import type { MediaKind } from '../../lib/types'
import OpenIn from './OpenIn'

/**
 * The bottom of a studio's right-hand column: ONE card, with the ring at the
 * top of it and the buttons underneath.
 *
 * ⚠️ **The ring lives INSIDE the action card** — owner ask, 2026-08-31. It was
 * a card of its own directly above this one, which drew a line across the two
 * halves of a single sentence: the ring counts what is queued and reports what
 * came out, and the button under it is what makes that happen. One card, and
 * the count sits on top of the button that changes it.
 *
 * ⚠️ **The ring no longer opens the file picker**, same ask. Adding files is
 * the LEFT column's job now — "Add more files" at the top of the queue, where
 * the list of what you have already got is — so this ring is a display that
 * still accepts a drop, not a button. `clickToBrowse: false` is what removes
 * the click, the keyboard handler and the `role="button"` together; leaving the
 * role on a thing that no longer opens anything is worse than plain text.
 *
 * It stays a DROP target, and page-wide at that, because the trap it closes is
 * real: a file dropped just outside a target is handed to the browser, which
 * navigates away from the page and takes a finished batch with it, unsaved.
 *
 * Nothing renders until the tab has a row. With an empty queue the tab's front
 * door is the big ring in the LEFT column (`StudioShell` → `DropZone`), and a
 * second circle beside it would be asking the same question twice.
 */
export default function StudioActions({ kind, canConvert }: { kind: MediaKind; canConvert: boolean }) {
  const items = useConverterStore((s) => s.items)
  if (!items.some((i) => i.kind === kind)) return null

  return <ActionCard kind={kind} canConvert={canConvert} />
}

/**
 * The same ring the tab opened on, still taking files, now reporting.
 *
 * `DropRing` comes from the SDK — the same component the All tab, the landing
 * page and Universal Compress use, not a copy — so the circle you dropped onto
 * and the circle you come back to are one object at four stages: queued,
 * running, finished, and always droppable.
 *
 * ⚠️ 240px, not 300: it shares a card with the buttons now, and at the old size
 * it pushed the primary action below the fold on a laptop. The ring's centre
 * has a fixed 40px inset either side whatever the diameter, so this is about as
 * small as it can go before "drop more, or press Convert" starts wrapping oddly.
 */
function StudioCircle({ kind }: { kind: MediaKind }) {
  const items = useConverterStore((s) => s.items)
  const running = useConverterStore((s) => s.running)
  const addDropped = useConverterStore((s) => s.addDropped)
  const copy = DROP_COPY[kind]
  const tr = useT()

  const t = kindTotals(items, kind)

  // `pageWide`: the ring is where to aim, not where you have to land. Exactly
  // one of these is mounted at a time (one tab, and the empty state's ring
  // instead of this one), so exactly one owns the page.
  const drop = useFileDrop({
    onFiles: (files) => void addDropped(files, kind),
    accept: copy.accept,
    clickToBrowse: false,
    pageWide: true,
    folders: true,
  })

  // While a run is going the ring tracks it; once everything has finished it
  // stays full, so a completed batch reads as complete rather than snapping
  // back to empty.
  const fill = running ? t.progress : t.done > 0 && t.pending === 0 ? 1 : t.progress

  return (
    <div className="flex w-full flex-col items-center">
      <div
        {...drop.dropzoneProps}
        // ⚠️ 160px under `sm`, not 240 (James, 2026-10-09): at 390×844 the
        // full ring pushed Convert ~1,100px down the page. See `ActionCard`
        // for the other half — the card comes first on a stacked layout.
        className={`relative w-full max-w-[160px] sm:max-w-[240px] rounded-full transition-transform ${
          drop.over ? 'scale-[1.02]' : ''
        }`}
      >
        {/* `still` while files are queued but nothing is running: neither the
            idle twinkle ("alive and waiting") nor the busy chase ("working") is
            true then, so the ring says nothing.

            ⚠️ `watermark={false}`, not omitted: from SDK 0.104 an omitted
            watermark draws the suite's GENERIC one, and a line drawing behind
            a count that changes several times a second is noise under the one
            thing being read. */}
        <DropRing
          size="100%"
          over={drop.over}
          motion={running ? 'busy' : 'still'}
          fill={fill}
          watermark={false}
        >
          <QueueCentre kind={kind} />
        </DropRing>
      </div>

      {/* From `pageOver`, not `over`: on the ring itself the ring answers. */}
      <DropAnywhere show={drop.pageOver} title={tr('drop.anywhere')} hint={tr('drop.adds')} />
    </div>
  )
}

function QueueCentre({ kind }: { kind: MediaKind }) {
  const items = useConverterStore((s) => s.items)
  const running = useConverterStore((s) => s.running)
  const tr = useT()
  const t = kindTotals(items, kind)
  const finished = t.done > 0 && t.pending === 0 && !running

  if (running) {
    return (
      <>
        <span className="text-[30px] font-bold leading-none tabular-nums text-slate-900 dark:text-slate-100">
          {tr.pct(Math.round(t.progress * 100))}
        </span>
        <span className="mt-1.5 text-[12px] font-semibold text-slate-600 dark:text-slate-300">{tr('actions.converting')}</span>
        <span className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
          {tr('actions.done_of', { done: tr.num(t.done), total: tr.num(t.eligible) })}
        </span>
      </>
    )
  }

  if (finished) {
    return (
      <>
        <span className="text-[30px] font-bold leading-none tabular-nums text-slate-900 dark:text-slate-100">{t.done}</span>
        <span className="mt-1.5 text-[12px] font-semibold text-slate-600 dark:text-slate-300">
          {tr.plural('actions.converted', t.done)}
        </span>
        {/* The before and after, not a percentage: a conversion that GREW the
            file is an ordinary outcome here — a JPEG asked for as a PNG is
            supposed to get bigger — and "−0%" would read as a failure. The two
            sizes say what happened without editorialising. */}
        <span className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
          {formatBytes(t.bytesInDone)} → {formatBytes(t.bytesOutDone)}
        </span>
        <span className="mt-1.5 text-[10.5px] text-slate-500 dark:text-slate-400 max-sm:hidden">{tr('actions.more_or_download')}</span>
      </>
    )
  }

  // Some done, some not: the ring's fill is the part that is done, so the
  // number in it counts the same thing. It used to say "2 files ready" over a
  // half-full ring when one of the two had failed.
  if (t.done > 0) {
    return (
      <>
        <span className="text-[30px] font-bold leading-none tabular-nums text-slate-900 dark:text-slate-100">{t.done}</span>
        <span className="mt-1.5 text-[12px] font-semibold text-slate-600 dark:text-slate-300">
          {tr.plural('actions.converted', t.done)}
        </span>
        <span className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
          {tr('actions.done_of', { done: tr.num(t.done), total: tr.num(t.eligible) })}
        </span>
      </>
    )
  }

  return (
    <>
      <span className="text-[28px] font-bold leading-none tabular-nums text-slate-900 dark:text-slate-100">{t.eligible}</span>
      <span className="mt-1 text-[12px] font-semibold text-slate-600 dark:text-slate-300">
        {tr.plural('actions.ready', t.eligible)}
      </span>
      <span className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">{formatBytes(t.bytesIn)}</span>
      {/* The tail names the thing to do next, and there is no Convert button
          under the ring when nothing on the tab can be converted. */}
      {/* Not in the smaller ring a phone gets: it doesn't fit inside it. */}
      <span className="mt-1.5 text-[10.5px] text-slate-500 dark:text-slate-400 max-sm:hidden">
        {t.eligible === 0 ? tr('actions.more_to_start') : tr('actions.more_or_convert')}
      </span>
    </>
  )
}

/**
 * The ring and both actions, in one card.
 *
 * One card rather than three loose blocks because at most one thing is worth
 * doing next, and it should look like it: whatever that is takes the orange
 * button, and the other becomes a quiet second row. Two gradient buttons on top
 * of each other is the shape of a screen that cannot decide.
 *
 * ⚠️ **The new size leads.** "How big is it now?" is the question this card
 * exists to answer, and in Compress the answer used to be the smaller half of
 * an 11px grey mono fragment in a header (owner ask, 2026-08-29). It gets 26px
 * of its own here; what the file WAS, and what that saved, are the supporting
 * line under it, because they only mean anything relative to it.
 *
 * ⚠️ It renders even when NOTHING on the tab is convertible — it used to return
 * null, which was fine while the ring was a card of its own and is not now: the
 * ring is the tab's only remaining drop target, and unmounting it hands the
 * next dropped file to the browser, which navigates away from the queue.
 */
function ActionCard({ kind, canConvert }: { kind: MediaKind; canConvert: boolean }) {
  const items = useConverterStore((s) => s.items)
  const running = useConverterStore((s) => s.running)
  const convertAll = useConverterStore((s) => s.convertAll)
  const cancel = useConverterStore((s) => s.cancel)
  const downloadAll = useConverterStore((s) => s.downloadAll)
  const saveItemAs = useConverterStore((s) => s.saveItemAs)
  const downloadEverything = useConverterStore((s) => s.downloadEverything)

  const tr = useT()
  const t = kindTotals(items, kind)
  // Every row on the tab is one this app can't open, so there is nothing to
  // act on — the ring stays, the buttons go.
  const nothingToDo = t.eligible === 0

  // ⚠️ `t.done === t.eligible`, NOT `t.pending === 0`. `pending` counts what is
  // QUEUED — the row being converted right now is in neither count — so halfway
  // through a two-file run `pending === 0 && done > 0` is true, and a card keyed
  // on it announces "Ready to download" over a run still going.
  const allDone = t.done === t.eligible && t.done > 0
  const saved = savingPercent(t.bytesInDone, t.bytesOutDone)
  // Finished files on EVERY tab. More than this tab's own means a mixed drop
  // (typically one folder) is spread over several tabs, and the way to get it
  // back as one archive belongs here as well as on the All tab.
  const doneEverywhere = items.filter((i) => i.result).length

  // ⚠️ No "Convert again" branch any more (James, 2026-08-31). Once a tab is
  // finished this button is GONE rather than relabelled — see the render below
  // for why. `allDone` therefore never reaches this expression.
  //
  // Once a run is over, what is left may be only files that failed: "Convert
  // and save 1 file" under a finished result reads as if it had not been tried.
  const convertLabel = tr.plural(t.failed > 0 && t.failed === t.pending ? 'actions.retry' : 'actions.convert', t.pending)

  // Did the one file save itself already? `convertAll` downloads a single
  // result the moment it is ready, so on that path the file is on disk before
  // this card is even read.
  const autoSaved =
    t.done === 1 && items.some((i) => i.kind === kind && i.result && i.savedAutomatically)

  // "and save" on the single-file button is not decoration: one file downloads
  // itself the moment it is done (see `convertAll`), and a button that starts a
  // download should say so before it is pressed.
  //
  // ⚠️ And once it HAS saved itself, this button stops offering to do the thing
  // that is already done. It used to read "Download the converted file" over a
  // file sitting in the downloads folder, so the obvious next press produced a
  // duplicate — same name, same bytes, two entries. The button still works and
  // is still there (re-saving after a browser "keep/discard" prompt is a real
  // thing to want); it just says which copy it is handing you.
  //
  // ⚠️ And once it has, the second copy goes through the OS FILE DIALOG rather
  // than into the downloads folder (James, 2026-08-31). A second copy landing
  // beside the first as "photo (1).jpg" is the one outcome nobody was asking
  // for: the reason to save again is to put the file somewhere, and only a
  // dialog can do that. `canPickSaveLocation()` gates the LABEL, not just the
  // behaviour — Firefox and Safari have no such API, and promising a dialog
  // there and then silently downloading would be worse than not offering it.
  const downloadLabel =
    t.done === 1
      ? autoSaved
        ? canPickSaveLocation()
          ? tr('actions.open_dialog')
          : tr('actions.save_copy')
        : tr.plural('actions.download', 1)
      : tr.plural('actions.download', t.done)

  // The one finished row, for the dialog path — `downloadAll` saves to the
  // downloads folder and is still right for the ZIP and for the first save.
  const onlyDone = t.done === 1 ? items.find((i) => i.kind === kind && i.result) : undefined

  // The suite's key buttons (SDK 0.216, BRANDING.md → Buttons).
  const primary = `${buttonClass('primary')} w-full`
  const secondary = `${buttonClass('soft')} w-full`

  // ⚠️ `max-lg:order-first`: on a stacked (phone/tablet) layout this card
  // comes BEFORE the Output card in its column, straight under the file list.
  // Last, it sat below the Output card and Convert was off the screen at
  // 390×844 however small the ring got (James, 2026-10-09). Each row in the
  // list still names its target ("→ JPG"), and Output is directly beneath.
  return (
    <div
      className={`rounded-xl border max-lg:order-first ${
        t.done > 0 ? 'border-orange-200 bg-orange-50/60 dark:border-orange-900/60 dark:bg-orange-950/20' : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
      }`}
    >
      {!nothingToDo && (
        <div
          className={`flex items-center gap-2.5 border-b px-4 py-3 ${
            t.done > 0 ? 'border-orange-200/70 dark:border-orange-900/60' : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          {/* No count on the right any more: the ring directly below it is the
              count, and printing it twice in one card is the sort of thing that
              makes two numbers look like two different measurements. */}
          <span className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100">
            {t.done === 0 ? tr('actions.ready_convert') : allDone ? tr('actions.ready_download') : tr.plural('actions.ready_so_far', t.done)}
          </span>
        </div>
      )}

      <div className="flex flex-col gap-3 px-4 py-4">
        <StudioCircle kind={kind} />

        {nothingToDo ? (
          <p className="text-center text-[11px] leading-snug text-slate-500 dark:text-slate-400">
            {tr.rich('actions.nothing', {
              b: <span className="font-semibold text-slate-700 dark:text-slate-300">{tr('queue.add_more')}</span>,
            })}
          </p>
        ) : (
          <>
            {t.done > 0 && (
              // The result: a record carrying a value, so the suite's Key box
              // (BRANDING.md → Boxes, C), its tab saying what the figure is.
              // The tab stays neutral; the chip beside the size carries the
              // green or amber.
              <div className="u-box u-box--key mt-2 bg-white/70 px-3 pb-2.5 pt-5 dark:bg-slate-950/40">
                <span className="u-box__key">{allDone ? tr('actions.new_size') : tr('actions.so_far')}</span>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[26px] font-bold leading-none tabular-nums text-slate-900 dark:text-slate-100">
                    {formatBytes(t.bytesOutDone)}
                  </span>
                  {/* Green for smaller, amber for bigger, nothing for neither.
                      ⚠️ A converter is not a compressor: PNG out of a JPEG is
                      SUPPOSED to grow, so growth is flagged the way the queue
                      rows flag it — a surprise worth naming, not a failure. */}
                  {saved >= 1 && (
                    <ValueChip size="sm" tone="good">
                      −{tr.pct(saved)}
                    </ValueChip>
                  )}
                  {saved <= -1 && (
                    <ValueChip size="sm" tone="warn">
                      +{tr.pct(-saved)}
                    </ValueChip>
                  )}
                </div>
                <div className="mt-1.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                  {saved >= 1 || saved <= -1 ? (
                    tr.rich('actions.was', {
                      size: (
                        <span className="tabular-nums line-through decoration-slate-400">
                          {formatBytes(t.bytesInDone)}
                        </span>
                      ),
                    })
                  ) : (
                    tr('actions.same_size')
                  )}
                </div>
              </div>
            )}

            {/* Whichever is the thing to do next gets the orange. Once anything
                has finished that is the download — the converting is behind
                you, and the file is the reason you came. */}
            {t.done > 0 ? (
              <>
                {/* Once the file is saved, NOTHING in this card is orange, and
                    that is deliberate. A primary button is a claim that there
                    is a next step; here there is not one — the job finished and
                    the file is on disk. Promoting "Convert again" to fill the
                    gap would invite a pointless re-run, and leaving "Save
                    another copy" orange is how the duplicate got pressed in the
                    first place. */}
                {autoSaved && (
                  <p className="text-center text-[11.5px] font-semibold text-[#166534] dark:text-emerald-400">
                    {tr('actions.saved')}
                  </p>
                )}
                <button
                  type="button"
                  disabled={running}
                  onClick={() =>
                    autoSaved && onlyDone ? saveItemAs(onlyDone.id) : void downloadAll(kind)
                  }
                  className={autoSaved ? secondary : primary}
                >
                  {downloadLabel}
                </button>
                {doneEverywhere > t.done && (
                  <button
                    type="button"
                    disabled={running}
                    onClick={() => void downloadEverything()}
                    className={secondary}
                  >
                    {tr.plural('actions.every_tab', doneEverywhere)}
                  </button>
                )}
                {/* ⚠️ "Convert again" is GONE (James, 2026-08-31), and only
                    that case: this button survives while there is still
                    something QUEUED, which is how a partly-converted tab gets
                    finished. Removing it outright would strand those rows with
                    no way to run them.

                    Nothing is lost by dropping it from the finished state.
                    Touching any setting re-arms the queue through `rearmed`,
                    so the rows go back to queued and this button returns
                    saying how many — which is the honest way back, and the
                    only one that reflects what changed. */}
                {!allDone && !running && (
                  <button
                    type="button"
                    disabled={!canConvert || t.pending === 0}
                    onClick={() => void convertAll(kind)}
                    className={secondary}
                  >
                    {convertLabel}
                  </button>
                )}
              </>
            ) : running ? null : (
              <button
                type="button"
                disabled={!canConvert || t.pending === 0}
                onClick={() => void convertAll(kind)}
                className={primary}
              >
                {convertLabel}
              </button>
            )}

            {!running && <OpenIn items={items.filter((i) => i.kind === kind)} />}

            {running && (
              <button type="button" onClick={cancel} className={secondary}>
                {tr('actions.cancel')}
              </button>
            )}

            <p className="text-center text-[10.5px] text-slate-500 dark:text-slate-400">
              {tr('actions.footnote')}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
