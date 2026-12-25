// Turning a video without re-encoding it again: an MP4 says which way up to show
// its picture in a small table of numbers (the track header's display matrix),
// and every player follows it. So a turn rewrites those numbers and nothing
// else.
import { readMp4, rotationFromMatrix, rotationMatrix, type Rotation } from '@unisim/media'
import { getT } from '../i18n/runtime.ts'

export type { Rotation }

/** Where `type` boxes start and end inside `from`..`to`. */
function boxes(view: DataView, from: number, to: number, type: string): { body: number; end: number }[] {
  const out: { body: number; end: number }[] = []
  let at = from
  while (at + 8 <= to) {
    let size = view.getUint32(at)
    let head = 8
    if (size === 1) {
      size = view.getUint32(at + 8) * 2 ** 32 + view.getUint32(at + 12)
      head = 16
    } else if (size === 0) size = to - at
    if (size < head || at + size > to) break
    const name = String.fromCharCode(...[4, 5, 6, 7].map((i) => view.getUint8(at + i)))
    if (name === type) out.push({ body: at + head, end: at + size })
    at += size
  }
  return out
}

/** A copy of `bytes` whose picture is shown a further `turn` degrees clockwise. */
export function turnMp4(bytes: Uint8Array, turn: Rotation): Uint8Array {
  const out = bytes.slice()
  if (turn === 0) return out
  const view = new DataView(out.buffer, out.byteOffset, out.byteLength)
  let turned = 0
  for (const moov of boxes(view, 0, out.length, 'moov')) {
    for (const trak of boxes(view, moov.body, moov.end, 'trak')) {
      const video = boxes(view, trak.body, trak.end, 'mdia').some((mdia) =>
        boxes(view, mdia.body, mdia.end, 'hdlr').some(
          (hdlr) => String.fromCharCode(...out.subarray(hdlr.body + 8, hdlr.body + 12)) === 'vide',
        ),
      )
      const tkhd = boxes(view, trak.body, trak.end, 'tkhd')[0]
      if (!video || !tkhd) continue
      // The matrix is the 36 bytes before the width and height that end the box.
      const at = tkhd.end - 44
      const now = rotationFromMatrix(view.getInt32(at), view.getInt32(at + 4))
      rotationMatrix(((now + turn) % 360) as Rotation).forEach((value, i) => view.setUint32(at + i * 4, value >>> 0))
      turned++
    }
  }
  // Read it back before trusting it.
  if (!turned || !readMp4(out).some((t) => t.kind === 'video')) throw new Error(getT()('msg.failed'))
  return out
}
