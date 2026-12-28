<div align="center">
  <img src="apps/web/app/icon.svg" width="72" alt="CollectDesk logo" />

  <h1>CollectDesk</h1>
  <p><strong>Track overdue invoices from assignment to verified recovery.</strong></p>
  <p>A portfolio application for creditors, operators and administrators using fictional records.</p>
  <p><a href="https://collectdesk.onrender.com/">Hosted preview</a> &nbsp;·&nbsp; <a href="#run-locally">Local setup</a> &nbsp;·&nbsp; <a href="docs/ARCHITECTURE.md">Architecture</a> &nbsp;·&nbsp; <a href="#verification">Verification</a></p>
  <p><sub>Next.js · React · TypeScript · Express · MongoDB</sub></p>
  <a href="https://github.com/Syed-Nazeer-07/CollectDesk/actions/workflows/ci.yml"><img alt="Main branch CI" src="https://github.com/Syed-Nazeer-07/CollectDesk/actions/workflows/ci.yml/badge.svg?branch=main" /></a>
</div>

---

> [!IMPORTANT]
> Portfolio and technical evaluation only. Use fictional records. CollectDesk does not process payments or contact debtors. Do not upload real invoices, identities or financial information. The free hosted preview may take time to wake.

## Try a partial recovery

Use the [local demo accounts](#run-locally) for this walkthrough.

1. As a creditor, submit a fictional ₹10,000 invoice. As an administrator, review and assign the case.
2. Record a ₹2,500 sample receipt in the case and have an administrator verify it.
3. Check the recovery report. This case should contribute ₹2,500 to verified recovery. Reverse the receipt and check that its contribution returns to zero while the original entry stays in the audit history.

## How it works

Verified receipts and reversals determine recovery totals. Closing a case alone does not imply full repayment.

```mermaid
flowchart LR
  C[Creditor intake] --> R[Administrator review]
  R --> A[Operator assignment]
  A --> F[Case follow-up]
  F --> L[Receipt verification and ledger]
  L --> P[Recovery reporting]
```

| Workspace | Responsibilities |
| --- | --- |
| Creditor | Create and restore drafts, submit cases, respond to review requests, track shared activity and export company cases |
| Administrator | Review submissions, assign operators, verify or reject sample receipts, reconcile ledger entries, manage staff and support |
| Operator | Work assigned cases, schedule internal follow-ups, and record shared or private updates |

## Engineering highlights

| Design choice | Why it matters |
| --- | --- |
| Transaction-backed ledger | Case and receipt mutations commit with audit records; reversals preserve accounting history |
| Integer-paise accounting | Avoids floating-point rounding in stored currency values |
| Server-side authorization | Role and organization scopes are enforced independently of the frontend |
| Case register | Server-side search, filtering, sorting, pagination and scoped CSV exports |
| Operational workspace | Recovery reports, follow-up queues, notifications, revocable sessions and optional identity/email providers |
| Responsive interface | Dashboard, modal intake, and light/dark/system appearance |

## Architecture

```mermaid
flowchart LR
  U[Browser] --> W[Next.js web]
  W -->|Same-origin API proxy| A[Express API]
  A --> S[Session and access checks]
  S --> T[Case and ledger services]
  T --> M[(MongoDB replica set)]
  A -. Optional .-> I[Google identity and email]
```

The API enforces authorization independently of the UI. Case and receipt mutations commit with their audit records inside MongoDB transactions. Standalone MongoDB is deliberately unsupported.

Read the [architecture and data model](docs/ARCHITECTURE.md) for transaction boundaries, permission rules and limitations.

## Run locally

Use Docker Desktop with Linux containers. For host-side development and testing, use Node.js 22.23.4 (see [`.nvmrc`](.nvmrc)).

```bash
git clone https://github.com/Syed-Nazeer-07/CollectDesk.git
cd CollectDesk
cp .env.compose.example .env.compose
```

Windows PowerShell: `Copy-Item .env.compose.example .env.compose`.

Set your own `JWT_SECRET` (at least 32 characters) and `DEMO_SEED_PASSWORD` (at least 12 characters) in the private `.env.compose` file.

```bash
docker compose --env-file .env.compose build
docker compose --env-file .env.compose --profile seed run --rm seed
docker compose --env-file .env.compose up -d database api web
```

Open [localhost:3000](http://localhost:3000). The fictional fixture includes creditor, operator and administrator accounts; their password is the value you configured locally. See the [development guide](docs/DEVELOPMENT.md) for exact account names, native development, tests and hosting.

## Verification

Historical verified application release (not a claim about later commits): [`2dccf35`](https://github.com/Syed-Nazeer-07/CollectDesk/commit/2dccf35ad72a77086781115c070a48562dadef46), deployed November 28, 2026.

| Check | Result |
| --- | --- |
| Unit and replica-set API integration tests | 63 passed, 0 failed |
| Responsive layout checks | 280 passed, 0 failed |
| Seeded browser workflows | Passed |
| Persistent workspace navigation | Passed |
| TypeScript, Next.js build and hosted container | Passed |

[CI evidence](https://github.com/Syed-Nazeer-07/CollectDesk/actions/runs/46095049069) · [Browser screenshot artifact](https://github.com/Syed-Nazeer-07/CollectDesk/actions/runs/46095049069/artifacts/15243076562) (GitHub artifacts expire) · [Live release metadata](https://collectdesk.onrender.com/api/v1/meta/release)

For reproduction, scope and outstanding release gates, see [verification and limitations](docs/VERIFICATION.md). A passing CI run does not certify commercial or regulatory readiness.

## Repository

```text
apps/
  api/         Express API, models, authorization, ledger, tests
  web/         Next.js routes, components, themes
docs/          Architecture, development, verification, research
scripts/       Local launcher, smoke and browser audits
.github/       Continuous integration and live diagnostics
compose.yaml   Local replica-set demonstration
render.yaml    Hosted preview configuration
```

## Documentation

| Document | Purpose |
| --- | --- |
| [Architecture](docs/ARCHITECTURE.md) | System design, permissions, accounting and storage |
| [Development](docs/DEVELOPMENT.md) | Local setup, testing, configuration and deployment |
| [Verification](docs/VERIFICATION.md) | Test evidence, acceptance scope and known limitations |
| [Security](SECURITY.md) | Safe data handling and responsible reporting |
| [Research](docs/research/README.md) | Original product requirements and competitor research |

---

Built by [Syed Nazeer](https://github.com/Syed-Nazeer-07).
