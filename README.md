# Multilingual Web

Use this Agent Skill to keep a website and its transactional emails in the same language. The included JavaScript runtime handles English, Simplified Chinese and Traditional Chinese in browsers and Node.js. Bring your own reviewed translations.

[Skill instructions](multilingual-web/SKILL.md) · [Visual reference](#visual-reference) · [Noncommercial license](#license)

## Install the skill

From the target project, use the [Skills CLI](https://github.com/vercel-labs/skills) with Node.js 22.20 or newer. Choose your agent when prompted.

```sh
npx skills add matin-lauds/multilingual-web --skill multilingual-web
```

For a specific agent, append `-a codex` or `-a claude-code`. To install manually, copy the whole [`multilingual-web/`](multilingual-web/) folder. Check for `.agents/skills/multilingual-web/SKILL.md` in Codex or `.claude/skills/multilingual-web/SKILL.md` in Claude Code. Other [compatible agents](https://github.com/vercel-labs/skills/blob/main/docs/agents.md) may use a different directory.

The optional Node.js package below is separate from the skill installation. If your assistant can read local files but has no skill installer, ask it to read [SKILL.md](multilingual-web/SKILL.md) and follow the linked references for your task.

## Try it

In Codex, try the following prompt. In Claude Code, start it with `/multilingual-web` instead.

> $multilingual-web Localize our settings form and its confirmation email. Keep existing input values, honor saved language choices and show what happens when the email subject is missing.

Check the locale priority, catalog validation results and rendered email. The subject, preheader and body should use one language.

## Visual reference

![Profile language control and a sample account email in the selected language](multilingual-web/references/preview.png)

Open [`multilingual-web/assets/preview.html`](multilingual-web/assets/preview.html) from a local checkout. Choose another language. The profile, accessible labels and local email example change together. The preview sends no mail.

### Typography

The preview uses 15px body, 23px page title and 13px language options. The font stack is `"Times New Roman", "Skill Tinos", "Noto Serif SC", "Source Han Serif SC", "Songti SC", serif`.

The [local stylesheet](multilingual-web/assets/fonts/tinos.css) maps the bundled Latin Tinos Regular to 400 and Bold to 600–700. Keep the `fonts/` directory intact. Other families use the fonts available on the device.

## Reference implementation

[Runtime](multilingual-web/assets/runtime.js) · [Sample catalogs](multilingual-web/assets/catalogs.js) · [Locale and UI guide](multilingual-web/references/locales.md) · [Email guide](multilingual-web/references/email.md) · [Checklist](multilingual-web/references/verification.md)

## Render an email from request headers

Use Node.js 20 or newer. No third-party dependencies are required. Start by running the tests from the repository root.

```sh
git clone https://github.com/matin-lauds/multilingual-web.git
cd multilingual-web
npm test
```

Save this example as `demo.cjs` in the repository root and run `node demo.cjs`. French has the highest weight but is unsupported, so the next match is Traditional Chinese. The final line checks that the ampersand in the name was escaped in the HTML email.

```js
const i18n = require('./multilingual-web/assets/runtime.js')
const catalogs = require('./multilingual-web/assets/catalogs.js')
const issues = i18n.validateCatalogs(catalogs)
if (issues.length) throw new Error(issues.join('\n'))

const locale = i18n.requestLocale({
  'Accept-Language': 'fr;q=1,zh-TW;q=0.9,en;q=0.7'
})
const t = i18n.translator(catalogs)
const mail = i18n.emailMessage(t, 'notice', locale, { name: 'A & B' })
console.log(locale, t('nav.settings', locale))
console.log(mail.subject)
console.log(mail.html.includes('A &amp; B'))
```

The first line prints `zh-Hant` and the localized label for **Settings**. The second line gives the subject **Account settings updated** in Traditional Chinese. The final line prints `true` when the name is escaped correctly.

In another application, run `npm install github:matin-lauds/multilingual-web`, load the module with `require('multilingual-web')` and supply your own catalogs.

When copying the runtime into a Node.js ES module project, keep [assets/package.json](multilingual-web/assets/package.json) with the JavaScript files. See [Node.js and browser imports](multilingual-web/references/locales.md#loading-the-sample).

## Locale selection

| Context | Precedence |
| --- | --- |
| Browser `browserController` | Checks a valid `?lang=` choice first, then the cookie, local storage, browser languages, and the fallback, in that order. |
| Server `requestLocale` | Checks the `ui_locale` cookie, then the weighted `Accept-Language` header, then the fallback. Accepts a `Headers` instance or a plain header object. |
| Application `resolveLocale` | First valid match among `explicit`, `cookie`, `stored`, `languages` and `fallback`. The host retrieves account preferences and defines their priority. |

`normalizeLocale` maps regional English tags such as `en-US` to `en`, maps `zh`, `zh-CN` and `zh-SG` to `zh-Hans`, and maps `zh-TW`, `zh-HK` and `zh-MO` to `zh-Hant`. Explicit script tags take precedence. Unsupported values return `null`. Header parsing ignores wildcards, zero weights and malformed weights while retaining source order for ties. The default fallback is English.

## Switch language in the browser

Place this HTML in the checkout root and serve it over local HTTP. Each click cycles through the languages, updating `lang` and `data-locale` on `<html>`. With `?lang=zh-TW`, the page should greet Lin in Traditional Chinese.

```html
<button id="language" type="button" data-i18n="nav.language">Language</button>
<p data-i18n="profile.greeting"></p>
<script src="./multilingual-web/assets/runtime.js"></script>
<script src="./multilingual-web/assets/catalogs.js"></script>
<script>
  const ui = MultilingualWeb.browserController({
    catalogs: MultilingualCatalogs,
    variables: () => ({ name: 'Lin' })
  })
  document.getElementById('language').addEventListener('click', () => {
    const languages = MultilingualWeb.LOCALES
    ui.setLocale(languages[(languages.indexOf(ui.locale) + 1) % languages.length])
  })
</script>
```

- A valid URL choice and a call to `ui.setLocale(tag)` attempt to save a cookie and local storage entry, both named `ui_locale` by default. Pass `false` as the second argument for a temporary switch. The current page can switch even when storage is blocked.
- Put `data-i18n` on text-only leaves. For an icon button, annotate its text separately. Supported `data-i18n-` suffixes are `title`, `placeholder`, `aria-label`, `aria-description`, `aria-valuetext` and `alt`. Use `data-i18n-skip` to exclude a subtree. Preserve user input and signed callback URLs.
- The controller observes added nodes and changes to translation attributes by default. It emits `localechange` on a switch. Call `ui.refresh()` when variables change and `ui.disconnect()` on teardown. In a framework, let its rendering layer own the text.

## Maintain catalogs and email templates

| API | Contract |
| --- | --- |
| `validateCatalogs(catalogs)` | Checks for missing, extra and blank entries and mismatched placeholder names against the English catalog by default. Expect `[]` in a build check. |
| `translator(catalogs, fallback, onMissing)` | Returns a full-message lookup function. A missing translation invokes the callback and tries the fallback. Unknown keys and missing variables such as `{{name}}` throw. |
| `emailMessage(t, event, locale, vars)` | Reads `.subject`, `.preheader` and `.body` for the same event and returns `locale`, `subject`, `text` and `html`. With the bundled translator, a missing part switches the whole email to the fallback language. The HTML contains the hidden preheader. Subject line breaks are removed. |

Use each recipient’s saved language for asynchronous mail. Review all three templates together so deadlines, required actions and consent scope stay equivalent. Plain text retains literal values. The HTML renderer escapes the preheader and body. The host supplies a trusted URL builder, delivery queue and mail provider. Keep sensitive variables out of logs and avoid inserting translations through `innerHTML`.

## Verification scope

[Unit tests](multilingual-web/assets/runtime.test.js) cover aliases, weights, precedence, key and variable consistency, fallback and email escaping. Also test repeated switches, preferences after reload, dynamic controls, narrow layouts, blocked storage and rendering in a test inbox.

## GitHub Packages

For projects that use npm, [configure GitHub Packages authentication](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry#authenticating-to-github-packages) with `read:packages`. Add this scope to your project’s `.npmrc` and keep credentials in your user configuration.

~~~ini
@matin-lauds:registry=https://npm.pkg.github.com
~~~

~~~sh
npm install @matin-lauds/multilingual-web
~~~

Use `@matin-lauds/multilingual-web` as the module name when importing this version. To install the skill manually, copy `node_modules/@matin-lauds/multilingual-web/multilingual-web/` into your agent’s skills directory. You can also [download a release ZIP](https://github.com/matin-lauds/multilingual-web/releases) without registry credentials.

## License

[Noncommercial License 1.0](LICENSE) · Copyright © 2026 Amireux ([@matin-lauds](https://github.com/matin-lauds)).

You may install, use, adapt and share this version for noncommercial purposes under the license. **Commercial use requires prior written permission.** Contact [@matin-lauds](https://github.com/matin-lauds) with the intended use, distribution and duration. Earlier versions retain their original terms.

The bundled [Tinos](https://fontsource.org/fonts/tinos) files from `@fontsource/tinos` 6.0.2 retain their separate [SIL Open Font License 1.1](multilingual-web/assets/fonts/OFL.txt).
