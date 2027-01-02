# Upgrade 64 — FANDIXD Gaming Hub

Extends topup.html, keeps the existing Omnisaku checkout, nickname validation, game selector, filters, pricing, and tracking intact. No new payment gateway, pricing override, or service-role key.

## Storefront
Gaming Hub uses the existing validated synced product catalog (up to ten known games). Search by game name, save device favorites, select the original game/variant in the existing checkout UI, and discover recommendations from device favorites, admin picks, and member favorites. The "Favorit member" signal is shown only for games favored by at least three distinct verified member accounts; no fabricated popularity or sales volume.

Flash sale campaigns use a partner variant ID, approved promo reference price and an explicit schedule (maximum 30 days). The public API only returns active schedules matching a fresh synced catalog price, and the storefront checks the price against its existing catalog too. Countdown is bounded by campaign expiry or catalog freshness (whichever comes first). Price and availability are confirmed by Omnisaku at checkout; configure actual discounts in Omnisaku before scheduling. No live campaign or discount was enabled by default.

## Member
Akun → Gaming Hub: account favorites saved privately in Supabase, linked FANDIXD top-up orders, and optional private invoice reference notes (maximum 100). Device favorites on the public page are separate from account favorites. Omnisaku invoice notes are manually entered and explicitly unverified; the existing partner tracking page remains the authoritative route. Direct partner checkout does not automatically import external invoice/order history because no authenticated ownership/status integration currently exists.

## Admin
Admin Center → Gaming Hub (super admin only): toggle game recommendations, select a real synchronized variant, schedule the matching partner price, edit or disable campaigns. Start/end input is WIB; stale-edit protection uses updated_at. No fake sale or change to actual checkout price.

## Security & tests
Migration 20270102140128_upgrade64_gaming_hub.sql. Private schema, RLS, no direct browser table privileges; public wrapper emits only safe catalog metadata and aggregate favorite signals. Member and admin RPCs use existing verified session/role checks. QA uses transaction-only fixtures and rollback (tests/gaming64.sql), UI logic tests (tests/gaming64.test.cjs).
