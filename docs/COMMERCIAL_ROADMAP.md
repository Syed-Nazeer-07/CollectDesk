# Commercial roadmap — B2B invoice recovery

CollectDesk is still a fictional-data portfolio demonstration. This roadmap does not authorize real customer data, external outreach, or live payments.

## Implemented foundation (preview only)

- Existing case intake supports invoice number, business name, issue and due dates and integer-paise principal.
- The creditor-only `GET /api/v1/cases/:id/reminder-plan` endpoint reads the case and verified receipt/reversal ledger in a consistent transaction snapshot.
- The case detail preview displays the latest and next milestones at -3, 0, +3, +7, +14 and +30 days in Indian business time. Draft previews require approval; disputed, paid, held and other ineligible cases are blocked.
- No queue, contact address, provider call, payment or message is created by the preview. The final milestone is not a repeat schedule.

## Release gates

1. Define tenant-owned accounts receivable and customer records, permission model and contact verification; isolate platform administrators from merchant data. Revisit the existing demo's global administrator and contingency-fee workflow before commercial use.
2. Add invoice import, authenticated contact management, audit, consent/lawful-basis review, retention, deletion and malware screening. Maintain the fictional-data restriction until a documented privacy/security review passes.
3. Implement an opt-in outbox with idempotent jobs, persistent leases, retries, rate limits, suppression for paid/disputed/held cases, verified sender identity and a sandbox mail provider. Recheck eligibility immediately before each send; never replay stale milestones automatically.
4. Build provider test-mode payments through each merchant's authorized account. Verify signed webhook payloads, prevent replay and duplicate ledger effects, handle partial payments, refunds and reconciliation; never hold funds on behalf of merchants.
5. Implement customer payment portal with expiring scoped access, dispute workflows, monitoring and backups. Independently test tenant isolation, provider failures, accessibility, financial integrity and recovery procedures.
6. Obtain market-specific legal, privacy and provider compliance review and business acceptance before any live rollout. Keep production credentials out of source control and maintain a kill switch.

Existing ledger semantics remain authoritative. Commercial launch and actual payment/reminder functionality are not implemented.
