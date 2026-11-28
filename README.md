::: {align="center"}
# MoonCreditFi

### Trust before capital. Opportunity beyond traditional credit.

**Transparent, partnership-based funding infrastructure for
entrepreneurs and investors --- starting in Ghana.**

[![Solana](https://img.shields.io/badge/Solana-Devnet-9945FF?logo=solana&logoColor=white)](https://solana.com/)
[![Anchor](https://img.shields.io/badge/Anchor-0.30.1-111827)](https://www.anchor-lang.com/)
[![Rust](https://img.shields.io/badge/Rust-Smart%20Contracts-000000?logo=rust)](https://www.rust-lang.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Frontend-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Status](https://img.shields.io/badge/Status-Devnet%20Prototype-orange)](#current-status)

[Watch the demo](https://youtu.be/iS4JSzSUf7g) · [Explore the
program](https://explorer.solana.com/address/6LVAYFDRrTHSiHZqMWr4tybZNRi755HsoHgeku985pYx?cluster=devnet)
· [Getting started](#getting-started)
:::

> \[!IMPORTANT\] **MoonCreditFi is a working Solana Devnet prototype,
> not a live investment marketplace.** The app supports wallet sign-in
> and core proposal, pool, and contribution workflows. It has not been
> independently audited and does not independently verify businesses,
> documents, or reported business results. Use Devnet tokens only. Never
> send real funds.

------------------------------------------------------------------------

## Contents

-   [Overview](#overview)
-   [Demo and screenshots](#demo-and-screenshots)
-   [The problem](#the-problem)
-   [Our approach](#our-approach)
-   [How it works](#how-it-works)
-   [Architecture](#architecture)
-   [Technology stack](#technology-stack)
-   [Core protocol capabilities](#core-protocol-capabilities)
-   [Current status](#current-status)
-   [Devnet configuration](#devnet-configuration)
-   [Repository structure](#repository-structure)
-   [Getting started](#getting-started)
-   [Security, trust, and limitations](#security-trust-and-limitations)
-   [Roadmap](#roadmap)
-   [Disclaimer](#disclaimer)

## Overview

MoonCreditFi is building a transparent funding platform based on
**Mudarabah**, a partnership structure in which capital providers and
entrepreneurs agree in advance how business profits will be shared.

The Solana-based workflow is designed to connect business proposals,
platform review, dedicated funding pools, USDC contributions, capital
movement, settlement approval, and distribution claims. Supported
protocol activity is recorded by the on-chain program and can be
inspected on Solana Devnet.

The initial focus is Ghanaian SMEs, with a longer-term ambition to
support businesses and ecosystem partners across Africa.

### Why Mudarabah?

-   The capital provider supplies the investment capital.
-   The entrepreneur manages the business.
-   Profits are shared according to a predefined agreement.
-   Financial losses are generally borne by the capital provider,
    subject to applicable contractual and Sharia principles, including
    exceptions for negligence, misconduct, or breach.

**Important:** The current smart contract implements predefined
profit-sharing and return calculations. It does not independently verify
business performance, determine whether a reported loss is legitimate,
or establish Sharia compliance. Those require evidence, governance,
qualified legal review, and independent Sharia review.

## Demo and screenshots

### Product demo

[![Watch the MoonCreditFi project
overview](https://img.youtube.com/vi/iS4JSzSUf7g/hqdefault.jpg)](https://youtu.be/iS4JSzSUf7g)

[Watch the MoonCreditFi project overview on
YouTube](https://youtu.be/iS4JSzSUf7g).

### Product screenshots

These screenshots represent the application prototype. Devnet tokens
have no real-world value.

  --------------------------------------------------------------------------------------------------------------------------------------------
  Funding pools                                                         Pool details and contributions
  --------------------------------------------------------------------- ----------------------------------------------------------------------
  ![MoonCreditFi funding pools                                          ![MoonCreditFi pool details and contribution
  overview](frontend/src/assets/Screenshot%202026-11-26%20205928.png)   interface](frontend/src/assets/Screenshot%202026-11-26%20210028.png)

  Funding pool overview and on-chain pool information.                  Pool targets, contributions, funding progress, and contribution
                                                                        interface.
  --------------------------------------------------------------------------------------------------------------------------------------------

![MoonCreditFi administration workspace
preview](frontend/src/assets/Screenshot%202026-11-25%20175942.png)

*Administration workspace preview. Proposal review and settlement
workflows are not yet fully connected in the app.*

## The problem

Small businesses and early-stage entrepreneurs can struggle to access
suitable growth capital. Common barriers include:

-   Limited access to capital for businesses without collateral or
    established credit histories.
-   Few accessible ways for capital providers to participate in
    structured business funding.
-   Fragmented records of funding commitments, capital movement, and
    distributions.
-   Financing structures that may not fit businesses seeking
    partnership-based rather than fixed-debt arrangements.
-   Trust and accountability gaps between entrepreneurs and capital
    providers.

The challenge is not only access to capital. It is also the need for
clear, structured, and accountable funding processes.

## Our approach

MoonCreditFi is developing the building blocks for Mudarabah-style
business funding:

1.  An entrepreneur submits a business proposal.
2.  A platform authority reviews the proposal.
3.  An approved proposal can be used to create a dedicated funding pool.
4.  Capital providers can contribute Devnet USDC to an open pool.
5.  The protocol includes instructions for activation, disbursement,
    settlement approval, distribution claims, and refunds.

The current application is a prototype of this journey, not a complete
production service. The frontend does not yet expose every protocol
instruction, and business information and settlement reports are not
independently verified.

## How it works

``` mermaid
flowchart TD
    A["Entrepreneur submits a proposal"] --> B["Platform authority reviews proposal"]
    B --> C{"Proposal approved?"}
    C -->|No| D["Proposal is not advanced"]
    C -->|Yes| E["Create a dedicated funding pool"]
    E --> F["Capital providers contribute Devnet USDC"]
    F --> G{"Funding target reached?"}
    G -->|No| F
    G -->|Yes| H["Activate the pool"]
    H --> I["Authorized capital disbursement"]
    I --> J["Entrepreneur submits settlement"]
    J --> K["Platform authority reviews settlement"]
    K --> L["Eligible participants claim distributions"]
```

The program contains instructions for this lifecycle, but not every step
currently has a completed frontend workflow. See [Current
status](#current-status).

## Architecture

MoonCreditFi is designed around the application, supporting backend
services, and Solana smart-contract layers.

### System architecture

``` mermaid
flowchart TB
    subgraph USERS["USER LAYER"]
        ENTREPRENEUR["Entrepreneur"]
        INVESTOR["Capital provider"]
        ADMIN["Platform administrator"]
    end

    subgraph APP["APPLICATION LAYER"]
        FRONTEND["React and TanStack Start"]
        WALLET["Solana wallet adapter"]
        SIGNIN["Wallet sign-in"]
        WORKSPACE["Funding workspace"]
    end

    subgraph SERVICES["SUPPORTING SERVICES"]
        SUPABASE_AUTH["Supabase Auth"]
        SUPABASE_DB["Supabase Database"]
    end

    subgraph CHAIN["SOLANA DEVNET"]
        RPC["Solana RPC"]
        PROGRAM["MoonCreditFi Anchor program"]
        CONFIG["Platform configuration"]
        PROPOSALS["Business proposals"]
        POOLS["Mudarabah pools"]
        VAULTS["USDC token vaults"]
        POSITIONS["Investor positions"]
        SETTLEMENTS["Settlement records"]
    end

    ENTREPRENEUR --> FRONTEND
    INVESTOR --> FRONTEND
    ADMIN --> FRONTEND

    FRONTEND --> WALLET
    FRONTEND --> SIGNIN
    FRONTEND --> WORKSPACE
    SIGNIN --> SUPABASE_AUTH
    WORKSPACE --> SUPABASE_DB

    WALLET --> RPC
    RPC --> PROGRAM

    PROGRAM --> CONFIG
    PROGRAM --> PROPOSALS
    PROGRAM --> POOLS
    PROGRAM --> VAULTS
    PROGRAM --> POSITIONS
    PROGRAM --> SETTLEMENTS
```

*The diagram shows the intended system relationships. It does not imply
that every backend service, administrative operation, or on-chain
lifecycle step is fully implemented or production-ready.*

### Smart-contract lifecycle

``` mermaid
flowchart TD
    INIT["Initialize platform"] --> REGISTER["Register entrepreneur"]
    REGISTER --> PROPOSAL["Submit funding proposal"]
    PROPOSAL --> APPROVE["Platform authority approval"]
    APPROVE --> CREATE["Create Mudarabah pool"]
    CREATE --> CONTRIBUTE["Investor contributions"]
    CONTRIBUTE --> TARGET{"Funding target reached?"}
    TARGET -->|No| CONTRIBUTE
    TARGET -->|Yes| ACTIVATE["Activate pool"]
    ACTIVATE --> DISBURSE["Authorized disbursement"]
    DISBURSE --> SUBMIT["Submit settlement"]
    SUBMIT --> REVIEW["Authority approves settlement"]
    REVIEW --> CLAIMS["Investor distribution claims"]
    CLAIMS --> ENTREPRENEUR_CLAIM["Entrepreneur profit claim"]

    CREATE --> CANCEL["Cancel eligible pool"]
    CONTRIBUTE --> CANCEL
    CANCEL --> REFUND["Investor refund claims"]
```

The deployed program includes instructions for these operations. The app
does not yet expose every step as a complete user workflow.

## Technology stack

  -----------------------------------------------------------------------
  Layer                   Technology              Purpose
  ----------------------- ----------------------- -----------------------
  Frontend                React 19, TypeScript    User interface

  Application framework   TanStack Start, Vite    Routing and rendering

  Styling                 Tailwind CSS            Responsive interface

  Wallet integration      Solana Wallet Adapter   Phantom and Solflare
                                                  connectivity

  Smart contracts         Rust, Anchor 0.30.1     Funding and settlement
                                                  instructions

  Blockchain              Solana Devnet           On-chain state and
                                                  transactions

  Token standard          Classic SPL Token       USDC contributions and
                                                  distributions

  Authentication          Supabase Auth           Wallet-based sign-in

  Supporting storage      Supabase                Application-side data
  -----------------------------------------------------------------------

## Core protocol capabilities

The Anchor program contains instructions covering the following areas:

### Entrepreneur proposals

-   Register entrepreneurs.
-   Submit funding proposals.
-   Specify funding targets and proposed profit-sharing terms.
-   Support platform-authority approval.

### Funding pools and contributions

-   Create pools from approved proposals.
-   Accept USDC contributions.
-   Track contributed capital and investor positions.
-   Enforce pool funding targets.

### Disbursement and settlement

-   Activate eligible pools.
-   Require entrepreneur and platform-authority authorization for
    disbursement.
-   Submit settlement information.
-   Require platform-authority approval before distribution claims.

### Claims, cancellation, and refunds

-   Calculate eligible investor distributions using the agreed terms.
-   Support eligible entrepreneur profit claims.
-   Cancel eligible pools before disbursement.
-   Allow investors to claim eligible refunds from cancelled pools.

These are protocol capabilities; see the status table below for what is
currently available in the frontend.

## Current status

MoonCreditFi has a deployed Solana Devnet program and a React/TanStack
application. An instruction existing in the program does not necessarily
mean a complete, tested user workflow exists in the app.

  ----------------------------------------------------------------------------------
  Area                    Available now           Current boundary
  ----------------------- ----------------------- ----------------------------------
  Wallet and accounts     Phantom/Solflare        Supabase Web3 sign-in and redirect
                          connection, Supabase    URLs must be enabled. App roles
                          Solana wallet sign-in,  are not on-chain permissions.
                          profile and role        
                          onboarding              

  Readiness               Authenticated           Optional AI assistance requires
                          business-readiness      server-side configuration.
                          checklist               Generated guidance is not
                                                  verification or financial advice.

  Funding pools           Devnet config, proposal The public opportunities page may
                          and pool reads;         show an empty state. Transactions
                          proposal submission;    require explicit wallet approval.
                          approved-pool creation; 
                          USDC contributions      

  Application data        Supabase schema         Apply migrations in
                          foundations for         `frontend/supabase/migrations/`. A
                          business profiles,      schema alone does not provide
                          proposals, private      trusted review, malware scanning,
                          document                notification delivery, or
                          metadata/storage,       transaction indexing.
                          reports, notifications, 
                          and transaction events  

  Protocol lifecycle      Anchor instructions for The frontend does not yet expose
                          authority decisions,    all these flows. End-to-end
                          activation,             lifecycle testing remains
                          disbursement,           outstanding.
                          settlement, claims,     
                          cancellation, and       
                          refunds                 

  Trust and reputation    Risk disclosures and a  No live reputation scoring,
                          foundation for future   independent business verification,
                          review                  audit, or Sharia certification.
  ----------------------------------------------------------------------------------

## Devnet configuration

  Setting          Value
  ---------------- ------------------------------------------------
  Network          Solana Devnet
  Program ID       `6LVAYFDRrTHSiHZqMWr4tybZNRi755HsoHgeku985pYx`
  USDC mint        `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`
  Token program    Classic SPL Token Program
  Anchor version   `0.30.1`

Useful links:

-   [MoonCreditFi program on Solana
    Explorer](https://explorer.solana.com/address/6LVAYFDRrTHSiHZqMWr4tybZNRi755HsoHgeku985pYx?cluster=devnet)
-   [Solana Devnet
    Explorer](https://explorer.solana.com/?cluster=devnet)
-   [Solana documentation](https://solana.com/docs)
-   [Anchor documentation](https://www.anchor-lang.com/)

## Repository structure

``` text
mooncreditfi/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── routes/
│   │   ├── lib/
│   │   │   ├── platform-capabilities.ts
│   │   │   └── mooncredit-program.ts
│   │   └── idl/
│   │       └── mooncreditfi.json
│   ├── supabase/
│   │   └── migrations/
│   ├── package.json
│   └── vite.config.ts
├── programs/
│   └── mooncreditfi/
│       └── src/
│           └── lib.rs
├── tests/
├── Anchor.toml
├── Cargo.toml
└── README.md
```

## Getting started

### Prerequisites

-   Node.js and npm
-   Yarn (used by the Anchor test script)
-   Rust and Cargo
-   Solana CLI
-   Anchor CLI `0.30.1`
-   Phantom or Solflare configured for Devnet
-   A Supabase project configured for wallet authentication

### 1. Install frontend dependencies

``` bash
cd frontend
npm ci
```

### 2. Configure environment variables

Create `frontend/.env.local`:

``` dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-public-publishable-key
```

In the Supabase Dashboard:

1.  Open **Authentication → Sign In / Providers → Web3 Wallet →
    Solana**.
2.  Enable Solana wallet sign-in.
3.  Add your local application URL to the allowed redirect URLs.
4.  Apply the SQL migrations in `frontend/supabase/migrations/` to the
    same Supabase project.

Keep service-role keys and AI provider keys on the server. Never expose
them through `VITE_` environment variables.

### 3. Start the frontend

``` bash
npm run dev
```

Open the URL printed by Vite. The funding workspace is available at:

``` text
http://localhost:3000/pools
```

The port may differ depending on your local Vite configuration.

### 4. Verify the frontend

``` bash
npm test
npm run lint
npm run build
```

### 5. Build and test the Solana program

From the repository root:

``` bash
npm install
anchor build
anchor test
```

For Devnet operations, explicitly select the cluster:

``` bash
solana config set --url devnet
solana address
solana balance
```

Only deploy after verifying the program ID, deployment keypair, upgrade
authority, and intended program binary.

## Security, trust, and limitations

MoonCreditFi separates authentication from financial authorization:

-   Wallet sign-in proves control of a wallet for an authenticated
    session.
-   A sign-in signature does not authorize a blockchain transaction.
-   Each financial transaction must be explicitly signed by the
    connected wallet.
-   Entrepreneur and investor roles are application-level selections,
    not automatic on-chain permissions.
-   Proposal approval is restricted to the platform authority.
-   Program-controlled token vaults manage pool funds.

### Known limitations

MoonCreditFi is experimental development software and has not been
independently audited.

-   No independent verification of business performance or reported
    settlement returns.
-   No automated identity, fraud, sanctions, or business-document
    verification.
-   No independent Sharia certification.
-   Single platform-authority governance.
-   Potential rounding dust from integer-based token calculations.
-   No on-chain emergency pause or funding expiry.
-   No Token-2022 support.
-   No production transaction indexer or complete authority/reviewer
    workflow.
-   Not every smart-contract instruction has a frontend workflow.

These limitations must be addressed before production financial use.

## Roadmap

This is a status-based roadmap, not a launch-date promise. A checked
item means implementation exists in the repository; it does not mean an
external service is configured, a workflow has passed end-to-end
testing, or the feature is ready for real funds.

### Completed: prototype foundations

-   [x] Deploy and configure the Anchor program for Solana Devnet and
    the configured six-decimal USDC mint.
-   [x] Implement protocol instructions for proposals, pool funding,
    activation, disbursement, settlement approval, distribution claims,
    cancellation, and refunds.
-   [x] Add Phantom/Solflare connection, Supabase Solana wallet sign-in,
    profile and role onboarding, and the business-readiness checklist.
-   [x] Connect the app to Devnet for proposal and pool reads, proposal
    submission, approved-pool creation, and USDC contributions.
-   [x] Add Supabase migration foundations for profiles, business and
    proposal records, private document storage, reports, notifications,
    and transaction-event records.

**Setup still required:** Supabase providers, redirect URLs, and
migrations must be configured for a local or hosted app. The migration
schemas do not provide the trusted server-side workers described below.

### Next: finish and verify the user journey

-   [ ] Add missing app workflows: authority proposal review, pool
    activation, capital disbursement, settlement submission and
    approval, investor claims, entrepreneur profit claims,
    cancellations, and refunds.
-   [ ] Test the complete lifecycle and failure cases, including
    authorization, pool state transitions, token accounts, rounding, and
    concurrent or repeated claims.
-   [ ] Connect each on-chain pool to its private business record using
    a documented, deterministic identifier. Do not present
    entrepreneur-submitted details as independently verified.
-   [ ] Ensure investor and entrepreneur workspaces show accurate pool
    terms, action availability, transaction status, and history. Show
    clear empty or unsupported states where data is unavailable.

### Then: provide trusted operational services

-   [ ] Build a server-side transaction indexer that confirms and
    decodes program activity, handles retries safely, and populates
    transaction-event records.
-   [ ] Build authorized reviewer tools and server-side workflows for
    proposal decisions, notification delivery, and auditable
    administrative actions.
-   [ ] Add document malware scanning and a controlled human-review
    process before treating submitted evidence as verified.
-   [ ] Establish due-diligence procedures and present reputation or
    verification signals only after their sources and review standards
    are defined.
-   [ ] Validate product discovery, disclosures, and reporting with
    prospective entrepreneurs and investors in the initial Ghana/Africa
    market.

### Before any production or real-funds pilot

-   [ ] Commission an independent smart-contract security audit and
    resolve findings.
-   [ ] Replace or constrain single-authority operations with reviewed,
    multi-signature governance.
-   [ ] Complete jurisdiction-specific legal, regulatory, privacy,
    operational, and qualified Sharia reviews.
-   [ ] Define dispute handling, incident response, monitoring,
    recovery, and user-protection procedures; address protocol gaps such
    as emergency controls and funding expiry.
-   [ ] Complete and document security, operational, legal, and support
    readiness gates.
-   [ ] Run a limited, supervised pilot only after those gates are met;
    measure results and adjust onboarding and disclosures before
    considering expansion.

### Later: grow based on evidence

-   [ ] Explore ecosystem integrations and additional markets only where
    validated demand, operational capacity, and local approvals support
    them.

> No real-funds launch is planned until the security, legal, governance,
> and operational prerequisites are satisfied.

## Vision

We believe access to capital should not be limited to businesses that
already have access to traditional financial institutions.

MoonCreditFi aims to create accessible funding infrastructure where
entrepreneurs can present opportunities, capital providers can
participate in structured partnerships, and supported funding operations
can be transparently tracked on-chain.

**Our goal is to make business funding more accessible, transparent, and
aligned with partnership-based financing.**

## Disclaimer

MoonCreditFi is currently a Devnet prototype. It is not a
production-ready financial service, investment platform, or audited
protocol. Do not deposit real funds. Devnet tokens have no real-world
monetary value.

Nothing in this repository constitutes investment, legal, financial, or
religious advice.

------------------------------------------------------------------------

::: {align="center"}
**MoonCreditFi --- Building a more transparent path from capital to
opportunity.**
:::
