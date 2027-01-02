# FANDIXD Visual Premium — before Upgrade 63

Adds eight visual enhancements to the existing visual615 controller without changing website layout, the roadmap numbering, Supabase, account/checkout code or XD.AI logic:
- Cyber Rain in the existing single canvas (switch off to restore particles).
- Live Wallpaper with restrained ambient gradients; static on Standard.
- Holographic brand glow, traveling neon card edge, desktop pointer halo (native cursor stays).
- Optional short original UI sound from Web Audio; defaults off and is only played from interactions, not on page load.
- Seasonal themes: Ramadan, Kemerdekaan, Natal, Tahun Baru. Manually selectable, reset restores original brand.
- Cinematic adaptation of the original loading overlay, first eligible desktop home visit per tab, 1.1-second hard deadline and Skip button. No extra intro on checkout or mobile.

The existing Efek visual controller persists preferences in the same local storage key and accepts old settings. Premium animation/sound is disabled on account and transaction pages, Lite, reduced motion, hidden tabs and data-saver/low-memory devices. Standard caps canvas density and does not animate wallpaper, logo or card edges. Touch devices cannot enable the pointer halo; even explicit Ultra caps mobile canvas frame rate and DPR. Local preferences only; no data is sent, no new API or music dependency.

Tests: `node tests/visual-premium.test.cjs` exercises legacy preferences, reset, rain versus particles, seasonal theme selection, opt-in sound, Lite, tab suspension, mobile cap, reduced motion, transaction restrictions, and loader eligibility/skip. HTML regression compares changed pages after reverting asset-version query strings; no markup changes. Live verification is separate. Rollback: revert the Visual Premium commit.
