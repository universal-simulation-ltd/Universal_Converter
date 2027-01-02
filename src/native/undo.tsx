import { useEffect, useRef } from 'react'
import { UndoChip, useUndo } from '@unisim/sdk'
import { useNT } from './strings'

// "Delete offers Undo" (BRANDING.md ▸ "A deletable row swipes: delete one way,
// a second action the other"): a row swiped off the queue can be put back for
// six seconds. The countdown is the SDK phone
// kit's `useUndo`, the bar its `<UndoChip>` (swiped any way, it goes early).
//
// It lives with the phone chrome, not with the list, because the list can go
// with the row: taking the last file off a tab swaps the queue for the drop
// ring, and the Undo has to outlast that.

export interface UndoOffer {
  /** The file's name, for "Removed …". */
  name: string
  /** Put it back. */
  restore: () => void
}

let offerTo: ((offer: UndoOffer) => void) | null = null

/** A row has gone: offer it back (a no-op until the toast is mounted). */
export function offerUndo(offer: UndoOffer): void {
  offerTo?.(offer)
}

/** Mounted once, with the phone chrome. */
export function UndoToast() {
  const t = useNT()
  const undo = useUndo<UndoOffer>((offer) => offer.restore())
  const live = useRef(undo)
  live.current = undo
  useEffect(() => {
    offerTo = (offer) => live.current.deleted(offer)
    return () => {
      offerTo = null
    }
  }, [])
  if (!undo.item) return null
  return (
    <UndoChip
      of={undo.item}
      onUndo={() => void undo.undo()}
      onDismiss={undo.dismiss}
      onHold={undo.hold}
    >
      {t('app.removed_named', { name: undo.item.name })}
    </UndoChip>
  )
}
