# Locale negotiation and web UI

## Configuration and precedence

Choose a supported set (example: en, zh-Hans, zh-Hant), document the default, use canonical identifiers consistently. The included runtime precedence is valid URL choice (`?lang=`), cookie preference, local storage, first supported browser language, fallback. On the server use a preference cookie followed by weighted Accept-Language. If the application stores an authenticated preference, restore it deliberately and define a single precedence rule; never let a conflicting stale browser preference silently change a saved account choice.

Recognize zh-CN / zh-SG as Simplified and zh-TW / zh-HK / zh-MO as Traditional; explicit Hans/Hant scripts win. Match en regional variants. Unsupported languages fall through to the next preference or default; do not assume machine translation is available. Set the document lang and locale data attribute. Use Intl.NumberFormat, DateTimeFormat and PluralRules for dynamic formatting where applicable.

Persist only a validated language value. The included browser controller writes a host-only SameSite=Lax preference cookie (Secure on HTTPS) and local storage, tolerating storage restrictions. Set a shared parent-domain cookie only if the application explicitly trusts every relevant subdomain; keep auth cookies separate. Do not store identifiers or tokens in language settings. If both cookie and storage are blocked, retain the preference in memory for the current page.

An explicit URL locale may be persisted, but never rewrite authentication callback query parameters or fragments, signed links, or a route that serves actual localized content. The reference controller leaves the URL untouched. If implementing cleanup, preserve all unrelated params and hash with history.replaceState and exempt OAuth and other signed callbacks. URL language flags are not authorization.

## Stable catalog keys

- Use one semantic key per full sentence/label, not a global search-and-replace pass over the UI.
- Store complete locale copy, including labels, alt text, placeholders and accessible names. Maintain placeholder parity across translations.
- Use professionally reviewed Traditional Chinese terms. The correct rendering of some Simplified Chinese characters depends on context. Use verified phrase dictionaries only as a supplement and never alter user content.
- Treat inputs, rich-text edits, identifiers, code snippets, amounts and external content as data. Keep language annotation explicit; avoid translating arbitrary DOM text.
- Use textContent or an allowlisted non-URL attribute. Do not interpolate untrusted variables into raw HTML, CSS, scripts or links. For rich translations use structured components and validated parameters.
- Preserve control focus, event handlers, selection, layout, and forms when switching language. Annotate leaves instead of containers with nested interactive content. Use a MutationObserver limited to annotated dynamic nodes; guard no-op writes and disconnect on teardown.
- Test returning from an alternate locale to the original and repeated switches, dynamic content, saved preference, blocked storage, narrow screens, longer translations and callback preservation.

The included controller is browser-only with injected catalogs. Do not use it in an SSR component before mounting; use server negotiated locale or your framework's built-in hydration mechanism to prevent flashes and mismatch. Browser controller behavior requires real DOM tests in the integrating app.

## Loading the sample

Keep `assets/package.json` beside the JavaScript files when copying them into an ES module project. It marks the runtime and catalogs as CommonJS. In Node.js you can default-import both from a file in the skill directory.

```js
import i18n from './assets/runtime.js'
import catalogs from './assets/catalogs.js'
console.log(i18n.validateCatalogs(catalogs))
```

In a browser, load both files as ordinary scripts before calling `globalThis.MultilingualWeb` and `globalThis.MultilingualCatalogs`. They do not provide native browser ESM exports.
