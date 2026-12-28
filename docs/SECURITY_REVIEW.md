# Security and quality review

Reviewed with the workstation's `security-review`, `seo`, `better-accessibility`, `better-layout`, `better-typography`,
`better-colors`, `better-ui` and `better-writing` checklists. Each row says what was checked and how.

| Area | Finding | Status |
|---|---|---|
| Web content security policy | none | added to the built page (`default-src 'self'`, no inline scripts, no outside hosts, forms disabled); `e2e/quality.spec.ts` fails on any violation while playing |
| Data the game stores | only on the device; nothing is sent anywhere | checked: no network calls beyond the game's own files |
| Files the player loads (backup import) | hostile content | strict parser, size limit, every part validated as stored data; spreadsheet export defuses formula cells; tests on both platforms |
| Android permissions | `VIBRATE` and `INTERNET` | `INTERNET` only for the update check (one HTTPS request to the project's GitHub release, once a day, switchable in Settings); no storage, no phone state. The download link must start with the project's release URL, and Android refuses an APK that is not signed with the same key |
| Android backup | `allowBackup` is on | accepted: it restores the game after a reinstall and holds no secrets |
| GitHub Actions | secrets and untrusted input | selected refs only build unsigned artifacts; default-branch `workflow_run` jobs require the current `main` SHA, same-repository origin, and the immutable artifact digest before signing or publishing |
| Release signing | debug key used before 1.4.0 | project key must be restricted to the reviewed, main-only `android-signing` environment; repository and organization signing secrets are forbidden, and the temporary key is removed immediately after signing |
| Dependencies | `npm audit` | clean at high level and above (runs in CI); dependency review on every PR |
| SEO | no canonical link, sharing tags, structured data, robots or sitemap; empty page for crawlers | added; the page has a real heading and text before the app starts |
| Accessibility | automated audit | axe (WCAG 2 A/AA) over all 12 looks and the statistics, new-game, settings dialogs: no serious or critical violations; one contrast failure found and fixed |
| Layout | physical margins, colour-only warning | logical properties; the last seconds of Blitz carry a symbol too |
| Not verified | the apps were not run on a device; screen readers were not used by hand | |
