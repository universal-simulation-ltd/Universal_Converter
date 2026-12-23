import { useState } from 'react'
import { buttonClass } from '@unisim/sdk'
import { getT, useT, type MessageKey } from '../../i18n'
import { explain } from '../../lib/packageMessages'
import { AudioDecodeError, convertAudio } from '../../lib/convert'
import { saveBlob } from '../../lib/download'
import { buildPdf, imageToJpeg } from '../../lib/pdf'
import { useConverterStore } from '../../stores/converterStore'
import type { AudioFormat, MediaKind } from '../../lib/types'

/**
 * Other exports — the conversions that cross from one kind of media to another.
 *
 * They live in their own card, below the panel and visibly separate from it,
 * because they are a different promise. Everything in the panel above keeps the
 * thing you dropped and changes its format; everything here THROWS SOMETHING
 * AWAY. Taking the audio out of a video loses the picture. Putting pictures in a
 * PDF loses transparency and re-encodes them. Neither is a surprise if it is
 * said before you press the button, and both are a nasty one if it is not — so
 * the cost is written next to each, in the sentence, not behind a tooltip.
 *
 * These deliberately do NOT go through the queue. `QueueItem.result` is a single
 * slot, so a second output per item would mean either a second slot or cloned
 * rows, and both make the queue mean two different things. Here the export is a
 * one-shot: press it, it runs, it downloads.
 */
export default function OtherExports({ kind }: { kind: MediaKind }) {
  if (kind === 'image') return <ImagesToPdf />
  if (kind === 'video') return <VideoToAudio />
  if (kind === 'document') return <DocumentsToOnePdf />
  // The audio tab has nowhere to cross TO. A card saying "nothing here" is
  // worse than no card.
  return null
}

function Shell({ children }: { children: React.ReactNode }) {
  const t = useT()
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t('extras.title')}</h2>
      <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
        {t.rich('extras.intro', { is: <em>{t('extras.intro_is')}</em> })}
      </p>
      <div className="mt-3">{children}</div>
    </section>
  )
}

function ImagesToPdf() {
  const t = useT()
  const items = useConverterStore((s) => s.items)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const pictures = items.filter((i) => i.kind === 'image' && i.status !== 'unsupported')

  async function run() {
    setBusy(true)
    setError(null)
    setDone(0)
    try {
      const pages = []
      for (const item of pictures) {
        // 0.82 and a 2000px cap: a photo page nobody will print at more than
        // A4 gains nothing from 4000px, and a 40-page PDF of full-resolution
        // JPEGs is a file you cannot email.
        pages.push(await imageToJpeg(item.file, 0.82, 2000))
        setDone((n) => n + 1)
      }
      saveBlob(buildPdf(pages, 'Universal Converter'), 'pictures.pdf')
    } catch (err) {
      setError(err instanceof Error ? explain(err.message) : getT()('extras.build_failed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell>
      <p className="text-xs text-slate-700 dark:text-slate-300">
        {t.rich('extras.pics', { b: <span className="font-semibold text-slate-900 dark:text-slate-100">{t('extras.pics_b')}</span> })}
      </p>
      <ul className="mt-2 space-y-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
        <li>• {t.rich('extras.pics_1', { b: <span className="font-medium">{t('extras.pics_1b')}</span> })}</li>
        <li>• {t.rich('extras.pics_2', { b: <span className="font-medium">{t('extras.pics_2b')}</span> })}</li>
        <li>• {t('extras.pics_3')}</li>
        <li>• {t('extras.pics_4')}</li>
      </ul>

      <button
        type="button"
        disabled={busy || pictures.length === 0}
        onClick={run}
        className={`${buttonClass()} mt-3 w-full`}
      >
        {busy
          ? t('extras.building', { done: t.num(done), total: t.num(pictures.length) })
          : pictures.length === 0
            ? t('extras.pics_none')
            : t.plural('extras.pics_save', pictures.length)}
      </button>

      {error && <p className="mt-2 text-xs text-red-700 dark:text-red-400">{error}</p>}
    </Shell>
  )
}

/**
 * Every queued document as ONE PDF, in queue order.
 *
 * The cross-kind export for the Files tab, and the same idea as pictures →
 * one PDF above: several files in, one file out. What it throws away is the
 * separateness — the documents' own names, and any chance of getting them back
 * apart — which is why it lives here rather than in the panel.
 *
 * It reuses the ordinary pipeline rather than a second one: each file is read
 * to a RichDoc, the docs are concatenated with a page break between them, and
 * the result goes through the same writer with the same settings. A separate
 * "merge" path would be a second layout engine to keep in step with this one.
 */
function DocumentsToOnePdf() {
  const t = useT()
  const items = useConverterStore((s) => s.items)
  const settings = useConverterStore((s) => s.document)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [notes, setNotes] = useState<string[]>([])

  const documents = items.filter((i) => i.kind === 'document' && i.status !== 'unsupported')

  async function run() {
    setBusy(true)
    setError(null)
    setNotes([])
    setDone(0)
    try {
      const { readForMerge, mergeToPdf } = await import('../../lib/doc')
      const parts = []
      for (const item of documents) {
        parts.push(await readForMerge(item.file))
        setDone((n) => n + 1)
      }
      const result = await mergeToPdf(parts, settings.pdf)
      saveBlob(result.blob, 'documents.pdf')
      setNotes(result.notices.map((n) => explain(n.message)))
    } catch (err) {
      setError(err instanceof Error ? explain(err.message) : getT()('extras.build_failed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell>
      <p className="text-xs text-slate-700 dark:text-slate-300">
        {t.rich('extras.docs', { b: <span className="font-semibold text-slate-900 dark:text-slate-100">{t('extras.docs_b')}</span> })}
      </p>
      <ul className="mt-2 space-y-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
        <li>• {t.rich('extras.docs_1', { b: <span className="font-medium">{t('extras.docs_1b')}</span> })}</li>
        <li>• {t.rich('extras.docs_2', { b: <span className="font-medium">{t('extras.docs_2b')}</span> })}</li>
        <li>• {t('extras.docs_3')}</li>
      </ul>

      <button
        type="button"
        disabled={busy || documents.length < 2}
        onClick={() => void run()}
        className={`${buttonClass()} mt-3 w-full`}
      >
        {busy
          ? t('extras.reading', { done: t.num(done), total: t.num(documents.length) })
          : documents.length === 0
            ? t('extras.docs_none')
            // One document has nothing to join, and "Join 1 document into one
            // PDF" sat as a dark button under Convert offering the same file
            // twice. It says what would make it useful instead.
            : documents.length === 1
              ? t('extras.docs_one_more')
              : t.plural('extras.docs_join', documents.length)}
      </button>

      {error && <p className="mt-2 text-xs text-red-700 dark:text-red-400">{error}</p>}
      {notes.map((note) => (
        <p
          key={note}
          className="mt-2 rounded border border-amber-200 bg-amber-50 px-2 py-1.5 text-[11px] leading-snug text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {note}
        </p>
      ))}
    </Shell>
  )
}

/** Formats worth offering for a soundtrack. The full list lives on the Audio tab. */
const SOUNDTRACK_FORMATS: { id: AudioFormat; label: string; note: MessageKey }[] = [
  { id: 'mp3', label: 'MP3', note: 'extras.sound_mp3' },
  { id: 'm4a', label: 'M4A', note: 'extras.sound_m4a' },
  { id: 'wav', label: 'WAV', note: 'extras.sound_wav' },
]

function VideoToAudio() {
  const t = useT()
  const items = useConverterStore((s) => s.items)
  const audio = useConverterStore((s) => s.audio)
  const [format, setFormat] = useState<AudioFormat>('mp3')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const videos = items.filter((i) => i.kind === 'video' && i.status !== 'unsupported')

  async function run(id: string, file: File, name: string) {
    setBusyId(id)
    setError(null)
    try {
      // The existing audio pipeline, unchanged: `decodeAudioData` reads an
      // MP4's audio track directly, which is why extracting a soundtrack needs
      // no demuxer and no second engine.
      //
      // ⚠️ The WHOLE soundtrack: the Audio tab's trim is for the audio files
      // on that tab, and inheriting it silently cut a video's sound short.
      const result = await convertAudio(file, {
        ...audio,
        format,
        trim: { enabled: false, startSec: 0, endSec: null },
      })
      saveBlob(result.blob, result.name)
    } catch (err) {
      // The overwhelmingly likely cause, and the one worth naming: plenty of
      // phone and screen-recording clips genuinely have no audio track, and
      // "conversion failed" would send somebody hunting for a bug. Anything
      // else (an encoder this browser lacks, say) is a different problem and
      // says so in its own words.
      setError(
        err instanceof AudioDecodeError || !(err instanceof Error)
          ? getT()('extras.sound_no_audio', { name })
          : getT()('extras.sound_failed', { name, error: explain(err.message) }),
      )
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Shell>
      <p className="text-xs text-slate-700 dark:text-slate-300">
        {t.rich('extras.sound', { b: <span className="font-semibold text-slate-900 dark:text-slate-100">{t('extras.sound_b')}</span> })}
      </p>
      <p className="mt-2 rounded border border-amber-200 bg-amber-50 px-2 py-1.5 text-[11px] leading-snug text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200">
        {t.rich('extras.sound_warning', { b: <span className="font-semibold">{t('extras.sound_warning_b')}</span> })}
      </p>

      <div className="mt-3">
        <span className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-300">{t('extras.sound_as')}</span>
        <div className="flex flex-wrap gap-1.5">
          {SOUNDTRACK_FORMATS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFormat(f.id)}
              aria-pressed={f.id === format}
              className={`rounded-md border px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                f.id === format
                  ? 'border-orange-500 bg-orange-50 text-orange-900 dark:bg-orange-950/40 dark:text-orange-200'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <span className="block font-semibold">{f.label}</span>
              <span className="block text-slate-500 dark:text-slate-400">{t(f.note)}</span>
            </button>
          ))}
        </div>
      </div>

      {videos.length === 0 ? (
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{t('extras.sound_none')}</p>
      ) : (
        <ul className="mt-3 space-y-1.5">
          {videos.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() => void run(item.id, item.file, item.file.name)}
                className="w-full truncate rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {busyId === item.id ? t('extras.working') : t('extras.sound_from', { name: item.file.name })}
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && <p className="mt-2 text-xs text-red-700 dark:text-red-400">{error}</p>}
    </Shell>
  )
}
