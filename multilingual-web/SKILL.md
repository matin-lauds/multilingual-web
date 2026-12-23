---
name: multilingual-web
description: Add or review multilingual websites and transactional email, including browser and server locale negotiation, saved language preferences, Simplified and Traditional Chinese, English, keyed translations, safe interpolation, accessibility and locale coverage tests.
---

# Multilingual Web

Use this skill to add a locale system to the target application's own site and email services. Keep its branding, user data, language policy, current design system, routes and authentication intact. All examples are synthetic and portable.

## Workflow

1. Inspect the existing UI, locale support, framework, authentication redirects, rendering strategy and email templates. Reuse established i18n facilities if suitable; don't introduce a second competing translator.
2. Choose supported BCP 47 languages and a documented fallback. Reference implementation defaults to English and includes Simplified Chinese (`zh-Hans`) and Traditional Chinese (`zh-Hant`). Normalize aliases, honor an explicit user choice before browser preferences, update `html.lang` and persist only the language.
3. Read [locale and browser reference](references/locales.md) for URL overrides, storage/cookie behavior, language switching and safe UI bindings. Adapt [assets/runtime.js](assets/runtime.js) to the target rather than translating arbitrary DOM text.
4. Use stable message keys and independently reviewed catalogs. Translate complete sentences and accessibility labels. Keep user-entered data, codes, identifiers and URLs uninterpreted. Do not transform document HTML into another language or insert translation results through innerHTML. Prefer actual Traditional Chinese copy; a phrase-aware dictionary can supplement a reviewed catalog but is not a reliable general translator.
5. If localizing transactional email, use [email reference](references/email.md): negotiate request language consistently; persist a recipient's verified destination preference; build subject, preheader and body from the same locale; escape variables, validate any links, and define explicit fallbacks. Do not let storage errors block necessary security notifications.
6. Run [verification checklist](references/verification.md) and the included dependency-free runtime tests. Test actual pages, dynamic controls, authentication redirects and email delivery in an isolated environment before shipping. This skill supplies a reusable implementation pattern, not a production translation service.

## Outputs

Provide the configured locales and precedence, catalog coverage status, safe UI/email integration, tests and unresolved translations. Do not claim automated translation or full localization without evidence.
