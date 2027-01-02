# FANDIXD Sound Effects 2.0 (extension of Visual Premium)
Ten short original UI sound effects rendered locally with Web Audio (no music, audio download, microphone, external API or recording): startup, click, desktop hover, open, XD.AI activation, XD.AI answer, theme, close, success, warning. Toggle Sound Effects, Mute/Unmute, 0–100% volume, and Tes suara (activation preview only; not a transaction confirmation). Settings are browser-local, migrate the previous sound flag, and default disabled, 35% volume, unmuted.
 
Browser gesture required: startup plays on first eligible trusted interaction on homepage per tab; touch and keyboard supported; hover is limited to fine-pointer desktop and disabled in transaction view. No playback in hidden tabs. Audio is explicitly optional independently of Lite/Standard/Ultra so a user can choose sound feedback even with animations off. Mute/zero volume stops current sounds. External navigation may cut a short effect, depending on browser.
 
Success sound is emitted only by server-confirmed paid responses or a new validated payment-changed notification on member feed (not initial snapshot, pending status, pagination, repeated feed, admin scope or clicking Pay). External Omnisaku checkout has no local confirmation hook; no success sound is fabricated. Errors use explicit existing validation/failure handlers. No database or business logic changes.
 
## Tests
- `node tests/sfx62.test.cjs`: ten distinct presets, trusted gesture, mobile touch, desktop hover, mute, volume, settings, hidden tab.
- `node tests/transaction-sound.test.cjs`: new paid/failed notification, no repeated, historical, snapshot, unpaid or unrelated success.
- `node tests/visual-premium.test.cjs`, `node tests/assistant51.test.cjs`, `node tests/xdai62-unit.test.cjs` regression.
Audio node tests are mocked; real physical speaker playback varies by browser/device. Live UI verification separate. Roll back by reverting this commit.
