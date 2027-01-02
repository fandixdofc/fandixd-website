# Upgrade 62 — XD.AI
Adds an original FANDIXD mascot (512px optimized WebP), animated response states and a mobile-targeted accessible chat dialog on home, FAQ, and contact pages. The existing assistant page and Indonesian intent model are preserved, including 20 topics / 330 examples, safe fallback, redaction, and official links. The widget uses native dialog focus management, a close button and Escape, and respects reduced motion. It does not initiate chat automatically.
 
No database or Supabase changes, secret keys, account/checkout changes, external AI APIs or new chat storage. This is an intent-based local assistant, not a generative model and cannot execute transactions, access private orders or diagnose account issues. Human support links remain available. Questions are rendered as text, with a same-site link allowlist and the pre-existing identifier redaction gate; users should never provide secrets. Chats clear on pagehide and via clear button.
 
## Tests
- `node tests/assistant51.test.cjs` — existing model and UI regression (20/20 intent samples, seven unknowns safely declined, five redactions, seven quick topics).
- `node tests/xdai62-unit.test.cjs` — widget interactions, sanitization, privacy, link restrictions, clear and bounded history.
- `node tests/xdai62.test.cjs` — optional browser suite; requires Playwright and Chromium. Tests three viewport widths and full assistant; local environment's Chromium executable was unavailable, so browser results must be checked separately on production.
 
## Rollback
Revert the Upgrade 62 commit, leaving prior upgrades and database untouched. The original assistant and Live Chat remain independent.
