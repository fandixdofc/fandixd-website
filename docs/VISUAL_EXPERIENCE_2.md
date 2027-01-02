# FANDIXD Visual Experience 2.0

Additive layer on Upgrade 64; existing commerce, auth, Supabase, branding, FX preferences, checkout URLs and deployment configuration are retained. No database migration or external asset dependency.

## Effects
20 independently persistent options in the existing effects panel: hero 3D hologram, animated XD.AI portrait, 3D cards, CSS Cyber City, holographic navigation, authenticated achievement celebration, neon ripple, magnetic buttons, success particles, cyber glitch, aurora, page transitions (native when supported), payment-information hologram, animated Gaming Hub cards, inline dismissible capsule, starfield/parallax, neon scrollbar, local day/night adaptive RGB, premium loading scan, optional ambient sound.

## Performance and accessibility
Original Auto/Standard (Balanced)/Ultra/Lite preference remains. Mobile/coarse pointer capped at Balanced; reduced motion, Save-Data, low device memory and explicit Lite disable the new effects. No additional canvas or external requests; a bounded animation frame for pointer movement, bounded transient effects, paused hidden tabs. Account and transaction pages suppress heavy backgrounds, 3D tilt, ambient and parallax. Ambient defaults off, uses shared Web Audio master volume/mute, requires an explicit trusted gesture to unlock and stops in background. Existing intro deadline and skip remain unchanged.

## Integrity
Achievement notices only follow the existing authenticated payment status polling, successful reward request RPC, or subsequent changes in authenticated membership summary; not initial load. No payment, QR payload, rewards or permission rules are altered. The QRIS treatment frames existing payment information, not the third-party generated QR code. CSS 3D and layered artwork are not a 3D model; mascot uses existing approved illustration. The banner animation decorates existing catalog cards.

## Local automated tests
Run `node tests/visual2.test.cjs` and `node tests/visual2-audio.test.cjs`. They cover individual settings, persistence/reset, protected screens, device and preference caps, hidden tabs, genuine membership state transitions, independent notification/particles, ambient trusted unlock, single loop, mute/volume and interruption. Also run existing visual-premium, sfx62, transaction-sound, rewards, gaming and assistant regression tests.
