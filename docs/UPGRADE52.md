# Upgrade 52 — CRM & Customer Management
2027-01-02 WIB. Existing FANDIXD Admin Center (admin30.html), GitHub Pages and Supabase project retained.

## Scope
New CRM Pelanggan tab for verified registered non-admin accounts, using existing account IDs. Customer list, name/email search, pagination, counts, linked order history, read-only Live Chat history, internal append-only notes, manual VIP and follow-up date. Automatic segments: Baru = zero paid non-cancelled linked orders; Aktif = one; Loyal = two or more; VIP overrides via admin. Refunds and cancellations excluded; paid amount is sum of currently paid non-cancelled linked orders, not accounting revenue. Follow-up due on/before WIB today; no outbound message. Legacy Pelanggan (guest/order contacts) remains unchanged; no automatic identity merge. Unlinked guest and Omnisaku transactions are not attached to registered account profiles. No AI conversation logging added.

## Security
Migration 20270102040428_fandixd_crm52_private_customer_management creates private schema, metadata, notes, private view, and 3 checked RPCs. Direct table/view grants revoked; RLS enabled, default deny (advisor informational note about no policies is intentional). Existing confirmed admin check reused; each RPC validates auth/role. No customer-facing CRM API, no new key, no changes to existing tables or payments. Text rendered literally, no storage in browser, reset on logout/navigation. Revision check prevents duplicate note on stale save. On uncertainty, reload detail before resaving.

## Tests
`node tests/crm52.test.cjs` tests DOM fixture. `tests/crm52.sql` executed in production transaction with rollback and synthetic users/order/chat, under authenticated member and confirmed admin roles. After rollback, zero test users/notes/metadata; original 1 registered profile, 2 orders, 1 thread and 2 messages retained. Upgrade 46–51 fixture regression passed. Production browser signed-out accessibility checked separately; authenticated real admin login still required for end-to-end UI check.

## Rollback
Revert Upgrade 52 merge and redeploy Pages. Retain CRM data; if disabling API is needed, revoke EXECUTE on the three public and three private CRM functions from authenticated. Do not delete CRM records. Pre-upgrade main: e9b5d5a6f08dcd52dbf6f838135ea8456eb5c488.
