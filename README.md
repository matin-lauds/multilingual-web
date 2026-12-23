# Multilingual Web

[English](README.md) | [简体中文](README.zh-CN.md)

A reusable Agent Skill and dependency-free JavaScript reference runtime for multilingual websites and transactional email in English, Simplified Chinese and Traditional Chinese. It is independent of any particular application and operates only on the integrating application's own catalogs, configuration and data.

## Features

- Canonical locale identifiers, regional aliases and browser / weighted HTTP language negotiation.
- Explicit choice → cookie → local storage → browser language → fallback, with safe storage handling.
- Text-only, opt-in UI localization, accessible attributes and updates for dynamic annotated controls.
- Keyed, complete-sentence translation catalogs and placeholder / key parity checks.
- Same-locale email subject, preheader, plain text and escaped HTML, with guidance for saved recipient language.
- Six executable synthetic tests and implementation checklists.

This is not an AI translator, hosted translation API or universal text converter. Supply your own reviewed catalogs and actual integration tests.

## Install the Agent Skill

Run from the target repository root:

```bash
git clone https://github.com/auraliushale-rgb/multilingual-web.git
mkdir -p .agents/skills
cp -R multilingual-web/multilingual-web .agents/skills/
```

Windows PowerShell:

```powershell
git clone https://github.com/auraliushale-rgb/multilingual-web.git
New-Item -ItemType Directory -Force .agents/skills | Out-Null
Copy-Item -Recurse multilingual-web/multilingual-web .agents/skills/
```

Alternatively, copy only the inner directory containing SKILL.md into your user-wide Agent Skills directory. Invoke `$multilingual-web` in Codex or import the same directory into another Agent Skills-compatible coding assistant.

Example: "Use multilingual-web to add English, Simplified Chinese and Traditional Chinese to this app, preserving its existing UI and account flows."

## Use the runtime

Requires Node.js 20+ for the tests and package use; browser usage requires a modern DOM.

```bash
npm install github:auraliushale-rgb/multilingual-web
```

```js
const i18n = require('multilingual-web');
const locale = i18n.requestLocale({
  'accept-language': 'zh-TW;q=0.9,en;q=0.8'
});
console.log(locale); // zh-Hant
```

Use your own locale catalog mapping supported language to message keys. Example keys are in `multilingual-web/assets/catalogs.js`. In the browser, load that catalog and `runtime.js` (or bundle them) and supply the catalogs to the controller:

```html
<button data-i18n="nav.settings">Settings</button>
<script src="runtime.js"></script>
<script src="catalogs.js"></script>
<script>
const ui = MultilingualWeb.browserController({ catalogs: MultilingualCatalogs });
ui.setLocale('zh-Hant'); // persist the explicit choice
</script>
```

Use data-i18n only on text-only leaves; nested icons or controls should have separately annotated text. Other supported annotations are data-i18n-title, data-i18n-placeholder, data-i18n-aria-label, data-i18n-aria-description, data-i18n-aria-valuetext and data-i18n-alt. Add data-i18n-skip to exclude a subtree. The controller writes text/allowlisted attributes, not HTML. For frameworks, adapt these methods to the existing renderer rather than creating a competing translation layer.

To render transactional email, use one locale for an event's subject, preheader and body:

```js
const t = i18n.translator(yourCatalogs);
const mail = i18n.emailMessage(t, 'notice', 'en', { name: 'Example' });
// mail: locale, subject, text, html
```

Use the recipient's saved preference for asynchronous notifications. The library renders messages but never sends mail. Implement actual links with a trusted URL builder and your own mail queue.

## Project structure

- `multilingual-web/SKILL.md`: Agent Skill entrypoint.
- `multilingual-web/agents/openai.yaml`: Skill interface metadata.
- `multilingual-web/assets/runtime.js`: portable helpers for locale negotiation, catalog validation, interpolation, email rendering and browser UI.
- `multilingual-web/assets/catalogs.js`: synthetic sample catalog.
- `multilingual-web/assets/runtime.test.js`: Node test suite.
- `multilingual-web/references/`: detailed UI, email and verification guidance.

Run `npm test` from the repository root. The six tests cover language aliases, quality weights, preference ordering, catalog parity, interpolation/fallback and email safety. Browser behavior and real mail delivery must be tested by the integrating application.

## Security and limitations

The target application supplies trusted catalogs, its own state and authorization policy. Language preference is not authentication. Do not alter signed callback parameters, localize user content or log sensitive variables. Never inject translations via innerHTML. For legal and transactional text, review translations with appropriate expertise and preserve the same facts and consent scope in every locale.

MIT license. See [LICENSE](LICENSE).
