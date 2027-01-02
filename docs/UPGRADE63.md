# Upgrade 63 — FANDIXD Rewards & Membership

Extends the existing Upgrade 45 points and reward system and Upgrade 46 referral attribution.
No second balance or new login is introduced.

## Member
- Akun → FANDIXD Rewards & Membership: available points, lifetime earned points, held/redeemed points, five-level progression, service and referral breakdown, published member vouchers, existing reward redemption history.
- 1 point per Rp1,000 per qualifying paid/completed non-topup service order; refunds reverse qualification. Points are not money.
- Bronze 0, Silver 100, Gold 500, Platinum 1,500, Diamond 5,000 by default. Membership is based on total earned points, not spendable balance.
- Bonus referral is disabled (0 points) by owner choice. Once enabled, the rate is snapshotted at new referral attribution, not retroactively; qualifying service order uses the same eligibility rules as Upgrade 46. A refund removes the bonus if no qualifying order remains. Existing commission rules are unchanged.
- Vouchers are opt-in; existing private codes are never automatically published. A listing does not reserve a voucher or alter checkout limits.

## Admin
Admin Center → Rewards & Membership (super admin only), configure Platinum/Diamond thresholds and prospective referral bonus, publish/hide eligible voucher codes, and continue existing reward creation/activation, request approval and member lists. Use the existing Voucher menu to create or update vouchers, then explicitly publish them. Changes to membership thresholds may change current tiers. Existing point and voucher rules otherwise remain intact.

## Security and QA
Migration: 20270102135100_upgrade63_rewards_membership.sql. Private schemas and RLS; no direct read/write privileges to the new tables for browser roles. Existing session validation, admin guard, revision check, idempotent reward requests, and voucher publication opt-in. Transactional tests in tests/rewards63.sql (run as migration owner with synthetic fixtures and rollback) and Node tests/rewards63.test.cjs.
