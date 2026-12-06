# Phase 3 security patch note

This patch updates only `netlify/functions/api.mjs`.

It tightens the first-admin bootstrap path: before any admin exists, the configured `INITIAL_ADMIN_EMAIL` account can only grant the admin claim to itself, and only with `isAdmin: true`. Once an admin exists, existing admin authorization applies.

Apply this file over the Phase 2 file at the same path. Do not use this as a substitute for testing the full backend. The rest of Phase 2 remains unchanged.
