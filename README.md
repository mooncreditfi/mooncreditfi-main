# MoonCreditFi

### Trust before capital. Opportunity beyond traditional credit.

**MoonCreditFi is building a transparent, partnership-based funding platform for entrepreneurs and investors, starting with Ghana and Africa.**

The project applies the principles of **Mudarabah**—investors provide capital, entrepreneurs manage a business, and profits are shared according to agreed terms—to a funding workflow designed for Solana. Instead of treating funding as an opaque transfer, the protocol is designed to record proposals, pool contributions, capital movement, settlement approvals, and distribution claims on-chain.

> **Project status: working Devnet prototype.** The app supports wallet sign-in and core proposal, pool, and contribution workflows. It is not a live investment marketplace, has no reputation scoring or independent business verification, and has not been audited. Use Devnet tokens only; never send real funds.

**Built with:** Solana · Anchor · Rust · React · TypeScript · TanStack Start · Supabase

| Explore | Link |
|---|---|
| Watch the project demo | [MoonCreditFi on YouTube](https://youtu.be/iS4JSzSUf7g) |
| Try the application | Run it locally using [Getting Started](#getting-started) |
| Inspect the deployed Devnet program | [MoonCreditFi on Solana Explorer](https://explorer.solana.com/address/6LVAYFDRrTHSiHZqMWr4tybZNRi755HsoHgeku985pYx?cluster=devnet) |
| Understand what is built and what comes next | [Development status](#current-development-status) · [Roadmap](#roadmap) |

## Watch MoonCreditFi

<table>
<tr>
<td align="center">
<a href="https://youtu.be/iS4JSzSUf7g">
<img src="https://img.youtube.com/vi/iS4JSzSUf7g/hqdefault.jpg" alt="MoonCreditFi project video thumbnail; click to watch on YouTube" width="100%">
</a>
<br>
<strong>MoonCreditFi Project Overview</strong><br>
Watch the project video on YouTube.
</td>
</tr>
</table>

## Product Screenshots

These screenshots show the MoonCreditFi application connected to Solana Devnet. Devnet tokens have no real-world value.

<table>
<tr>
<td align="center">
<a href="frontend/src/assets/Screenshot%202026-11-26%20205928.png">
<img src="frontend/src/assets/Screenshot%202026-11-26%20205928.png" alt="MoonCreditFi funding pools overview showing live on-chain activity and funding totals" width="100%">
</a>
<p><strong>Funding pools</strong><br>Live pool counts, total raised, funding targets, and verified program details.</p>
</td>
</tr>
<tr>
<td align="center">
<a href="frontend/src/assets/Screenshot%202026-11-26%20210028.png">
<img src="frontend/src/assets/Screenshot%202026-11-26%20210028.png" alt="MoonCreditFi pool cards showing targets, contributions, funding progress, and contribution forms" width="100%">
</a>
<p><strong>Pool details and contributions</strong><br>Review funding progress and contribute USDC to an on-chain pool.</p>
</td>
</tr>
<tr>
<td align="center">
<a href="frontend/src/assets/Screenshot%202026-11-25%20175942.png">
<img src="frontend/src/assets/Screenshot%202026-11-25%20175942.png" alt="MoonCreditFi administration workspace preview; authority review and settlement workflows are not yet connected" width="100%">
</a>
<p><strong>Administration workspace preview</strong><br>Illustrative interface; proposal-review and settlement workflows are not yet available in the app.</p>
</td>
</tr>
</table>

---

## The Problem

Access to business capital remains one of the major barriers facing entrepreneurs, particularly small businesses and early-stage ventures.

Traditional funding channels can create several challenges:

- **Limited access to capital:** Entrepreneurs with viable ideas may struggle to obtain financing because they lack collateral, credit history, or access to established financial institutions.
- **High barriers to participation:** Potential investors may not have accessible ways to participate in structured business funding opportunities.
- **Limited transparency:** Funding arrangements, contributions, and distributions can be difficult to track across fragmented processes.
- **Misaligned funding structures:** Conventional debt financing requires repayment regardless of business performance, which may not suit every entrepreneur or investor.
- **Trust and accountability gaps:** Participants need clearer records of funding commitments, capital movement, and settlement outcomes.

The problem is not simply a shortage of capital. It is the lack of accessible, transparent, and structured ways to connect capital with business opportunities.

## Our Solution

MoonCreditFi is developing the building blocks for Mudarabah-style business funding: an entrepreneur submits a proposal, a platform authority reviews it, an approved proposal can become a pool, and investors can contribute Devnet USDC. The Anchor program provides further instructions for disbursement, settlement approval, distribution claims, and refunds.

The current app is a prototype of that journey—not yet a complete production service. Proposal review and some later lifecycle operations still need production-grade operational controls and connected user workflows. Business outcomes and settlement reports are not independently verified.

### Why this approach

- **Partnership instead of fixed-debt framing:** the model is based on sharing agreed business profits, not promising a fixed return.
- **Inspectable financial actions:** pool state and supported token transactions are recorded by a Solana program and can be inspected on Devnet.
- **A path from prototype to trust:** the roadmap prioritizes completing the lifecycle, independent security review, governance, and credible business due diligence before any real-funds launch.
- **Designed for a real regional need:** the initial product focus is entrepreneurs and investors in Ghana and across Africa; geography does not imply regulatory approval or availability.

### How MoonCreditFi works

1. **Apply:** An entrepreneur creates a profile and submits a proposal with a funding goal and proposed profit share.
2. **Review:** The platform authority reviews the proposal. This decision is not automatic and is not the same as independent business verification.
3. **Create a pool:** The entrepreneur creates a pool after the proposal is approved.
4. **Contribute:** Investors review the terms and may contribute Devnet USDC to an open pool.
5. **Activate and disburse:** At the funding goal, the entrepreneur activates the pool; the protocol requires both entrepreneur and platform-authority authorization for disbursement.
6. **Settle and claim:** The entrepreneur submits returned funds and settlement information, the authority approves it, and participants claim under the contract's rules.

The deployed program includes instructions for the full lifecycle, but the frontend does not yet expose every step. See [Current Development Status](#current-development-status).

## Why Mudarabah?

Mudarabah is a partnership structure in which:

- The investor provides capital.
- The entrepreneur provides business management and effort.
- Profits are shared according to a predefined agreement.
- Financial losses are generally borne by the capital provider, subject to the applicable contractual and Sharia principles, including exceptions involving negligence, misconduct, or breach.

MoonCreditFi uses this structure as the foundation for its funding model.

**Important:** The current smart contract implements predefined profit-sharing and return calculations. It does not independently verify business performance, determine Sharia compliance, or establish whether a reported loss is legitimate. These require additional governance, evidence, legal review, and operational controls.

---

## Product Architecture

MoonCreditFi is designed around three connected layers: the user application, supporting backend services, and Solana smart contracts.

### System architecture

```mermaid
flowchart TB
    subgraph USERS["USER LAYER"]
        E["Entrepreneur"]
        I["Investor"]
        A["Platform Administrator"]
    end

    subgraph FRONTEND["APPLICATION LAYER"]
        UI["React + TanStack Start"]
        WALLET["Phantom / Solflare"]
        AUTH["Wallet Sign-In"]
        DASH["Funding Workspace"]
    end

    subgraph BACKEND["BACKEND SERVICES"]
        SB["Supabase Auth"]
        DB["Supabase Database"]
    end

    subgraph SOLANA["SOLANA DEVNET"]
        RPC["Solana RPC"]
        PROGRAM["MoonCreditFi Anchor Program"]
        CONFIG["Platform Configuration"]
        PROPOSAL["Business Proposals"]
        POOL["Mudarabah Pools"]
        VAULT["USDC Token Vaults"]
        POSITION["Investor Positions"]
        SETTLEMENT["Settlement Records"]
    end

    E --> UI
    I --> UI
    A --> UI

    UI --> WALLET
    UI --> AUTH
    AUTH --> SB
    UI --> DASH
    DASH --> DB

    WALLET --> RPC
    RPC --> PROGRAM

    PROGRAM --> CONFIG
    PROGRAM --> PROPOSAL
    PROGRAM --> POOL
    PROGRAM --> VAULT
    PROGRAM --> POSITION
    PROGRAM --> SETTLEMENT
```

### Technology stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React 19, TypeScript | User interface |
| Application framework | TanStack Start, Vite | Application routing and rendering |
| Styling | Tailwind CSS | Responsive interface |
| Wallet integration | Solana Wallet Adapter | Phantom and Solflare |
| Smart contracts | Rust, Anchor 0.30.1 | Funding and settlement logic |
| Blockchain | Solana Devnet | On-chain state and transactions |
| Token standard | Classic SPL Token | USDC contributions and distributions |
| Authentication | Supabase Auth | Wallet-based sign-in |
| Supporting storage | Supabase | Application-side data |

### Smart contract architecture

The MoonCreditFi Anchor program manages the core funding lifecycle.

```mermaid
flowchart TD
    START["Platform Initialization"]
    REGISTER["Entrepreneur Registration"]
    PROPOSAL["Submit Funding Proposal"]
    APPROVE["Platform Authority Approval"]
    CREATE["Create Mudarabah Pool"]
    CONTRIBUTE["Investor Contributions"]
    CHECK{"Funding Target Reached?"}
    ACTIVATE["Activate Pool"]
    DISBURSE["Disburse Capital"]
    SETTLE["Submit Settlement"]
    REVIEW["Authority Approves Settlement"]
    CLAIM["Investor Distribution Claims"]
    PROFIT["Entrepreneur Profit Claim"]
    CANCEL["Cancel Eligible Pool"]
    REFUND["Investor Refund Claims"]

    START --> REGISTER
    REGISTER --> PROPOSAL
    PROPOSAL --> APPROVE
    APPROVE --> CREATE
    CREATE --> CONTRIBUTE
    CONTRIBUTE --> CHECK
    CHECK -->|No| CONTRIBUTE
    CHECK -->|Yes| ACTIVATE
    ACTIVATE --> DISBURSE
    DISBURSE --> SETTLE
    SETTLE --> REVIEW
    REVIEW --> CLAIM
    CLAIM --> PROFIT

    CREATE --> CANCEL
    CONTRIBUTE --> CANCEL
    CANCEL --> REFUND
```

---

## Core Features

### 1. Entrepreneur funding proposals
- Submit business funding proposals.
- Specify funding targets.
- Define the entrepreneur's profit-sharing percentage.
- Track proposal approval status.

### 2. Mudarabah funding pools
- Create pools from approved proposals.
- Accept investor contributions in USDC.
- Enforce funding targets.
- Track pool status and contributed capital.

### 3. On-chain contribution management
- Record investor positions.
- Track individual contributions.
- Use token accounts and program-controlled vaults.
- Inspect transactions using Solana Explorer.

### 4. Capital disbursement
- Activate fully funded pools.
- Require the entrepreneur and platform authority signatures for disbursement.
- Transfer pool capital to the entrepreneur.

### 5. Settlement and distribution
- Submit business settlement returns.
- Require platform-authority approval.
- Calculate investor distributions based on contributions and the agreed profit-sharing ratio.
- Allow eligible entrepreneur profit claims.

### 6. Cancellation and refunds
- Allow eligible pools to be cancelled before disbursement.
- Enable investors to claim refunds from cancelled pools.

---

## Current Development Status

MoonCreditFi has a deployed Solana Devnet program and a React/TanStack application. The following distinction matters: an instruction in the program does not necessarily mean a complete, tested user workflow exists in the app.

| Area | Available now | Boundary |
|---|---|---|
| Wallet and accounts | Phantom/Solflare connection, Supabase Solana wallet sign-in, profile and role onboarding | Supabase Web3 sign-in and redirect URLs must be enabled in the project settings. App roles are not on-chain permissions. |
| Readiness | Authenticated business-readiness checklist | Optional AI assistance requires server-side configuration; generated guidance is not verification or financial advice. |
| Funding pools | Live Devnet config, proposal, and pool reads; proposal submission; approved-pool creation; USDC contributions | The public opportunities page may show an empty state. Transactions require explicit wallet approval. |
| Application data | Supabase schema foundations for business profiles, proposals, private document metadata/storage, reports, notifications, and transaction events | Apply the migrations in `frontend/supabase/migrations/`. A schema is not a trusted reviewer, malware scanner, notification service, or transaction indexer. |
| Protocol lifecycle | Anchor instructions cover authority decisions, activation, disbursement, settlement, claims, cancellation, and refunds | The frontend does not yet expose all of these flows; end-to-end lifecycle testing remains outstanding. |
| Trust and reputation | Risk disclosures and a foundation for future review | No live CredLayer/reputation scoring, independent business verification, audit, or Sharia certification. |

This is an early prototype for evaluation and development—not an open investment marketplace. Refer to the [roadmap](#roadmap) for the next work.

---

## Devnet Configuration

| Setting | Value |
|---|---|
| Network | Solana Devnet |
| Program ID | `6LVAYFDRrTHSiHZqMWr4tybZNRi755HsoHgeku985pYx` |
| USDC mint | `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU` |
| Token program | Classic SPL Token Program |
| Anchor version | 0.30.1 |

Useful links:

- [MoonCreditFi Program on Solana Explorer](https://explorer.solana.com/address/6LVAYFDRrTHSiHZqMWr4tybZNRi755HsoHgeku985pYx?cluster=devnet)
- [Solana Devnet](https://explorer.solana.com/?cluster=devnet)
- [Solana Documentation](https://solana.com/docs)
- [Anchor Documentation](https://www.anchor-lang.com/)

---

## Repository Structure

```text
mooncreditfi/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── routes/
│   │   ├── lib/
│   │   │   ├── platform-capabilities.ts
│   │   │   └── mooncredit-program.ts
│   │   └── idl/
│   │       └── mooncreditfi.json
│   ├── package.json
│   └── vite.config.ts
│
├── programs/
│   └── mooncreditfi/
│       └── src/
│           └── lib.rs
│
├── tests/
├── Anchor.toml
├── Cargo.toml
└── README.md
```

## Getting Started

### Prerequisites

- Node.js and npm
- Yarn (used by the Anchor test script)
- Rust and Cargo
- Solana CLI
- Anchor CLI 0.30.1
- Phantom or Solflare wallet configured for Devnet
- Supabase project configured for wallet authentication

### Frontend installation

```bash
cd frontend
npm ci
```

Create `frontend/.env.local`:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-public-publishable-key
```

In the Supabase Dashboard, enable **Authentication → Sign In / Providers → Web3 Wallet → Solana** and add your local app URL to the allowed redirect URLs. Apply the required SQL migrations from `frontend/supabase/migrations/` to the same Supabase project before using the profile, readiness, or workspace data features. Keep service-role keys and AI provider keys on the server; never expose them through `VITE_` variables.

Start the application:

```bash
npm run dev
```

Open the funding workspace:

```text
http://localhost:3000/pools
```

Use the port printed by Vite if it differs from 3000.

### Frontend verification

```bash
npm test
npm run lint
npm run build
```

### Smart contract build

From the repository root:

```bash
npm install
anchor build
```

Run the local test suite:

```bash
anchor test
```

For Devnet operations, explicitly specify the cluster:

```bash
solana config set --url devnet
solana address
solana balance
```

Only deploy after verifying the program ID, deployment keypair, upgrade authority, and intended binary.

---

## Security and Trust Model

MoonCreditFi separates authentication from financial authorization.

- Wallet sign-in proves control of a wallet for an authenticated session.
- A sign-in signature does not authorize a blockchain transaction.
- Every financial transaction must be explicitly signed by the connected wallet.
- Entrepreneur and investor roles are application-level selections, not automatic permissions.
- Proposal approval is restricted to the platform authority.
- Program-controlled token vaults manage pool funds.

### Known limitations

MoonCreditFi is experimental development software and has not been independently audited.

Current limitations include:

- No independent verification of business performance or reported settlement returns.
- No automated identity, fraud, sanctions, or business-document verification.
- No independent Sharia certification.
- Single platform-authority governance.
- Potential rounding dust from integer-based token calculations.
- No on-chain emergency pause or funding expiry.
- No Token-2022 support.
- No production transaction indexer or complete authority/reviewer workflow.
- Not every smart contract instruction has a frontend workflow.

These limitations must be addressed before production financial use.

---

## Roadmap

This is a status-based roadmap, not a launch-date promise. A checked item means its implementation exists in this repository; it does **not** mean an external service is configured, a workflow has passed end-to-end testing, or the feature is ready for real funds.

### Completed: prototype foundations

- [x] Deploy and configure the Anchor program for Solana Devnet and the configured six-decimal USDC mint.
- [x] Implement the protocol instructions for proposals, pool funding, activation, disbursement, settlement approval, distribution claims, cancellation, and refunds.
- [x] Add Phantom/Solflare connection, Supabase Solana wallet sign-in, profile and role onboarding, and the business-readiness checklist.
- [x] Connect the app to Devnet for proposal and pool reads, proposal submission, approved-pool creation, and USDC contributions.
- [x] Add Supabase migration foundations for profiles, business and proposal records, private document storage, reports, notifications, and transaction-event records.

**Setup still required:** Supabase providers, redirect URLs, and migrations must be configured for a local or hosted app. The migration schemas do not provide the trusted server-side workers described below.

### Next: finish and verify the user journey

- [ ] Add the missing app workflows: authority proposal review, pool activation, capital disbursement, settlement submission and approval, investor claims, entrepreneur profit claims, cancellations, and refunds.
- [ ] Test the complete lifecycle and failure cases, including authorization, pool state transitions, token accounts, rounding, and concurrent or repeated claims.
- [ ] Connect each on-chain pool to its private business record using a documented, deterministic identifier; do not present entrepreneur-submitted details as independently verified.
- [ ] Make investor and entrepreneur workspaces show accurate pool terms, action availability, transaction status, and history; show clear empty or unsupported states where data is not yet available.

### Then: provide the trusted operational services

- [ ] Build a server-side transaction indexer that confirms and decodes program activity, handles retries safely, and populates the transaction-event records.
- [ ] Build authorized reviewer tools and server-side workflows for proposal decisions, notification delivery, and auditable administrative actions.
- [ ] Add document malware scanning and a controlled human-review process before treating submitted evidence as verified.
- [ ] Establish due-diligence procedures and present reputation or verification signals only after their sources and review standards are defined.
- [ ] Validate product discovery, disclosures, and reporting with prospective entrepreneurs and investors in the initial Ghana/Africa market.

### Before any production or real-funds pilot: establish trust and readiness

- [ ] Commission an independent smart-contract security audit and resolve findings.
- [ ] Replace or constrain single-authority operations with reviewed, multi-signature governance.
- [ ] Complete jurisdiction-specific legal, regulatory, privacy, operational, and qualified Sharia reviews.
- [ ] Define dispute handling, incident response, monitoring, recovery, and user-protection procedures; address protocol gaps such as emergency controls and funding expiry.
- [ ] Complete and document security, operational, legal, and support readiness gates.
- [ ] Run a limited, supervised pilot only after those gates are met; measure results and adjust onboarding and disclosures before considering expansion.

### Later: grow based on evidence

- [ ] Explore ecosystem integrations and additional markets only where validated demand, operational capacity, and local approvals support them.

**No real-funds launch is planned until the security, legal, governance, and operational prerequisites are satisfied.**

---

## Vision

We believe access to capital should not be limited to businesses that already have access to traditional financial institutions.

MoonCreditFi aims to create an accessible funding infrastructure where entrepreneurs can present opportunities, investors can participate in structured partnerships, and funding operations can be transparently tracked on-chain.

**Our goal is to make business funding more accessible, transparent, and aligned with partnership-based financing.**

---

## Disclaimer

MoonCreditFi is currently a Devnet prototype. It is not a production-ready financial service, investment platform, or audited protocol. Do not deposit real funds. Devnet tokens have no real-world monetary value.

Nothing in this repository constitutes investment, legal, financial, or religious advice.

---

**MoonCreditFi — Building a more transparent path from capital to opportunity.**
