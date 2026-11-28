// Verification harness documenting expected PASS/PERMISSION_DENIED assertions
// against the Dirty Dozen payloads in security_spec.md.

export const SECURITY_ASSERTIONS = [
  { name: 'Unpublished project read by visitor', expected: 'PERMISSION_DENIED' },
  { name: 'Unauthenticated project write', expected: 'PERMISSION_DENIED' },
  { name: 'Shadow field injection on /messages', expected: 'PERMISSION_DENIED' },
  { name: 'Client-forged timestamp on /messages', expected: 'PERMISSION_DENIED' },
  { name: 'Pre-marked read status on /messages create', expected: 'PERMISSION_DENIED' },
  { name: 'Public list scraping on /messages', expected: 'PERMISSION_DENIED' },
  { name: 'Public PII read on /clients', expected: 'PERMISSION_DENIED' },
  { name: 'Unverified email admin spoof', expected: 'PERMISSION_DENIED' },
  { name: 'Self-assigned admin escalation on /admins', expected: 'PERMISSION_DENIED' },
  { name: 'Invalid/oversized document ID injection', expected: 'PERMISSION_DENIED' },
  { name: 'Demo flag forgery on /portfolio_visits', expected: 'PERMISSION_DENIED' },
  { name: 'Non-admin tampering on /website_monitoring_logs', expected: 'PERMISSION_DENIED' },
  { name: 'Valid public contact form submission', expected: 'ALLOW' },
  { name: 'Verified admin CRUD on projects/clients/websites', expected: 'ALLOW' },
];
