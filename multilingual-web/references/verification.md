# Verification checklist

1. Run `npm test` with Node.js 20 or newer. The six cases cover locale normalization, preference/header ordering, storage preference resolution, catalog key/placeholder parity, missing-key fallback and interpolation, and same-locale email HTML escaping.
2. In a test browser, ensure explicit choice wins over saved values and browser preferences, lang updates, reload retains choice, live browser changes respect pinned choices, dynamic elements translate once, and URL/query/hash state (especially authentication callback and signed links) remains intact.
3. Check switches among English, Simplified and Traditional twice in both directions; verify no lost controls, focus, markup, IDs, user-entered values or event handlers. Test translated titles, placeholders, alt/ARIA text, mobile wrapping and long strings.
4. Test catalogs for parity, independently review Traditional and English context, report missing keys using key/locale only, not private interpolation values. Confirm fallback copy is not advertised as translated.
5. Test account-scoped recipient preference changes and asynchronous mail; verify HTML and subject safety, actual links/mime encoding, dates, and all security action requirements. Do not send messages to real users without separate authorization.
6. Run the application's existing integration tests. The included Node tests use synthetic data and do not certify browser DOM behavior or mail-provider delivery.
