---
name: multilingual-web
description: Implement or review web and transactional email localization. Use for language switching, browser and server locale negotiation, Simplified and Traditional Chinese, translation catalogs, safe interpolation and coverage tests.
license: Noncommercial use only. See LICENSE for terms and commercial permissions.
---

# Multilingual Web

Scope changes to the requested surfaces. Keep existing branding, routes and authentication intact. Paths below are relative to this file. The optional JavaScript examples use English and both Chinese scripts. Adapt them to the project's languages.

## Workflow

1. Inspect the existing UI, locale support, framework, authentication redirects, rendering strategy and email templates. Reuse established i18n facilities if suitable; don't introduce a second competing translator.
2. Choose supported BCP 47 languages and a documented fallback. Reference implementation defaults to English and includes Simplified Chinese (`zh-Hans`) and Traditional Chinese (`zh-Hant`). Normalize aliases, honor an explicit user choice before browser preferences, update `html.lang` and persist only the language.
3. Read [locale and browser reference](references/locales.md) for URL overrides, storage/cookie behavior, language switching and safe UI bindings. Adapt [assets/runtime.js](assets/runtime.js) to the target rather than translating arbitrary DOM text.
4. Use stable message keys and independently reviewed [catalogs](assets/catalogs.js). Translate complete sentences and accessibility labels. Preserve user-entered data, codes, identifiers and URLs. Use text bindings instead of innerHTML. Review Traditional Chinese phrasing in context.
5. If localizing transactional email, use [email reference](references/email.md): negotiate request language consistently; persist a recipient's verified destination preference; build subject, preheader and body from the same locale; escape variables, validate any links, and define explicit fallbacks. Do not let storage errors block necessary security notifications.
6. Follow the [verification checklist](references/verification.md) for the affected surfaces. When using the sample runtime, run `node --test assets/runtime.test.js` from the skill folder with Node.js 20+. Check actual pages, dynamic controls, authentication redirects and email rendering where applicable.

## When designing a language picker

Open the [interactive profile preview](assets/preview.html) and switch languages with the radio buttons. The sample pairs a white navigation rail with a narrow settings panel, thin row dividers and a segmented language control. Use the host's typography when defined. The sample uses Times New Roman, the bundled [Tinos fallback](assets/fonts/tinos.css) and local CJK serif fonts, with 15px labels and 13px hints. On narrow screens, move the control below the label. Preserve keyboard focus and check that the selected language, document language and sample email agree.

## Outputs

Provide the configured locales and precedence, catalog coverage status, safe UI/email integration, tests and unresolved translations. Do not claim automated translation or full localization without evidence.

For UI work, compare the rendered result with the [visual reference](references/preview.png). Keep the [font files and notices](assets/fonts/) together if reusing the sample styles.
