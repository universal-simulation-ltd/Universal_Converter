// The messages this app cannot translate at the place they are made.
//
// `@unisim/media` and `@unisim/doc` throw and return plain English, and so do
// `gifdecode.ts` and `gifanim.ts`, which run inside a worker that has no
// language of its own. They are matched here, word for word, as they reach the
// queue or the Other exports card, and handed back in the app's language.
// Anything not in the list (a browser's own error, say) goes through unchanged.
//
// ⚠️ The left-hand text is a COPY of the source's: `npm test` checks each line
// still exists there, so a reworded message in a new package version fails the
// test rather than quietly turning back into English.
import { getT, type MessageKey, type Vars } from '../i18n/runtime.ts'

const FONT_NOTE =
  ' That script isn’t in the fallback font this app embeds, which covers' +
  ' Latin, Cyrillic, Greek and Hebrew but not Chinese, Japanese, Korean or Arabic.'
const CHARS_NOTE = 'Some characters aren’t in the PDF’s built-in fonts and came out as “?”: '

/** As thrown, with `{name}` where the source interpolates. First match wins. */
export const SOURCE_MESSAGES: [MessageKey, string][] = [
  // gifdecode.ts, gifanim.ts, gifanim.worker.ts
  ['msg.gif_header', 'This file does not start with a GIF header'],
  ['msg.gif_empty_canvas', 'This GIF declares an empty canvas'],
  ['msg.gif_no_colours', 'This GIF has a frame with no colour table to read it with'],
  ['msg.gif_no_frames', 'This GIF contains no frames'],
  ['msg.gif_code_size', 'This GIF frame declares an impossible code size'],
  ['msg.gif_code_start', 'This GIF frame starts with a code that is not a colour'],
  ['msg.gif_code_loop', 'This GIF frame has a self-referential code'],
  ['msg.gif_not_animated', 'This GIF has no animation to convert'],
  ['msg.gif_no_canvas', 'This browser wouldn’t give us a canvas to draw on'],
  // @unisim/media
  ['msg.over_4gb', 'This conversion came out over 4 GB, which needs 64-bit chunk offsets — try a smaller size or a lower quality'],
  ['msg.trim_past_end', 'This file is only {length} long, so a trim starting at {start} leaves nothing'],
  ['msg.trim_backwards', 'The trim ends before it starts — check the start and end times'],
  ['msg.mp4_fragmented', 'This is a fragmented MP4, which this converter can’t take apart yet — re-export it as a normal MP4'],
  ['msg.mp4_no_header', 'This file has no MP4 movie header, so its frames can’t be located — it may be corrupt or not really an MP4'],
  ['msg.mp3_rate', 'MP3 can’t use a {rate} Hz sample rate — pick 44.1 or 48 kHz'],
  ['msg.aac_refused', 'This browser wouldn’t encode AAC at {rate} kbps — its encoder refuses some bitrates outright. Try 128 kbps.'],
  ['msg.aac_refused_all', 'This browser wouldn’t encode AAC at any of {rates} kbps — its encoder refuses some bitrates outright.'],
  ['msg.aac_nothing', 'The AAC encoder returned nothing'],
  ['msg.aac_config', 'The AAC encoder gave no codec configuration, so the file couldn’t be described'],
  ['msg.video_no_encoder', 'This browser has no WebCodecs video encoder, so video can’t be converted here — Chrome and Edge do'],
  ['msg.video_no_track', 'There’s no video track in this file — try the audio tab instead'],
  ['msg.codec', 'This video’s codec ({codec}) has no configuration record this converter understands — H.264 is what works today'],
  ['msg.frames_empty', 'This video’s frame table is empty, so there’s nothing to convert'],
  ['msg.trim_no_frames', 'That trim window doesn’t contain any frames — widen it or check the times'],
  ['msg.video_canvas', 'This browser wouldn’t give a 2D canvas for scaling'],
  ['msg.video_nothing', 'The video encoder returned no frames'],
  ['msg.video_config', 'The video encoder gave no codec configuration, so the file couldn’t be described'],
  // @unisim/doc: errors
  ['msg.doc_unreadable', '{format} isn’t a document this can read.'],
  ['msg.doc_csv_only', 'Only a spreadsheet-shaped file can become a CSV.'],
  ['msg.doc_json_only', 'Only a spreadsheet-shaped file can become JSON.'],
  ['msg.doc_archive_wrong', '{name} is not where this archive says it is.'],
  ['msg.doc_compression', 'This file uses a compression method ({method}) browsers can’t undo.'],
  ['msg.doc_too_small', 'That file is too small to be a document.'],
  ['msg.doc_not_word', 'That doesn’t look like a Word or OpenDocument file.'],
  ['msg.doc_archive_empty', 'That archive has nothing in it.'],
  ['msg.doc_damaged', 'The {what} inside this file is damaged and can’t be read.'],
  ['msg.doc_none', 'There are no documents to join.'],
  ['msg.doc_canvas', 'This browser would not give us a canvas to draw on.'],
  ['msg.doc_jpeg', 'This browser could not encode a JPEG.'],
  ['msg.pdf_empty', 'A PDF needs at least one page.'],
  ['msg.html_no_body', 'This HTML file has no body to read.'],
  ['msg.html_no_text', 'No readable text was found in this HTML.'],
  ['msg.odt_missing', 'This isn’t an OpenDocument file inside — {file} is missing.'],
  ['msg.odt_no_body', 'This OpenDocument file has no text body.'],
  ['msg.docx_not', 'This isn’t a Word .docx inside — it may be an old .doc renamed.'],
  ['msg.docx_no_body', 'This Word file has no body to read.'],
  ['msg.json_bad', 'That isn’t valid JSON — {why}.'],
  ['msg.rtf_not', 'This doesn’t look like an RTF file inside.'],
  ['msg.rtf_no_text', 'No readable text was found in this RTF.'],
  ['msg.txt_empty', 'That text file is empty.'],
  ['msg.csv_empty', 'That CSV has no rows in it.'],
  ['msg.doc_is_rtf', 'This is really an RTF file with a .doc name — rename it to .rtf and it will convert.'],
  ['msg.doc_is_docx', 'This is really a .docx with a .doc name — rename it to .docx and it will convert in full.'],
  ['msg.doc_not', 'This doesn’t look like a Word document inside.'],
  ['msg.doc_no_word', 'This compound file has no Word document in it.'],
  ['msg.doc_no_text', 'No readable text was found in this .doc.'],
  ['msg.doc_index', 'This .doc’s index is damaged — the text can’t be located.'],
  ['msg.doc_table_missing', 'This .doc’s piece table is missing.'],
  ['msg.doc_table_empty', 'This .doc’s piece table is empty.'],
  // @unisim/doc: what a finished file could not carry across
  ['msg.note_chars_more', `${CHARS_NOTE}{chars} and {more} more.${FONT_NOTE}`],
  ['msg.note_chars_font', `${CHARS_NOTE}{chars}.${FONT_NOTE}`],
  ['msg.note_chars', `${CHARS_NOTE}{chars}`],
  ['msg.note_html_pictures', 'Pictures were left out — an HTML page links to its images rather than containing them, and only this file was dropped.'],
  ['msg.note_html_style', 'Styling was ignored — colours, fonts and layout come out as this converter’s own.'],
  ['msg.note_rtf_pictures', 'Pictures were left out — RTF stores them in a Windows format browsers can’t draw.'],
  ['msg.note_rtf_tables', 'Tables came through as plain lines — RTF doesn’t describe them as a grid.'],
  ['msg.note_json', 'This JSON isn’t a list of records, so it comes through as formatted text rather than a table. Only an array of flat objects converts to CSV.'],
  ['msg.note_doc', 'This is the old Word format, so only its TEXT could be read — bold, headings, lists, tables, page breaks and pictures are not in the result. Opening it in Word and saving as .docx keeps all of that.'],
  ['msg.note_doc_changes', 'If this document had tracked changes in it, text that was deleted may still appear — the old format stores deletions as ordinary text, and only Word can tell them apart. Check the result before sending it on.'],
  ['msg.note_footnotes', 'Footnotes were left out — this repaginates, so their page anchors no longer apply.'],
  ['msg.note_chart', 'A chart or embedded object was left out — those aren’t pictures, and can’t be drawn here.'],
  ['msg.note_drawing', 'A {format} drawing was left out — browsers can’t open that picture format.'],
  ['msg.note_headers', 'Headers and footers were left out — they repeat per page, and this repaginates.'],
  ['msg.note_comments', 'Comments were left out — the document text is here, the margin notes are not.'],
]

const PATTERNS = SOURCE_MESSAGES.map(([key, source]) => {
  const names: string[] = []
  const pattern = source
    .split(/(\{\w+\})/)
    .map((part) => {
      const slot = /^\{(\w+)\}$/.exec(part)
      if (!slot) return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      names.push(slot[1])
      return '(.+?)'
    })
    .join('')
  return { key, names, regex: new RegExp(`^${pattern}$`, 's') }
})

/** The parts of a Word or OpenDocument file `doc_damaged` can name. */
const PARTS = ['document', 'relationships', 'styles', 'numbering', 'properties', 'content', 'metadata'] as const

function match(message: string): string | null {
  const t = getT()
  for (const { key, names, regex } of PATTERNS) {
    const hit = regex.exec(message)
    if (!hit) continue
    const vars: Vars = Object.fromEntries(names.map((name, i) => [name, hit[i + 1]]))
    if (key === 'msg.doc_damaged') {
      const part = PARTS.find((p) => p === vars.what)
      if (part) vars.what = t(`msg.part_${part}`)
    }
    // The package's own stand-in for a file with no extension.
    if (vars.format === 'That file type') vars.format = t('formats.that_type')
    return t(key, vars)
  }
  return null
}

/** `message` in the app's language, or unchanged when it is not one we know. */
export function explain(message: string): string {
  const whole = match(message)
  if (whole !== null) return whole
  // Joining documents prefixes each note with the file it is about
  // ("report.docx: Comments were left out…"), and a file name can hold ": ".
  for (let at = message.indexOf(': '); at !== -1; at = message.indexOf(': ', at + 2)) {
    const rest = match(message.slice(at + 2))
    if (rest !== null) return message.slice(0, at + 2) + rest
  }
  return message
}
