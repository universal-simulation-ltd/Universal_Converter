import type { AboutAppConfig } from '@unisim/sdk'
import type { BasicTranslator, MessageKey } from '../i18n/runtime'
// Generated — `npm run credits` after any dependency change. Never edit it by
// hand: it is read off the installed tree, so a hand-kept list drifts from the
// lockfile the first time anyone upgrades anything, and a credits list naming a
// package we removed is worse than no list at all.
import credits from '../generated/credits.json'

export const REPO_URL = 'https://github.com/universal-simulation-ltd/Universal_Converter'

// "About this app": drawn by the SDK at the foot of "Tune this app" on the
// website (SDK 0.161.0; it was the last row of Actions ▸ Advanced until
// 2026-09-27), and as a page of its own on the phone (`src/native/screens.tsx`).
export const ABOUT: AboutAppConfig = {
  repo:    REPO_URL,
  proof:   'https://github.com/universal-simulation-ltd/Universal_Converter/blob/main/PRIVACY.md',
  licence: 'AGPL-3.0',
  subject: 'Your files',
  plural:  true,
  version: __APP_VERSION__,
  credits,
  noticesHref: 'https://github.com/universal-simulation-ltd/Universal_Converter/blob/main/THIRD-PARTY-NOTICES.md',
}

/** What each credited package does, by package name (credits.json holds the English). */
const CREDIT_KEYS: Record<string, MessageKey> = {
  '@capacitor/*': 'about.credit_capacitor',
  'heic-to':      'about.credit_heic_to',
  'react':        'about.credit_react',
  'react-dom':    'about.credit_react_dom',
  'zustand':      'about.credit_zustand',
}

/** `ABOUT` with its sentences in the app's language. The SDK translates the rest. */
export function aboutIn(t: BasicTranslator): AboutAppConfig {
  return {
    ...ABOUT,
    description: t('about.what_it_does'),
    credits: {
      ...credits,
      ships: credits.ships.map((p) => (CREDIT_KEYS[p.name] ? { ...p, description: t(CREDIT_KEYS[p.name]) } : p)),
    },
  }
}
