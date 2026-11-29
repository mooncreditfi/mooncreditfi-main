import { BN } from "@coral-xyz/anchor";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";
import { useAnchorWallet, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, SystemProgram, SYSVAR_RENT_PUBKEY, Transaction } from "@solana/web3.js";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  Clock3,
  ExternalLink,
  Handshake,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Workspace, WorkspaceTitle } from "@/components/workspace";
import { supabase } from "@/integrations/supabase/client";
import { getMoonCreditProfile } from "@/lib/account-profile";
import {
  CONFIG_SEED,
  ENTREPRENEUR_SEED,
  getMoonCreditProgramReadiness,
  moonCreditProgramId,
  moonCreditUsdcMint,
  POOL_SEED,
  PROPOSAL_SEED,
  REJECTION_SEED,
  VAULT_SEED,
} from "@/lib/mooncredit-program";
import { parseUsdcAmount } from "@/lib/pool-utils";
import { calculateInvestorPayout } from "@/lib/payouts";
import { SOLANA_NETWORK } from "@/lib/platform-capabilities";
import {
  moonCreditQueryKeys,
  useConfig,
  usePools,
  usePositions,
  useProgram,
  useProposals,
  useProposalRejections,
} from "@/lib/use-mooncredit";
import { txToast } from "@/lib/tx-toast";

type PoolProposal = NonNullable<ReturnType<typeof useProposals>["data"]>[number];
type LivePool = NonNullable<ReturnType<typeof usePools>["data"]>[number];
type LivePosition = NonNullable<ReturnType<typeof usePositions>["data"]>[number];

function formatUsdc(amount: BN): string {
  const whole = amount.div(new BN(1_000_000)).toString();
  const fractional = amount.mod(new BN(1_000_000)).toString().padStart(6, "0").replace(/0+$/, "");
  return fractional ? `${whole}.${fractional}` : whole;
}

function formatProfitShare(basisPoints: number): string {
  return `${(basisPoints / 100).toFixed(2).replace(/\.?0+$/, "")}%`;
}

function shortKey(key: PublicKey): string {
  const value = key.toBase58();
  return `${value.slice(0, 5)}…${value.slice(-5)}`;
}

function statusName(status: LivePool["account"]["status"]): string {
  if (typeof status === "string") return status;
  return Object.keys(status)[0] ?? "unknown";
}

function displayStatus(status: LivePool["account"]["status"]): string {
  return statusName(status)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (first) => first.toUpperCase());
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "The request failed. Please try again.";
}

function expectedInvestorPayout(pool: LivePool, position: LivePosition): BN | null {
  const status = statusName(pool.account.status).toLowerCase();
  if (status === "cancelled") return position.account.contributed;
  if (status !== "settled") return null;
  return calculateInvestorPayout(
    position.account.contributed,
    pool.account.totalContributed,
    pool.account.totalReturned,
    10_000 - pool.account.entrepreneurProfitBps,
  );
}

export function PoolsContentClient() {
  const { publicKey } = useWallet();
  const anchorWallet = useAnchorWallet();
  const program = useProgram();
  const queryClient = useQueryClient();
  const poolsQuery = usePools();
  const positionsQuery = usePositions(publicKey);
  const proposalsQuery = useProposals();
  const rejectionsQuery = useProposalRejections();
  const configQuery = useConfig();
  const pools = useMemo(() => poolsQuery.data ?? [], [poolsQuery.data]);
  const positions = useMemo(() => positionsQuery.data ?? [], [positionsQuery.data]);
  const proposals = proposalsQuery.data ?? [];
  const rejectedProposalKeys = useMemo(
    () => new Set((rejectionsQuery.data ?? []).map(({ account }) => account.proposal.toBase58())),
    [rejectionsQuery.data],
  );
  const loadError =
    poolsQuery.error ??
    positionsQuery.error ??
    proposalsQuery.error ??
    rejectionsQuery.error ??
    configQuery.error;
  const error = loadError ? errorMessage(loadError) : "";
  const loading =
    poolsQuery.isFetching ||
    positionsQuery.isFetching ||
    proposalsQuery.isFetching ||
    rejectionsQuery.isFetching ||
    configQuery.isFetching;
  const [busy, setBusy] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [recentSignature, setRecentSignature] = useState("");
  const [entrepreneurRole, setEntrepreneurRole] = useState(false);
  const [fundingGoal, setFundingGoal] = useState("");
  const [entrepreneurProfitBps, setEntrepreneurProfitBps] = useState("2000");
  const [termDays, setTermDays] = useState("90");

  async function refresh() {
    await Promise.all([
      poolsQuery.refetch(),
      proposalsQuery.refetch(),
      rejectionsQuery.refetch(),
      configQuery.refetch(),
    ]);
  }

  useEffect(() => {
    let active = true;
    const updateRole = (user: Parameters<typeof getMoonCreditProfile>[0]) => {
      if (active)
        setEntrepreneurRole(getMoonCreditProfile(user)?.roles.includes("entrepreneur") ?? false);
    };
    void supabase.auth
      .getUser()
      .then(({ data, error: authError }) => {
        if (authError) throw authError;
        updateRole(data.user);
      })
      .catch((authError: unknown) => {
        if (active) setProfileError(errorMessage(authError));
      });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      updateRole(session?.user ?? null);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function submitProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!publicKey || !anchorWallet) {
      toast.error("Connect a Solana wallet to submit a proposal.");
      return;
    }
    if (!entrepreneurRole) {
      toast.error("Select the entrepreneur role in your profile before submitting a proposal.");
      return;
    }
    let goal: BN;
    const share = Number(entrepreneurProfitBps);
    const businessTermDays = Number(termDays);
    try {
      goal = parseUsdcAmount(fundingGoal);
    } catch (amountError) {
      toast.error(errorMessage(amountError));
      return;
    }
    if (!Number.isInteger(share) || share < 0 || share > 10_000) {
      toast.error("Profit share must be between 0 and 10,000 basis points.");
      return;
    }
    if (!Number.isInteger(businessTermDays) || businessTermDays < 30 || businessTermDays > 365) {
      toast.error("Business term must be between 30 and 365 days.");
      return;
    }

    setBusy(true);
    try {
      const entrepreneurProfile = PublicKey.findProgramAddressSync(
        [ENTREPRENEUR_SEED, publicKey.toBuffer()],
        moonCreditProgramId,
      )[0];
      const existingProfile =
        await program.account.entrepreneurProfile.fetchNullable(entrepreneurProfile);
      const transaction = new Transaction();
      if (!existingProfile) {
        transaction.add(
          await program.methods
            .registerEntrepreneur()
            .accounts({
              entrepreneurProfile,
              entrepreneur: publicKey,
              systemProgram: SystemProgram.programId,
            })
            .instruction(),
        );
      }

      const businessId = Array.from(window.crypto.getRandomValues(new Uint8Array(32)));
      const proposalAddress = PublicKey.findProgramAddressSync(
        [PROPOSAL_SEED, publicKey.toBuffer(), Uint8Array.from(businessId)],
        moonCreditProgramId,
      )[0];
      transaction.add(
        await program.methods
          .createProposal(businessId, goal, share, new BN(businessTermDays * 24 * 60 * 60))
          .accounts({
            entrepreneurProfile,
            proposal: proposalAddress,
            entrepreneur: publicKey,
            systemProgram: SystemProgram.programId,
          })
          .instruction(),
      );
      const signature = await program.provider.sendAndConfirm?.(transaction);
      if (!signature) throw new Error("The Anchor provider cannot submit this transaction.");
      setRecentSignature(signature);
      txToast(
        signature,
        `Proposal submitted: ${shortKey(proposalAddress)}. It requires admin approval.`,
      );
      setFundingGoal("");
      await queryClient.invalidateQueries({ queryKey: moonCreditQueryKeys.all });
    } catch (submitError) {
      toast.error(errorMessage(submitError));
    } finally {
      setBusy(false);
    }
  }

  async function createPool(proposal: PoolProposal) {
    if (!publicKey || !anchorWallet) {
      toast.error("Connect and sign in with a wallet before creating a pool.");
      return;
    }
    if (!proposal.account.approved) {
      toast.error("A platform admin must approve this proposal before a pool can be created.");
      return;
    }
    if (proposal.account.termSeconds === null) {
      toast.error(
        "This legacy proposal has no recorded business term. Submit a new proposal to create a pool.",
      );
      return;
    }
    setBusy(true);
    try {
      const poolAddress = PublicKey.findProgramAddressSync(
        [POOL_SEED, proposal.publicKey.toBuffer()],
        moonCreditProgramId,
      )[0];
      const vaultAddress = PublicKey.findProgramAddressSync(
        [VAULT_SEED, poolAddress.toBuffer()],
        moonCreditProgramId,
      )[0];
      const signature = await program.methods
        .createPool()
        .accounts({
          config: PublicKey.findProgramAddressSync([CONFIG_SEED], moonCreditProgramId)[0],
          proposal: proposal.publicKey,
          rejection: PublicKey.findProgramAddressSync(
            [REJECTION_SEED, proposal.publicKey.toBuffer()],
            moonCreditProgramId,
          )[0],
          pool: poolAddress,
          vault: vaultAddress,
          usdcMint: moonCreditUsdcMint,
          entrepreneur: publicKey,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
          rent: SYSVAR_RENT_PUBKEY,
        })
        .rpc();
      setRecentSignature(signature);
      txToast(signature, `Pool created: ${shortKey(poolAddress)}.`);
      await queryClient.invalidateQueries({ queryKey: moonCreditQueryKeys.all });
    } catch (createError) {
      toast.error(errorMessage(createError));
    } finally {
      setBusy(false);
    }
  }

  const poolByProposal = useMemo(
    () => new Set(pools.map((pool) => pool.account.proposal.toBase58())),
    [pools],
  );
  const ownProposals = proposals;
  const readiness = getMoonCreditProgramReadiness();
  const profitShareBps = Number(entrepreneurProfitBps);
  const validProfitShare =
    Number.isInteger(profitShareBps) && profitShareBps >= 0 && profitShareBps <= 10_000;
  const profitSharePreview = validProfitShare ? formatProfitShare(profitShareBps) : "—";
  const openPoolCount = pools.filter(
    (pool) => statusName(pool.account.status).toLowerCase() === "open",
  ).length;
  const totalRaised = pools.reduce(
    (total, pool) => total.add(pool.account.totalContributed),
    new BN(0),
  );
  const totalTarget = pools.reduce((total, pool) => total.add(pool.account.fundingGoal), new BN(0));

  return (
    <Workspace>
      <WorkspaceTitle
        eyebrow="PROFIT SHARING"
        title="Pool activity and operations"
        description="Monitor on-chain funding, review your investor positions, and manage entrepreneur proposals."
      >
        <Button asChild type="button" variant="quiet">
          <Link to="/opportunities">
            Browse opportunities <ArrowUpRight aria-hidden="true" />
          </Link>
        </Button>
        <Button
          type="button"
          variant="quiet"
          onClick={() => void refresh()}
          disabled={loading || busy}
        >
          <RefreshCw className={loading ? "animate-spin" : ""} />
          Refresh
        </Button>
      </WorkspaceTitle>

      <section className="pool-overview" aria-label="Pool overview">
        <div className="pool-overview-heading">
          <div>
            <p className="eyebrow">LIVE ON-CHAIN ACTIVITY</p>
            <h2>Funding at a glance</h2>
            <p>Pool balances are read directly from the MoonCreditFi program.</p>
          </div>
          <span className="pool-network-chip">Solana {SOLANA_NETWORK} · USDC</span>
        </div>
        <div className="pool-summary-grid">
          <article className="pool-summary-card">
            <span>Live pools</span>
            <strong>{pools.length}</strong>
            <small>{openPoolCount} open for contributions</small>
          </article>
          <article className="pool-summary-card">
            <span>Total raised</span>
            <strong>{formatUsdc(totalRaised)}</strong>
            <small>USDC across all pools</small>
          </article>
          <article className="pool-summary-card">
            <span>Funding targets</span>
            <strong>{formatUsdc(totalTarget)}</strong>
            <small>USDC requested on-chain</small>
          </article>
        </div>
        <div className="pool-program-line">
          <span>Verified program</span>
          <a
            href={`https://explorer.solana.com/address/${moonCreditProgramId.toBase58()}?cluster=devnet`}
            target="_blank"
            rel="noreferrer"
          >
            {shortKey(moonCreditProgramId)} <ExternalLink aria-hidden="true" />
          </a>
          <span className="pool-program-divider" aria-hidden="true" />
          <span>USDC mint</span>
          <code>{shortKey(moonCreditUsdcMint)}</code>
        </div>
      </section>

      {!readiness.ready && <p className="risk-note">{readiness.reason}</p>}
      <p className="risk-note">
        <CircleAlert />
        No on-chain funding or settlement deadlines or default/refund flow are implemented.
      </p>
      {recentSignature && (
        <p className="risk-note">
          Latest transaction:{" "}
          <a
            href={`https://explorer.solana.com/tx/${recentSignature}?cluster=devnet`}
            target="_blank"
            rel="noreferrer"
          >
            View on Solana Explorer
          </a>
        </p>
      )}
      {error && (
        <div className="workspace-empty" role="alert">
          <h2>Could not load live pool data</h2>
          <p>{error}</p>
          <Button type="button" variant="quiet" onClick={() => void refresh()}>
            Retry
          </Button>
        </div>
      )}
      {!error && loading && <p aria-live="polite">Loading on-chain records…</p>}
      {!error && !loading && pools.length === 0 && (
        <div className="workspace-empty">
          <div className="icon-tile">
            <Handshake />
          </div>
          <h2>No live pools yet</h2>
          <p>
            Approved proposals create funding pools. Investors discover and contribute on
            Opportunities; this workspace tracks overall totals, positions, and entrepreneur
            proposals.
          </p>
        </div>
      )}
      <section className="positions-section" aria-labelledby="positions-title">
        <div className="positions-heading">
          <div>
            <p className="proposal-eyebrow">INVESTOR PORTFOLIO</p>
            <h2 id="positions-title">My positions</h2>
          </div>
          <span className="proposal-count">
            {positions.length} {positions.length === 1 ? "position" : "positions"}
          </span>
        </div>
        {!publicKey || positions.length === 0 ? (
          <div className="positions-empty" aria-live="polite">
            <span className="positions-empty-icon" aria-hidden="true">
              <Wallet />
            </span>
            <div>
              <h3>
                {positionsQuery.isFetching
                  ? "Loading your positions"
                  : publicKey
                    ? "No positions yet"
                    : "Connect your wallet"}
              </h3>
              <p>
                {positionsQuery.isFetching
                  ? "Checking on-chain contributions for this wallet."
                  : publicKey
                    ? "Your pool contributions and payout status will appear here."
                    : "Connect the wallet you used to contribute from the page header to view your on-chain positions."}
              </p>
            </div>
          </div>
        ) : (
          <div className="positions-table-wrap">
            <table className="positions-table">
              <thead>
                <tr>
                  <th scope="col">Pool</th>
                  <th scope="col">Status</th>
                  <th scope="col">Contributed</th>
                  <th scope="col">Claimed</th>
                  <th scope="col">Expected payout</th>
                </tr>
              </thead>
              <tbody>
                {positions.map((position) => {
                  const pool = pools.find((item) => item.publicKey.equals(position.account.pool));
                  const expected = pool ? expectedInvestorPayout(pool, position) : null;
                  return (
                    <tr key={position.publicKey.toBase58()}>
                      <td className="font-mono">{shortKey(position.account.pool)}</td>
                      <td>{pool ? displayStatus(pool.account.status) : "Unavailable"}</td>
                      <td>{formatUsdc(position.account.contributed)} USDC</td>
                      <td>{position.account.claimed ? "Claimed" : "Not claimed"}</td>
                      <td>{expected ? `${formatUsdc(expected)} USDC` : "Pending settlement"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="proposal-workspace" aria-labelledby="entrepreneur-proposals-title">
        <div className="proposal-workspace-heading">
          <div>
            <p className="proposal-eyebrow">FUNDING JOURNEY</p>
            <h2 id="entrepreneur-proposals-title">Entrepreneur proposals</h2>
            <p>Submit a request, follow its review, and create a pool after approval.</p>
          </div>
          <span className="proposal-review-badge">
            <ShieldCheck aria-hidden="true" />
            Platform admin review
          </span>
        </div>
        {!entrepreneurRole ? (
          <div className="workspace-empty entrepreneur-role-empty">
            <div className="icon-tile">
              <Handshake aria-hidden="true" />
            </div>
            <h2>Entrepreneur role required</h2>
            <p>
              Enable Entrepreneur in your account profile. One wallet sign-in applies to every role
              on your profile; proposal approval still requires the platform admin.
            </p>
            {profileError && <p role="alert">{profileError}</p>}
          </div>
        ) : (
          <div className="onboarding-layout proposal-layout">
            <form
              className="onboarding-card proposal-form"
              onSubmit={(event) => void submitProposal(event)}
            >
              <div className="proposal-card-heading">
                <span className="proposal-card-icon" aria-hidden="true">
                  <Handshake />
                </span>
                <div>
                  <p className="proposal-eyebrow">NEW REQUEST</p>
                  <h3>Submit a funding proposal</h3>
                  <p>Set the funding target and profit-sharing split.</p>
                </div>
              </div>
              <div className="proposal-schema-note">
                <span>What is recorded</span>
                <p>
                  The on-chain proposal stores your target, profit share, and wallet—not a business
                  description.
                </p>
              </div>
              <label className="proposal-field">
                <span>
                  Funding target <small>USDC</small>
                </span>
                <Input
                  type="number"
                  min="0.000001"
                  step="0.000001"
                  value={fundingGoal}
                  onChange={(event) => setFundingGoal(event.target.value)}
                  inputMode="decimal"
                  placeholder="1,000.00"
                  required
                  disabled={busy}
                />
                <small>Enter the amount you are requesting from contributors.</small>
              </label>
              <label className="proposal-field">
                <span>
                  Business term <small>Days</small>
                </span>
                <Input
                  type="number"
                  min="30"
                  max="365"
                  step="1"
                  value={termDays}
                  onChange={(event) => setTermDays(event.target.value)}
                  required
                  disabled={busy}
                />
                <small>Choose a term from 30 to 365 days.</small>
              </label>
              <label className="proposal-field">
                <span>
                  Entrepreneur profit share <small>Basis points</small>
                </span>
                <Input
                  type="number"
                  min="0"
                  max="10000"
                  step="1"
                  value={entrepreneurProfitBps}
                  onChange={(event) => setEntrepreneurProfitBps(event.target.value)}
                  required
                  disabled={busy}
                />
                <small>
                  100 basis points equal 1%. Current split: <strong>{profitSharePreview}</strong>
                </small>
              </label>
              <div className="proposal-steps" aria-label="Proposal process">
                <span className="is-current">
                  <b>01</b> Submit
                </span>
                <span>
                  <b>02</b> Admin review
                </span>
                <span>
                  <b>03</b> Create pool
                </span>
              </div>
              {publicKey && anchorWallet ? (
                <Button type="submit" variant="gold" disabled={busy || !readiness.ready}>
                  {busy ? "Submitting…" : "Submit for admin approval"}
                </Button>
              ) : (
                <p className="wallet-action-hint">
                  Connect and sign in from the page header to submit a proposal.
                </p>
              )}
            </form>

            <div className="onboarding-card proposal-list-panel">
              <div className="proposal-list-heading">
                <div>
                  <p className="proposal-eyebrow">ON-CHAIN RECORDS</p>
                  <h3>Your proposals</h3>
                </div>
                <span className="proposal-count">
                  {ownProposals.length} {ownProposals.length === 1 ? "request" : "requests"}
                </span>
              </div>
              {!publicKey || ownProposals.length === 0 ? (
                <div className="proposal-list-empty" aria-live="polite">
                  <span className="proposal-list-empty-icon" aria-hidden="true">
                    {proposalsQuery.isFetching ? <Clock3 /> : <Handshake />}
                  </span>
                  <h4>
                    {proposalsQuery.isFetching
                      ? "Loading proposals"
                      : publicKey
                        ? "No proposals yet"
                        : "Connect your wallet"}
                  </h4>
                  <p>
                    {proposalsQuery.isFetching
                      ? "Reading proposal records from the program."
                      : publicKey
                        ? "Submitted proposals and their next steps will appear here."
                        : "Your proposals are linked to the wallet that submitted them."}
                  </p>
                </div>
              ) : (
                <div className="proposal-list">
                  {ownProposals.map((proposal) => {
                    const key = proposal.publicKey.toBase58();
                    const hasPool = poolByProposal.has(key);
                    const rejected = rejectedProposalKeys.has(key);
                    const approved = proposal.account.approved;
                    const status = approved ? "approved" : rejected ? "rejected" : "pending";
                    const statusLabel = approved ? "Approved" : rejected ? "Rejected" : "In review";
                    const relatedPool = pools.find((pool) =>
                      pool.account.proposal.equals(proposal.publicKey),
                    );
                    return (
                      <article key={key} className="proposal-record">
                        <div className="proposal-record-heading">
                          <div>
                            <span className="proposal-record-label">FUNDING REQUEST</span>
                            <h4>Proposal {shortKey(proposal.publicKey)}</h4>
                          </div>
                          <span className={`proposal-status is-${status}`}>
                            {approved ? (
                              <CheckCircle2 aria-hidden="true" />
                            ) : (
                              <Clock3 aria-hidden="true" />
                            )}
                            {statusLabel}
                          </span>
                        </div>
                        <div className="proposal-record-metrics">
                          <div>
                            <span>Target</span>
                            <strong>{formatUsdc(proposal.account.fundingGoal)} USDC</strong>
                          </div>
                          <div>
                            <span>Entrepreneur share</span>
                            <strong>
                              {formatProfitShare(proposal.account.entrepreneurProfitBps)}
                            </strong>
                          </div>
                          <div>
                            <span>Term</span>
                            <strong>
                              {proposal.account.termSeconds === null
                                ? "Legacy record"
                                : `${proposal.account.termSeconds.div(new BN(86_400)).toString()} days`}
                            </strong>
                          </div>
                        </div>
                        <a
                          className="proposal-explorer-link"
                          href={`https://explorer.solana.com/address/${key}?cluster=devnet`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`View proposal ${shortKey(proposal.publicKey)} on Solana Explorer`}
                        >
                          View on Explorer <ExternalLink aria-hidden="true" />
                        </a>
                        {rejected && (
                          <p className="proposal-rejection-note">
                            The program records rejection status but does not store review notes or
                            revision instructions.
                          </p>
                        )}
                        {approved && !hasPool && (
                          <div className="proposal-next-step">
                            <p>Approved. Create a pool to open funding.</p>
                            <Button
                              type="button"
                              variant="gold"
                              disabled={busy}
                              onClick={() => void createPool(proposal)}
                            >
                              Create pool
                            </Button>
                          </div>
                        )}
                        {relatedPool && (
                          <div className="proposal-pool-created">
                            <CheckCircle2 aria-hidden="true" />
                            <span>Pool created</span>
                            <a
                              href={`https://explorer.solana.com/address/${relatedPool.publicKey.toBase58()}?cluster=devnet`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {shortKey(relatedPool.publicKey)} <ExternalLink aria-hidden="true" />
                            </a>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
      <p className="risk-note">
        <CircleAlert />
        This page uses Devnet USDC. Every financial instruction requires explicit wallet
        confirmation; no proposal or account role is auto-approved.
      </p>
    </Workspace>
  );
}
