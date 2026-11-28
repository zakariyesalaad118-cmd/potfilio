# Security Specification: MY DIGITAL HUB

## 1. Data Invariants
1. **Admin Authority**: Only verified administrators (`request.auth.token.email == 'zakariyesalaad118@gmail.com' && request.auth.token.email_verified == true` or `exists(/databases/$(database)/documents/admins/$(request.auth.uid))`) may read or mutate private operational collections (`clients`, `websites`, `website_monitoring_logs`, `messages` reads/updates/deletes, `portfolio_visits` reads, `project_views` reads, `settings` writes).
2. **Published-Only Public Projects**: Unauthenticated visitors may `get` or `list` `/projects/{projectId}` only when `resource.data.published == true`. Draft/unpublished projects are strictly private to admins.
3. **PII Isolation**: Client contact records (`/clients/{clientId}`) and submitted contact messages (`/messages/{messageId}`) are never readable by unauthenticated or non-admin users.
4. **Public Write Integrity**: Public writes are permitted exclusively for `/messages` (contact form), `/portfolio_visits`, and `/project_views`, with strict schema key allowlists (`hasAll` + `hasOnly`), type/size limits, initial state enforcement (`status == 'unread'`, `isDemo == false`), and server-timestamp enforcement (`request.time`).
5. **Path Hardening & Size Bounds**: Every document ID path variable is validated via `isValidId()`, and every string/list field has explicit upper size bounds.

## 2. The Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unpublished Project Exfiltration**: Unauthenticated `get` or `list` on `/projects/{id}` where `published == false`.
2. **Unauthenticated Project Mutation**: Unauthenticated `create`/`update`/`delete` on `/projects/{id}`.
3. **Shadow Field Injection on Contact Message**: `create` on `/messages/{id}` containing extra field `isAdmin: true`.
4. **Fake Timestamp on Contact Message**: `create` on `/messages/{id}` with client-forged `createdAt` not equal to `request.time`.
5. **Pre-Marked Read Status on Contact Message**: `create` on `/messages/{id}` with `status: "read"` instead of `"unread"`.
6. **Public Contact Message Scraping**: Unauthenticated `list` or `get` on `/messages/{id}`.
7. **Public Client PII Access**: Unauthenticated `get` or `list` on `/clients/{id}`.
8. **Unverified Admin Email Spoof**: Signed-in user with `email: 'zakariyesalaad118@gmail.com'` and `email_verified: false` attempting admin write.
9. **Self-Assigned Admin Escalation**: Non-admin authenticated user writing to `/admins/{uid}`.
10. **Oversized ID Poisoning**: Attempting `create` on `/messages/{150-char-invalid-id}` with illegal characters or length > 128.
11. **Demo Flag Forgery on Public Telemetry**: `create` on `/portfolio_visits/{id}` with `isDemo: true`.
12. **Website Monitoring Log Tampering**: Non-admin attempting `create` or `delete` on `/website_monitoring_logs/{id}`.
