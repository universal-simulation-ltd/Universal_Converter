import { SendToApp } from '@unisim/sdk'
import { PHONE } from '../../native/shell'
import type { QueueItem } from '../../lib/types'

/** Finished files passed straight to another Universal app, on this device. */
export default function OpenIn({ items }: { items: QueueItem[] }) {
  if (PHONE) return null
  const results = items.flatMap((i) => (i.result ? [i.result] : []))
  const files = (list: typeof results) => () => list.map((r) => new File([r.blob], r.name, { type: r.blob.type }))
  const pdfs = results.filter((r) => r.blob.type === 'application/pdf')
  const media = results.filter((r) => /^(image\/(jpeg|png|webp|gif)|video\/mp4|audio\/|application\/pdf)/.test(r.blob.type))
  return (
    <>
      {pdfs.length > 0 && <SendToApp to="pdf" from="converter" files={files(pdfs)} />}
      {media.length > 0 && <SendToApp to="compress" from="converter" files={files(media)} />}
    </>
  )
}
