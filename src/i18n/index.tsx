/* eslint-disable react-refresh/only-export-components -- the translator hooks and helpers belong with I18nRoot; hot reload of this one file is not worth splitting it */
// The app's own translations: the same setup as Universal Painter's src/i18n.
//
// The SDK's language (`useLanguage()`): the suite's GLOBAL language, which it
// resolves from the saved choice, then the device's language, then English,
// unless this app has its own, set in Tune this app ▸ Language. `language` is
// already that effective value, so the navbar, the profile menu and this app
// always agree. Until 2026-12-23 only the knowledge base and the phone app's
// own chrome (`src/native/strings.ts`, `appStrings.ts`) were translated.
//
// English (en-GB) in `en.ts` is the source of truth and defines the shape
// (`Messages`); every other language is one file typed against it (`Draft`),
// so `tsc` fails on a misspelt or stale key. `scripts/i18n.test.mjs` (part of
// `npm test`) fails on a missing key, a dropped placeholder, a long dash, or
// English left hard-coded in a component.
//
// Keys are `<namespace>.<key>`. Placeholders are `{name}`. A plural is two
// keys sharing a stem (`converted_one`, `converted_other`) read through
// `t.plural('actions.converted', count)`, which picks the form with
// Intl.PluralRules and passes `{count}` for you.
import { Fragment, useEffect, useMemo, type ReactNode } from 'react'
import { useLanguage, SUPPORTED_LANGUAGES } from '@unisim/sdk'
import {
  fill,
  getT,
  intlLocale,
  lookup,
  makeBasicTranslator,
  registerLanguages,
  setActiveLanguage,
  type BasicTranslator,
  type Draft,
  type MessageKey,
  type Messages,
  type PluralKey,
  type Vars,
} from './runtime.ts'
import { TRANSLATIONS } from './languages.ts'
import { en } from './en.ts'

export { getT, intlLocale }
export type { BasicTranslator, Draft, MessageKey, Messages, PluralKey, Vars }
export type Language = (typeof SUPPORTED_LANGUAGES)[number]

registerLanguages(TRANSLATIONS)

// DEV ONLY: `?pseudo` in the address shows every translated string in ⟦brackets⟧,
// so any text on screen WITHOUT them is still hard-coded — the quickest check
// that a screen is translatable before any translation exists. `import.meta.env.DEV`
// is a build-time constant, so none of this reaches a production bundle.
const PSEUDO = 'en-x-pseudo' as Language
const pseudo =
  import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('pseudo')
if (pseudo) {
  registerLanguages({
    [PSEUDO]: Object.fromEntries(
      Object.entries(en).map(([ns, keys]) => [ns, Object.fromEntries(Object.entries(keys).map(([k, v]) => [k, `⟦${v}⟧`]))]),
    ) as Messages,
  })
}
const shown = (language: Language): Language => (pseudo ? PSEUDO : language)

export interface Translator extends BasicTranslator {
  /**
   * A sentence with React nodes in it: `t.rich('app.tip_body', { button: <strong…/> })`.
   * Text around the nodes stays one string, so a translator can move the node
   * to wherever the sentence needs it.
   */
  rich(key: MessageKey, nodes: Record<string, ReactNode>, vars?: Vars): ReactNode
  lang: Language
}

export function makeTranslator(lang: Language): Translator {
  const t = makeBasicTranslator(lang) as Translator
  t.rich = (key, nodes, vars) => {
    const parts = fill(lookup(lang, key), vars).split(/(\{\w+\})/)
    return parts.map((part, i) => {
      const m = /^\{(\w+)\}$/.exec(part)
      return <Fragment key={i}>{m && m[1] in nodes ? nodes[m[1]] : part}</Fragment>
    })
  }
  return t
}

/** The translator for a component. Re-renders when the language changes. */
export function useT(): Translator {
  const { language } = useLanguage()
  return useMemo(() => makeTranslator(shown(language)), [language])
}

/**
 * Mount once, just inside <UniversalProvider>. Keeps `getT()` and `<html lang>`
 * on the suite language. Set during render, not in an effect, so the children
 * rendered in this same pass already see it.
 */
export function I18nRoot({ children }: { children: ReactNode }) {
  // `language` is the EFFECTIVE one: this app's override, else the global.
  const { language, setAppLanguage } = useLanguage()
  setActiveLanguage(shown(language))
  if (typeof document !== 'undefined' && document.documentElement.lang !== language) {
    document.documentElement.lang = language
  }
  // The tab title and the meta description follow the language too. index.html
  // holds the English, which is what a crawler without JavaScript reads.
  useEffect(() => {
    const lang = shown(language)
    document.title = lookup(lang, 'app.meta_title')
    document.querySelector('meta[name="description"]')?.setAttribute('content', lookup(lang, 'app.meta_description'))
  }, [language])
  // For store screenshots and layout checks: drive the app in English, switch
  // language just before each capture. Only what a user can already do from
  // Tune this app: it sets this app's override.
  useEffect(() => {
    ;(window as unknown as { __converterSetLanguage?: (l: Language) => void }).__converterSetLanguage = setAppLanguage
  }, [setAppLanguage])
  return <>{children}</>
}
