# Upgrade 51 — AI Customer Service (2027-01-02 WIB)

## Scope and architecture
- Existing GitHub Pages site, FANDIXD theme, domain, payment configuration, Admin Center and Supabase project are retained. New page: `asisten.html`. Existing contact page, FAQ and authenticated customer dashboard gain additive entry links.
- The assistant works without login. It uses a local, supervised Indonesian intent-retrieval model (330 authored training utterances across 20 topics, TF-IDF cosine similarity plus learned term/intent associations, exact known-utterance matching and conservative abstention). It is NOT a generative LLM. Answers are curated from the site's existing public policy and help pages and upgrades 41–50. The assistant is not connected to any third-party AI service, API billing or external model key.
- The model does not read or modify personal data, orders, payments, prices, account sessions or Supabase. Price and status questions navigate to existing official sources; it does not invent values. Known sensitive input patterns are redacted from the transient display. The page uses textContent, a fixed same-site link set, no question transmission or persistent chat storage, and a restrictive CSP. Chat is cleared on pagehide and by the clear button; the visible transcript is bounded.
- Human handoff is a user-controlled link to Upgrade 50 Live Chat; no question is automatically forwarded. A verified account is still required to use actual private support. The assistant does not promise a human is online.
- Database migration: none. Nine existing Edge Functions remain as-is. No new permissions or secrets, and no fake production data.

## Tests
Run `node tests/assistant51.test.cjs` from the repository root. This checks 20 topic examples, 7 out-of-domain/invalid requests, 5 sensitive inputs, 7 quick topics, DOM fixture for question/answer rendering, reset, bounds, input safety, and no client-side network/persistence calls. Existing Upgrade 46–50 fixture tests were also run against the retained modules and updated account layout.

## Maintenance
Update the curated answers and authored training examples in `assistant51-model.js` when policies, feature availability or links change. Retest before publishing. Add generative AI only after a separately authorized model/provider, protected server-side credential, quota/budget and privacy design; never add secret keys to the frontend.

## Rollback
Revert the Upgrade 51 PR/merge in GitHub and let Pages redeploy. No SQL rollback is required; previous customer chats and data remain intact. Main before Upgrade 51: `13b8c5ec458629c7786bee4d032c932699dfd816`.
