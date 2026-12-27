# Multilingual Web

A single message catalog supplies website copy, accessible labels, and transactional email. The JavaScript runtime works in browsers and Node.js and supports English, Simplified Chinese, and Traditional Chinese. Each application supplies its own reviewed translations.

[Runtime](multilingual-web/assets/runtime.js) · [Sample catalogs](multilingual-web/assets/catalogs.js) · [Locale and UI guide](multilingual-web/references/locales.md) · [Email guide](multilingual-web/references/email.md) · [Checklist](multilingual-web/references/verification.md)

## Render an email from request headers

Use Node.js 20 or newer. No third-party dependencies are required. Start by running the tests from the repository root.

```sh
git clone https://github.com/matin-lauds/Lingua-Web.git multilingual-web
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

In another application, run `npm install github:matin-lauds/Lingua-Web`, load the module with `require('multilingual-web')` and supply your own catalogs.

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
| `emailMessage(t, event, locale, vars)` | Reads `.subject`, `.preheader` and `.body` for the same event and returns `locale`, `subject`, `text` and `html`. The HTML contains the hidden preheader. Subject line breaks are removed. |

Use each recipient’s saved language for asynchronous mail. Review all three templates together so deadlines, required actions and consent scope stay equivalent. Plain text retains literal values. The HTML renderer escapes the preheader and body. The host supplies a trusted URL builder, delivery queue and mail provider. Keep sensitive variables out of logs and avoid inserting translations through `innerHTML`.

## Install the Agent Skill

From the target project's root, copy the inner directory containing [SKILL.md](multilingual-web/SKILL.md), its assets and references. For user-wide use, place the same directory in `~/.agents/skills/`. Other compatible assistants can import that directory directly.

```bash
git clone https://github.com/matin-lauds/Lingua-Web.git multilingual-web
mkdir -p .agents/skills
cp -R multilingual-web/multilingual-web .agents/skills/
```

<details>
<summary>Windows PowerShell</summary>

```powershell
git clone https://github.com/matin-lauds/Lingua-Web.git multilingual-web
New-Item -ItemType Directory -Force .agents/skills | Out-Null
Copy-Item -Recurse multilingual-web/multilingual-web .agents/skills/
```

</details>

Try this request in Codex.

> $multilingual-web Share a three-language catalog across settings and notification emails. Preserve existing form behavior and check keys and placeholders.

## Verification scope

[Six unit tests](multilingual-web/assets/runtime.test.js) cover aliases, weights, precedence, key and variable consistency, fallback and email escaping. Also test repeated switches, preferences after reload, dynamic controls, narrow layouts, blocked storage and rendering in a test inbox.

## License

[MIT](LICENSE).
