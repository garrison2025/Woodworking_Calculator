# V6 production audit: 2026-12-06

Source: GitHub Actions run 47627120450, artifact 15977309470, merge c9253440.
Five genuine Lighthouse runs on woodlayout.com (lab data, not field CWV).

- Performance 95–100; accessibility 96–100; SEO 100; CLS zero on every run.
- Every measured Best Practices score (74–75) was reduced by the same
  weighted audits: third-party-cookies, errors-in-console, inspector-issues.
  The original Adsterra Social Bar script on bauval.org returned HTTP 403
  in all five runner sessions. A third-party cookie and a Cookie inspector
  issue were recorded. This establishes request rejection in this test
  environment, NOT proof of rejection for all real visitors or invalid
  publisher credentials. The owner-supplied original script and placement
  remain unchanged. Ask Adsterra to diagnose placement/domain status and
  geographic or automated-traffic restrictions; do not attempt to circumvent
  these restrictions or simulate impressions/clicks.
- Mobile deck board and stair stringer had five classes of text contrast
  findings: pane-state 4.39, mode note 4.43, live indicator 3.99, fraction
  preview 3.97, action status 3.88. Patch those colors and regression-test
  computed foreground/background in both appearances. Recheck the actual
  production Lighthouse report after deployment before claiming an increase.
- Monthly Lighthouse output now records weighted audit IDs, contrast
  findings, and the observed advertising script HTTP status separately.
  No extra live requests beyond the existing five Lighthouse page audits.

Physical printer scale, material test cuts, physical phones, actual
publisher impressions/revenue and new independent ranking/link evidence
remain externally unverified.
