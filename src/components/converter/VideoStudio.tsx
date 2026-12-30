import { useEffect, useId, useState } from 'react'
import { useT } from '../../i18n'
import { VIDEO_FORMATS, videoFormatMeta } from '../../lib/formats'
import { formatDuration, parseClock } from '../../lib/humanise'
import { videoSupported } from '@unisim/media'
import { gifExportSupported } from '../../lib/videogif'
import { useConverterStore } from '../../stores/converterStore'
import OtherExports from './OtherExports'
import StudioActions from './StudioActions'
import StudioShell from './StudioShell'
import type { Rotation } from '../../lib/rotateMp4'
import { Collapsible, Divider, Field, FormatChip, Panel, Segmented, Select, Toggle, choiceLabel, choices, type Choice } from './PanelParts'
import {
  DEFAULT_GIF_SETTINGS,
  DEFAULT_VIDEO_SETTINGS,
  type GifEdge,
  type GifFps,
  type MaxHeight,
  type VideoQuality,
  type VideoTarget,
} from '../../lib/types'

// Phase 2 — video, on WebCodecs rather than ffmpeg. Deliberately a tab rather
// than a second app: it shares the queue, the settings vocabulary and the
// privacy story with audio and images, which is the point of one converter
// rather than three.
//
// Two targets now, and they do not want the same settings: an MP4 has a
// bitrate, a resolution and a soundtrack, and a GIF has none of the three. So
// the panel swaps its middle rather than greying half of it out — a quality
// slider that cannot affect the file is worse than an absent one.

const HEIGHTS: Choice<MaxHeight>[] = [
  { value: 'source', label: (t) => t('common.keep_size') },
  { value: 2160, label: (t) => t('video.h_2160') },
  { value: 1440, label: '1440p' },
  { value: 1080, label: (t) => t('video.h_1080') },
  { value: 720, label: (t) => t('video.h_720') },
  { value: 480, label: '480p' },
]

const QUALITIES: Choice<VideoQuality>[] = [
  { value: 'small', label: (t) => t('common.quality_smaller') },
  { value: 'balanced', label: (t) => t('common.quality_balanced') },
  { value: 'high', label: (t) => t('common.quality_best') },
]

const TURNS: Choice<Rotation>[] = [
  { value: 0, label: (t) => t('video.turn_none') },
  { value: 90, label: (t) => t('video.turn_right') },
  { value: 180, label: '180°' },
  { value: 270, label: (t) => t('video.turn_left') },
]

const AUDIO_BITRATES: { value: number; label: string }[] = [
  { value: 96, label: '96' },
  { value: 128, label: '128' },
  { value: 192, label: '192' },
  { value: 256, label: '256' },
]

// The GIF's own ladder, and a much shorter one. "Keep original size" is offered
// last rather than first because on this target it is nearly always the wrong
// answer — see DEFAULT_GIF_SETTINGS.
const GIF_EDGES: Choice<GifEdge>[] = [
  { value: 640, label: '640 px' },
  { value: 480, label: '480 px' },
  { value: 320, label: '320 px' },
  { value: 240, label: '240 px' },
  { value: 'source', label: (t) => t('common.keep_size') },
]

const GIF_RATES: { value: GifFps; label: string }[] = [
  { value: 10, label: '10' },
  { value: 15, label: '15' },
  { value: 20, label: '20' },
  { value: 25, label: '25' },
]

export default function VideoStudio() {
  const target = videoFormatMeta(useConverterStore((s) => s.videoTarget))

  return (
    <StudioShell
      kind="video"
      targetExt={target.ext}
      panel={
        <div className="flex flex-col gap-4">
          <VideoPanel />
          <OtherExports kind="video" />
        </div>
      }
    />
  )
}

function VideoPanel() {
  const t = useT()
  const videoTarget = useConverterStore((s) => s.videoTarget)
  const running = useConverterStore((s) => s.running)
  const setTarget = useConverterStore((s) => s.setVideoTarget)

  // Both halves of WebCodecs are probed, and separately, because the two
  // targets need different halves of it: an MP4 out needs the H.264 ENCODER,
  // a GIF needs only the DECODER. A browser that can read a video but not write
  // one can still make a GIF, and treating "no encoder" as "no video" would
  // switch off the one target that still worked.
  const [encoderReady, setEncoderReady] = useState<boolean | null>(null)
  const [decoderReady, setDecoderReady] = useState<boolean | null>(null)
  useEffect(() => {
    let live = true
    void videoSupported().then((ok) => {
      if (live) setEncoderReady(ok)
    })
    void gifExportSupported().then((ok) => {
      if (live) setDecoderReady(ok)
    })
    return () => {
      live = false
    }
  }, [])

  // Unknown counts as ready: the probes resolve in a moment, and a chip that
  // starts disabled and enables itself reads as broken.
  const readyFor = (id: VideoTarget) => (id === 'gif' ? decoderReady !== false : encoderReady !== false)
  const target = videoFormatMeta(videoTarget)
  const engineReady = readyFor(videoTarget)

  return (
    <>
      <Panel>
        <Field label={t('common.convert_to')}>
          <div className="flex flex-wrap gap-1.5">
            {VIDEO_FORMATS.map((f) => (
              <FormatChip
                key={f.id}
                label={f.label}
                selected={videoTarget === f.id}
                ready={readyFor(f.id)}
                disabled={running}
                onSelect={() => setTarget(f.id)}
              />
            ))}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{t(target.blurb)}</p>

          {videoTarget === 'gif' && (
            <p className="rounded-lg bg-amber-50 px-2.5 py-2 text-[11.5px] leading-snug text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              {t.rich('video.gif_warning', {
                b: <span className="font-semibold">{t('video.gif_warning_b')}</span>,
              })}
            </p>
          )}

          {videoTarget === 'mp4' && encoderReady === false && (
            <p className="rounded-lg bg-amber-50 px-2.5 py-2 text-[11.5px] leading-snug text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              {decoderReady === true ? t('video.no_encoder_gif') : t('video.no_encoder')}
            </p>
          )}

          {videoTarget === 'gif' && decoderReady === false && (
            <p className="rounded-lg bg-amber-50 px-2.5 py-2 text-[11.5px] leading-snug text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              {t('video.no_decoder')}
            </p>
          )}
        </Field>

        <Divider />

        {videoTarget === 'gif' ? <GifAdvanced /> : <Mp4Advanced engineReady={engineReady} />}
      </Panel>

      <StudioActions kind="video" canConvert={engineReady} />
    </>
  )
}

function Mp4Advanced({ engineReady }: { engineReady: boolean }) {
  const t = useT()
  const settings = useConverterStore((s) => s.video)
  const running = useConverterStore((s) => s.running)
  const update = useConverterStore((s) => s.updateVideo)

  const changed: string[] = []
  if (settings.maxHeight !== 'source') {
    changed.push(choiceLabel(t, HEIGHTS, settings.maxHeight))
  }
  if (settings.quality !== DEFAULT_VIDEO_SETTINGS.quality) {
    changed.push(choiceLabel(t, QUALITIES, settings.quality))
  }
  if (!settings.keepAudio) changed.push(t('video.silent'))
  else if (settings.audioBitrateKbps !== DEFAULT_VIDEO_SETTINGS.audioBitrateKbps) {
    changed.push(t('video.audio_kbps', { n: settings.audioBitrateKbps }))
  }
  if (settings.trim.enabled) changed.push(t('common.trimmed'))
  const turn = useConverterStore((s) => s.videoTurn)
  if (turn) changed.push(t('video.turned', { n: turn }))

  return (
    // Shut on arrival, both targets (owner ask, 2026-08-31). `summary` is what
    // keeps that honest: a trim or a resolution carried over from an earlier
    // conversion is still readable with the section closed.
    <Collapsible
      label={t('common.fine_tune')}
      summary={changed.length ? changed.join(' · ') : t('common.default_settings')}
    >
      <Field label={t('video.resolution')}>
        <Select
          options={choices(t, HEIGHTS)}
          value={settings.maxHeight}
          disabled={running}
          onChange={(maxHeight) => update({ maxHeight })}
        />
        <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
          {t('video.resolution_hint')}
        </p>
      </Field>

      <Field label={t('common.quality')}>
        <Segmented
          options={choices(t, QUALITIES)}
          value={settings.quality}
          disabled={running || !engineReady}
          onChange={(quality) => update({ quality })}
        />
        <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
          {t('video.quality_hint')}
        </p>
      </Field>

      <Divider />

      <Toggle
        label={t('video.keep_audio')}
        hint={t('video.keep_audio_hint')}
        on={settings.keepAudio}
        disabled={running}
        onChange={(keepAudio) => update({ keepAudio })}
      />

      {settings.keepAudio && (
        <Field label={t('video.audio_bitrate')}>
          <Segmented
            options={AUDIO_BITRATES}
            value={settings.audioBitrateKbps}
            disabled={running || !engineReady}
            onChange={(audioBitrateKbps) => update({ audioBitrateKbps })}
          />
          <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
            {t('video.audio_bitrate_hint')}
          </p>
        </Field>
      )}

      <TurnField />

      <TrimToggle />
    </Collapsible>
  )
}

function GifAdvanced() {
  const t = useT()
  const settings = useConverterStore((s) => s.gif)
  const trim = useConverterStore((s) => s.video.trim)
  const running = useConverterStore((s) => s.running)
  const update = useConverterStore((s) => s.updateGif)

  const changed: string[] = []
  if (settings.maxEdge !== DEFAULT_GIF_SETTINGS.maxEdge) {
    changed.push(choiceLabel(t, GIF_EDGES, settings.maxEdge))
  }
  if (settings.fps !== DEFAULT_GIF_SETTINGS.fps) changed.push(t('video.fps', { n: settings.fps }))
  if (settings.dither) changed.push(t('common.dithered'))
  if (!settings.loop) changed.push(t('video.plays_once'))
  if (trim.enabled) changed.push(t('common.trimmed'))
  const turn = useConverterStore((s) => s.videoTurn)
  if (turn) changed.push(t('video.turned', { n: turn }))

  return (
    <Collapsible
      label={t('common.fine_tune')}
      summary={changed.length ? changed.join(' · ') : `${DEFAULT_GIF_SETTINGS.maxEdge} px · ${t('video.fps', { n: DEFAULT_GIF_SETTINGS.fps })}`}
    >
      <Field label={t('common.size')}>
        <Select
          options={choices(t, GIF_EDGES)}
          value={settings.maxEdge}
          disabled={running}
          onChange={(maxEdge) => update({ maxEdge })}
        />
        <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
          {t('video.size_hint')}
        </p>
      </Field>

      <Field label={t('video.frame_rate')}>
        <Segmented
          options={GIF_RATES}
          value={settings.fps}
          disabled={running}
          onChange={(fps) => update({ fps })}
        />
        <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
          {t('video.frame_rate_hint')}
        </p>
      </Field>

      <Divider />

      <Toggle
        label={t('common.smooth')}
        hint={t('common.smooth_hint')}
        on={settings.dither}
        disabled={running}
        onChange={(dither) => update({ dither })}
      />

      <Toggle
        label={t('video.loop')}
        hint={t('video.loop_hint')}
        on={settings.loop}
        disabled={running}
        onChange={(loop) => update({ loop })}
      />

      <TurnField />

      <TrimToggle />
    </Collapsible>
  )
}

function TurnField() {
  const t = useT()
  const turn = useConverterStore((s) => s.videoTurn)
  const running = useConverterStore((s) => s.running)
  const update = useConverterStore((s) => s.setVideoTurn)
  return (
    <Field label={t('video.turn')}>
      <Segmented options={choices(t, TURNS)} value={turn} disabled={running} onChange={update} />
    </Field>
  )
}

/**
 * The trim switch and its fields, shared by both targets and reading one piece
 * of state — `video.trim`. Somebody who types a window, then changes their mind
 * about MP4 versus GIF, should not have to type it again.
 */
function TrimToggle() {
  const t = useT()
  const trim = useConverterStore((s) => s.video.trim)
  const running = useConverterStore((s) => s.running)
  const update = useConverterStore((s) => s.updateVideo)

  return (
    <>
      <Toggle
        label={t('common.trim')}
        hint={t('common.trim_hint')}
        on={trim.enabled}
        disabled={running}
        onChange={(enabled) => update({ trim: { ...trim, enabled } })}
      />
      {trim.enabled && <TrimFields />}
    </>
  )
}

// The audio tab's trim fields, against the video settings. Same strictness: an
// unparseable field says so and holds the last good value rather than silently
// trimming from zero.
function TrimFields() {
  const t = useT()
  const hintId = useId()
  const trim = useConverterStore((s) => s.video.trim)
  const running = useConverterStore((s) => s.running)
  const update = useConverterStore((s) => s.updateVideo)

  const [startText, setStartText] = useState(trim.startSec ? formatDuration(trim.startSec) : '0:00')
  const [endText, setEndText] = useState(trim.endSec == null ? '' : formatDuration(trim.endSec))

  const startBad = startText.trim() !== '' && parseClock(startText) === null
  const endBad = endText.trim() !== '' && parseClock(endText) === null

  function commitStart(text: string) {
    setStartText(text)
    const seconds = text.trim() === '' ? 0 : parseClock(text)
    if (seconds !== null) update({ trim: { ...trim, startSec: seconds } })
  }

  function commitEnd(text: string) {
    setEndText(text)
    if (text.trim() === '') {
      update({ trim: { ...trim, endSec: null } })
      return
    }
    const seconds = parseClock(text)
    if (seconds !== null) update({ trim: { ...trim, endSec: seconds } })
  }

  const field =
    'w-full rounded-lg border px-3 py-2 text-[12px] tabular-nums focus:outline-none focus-visible:outline-2 focus-visible:outline-orange-600 disabled:opacity-50'

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-[0.09em] text-slate-500 dark:text-slate-400">{t('common.trim_start')}</span>
          <input
            value={startText}
            disabled={running}
            onChange={(e) => commitStart(e.target.value)}
            placeholder="0:00"
            // Text, not numeric: an iPhone's number pad has no ":" and the
            // format asked for is mm:ss.
            inputMode="text"
            aria-describedby={hintId}
            aria-invalid={startBad}
            className={`${field} ${startBad ? 'border-red-400 text-red-700 dark:bg-slate-950 dark:text-red-400' : 'border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'}`}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-[0.09em] text-slate-500 dark:text-slate-400">{t('common.trim_end')}</span>
          <input
            value={endText}
            disabled={running}
            onChange={(e) => commitEnd(e.target.value)}
            placeholder={t('common.trim_end_placeholder')}
            inputMode="text"
            aria-describedby={hintId}
            aria-invalid={endBad}
            className={`${field} ${endBad ? 'border-red-400 text-red-700 dark:bg-slate-950 dark:text-red-400' : 'border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'}`}
          />
        </label>
      </div>
      <p id={hintId} className={`text-[10.5px] ${startBad || endBad ? 'text-red-700 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}`}>
        {startBad || endBad
          ? t('common.trim_bad')
          : t('video.trim_help')}
      </p>
    </div>
  )
}
