import assert from 'node:assert/strict'
import test from 'node:test'
import { extractEmbedPathLocale, messages, resolveLocale } from '../packages/widget-runtime/src/locale'
import { mergeDisplay, validateDisplay } from '../shared/display'

test('automatic language resolves supported shell translations and distinguishes Traditional Chinese', () => {
  assert.equal(resolveLocale(undefined, ['zh-CN', 'en-US']), 'zh')
  assert.equal(resolveLocale('auto', ['zh-TW', 'en']), 'zh-TW')
  assert.equal(resolveLocale('auto', ['fr-FR', 'zh-TW', 'en']), 'fr')
  assert.equal(resolveLocale('auto', ['en-GB', 'zh-CN']), 'en')
  assert.equal(resolveLocale('auto', ['ko-KR', 'de-DE']), 'ko')
  assert.equal(resolveLocale('auto', ['th-TH', 'vi-VN']), 'vi')
  assert.equal(resolveLocale('auto', ['th-TH']), 'en')
  assert.equal(resolveLocale('auto', []), 'en')
})

test('explicit locale resolves all 12 official shell languages and falls back to English for unknown tags', () => {
  assert.equal(resolveLocale('en-US', ['zh']), 'en')
  assert.equal(resolveLocale('ZH-cn', ['en']), 'zh')
  assert.equal(resolveLocale('zh-TW', ['en']), 'zh-TW')
  assert.equal(resolveLocale('zh-Hant-HK', ['en']), 'zh-TW')
  assert.equal(resolveLocale('ja-JP', ['en']), 'ja')
  assert.equal(resolveLocale('pt-BR', ['en']), 'pt')
  assert.equal(resolveLocale('vi', ['en']), 'vi')
  assert.equal(resolveLocale('th', ['zh']), 'en')
  assert.equal(resolveLocale('custom-future', ['zh']), 'en')
  for (const code of Object.keys(messages) as Array<keyof typeof messages>) {
    assert.ok(messages[code].feedback)
    assert.ok(messages[code].close)
  }
})

test('extractEmbedPathLocale parses localized widget routes without hardcoding locales', () => {
  assert.equal(extractEmbedPathLocale('/widget/embed'), undefined)
  assert.equal(extractEmbedPathLocale('/zh/widget/embed'), 'zh')
  assert.equal(extractEmbedPathLocale('/zh-TW/widget/embed'), 'zh-TW')
  assert.equal(extractEmbedPathLocale('/th/widget/embed'), 'th')
})

test('language updates preserve unrelated options and forward unknown future locale tags', () => {
  const original = { locale: 'zh', theme: 'dark' as const }
  assert.equal(mergeDisplay(original, { locale: undefined }).locale, 'zh')
  assert.equal(mergeDisplay(original, { locale: 'auto' }).theme, 'dark')
  for (const locale of ['auto', 'en', 'zh', 'zh-CN', 'zh-TW', 'ja', 'th', 'custom_future', 'xx-YY']) {
    assert.doesNotThrow(() => validateDisplay({ locale }))
  }
  for (const locale of ['', '   ', 'a'.repeat(101), null, 3]) {
    assert.throws(() => validateDisplay({ locale } as never), TypeError)
  }
})
