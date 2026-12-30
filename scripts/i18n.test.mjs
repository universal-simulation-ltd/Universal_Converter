// Checks on the words the app shows, in all eight languages:
//
//   node scripts/i18n.test.mjs          (part of `npm test`)
//
//  1. every language has every key English has, no extras, no blanks, and the
//     same {placeholders};
//  2. no long dash in anything a person reads;
//  3. the English messages matched in lib/packageMessages.ts still exist, word
//     for word, in the package or file that makes them;
//  4. the knowledge base names each control as the app labels it;
//  5. no English is left hard-coded in a component, or thrown untranslated;
//  6. CSS upper-cases translated words only: in Turkish it turns gif into GİF.

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import ts from 'typescript'

import { en } from '../src/i18n/en.ts'
import { de } from '../src/i18n/de.ts'
import { es } from '../src/i18n/es.ts'
import { fr } from '../src/i18n/fr.ts'
import { it } from '../src/i18n/it.ts'
import { ptBR } from '../src/i18n/pt-BR.ts'
import { ptPT } from '../src/i18n/pt-PT.ts'
import { tr } from '../src/i18n/tr.ts'
import { getT, makeBasicTranslator, registerLanguages, setActiveLanguage } from '../src/i18n/runtime.ts'
import { SOURCE_MESSAGES, explain } from '../src/lib/packageMessages.ts'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
// A Windows checkout has CRLF line ends; the checks below expect LF.
const read = (path) => readFileSync(join(ROOT, path), 'utf8').replaceAll('\r\n', '\n')
const LANGS = { de, es, fr, it, 'pt-BR': ptBR, 'pt-PT': ptPT, tr }

const problems = []
const check = (title, run) => {
  const before = problems.length
  run()
  const found = problems.slice(before)
  console.log(found.length === 0 ? `✓ ${title}` : `✗ ${title}\n    ${found.join('\n    ')}`)
}

const flat = (dict) =>
  Object.fromEntries(Object.entries(dict).flatMap(([ns, keys]) => Object.entries(keys).map(([k, v]) => [`${ns}.${k}`, v])))
const slots = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(', ')
/** Compare two flat dictionaries, reporting under `where`. */
function compare(where, source, dict) {
  for (const [key, text] of Object.entries(source)) {
    const got = dict[key]
    if (got === undefined) problems.push(`${where}: ${key} is missing`)
    else if (!got.trim()) problems.push(`${where}: ${key} is blank`)
    else if (slots(got) !== slots(text)) problems.push(`${where}: ${key} has {${slots(got)}}, English has {${slots(text)}}`)
  }
  for (const key of Object.keys(dict)) if (!(key in source)) problems.push(`${where}: ${key} is not in English`)
}

const EN = flat(en)

check(`every language has all ${Object.keys(EN).length} keys, with matching placeholders`, () => {
  for (const [lang, dict] of Object.entries(LANGS)) compare(lang, EN, flat(dict))
  for (const key of Object.keys(EN)) {
    if (key.endsWith('_one') && !(key.replace(/_one$/, '_other') in EN)) problems.push(`en: ${key} has no _other`)
  }
})

// ── the phone chrome's two small tables, read from source (they import the SDK) ──
function objectLiteral(path, name) {
  const file = ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true)
  let found
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && node.name.getText() === name) found = node.initializer
    ts.forEachChild(node, visit)
  }
  visit(file)
  const value = (node) =>
    ts.isObjectLiteralExpression(node)
      ? Object.fromEntries(node.properties.map((p) => [p.name.text, value(p.initializer)]))
      : node.text
  return value(found)
}
const PHONE_TABLES = {
  'native/strings.ts': objectLiteral('src/native/strings.ts', 'CHROME'),
  'native/appStrings.ts': objectLiteral('src/native/appStrings.ts', 'APP_STRINGS'),
}
check('the phone shell’s own strings are complete', () => {
  for (const [where, table] of Object.entries(PHONE_TABLES)) {
    for (const lang of Object.keys(LANGS)) compare(`${where} ${lang}`, table.en, table[lang] ?? {})
  }
})

check('no long dash in anything a person reads', () => {
  const scan = (where, text) => {
    text.split('\n').forEach((line, i) => {
      if (/[—–]/.test(line)) problems.push(`${where}:${i + 1}: ${line.trim().slice(0, 90)}`)
    })
  }
  for (const [lang, dict] of Object.entries({ en, ...LANGS })) scan(lang, Object.values(flat(dict)).join('\n'))
  for (const [where, table] of Object.entries(PHONE_TABLES)) {
    for (const lang of Object.keys(table)) scan(`${where} ${lang}`, Object.values(table[lang]).join('\n'))
  }
  for (const lang of ['en', ...Object.keys(LANGS)]) scan(`knowledge/${lang}.ts`, read(`src/knowledge/${lang}.ts`))
  for (const lang of ['en', ...Object.keys(LANGS)]) {
    scan(`ios ${lang}`, read(`ios/App/App/${lang}.lproj/InfoPlist.strings`))
  }
  scan('index.html', read('index.html').replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, '')))
})

check('index.html’s title and description are the English dictionary’s', () => {
  const html = read('index.html').replaceAll('&amp;', '&')
  if (!html.includes(`<title>${en.app.meta_title}</title>`)) problems.push('title differs from app.meta_title')
  if (!html.includes(en.app.meta_description)) problems.push('description differs from app.meta_description')
})

check('every credit note in About has its own words in the dictionary', () => {
  const about = Object.values(en.about)
  for (const { name, description } of JSON.parse(read('src/generated/credits.json')).ships) {
    if (description && !about.includes(description)) problems.push(`${name}: “${description}” is not in en.about`)
    if (description && !read('src/lib/aboutApp.ts').includes(`'${name}'`)) problems.push(`${name} is not in CREDIT_KEYS`)
  }
})

// ── the matched messages ─────────────────────────────────────────────────────
const files = (dir, test) =>
  readdirSync(join(ROOT, dir), { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => test(f)).map((f) => `${dir}/${f}`)
/** Source text reduced to its words: escapes undone, joined literals joined, `${…}` made a slot. */
const words = (text) =>
  text
    .replace(/\\u([0-9a-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\(['"`])/g, '$1')
    .replace(/['"`]\s*\+\s*['"`]/g, '')
    .replace(/\$\{[^}]*\}/g, '{}')
check(`the ${SOURCE_MESSAGES.length} messages matched from the packages still exist there`, () => {
  const js = (f) => f.endsWith('.js')
  const all = words(
    [
      ...files('node_modules/@unisim/media/dist', js),
      ...files('node_modules/@unisim/doc/dist', js),
      ...files('src/lib', (f) => /^gif.*\.ts$/.test(f)),
    ].map(read).join('\n'),
  )
  for (const [key, message] of SOURCE_MESSAGES) {
    if (!(key in EN)) problems.push(`${key} is not a key`)
    // Each stretch between the slots must be there: the slots themselves are
    // written many ways (`${x}`, `' + x + '`).
    for (const part of message.split(/\{\w+\}|(?<=\.) /)) {
      if (part.trim().length > 2 && !all.includes(part)) problems.push(`${key}: “${part}” is no longer in the source`)
    }
  }
})

check('the knowledge base names the controls as the app labels them', () => {
  for (const [lang, dict] of Object.entries(LANGS)) {
    const text = read(`src/knowledge/${lang}.ts`)
    const labels = [
      `## ${dict.extras.title}\n`,
      `**${dict.tabs.all}**`, `## ${dict.tabs.audio}\n`, `## ${dict.tabs.image}\n`, `## ${dict.tabs.document}\n`,
      `**${dict.extras.pics_b}.**`, `**${dict.extras.sound_b}.**`, `**${dict.extras.docs_b}**`, `**${dict.drop.folder}**`,
    ]
    for (const label of labels) if (!text.includes(label)) problems.push(`${lang}: “${label.trim()}” is not in the articles`)
    for (const old of [en.extras.pics_b, en.extras.sound_b, en.extras.docs_b, en.drop.folder, '**All**']) {
      if (text.includes(old)) problems.push(`${lang}: still says “${old}”`)
    }
  }
})

// ── hard-coded English ───────────────────────────────────────────────────────
// Props a person reads or hears.
const SPOKEN = new Set([
  'aria-label', 'aria-description', 'aria-roledescription', 'aria-valuetext', 'title', 'placeholder', 'alt',
  'label', 'hint', 'summary', 'text', 'description', 'heading', 'help', 'tip', 'note', 'noun', 'subject', 'message',
])
// Names, which are the same in every language, and the words the SDK takes in
// English because it looks them up in its own catalogue.
const ALLOWED = new Set([
  'UNISIM.co.uk', 'GitHub', 'Universal PDF', 'Universal Converter', 'Converter', 'et al.',
  'Your files', 'Your images', 'Your videos', 'Your audio files', 'Your documents',
  'James Markey MBE', '&hearts;',
])
// Format names and units, alone or in a list: “MP4, M4V, MOV”, “A5 (148 × 210 mm)”.
const FORMATS = /\b(PDF|ZIP|DOCX|DOC|ODT|RTF|TXT|MD|HTML|CSV|JSON|Markdown|Word|PNG|JPEG|HEIC|WebP|GIF|BMP|AVIF|SVG|WAV|AIFF|MP3|M4A|AAC|FLAC|OGG|Opus|WebM|MP4|M4V|MOV|A[345]|px|mm|kHz|kbps)\b/g
// `text: 'text-red-700 dark:…'` in a table of row styles.
const CLASSES = /^(text|bg|border)-[\w-]+( |$)/
const wordy = (s) => /\p{L}{2,}/u.test(s.replace(FORMATS, '')) && !ALLOWED.has(s.trim()) && !CLASSES.test(s)

/** The strings an expression can come out as: 'a', c ? 'a' : 'b', c && 'a', `a ${b}`. */
function literals(node) {
  if (!node) return []
  if (ts.isStringLiteralLike(node)) return [node]
  if (ts.isTemplateExpression(node)) return [node.head, ...node.templateSpans.map((s) => s.literal)]
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) return literals(node.expression)
  if (ts.isConditionalExpression(node)) return [...literals(node.whenTrue), ...literals(node.whenFalse)]
  if (ts.isBinaryExpression(node)) return [...literals(node.left), ...literals(node.right)].filter(
    () => !/===|!==|==|!=|<|>/.test(node.operatorToken.getText()),
  )
  return []
}
function hardCoded(name, source) {
  const file = ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true, name.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const found = []
  const flag = (node, text) => {
    if (wordy(text)) {
      found.push(`${name}:${file.getLineAndCharacterOfPosition(node.getStart()).line + 1}: “${text.trim().replace(/\s+/g, ' ')}”`)
    }
  }
  const visit = (node) => {
    if (ts.isJsxText(node)) flag(node, node.text)
    if (ts.isJsxExpression(node) && !ts.isJsxAttribute(node.parent)) for (const l of literals(node.expression)) flag(l, l.text)
    if (ts.isJsxAttribute(node) && SPOKEN.has(node.name.getText())) {
      const value = node.initializer && ts.isJsxExpression(node.initializer) ? node.initializer.expression : node.initializer
      // A bare lower-case word is a key ("label={'audio'}"), not a label.
      for (const l of literals(value)) if (!/^[a-z][\w.-]*$/.test(l.text)) flag(l, l.text)
    }
    if (ts.isPropertyAssignment(node) && SPOKEN.has(node.name.getText().replace(/['"]/g, ''))) {
      for (const l of literals(node.initializer)) if (!/^[a-z][\w.-]*$/.test(l.text)) flag(l, l.text)
    }
    if (ts.isNewExpression(node) && /Error$/.test(node.expression.getText())) for (const l of literals(node.arguments?.[0])) flag(l, l.text)
    ts.forEachChild(node, visit)
  }
  visit(file)
  return found
}

// Never reaches a person: a mistake in the code calling the GIF, WAV or OGG
// writer, or swallowed by the caller, which shows its own translated message.
const INTERNAL = [
  /^src\/lib\/(gif|wav|aiff|ogg)\.ts:/,
  /^src\/lib\/flac\.ts:\d+: “the FLAC encoder failed to load”$/,
  /^src\/lib\/image\.ts:\d+: “decode failed”$/,
  /^src\/lib\/estimate\.ts:\d+: “no canvas”$/, // no estimate is shown, that is all
  /^src\/lib\/formats\.ts:\d+: “Unknown (audio|image|video) format:”$/,
]
const MATCHED = new Set(SOURCE_MESSAGES.map(([, m]) => m))
check('no English is left hard-coded in a component, or thrown untranslated', () => {
  // The finder has to be able to find something, or a pass means nothing.
  const probe = hardCoded('probe.tsx', `
    const a = <p title="Drop it" className="big wide">Hello {n > 1 ? 'some files' : null}</p>
    const b = { label: 'Pick one', value: 'pick-one' }
    throw new Error(\`Could not read \${x}\`)`)
  assert.equal(probe.length, 5, `the finder is broken: ${probe.join(' | ')}`)

  const sources = files('src', (f) => /\.tsx?$/.test(f) && !/^(i18n|knowledge)\//.test(f) && !/native\/(strings|appStrings)\.ts$/.test(f))
  for (const path of sources) {
    for (const hit of hardCoded(path, read(path))) {
      const text = /“(.*)”$/s.exec(hit)?.[1]
      if (!INTERNAL.some((r) => r.test(hit)) && !MATCHED.has(text)) problems.push(hit)
    }
  }
})

/** Elements with the `uppercase` class whose own text is neither t(…) nor a label handed in. */
function upperCased(name, source) {
  const file = ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const found = []
  const visit = (node) => {
    if (ts.isJsxElement(node) && /className=(\{`|")[^"`]*\buppercase\b/.test(node.openingElement.getText())) {
      for (const child of node.children) {
        const text = ts.isJsxExpression(child) ? child.expression?.getText() : undefined
        if (text && !/^(t|tr)\(|^(label|children)$/.test(text)) {
          found.push(`${name}:${file.getLineAndCharacterOfPosition(child.getStart()).line + 1}: {${text}}`)
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  return found
}
check('CSS upper-cases only translated words, never a format name', () => {
  const probe = upperCased('probe.tsx', '<><b className="uppercase">→ {ext}</b><b className="uppercase">{t(\'a.b\')}</b></>')
  assert.equal(probe.length, 1, `the finder is broken: ${probe.join(' | ')}`)
  for (const path of files('src', (f) => f.endsWith('.tsx'))) problems.push(...upperCased(path, read(path)))
})

// ── and the lookup itself ────────────────────────────────────────────────────
check('plurals, numbers, percentages and matched messages follow the language', () => {
  registerLanguages(LANGS)
  const at = (lang) => makeBasicTranslator(lang)
  const same = (got, want) => {
    if (got.replace(/[\u00a0\u202f]/g, ' ') !== want) problems.push(`got “${got}”, wanted “${want}”`)
  }
  same(at('en-gb').plural('actions.convert', 1), 'Convert and save 1 file')
  same(at('en-gb').plural('actions.convert', 1204), 'Convert 1,204 files')
  same(at('de').plural('actions.convert', 1204), '1.204 Dateien umwandeln')
  same(at('fr').plural('all.image', 0), '0 image')
  same(at('es').plural('all.image', 1_000_000), '1.000.000 imágenes')
  same(at('de').dec(14.25, 1), '14,3')
  same(at('fr').pct(42), '42 %')
  same(at('tr').pct(42), '%42')
  same(at('pt-BR')('queue.save'), 'Salvar')
  same(at('pt-PT')('queue.save'), 'Guardar')
  same(at('xx')('queue.save'), 'Save')
  setActiveLanguage('de')
  same(getT()('queue.save'), 'Speichern')
  for (const [key, message] of SOURCE_MESSAGES) {
    const filled = message.replace(/\{(\w+)\}/g, (_, name) => `<${name}>`)
    const got = explain(filled)
    if (got === filled) problems.push(`${key} was not matched`)
  }
  same(explain('a: b.docx: That CSV has no rows in it.'), 'a: b.docx: Dieses CSV enthält keine Zeilen.')
  same(explain('something a browser said'), 'something a browser said')
  setActiveLanguage('en-gb')
})

if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s) with the translations`)
  process.exit(1)
}
console.log('\nall translation checks passed')
