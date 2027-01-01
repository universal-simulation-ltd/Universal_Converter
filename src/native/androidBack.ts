// Android's back gesture / button, in the phone app.
//
// Capacitor's core does nothing with Back: without the App plugin the system
// closes the app, even from inside a page or a sheet. Each open layer is one
// history entry (the SDK's phone layers), so Back takes one entry; with none
// left the app goes to the background instead of closing.

import { Capacitor } from '@capacitor/core'

export function installAndroidBack(): void {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return
  void import('@capacitor/app').then(({ App }) =>
    App.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) window.history.back()
      else void App.minimizeApp()
    }),
  )
}
