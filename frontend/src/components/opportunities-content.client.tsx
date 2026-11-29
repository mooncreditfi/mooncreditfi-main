import { useMemo, useState } from "react";
import { BN } from "@coral-xyz/anchor";
import {
  createAssociatedTokenAccountInstruction,
  getAssociatedTokenAddressSync,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { useAnchorWallet, useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import { Search, SlidersHorizontal } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Workspace, WorkspaceTitle } from "@/components/workspace";
import {
  moonCreditQueryKeys,
  usePools,
  useProgram,
  usePublicProposals,
} from "@/lib/use-mooncredit";
import { SOLANA_NETWORK } from "@/lib/platform-capabilities";
import { moonCreditProgramId, moonCreditUsdcMint, POSITION_SEED } from "@/lib/mooncredit-program";
import { parseUsdcAmount, validateContributionAmount } from "@/lib/pool-utils";
import { txToast } from "@/lib/tx-toast";

type LivePool = NonNullable<ReturnType<typeof usePools>["data"]>[number];

function formatUsdc(amount: BN) {
  const whole = amount.div(new BN(1_000_000)).toString();
  const fractional = amount.mod(new BN(1_000_000)).toString().padStart(6, "0").replace(/0+$/, "");
  return fractional ? `${whole}.${fractional}` : whole;
}
function statusName(status: string | Record<string, unknown>) {
  return typeof status === "string" ? status : (Object.keys(status)[0] ?? "Unknown");
}
function shortKey(value: string) {
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}
function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "The request failed. Please try again.";
}

export function OpportunitiesContentClient() {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const anchorWallet = useAnchorWallet();
  const program = useProgram();
  const queryClient = useQueryClient();
  const poolsQuery = usePools();
  const proposalsQuery = usePublicProposals();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [contributionAmounts, setContributionAmounts] = useState<Record<string, string>>({});
  const [pendingContribution, setPendingContribution] = useState<{
    pool: LivePool;
    amount: BN;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const pools = useMemo(() => poolsQuery.data ?? [], [poolsQuery.data]);
  const proposals = useMemo(() => proposalsQuery.data ?? [], [proposalsQuery.data]);
  const proposalByKey = useMemo(
    () => new Map(proposals.map((proposal) => [proposal.publicKey.toBase58(), proposal])),
    [proposals],
  );
  const loadError = poolsQuery.error ?? proposalsQuery.error;
  const loading = poolsQuery.isLoading || proposalsQuery.isLoading;
  const filteredPools = useMemo(() => {
    const query = search.trim().toLowerCase();
    return pools
      .filter(({ account, publicKey }) => {
        const status = statusName(account.status).toLowerCase();
        const remaining = account.fundingGoal.sub(account.totalContributed);
        const canContribute = status === "open" && remaining.gt(new BN(0));
        const matchesStatus =
          statusFilter === "all" || (statusFilter === "open" ? canContribute : !canContribute);
        const matchesQuery =
          !query ||
          `${publicKey.toBase58()} ${account.proposal.toBase58()}`.toLowerCase().includes(query);
        return matchesStatus && matchesQuery;
      })
      .sort((a, b) => {
        const aGoal = a.account.fundingGoal;
        const bGoal = b.account.fundingGoal;
        const aProgress = aGoal.isZero()
          ? 0
          : a.account.totalContributed.mul(new BN(10_000)).div(aGoal).toNumber();
        const bProgress = bGoal.isZero()
          ? 0
          : b.account.totalContributed.mul(new BN(10_000)).div(bGoal).toNumber();
        return bProgress - aProgress;
      });
  }, [pools, search, statusFilter]);

  function reviewContribution(pool: LivePool) {
    if (!publicKey || !anchorWallet) {
      toast.error("Connect a Solana wallet to contribute.");
      return;
    }
    let amount: BN;
    try {
      amount = parseUsdcAmount(contributionAmounts[pool.publicKey.toBase58()] ?? "");
    } catch (amountError) {
      toast.error(errorMessage(amountError));
      return;
    }
    const remaining = pool.account.fundingGoal.sub(pool.account.totalContributed);
    const validationError = validateContributionAmount(
      amount,
      remaining,
      statusName(pool.account.status).toLowerCase() === "open",
    );
    if (validationError) {
      toast.error(validationError);
      return;
    }
    setPendingContribution({ pool, amount });
  }

  async function contribute() {
    if (!pendingContribution || !publicKey || !anchorWallet) {
      toast.error("Connect a Solana wallet to contribute.");
      return;
    }
    const { pool, amount } = pendingContribution;
    setBusy(true);
    try {
      const investorTokenAccount = getAssociatedTokenAddressSync(moonCreditUsdcMint, publicKey);
      const position = PublicKey.findProgramAddressSync(
        [POSITION_SEED, pool.publicKey.toBuffer(), publicKey.toBuffer()],
        moonCreditProgramId,
      )[0];
      const transaction = new Transaction();
      const tokenAccountInfo = await connection.getAccountInfo(investorTokenAccount, "confirmed");
      if (!tokenAccountInfo) {
        transaction.add(
          createAssociatedTokenAccountInstruction(
            publicKey,
            investorTokenAccount,
            publicKey,
            moonCreditUsdcMint,
          ),
        );
      }
      const instruction = await program.methods
        .contribute(amount)
        .accounts({
          pool: pool.publicKey,
          position,
          investorTokenAccount,
          vault: pool.account.vault,
          usdcMint: moonCreditUsdcMint,
          investor: publicKey,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .instruction();
      transaction.add(instruction);
      const signature = await program.provider.sendAndConfirm?.(transaction);
      if (!signature) throw new Error("The Anchor provider cannot submit this transaction.");
      txToast(signature, `USDC contribution confirmed: ${shortKey(pool.publicKey.toBase58())}.`);
      setContributionAmounts((current) => ({
        ...current,
        [pool.publicKey.toBase58()]: "",
      }));
      setPendingContribution(null);
      await queryClient.invalidateQueries({ queryKey: moonCreditQueryKeys.all });
    } catch (contributeError) {
      toast.error(errorMessage(contributeError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Workspace>
      <WorkspaceTitle
        eyebrow="INVESTOR WORKSPACE"
        title="Funding opportunities"
        description="Review live Mudarabah terms, funding progress, and contribute directly to an opportunity."
      />
      <div className="workspace-section-heading">
        <h2>Pool discovery</h2>
        <span>
          {pools.length} on-chain {pools.length === 1 ? "pool" : "pools"} · {SOLANA_NETWORK}
        </span>
      </div>
      <div className="opportunity-filters" role="search" aria-label="Filter live pools">
        <label className="opportunity-search">
          <Search aria-hidden="true" />
          <span className="sr-only">Search pool or proposal address</span>
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search pool or proposal address"
          />
        </label>
        <label className="opportunity-status">
          <SlidersHorizontal aria-hidden="true" />
          <span className="sr-only">Pool status</span>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">All statuses</option>
            <option value="open">Open for funding</option>
            <option value="closed">Not accepting contributions</option>
          </select>
        </label>
      </div>
      {loading && <p aria-live="polite">Loading live pools from Solana…</p>}
      {loadError && (
        <div className="workspace-empty" role="alert">
          <h2>Could not load opportunities</h2>
          <p>
            {loadError instanceof Error
              ? loadError.message
              : "The Solana connection is unavailable."}
          </p>
          <Button
            variant="quiet"
            onClick={() => void Promise.all([poolsQuery.refetch(), proposalsQuery.refetch()])}
          >
            Retry
          </Button>
        </div>
      )}
      {!loading && !loadError && filteredPools.length === 0 && (
        <div className="workspace-empty">
          <h2>{pools.length ? "No matching pools" : "No live pools yet"}</h2>
          <p>
            {pools.length
              ? "Try a different address or status filter."
              : "Approved proposals become discoverable here after an entrepreneur creates a pool. No business descriptions are available from the current on-chain account schema."}
          </p>
          {pools.length > 0 && (
            <Button
              variant="quiet"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      )}
      {filteredPools.length > 0 && (
        <section className="opportunity-grid" aria-label="Live funding pools">
          {filteredPools.map(({ publicKey: poolPublicKey, account }) => {
            const goal = account.fundingGoal;
            const raised = account.totalContributed;
            const progress = goal.isZero()
              ? 0
              : Math.min(100, raised.mul(new BN(10_000)).div(goal).toNumber() / 100);
            const remaining = goal.sub(raised);
            const status = statusName(account.status);
            const canContribute = status.toLowerCase() === "open" && remaining.gt(new BN(0));
            const proposal = proposalByKey.get(account.proposal.toBase58());
            const investorShare = proposal
              ? `${((10_000 - proposal.account.entrepreneurProfitBps) / 100).toFixed(2).replace(/\.?0+$/, "")}%`
              : "Unavailable";
            const termDays = proposal?.account.termSeconds
              ? proposal.account.termSeconds.div(new BN(86_400)).toString()
              : null;
            const poolKey = poolPublicKey.toBase58();
            return (
              <article className="opportunity-card" key={poolKey}>
                <div className="opportunity-card-top">
                  <span className="eyebrow">MUDARABAH POOL</span>
                  <span className={`opportunity-status-badge ${canContribute ? "is-open" : ""}`}>
                    {remaining.isZero() && status.toLowerCase() === "open"
                      ? "Fully funded"
                      : status}
                  </span>
                </div>
                <h3>Pool {shortKey(poolKey)}</h3>
                <div className="opportunity-funding">
                  <div>
                    <span>Raised</span>
                    <strong>
                      {formatUsdc(raised)} <small>USDC</small>
                    </strong>
                  </div>
                  <div className="opportunity-funding-target">
                    <span>Target</span>
                    <strong>{formatUsdc(goal)} USDC</strong>
                  </div>
                </div>
                <div className="opportunity-progress-label">
                  <span>Funding progress</span>
                  <span>{progress.toFixed(1)}%</span>
                </div>
                <div
                  className="opportunity-progress"
                  role="progressbar"
                  aria-label={`Funding progress for pool ${shortKey(poolKey)}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progress)}
                >
                  <span style={{ width: `${progress}%` }} />
                </div>
                <div className="opportunity-card-foot">
                  <span>{formatUsdc(remaining)} USDC remaining</span>
                  <span>
                    {account.investorCount} {account.investorCount === 1 ? "investor" : "investors"}
                  </span>
                </div>
                <div className="opportunity-card-terms" aria-label="Investment terms">
                  <span>
                    <strong>{investorShare}</strong> investor profit share
                  </span>
                  {termDays && <span>{termDays}-day term</span>}
                </div>
                <p className="opportunity-address">
                  Proposal {shortKey(account.proposal.toBase58())}
                </p>
                {canContribute && (
                  <>
                    <label className="opportunity-contribution">
                      <span>Contribute USDC</span>
                      <div className="opportunity-contribution-controls">
                        <Input
                          type="number"
                          min="0.000001"
                          step="0.000001"
                          max={formatUsdc(remaining)}
                          value={contributionAmounts[poolKey] ?? ""}
                          onChange={(event) =>
                            setContributionAmounts((current) => ({
                              ...current,
                              [poolKey]: event.target.value,
                            }))
                          }
                          disabled={busy}
                          inputMode="decimal"
                          aria-label={`Contribution amount for pool ${shortKey(poolKey)} in USDC`}
                        />
                        {publicKey && anchorWallet ? (
                          <Button
                            type="button"
                            variant="gold"
                            disabled={busy}
                            onClick={() =>
                              reviewContribution({ publicKey: poolPublicKey, account })
                            }
                          >
                            Review contribution
                          </Button>
                        ) : (
                          <span className="wallet-action-hint">Connect wallet to contribute.</span>
                        )}
                      </div>
                    </label>
                  </>
                )}
              </article>
            );
          })}
        </section>
      )}
      <AlertDialog
        open={pendingContribution !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setPendingContribution(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm your USDC contribution</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingContribution && (
                <>
                  You are contributing {formatUsdc(pendingContribution.amount)} USDC to pool{" "}
                  {shortKey(pendingContribution.pool.publicKey.toBase58())} on Solana{" "}
                  {SOLANA_NETWORK}. Review the amount and pool before continuing. Your wallet will
                  ask you to approve the transaction; no funds move until you sign.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(event) => {
                event.preventDefault();
                void contribute();
              }}
            >
              {busy ? "Waiting for wallet…" : "Continue to wallet"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Workspace>
  );
}
