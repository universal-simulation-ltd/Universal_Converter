import { useEffect, useId, useState } from 'react'
import { useT } from '../../i18n'
import { AUDIO_FORMATS, audioFormatMeta, audioFormatSupported } from '../../lib/formats'
import { formatDuration, parseClock } from '../../lib/humanise'
import { aacSupported } from '@unisim/media'
import { MP3_BITRATES } from '../../lib/mp3'
import { useConverterStore } from '../../stores/converterStore'
import StudioActions from './StudioActions'
import StudioShell from './StudioShell'
import { Collapsible, Divider, Field, FormatChip, Panel, Segmented, Select, Toggle, choiceLabel, choices, type Choice } from './PanelParts'
import { DEFAULT_AUDIO_SETTINGS, type AudioFormat, type ChannelMode, type SampleRate } from '../../lib/types'

const SAMPLE_RATES: Choice<SampleRate>[] = [
  { value: 'source', label: (t) => t('audio.rate_keep') },
  { value: 48000, label: '48 kHz' },
  { value: 44100, label: (t) => `${t.dec(44.1, 1)} kHz` },
  { value: 22050, label: (t) => `${t.dec(22.05, 2)} kHz` },
]

const CHANNELS: Choice<ChannelMode>[] = [
  { value: 'source', label: (t) => t('audio.ch_keep') },
  { value: 'stereo', label: (t) => t('audio.ch_stereo') },
  { value: 'mono', label: (t) => t('audio.ch_mono') },
]

export default function AudioStudio() {
  const settings = useConverterStore((s) => s.audio)
  const target = audioFormatMeta(settings.format)

  return (
    <StudioShell
      kind="audio"
      targetExt={target.ext}
      panel={
        <div className="flex flex-col gap-4">
          <AudioPanel />
        </div>
      }
    />
  )
}

function AudioPanel() {
  const t = useT()
  const settings = useConverterStore((s) => s.audio)
  const running = useConverterStore((s) => s.running)
  const update = useConverterStore((s) => s.updateAudio)

  // Opus rides on WebCodecs, which not every browser implements, so support is
  // probed rather than assumed — the same treatment AVIF gets on the images tab.
  const [supported, setSupported] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(AUDIO_FORMATS.map((f) => [f.id, f.engine !== 'ffmpeg' && f.id !== 'opus'])),
  )

  useEffect(() => {
    let live = true
    void Promise.all(
      AUDIO_FORMATS.map(async (f) => [f.id, await audioFormatSupported(f.id)] as const),
    ).then((pairs) => {
      if (live) setSupported(Object.fromEntries(pairs) as Record<AudioFormat, boolean>)
    })
    return () => {
      live = false
    }
  }, [])

  // Chrome's AAC encoder refuses some bitrates outright while still reporting
  // them as supported, so each one offered here is trial-encoded and struck
  // through if it fails. Only M4A needs this.
  const [badBitrates, setBadBitrates] = useState<number[]>([])
  useEffect(() => {
    if (settings.format !== 'm4a') {
      setBadBitrates([])
      return
    }
    let live = true
    void Promise.all(
      MP3_BITRATES.map(async (b) => [b, await aacSupported(b, 2)] as const),
    ).then((pairs) => {
      if (live) setBadBitrates(pairs.filter(([, ok]) => !ok).map(([b]) => b))
    })
    return () => {
      live = false
    }
  }, [settings.format])

  const target = audioFormatMeta(settings.format)
  const engineReady = supported[settings.format] === true

  // Anything the user has moved away from its default, spelled out for the
  // collapsed header. The section used to start OPEN when this was non-empty;
  // it is shut on arrival now (owner ask, 2026-08-31), which makes this line the
  // only thing standing between a setting carried over from an earlier
  // conversion and it applying invisibly. It is not decoration.
  const changed: string[] = []
  if (target.lossy && settings.bitrateKbps !== DEFAULT_AUDIO_SETTINGS.bitrateKbps)
    changed.push(`${settings.bitrateKbps} kbps`)
  if (settings.sampleRate !== 'source')
    changed.push(choiceLabel(t, SAMPLE_RATES, settings.sampleRate))
  if (settings.channels !== 'source')
    changed.push(choiceLabel(t, CHANNELS, settings.channels))
  if (settings.normalise) changed.push(t('audio.normalised'))
  if (settings.trim.enabled) changed.push(t('common.trimmed'))
  if (!settings.keepTags) changed.push(t('audio.no_tags'))

  return (
    <>
      <Panel>
        <Field label={t('common.convert_to')}>
          <div className="flex flex-wrap gap-1.5">
            {AUDIO_FORMATS.map((f) => (
              <FormatChip
                key={f.id}
                label={f.label}
                selected={settings.format === f.id}
                ready={supported[f.id] === true}
                disabled={running}
                title={
                  supported[f.id]
                    ? undefined
                    : f.engine === 'ffmpeg'
                      ? t('audio.ffmpeg_tip', { format: f.label })
                      : t('audio.cannot_tip', { format: f.label })
                }
                onSelect={() => update({ format: f.id })}
              />
            ))}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{t(target.blurb)}</p>
          {!engineReady && (
            <p className="rounded-lg bg-amber-50 px-2.5 py-2 text-[11.5px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              {target.engine === 'ffmpeg'
                ? t('audio.ffmpeg', { format: target.label })
                : t('audio.cannot', { format: target.label })}
            </p>
          )}
        </Field>

        <Divider />

        <Collapsible
          label={t('common.fine_tune')}
          summary={changed.length ? changed.join(' · ') : t('common.default_settings')}
        >
          {target.lossy && (
            <Field label={t('audio.bitrate')}>
              <Segmented
                options={MP3_BITRATES.map((b) => ({ value: b, label: `${b}` }))}
                value={settings.bitrateKbps}
                disabled={running || !engineReady}
                onChange={(bitrateKbps) => update({ bitrateKbps })}
                unavailable={badBitrates}
                unavailableTitle={t('audio.bitrate_refused_tip')}
              />
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                {badBitrates.includes(settings.bitrateKbps)
                  ? t('audio.bitrate_refused')
                  : t('audio.bitrate_hint')}
              </p>
            </Field>
          )}

          <Field label={t('audio.sample_rate')}>
            <Select
              options={choices(t, SAMPLE_RATES)}
              value={settings.sampleRate}
              disabled={running}
              onChange={(sampleRate) => update({ sampleRate })}
            />
          </Field>

          <Field label={t('audio.channels')}>
            <Segmented
              options={choices(t, CHANNELS)}
              value={settings.channels}
              disabled={running}
              onChange={(channels) => update({ channels })}
            />
          </Field>

          <Divider />

          <Toggle
            label={t('audio.normalise')}
            hint={t('audio.normalise_hint')}
            on={settings.normalise}
            disabled={running}
            onChange={(normalise) => update({ normalise })}
          />

          <Toggle
            label={t('common.trim')}
            hint={t('common.trim_hint')}
            on={settings.trim.enabled}
            disabled={running}
            onChange={(enabled) => update({ trim: { ...settings.trim, enabled } })}
          />

          {settings.trim.enabled && <TrimFields />}

          <Toggle
            label={t('audio.tags')}
            hint={
              settings.format === 'mp3' || settings.format === 'opus'
                ? t('audio.tags_hint')
                : t('audio.tags_hint_no', { format: audioFormatMeta(settings.format).label })
            }
            on={settings.keepTags}
            disabled={running}
            onChange={(keepTags) => update({ keepTags })}
          />
        </Collapsible>
      </Panel>

      <StudioActions kind="audio" canConvert={engineReady} />
    </>
  )
}

// Start/end as free text so "1:30" is as valid as "90". The parse is deliberately
// strict: an unparseable field says so and holds the last good value, rather than
// silently trimming from zero.
function TrimFields() {
  const t = useT()
  const hintId = useId()
  const trim = useConverterStore((s) => s.audio.trim)
  const running = useConverterStore((s) => s.running)
  const update = useConverterStore((s) => s.updateAudio)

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
          : t('audio.trim_help')}
      </p>
    </div>
  )
}
