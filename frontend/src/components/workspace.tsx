import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useState, type ComponentType, type FormEvent, type ReactNode } from "react";
import { createClientOnlyFn } from "@tanstack/react-start";
import { useWalletRuntimeReady } from "@/components/wallet/wallet-runtime-context";
import {
  ArrowUpRight,
  Building2,
  CircleAlert,
  ChevronDown,
  ChevronRight,
  FileCheck2,
  Handshake,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Bell,
  CircleUserRound,
  X,
} from "lucide-react";
import { SiSolana } from "react-icons/si";
import { Button } from "@/components/ui/button";
import { WalletConnectButton } from "@/components/wallet/wallet-connect";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  getMoonCreditProfile,
  saveMoonCreditProfile,
  type MoonCreditProfile,
  type MoonCreditRole,
} from "@/lib/account-profile";

const loadClientPools = createClientOnlyFn(async () => {
  const { installSolanaBuffer } = await import("@/lib/solana-buffer");
  installSolanaBuffer();
  return import("./pools-content.client");
});
const loadClientAdmin = createClientOnlyFn(async () => {
  const { installSolanaBuffer } = await import("@/lib/solana-buffer");
  installSolanaBuffer();
  return import("./admin-content.client");
});
const loadClientDashboard = createClientOnlyFn(async () => {
  const { installSolanaBuffer } = await import("@/lib/solana-buffer");
  installSolanaBuffer();
  return import("./dashboard-metrics.client");
});
const loadClientOpportunities = createClientOnlyFn(async () => {
  const { installSolanaBuffer } = await import("@/lib/solana-buffer");
  installSolanaBuffer();
  return import("./opportunities-content.client");
});

export function Workspace({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [roles, setRoles] = useState<MoonCreditRole[]>([]);
  const [accountName, setAccountName] = useState("Account");
  const [accountEmail, setAccountEmail] = useState("");
  const [AuthorityAdminLink, setAuthorityAdminLink] = useState<ComponentType | null>(null);
  const location = useLocation();
  const walletRuntimeReady = useWalletRuntimeReady();
  const navigationRoles: MoonCreditRole[] = signedIn ? roles : ["investor", "entrepreneur"];
  const entrepreneurWorkspace =
    location.pathname === "/entrepreneur" ||
    (location.pathname !== "/dashboard" &&
      roles.includes("entrepreneur") &&
      !roles.includes("investor"));
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const profile = getMoonCreditProfile(session?.user ?? null);
      setSignedIn(Boolean(session?.user));
      setRoles(profile?.roles ?? []);
      setAccountName(profile?.full_name || session?.user?.email || "Account");
      setAccountEmail(profile?.email || session?.user?.email || "");
    });
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!walletRuntimeReady) return;
    let active = true;
    void loadClientAdmin()
      .then((module) => {
        if (active) setAuthorityAdminLink(() => module.AuthorityAdminLink);
      })
      .catch((error) => console.error("Could not load admin navigation.", error));
    return () => {
      active = false;
    };
  }, [walletRuntimeReady]);
  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error(error.message);
      return;
    }
    window.location.assign("/auth");
  }
  return (
    <div className="workspace">
      <aside className={`workspace-sidebar ${open ? "is-open" : ""}`}>
        <Link to="/" className="brand workspace-brand">
          <img src="/favicon.png" alt="" width="34" height="34" />
          <span>
            MoonCredit<em>Fi</em>
          </span>
        </Link>
        <nav
          className="workspace-nav"
          aria-label="Application navigation"
          onClick={() => setOpen(false)}
        >
          <div className="workspace-nav-group">
            <p className="workspace-nav-group-label">YOUR WORKSPACES</p>
            {navigationRoles.map((role) =>
              role === "investor" ? (
                <Link
                  key={role}
                  to="/dashboard"
                  search={{ view: "overview" }}
                  className={location.pathname === "/dashboard" ? "selected" : ""}
                >
                  <LayoutDashboard />
                  Investor
                </Link>
              ) : (
                <Link
                  key={role}
                  to="/entrepreneur"
                  search={{ view: "overview" }}
                  className={location.pathname === "/entrepreneur" ? "selected" : ""}
                >
                  <Building2 />
                  Entrepreneur
                </Link>
              ),
            )}
          </div>
          <div className="workspace-nav-group">
            <p className="workspace-nav-group-label">EXPLORE</p>
            <Link to="/readiness" className={location.pathname === "/readiness" ? "selected" : ""}>
              <FileCheck2 />
              Readiness
            </Link>
            <Link
              to="/opportunities"
              className={location.pathname === "/opportunities" ? "selected" : ""}
            >
              <Search />
              Opportunities
            </Link>
            <Link to="/pools" className={location.pathname === "/pools" ? "selected" : ""}>
              <Handshake />
              Pool activity
            </Link>
            {AuthorityAdminLink && <AuthorityAdminLink />}
          </div>
        </nav>
        <div className="workspace-sidebar-bottom">
          <ShieldCheck />
          <strong>Trust Before Capital.</strong>
          <Link to="/">
            Back to MoonCreditFi <ArrowUpRight size={14} />
          </Link>
        </div>
      </aside>
      {open && (
        <Button
          variant="ghost"
          className="workspace-scrim"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      )}
      <div className="workspace-body">
        <header className="workspace-header">
          <div className="flex items-center gap-3">
            <Button
              className="workspace-menu"
              variant="ghost"
              size="icon"
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={open}
              onClick={() => setOpen((s) => !s)}
            >
              {open ? <X /> : <Menu />}
            </Button>
            <span className="network-badge">
              <SiSolana className="network-badge-icon" aria-hidden="true" />
              <span className="network-badge-label">Solana Devnet</span>
            </span>
          </div>
          <div className="workspace-header-actions">
            <WalletConnectButton requireAuthentication={!signedIn} showBalance />
            {signedIn && (
              <>
                {entrepreneurWorkspace ? (
                  <Link
                    to="/entrepreneur"
                    search={{ view: "notifications" }}
                    className="workspace-icon-link"
                    aria-label="Entrepreneur notifications"
                  >
                    <Bell aria-hidden="true" />
                  </Link>
                ) : (
                  <Link
                    to="/dashboard"
                    search={{ view: "notifications" }}
                    className="workspace-icon-link"
                    aria-label="Investor notifications"
                  >
                    <Bell aria-hidden="true" />
                  </Link>
                )}
                <details className="workspace-account-menu">
                  <summary aria-label="Open account menu">
                    <CircleUserRound aria-hidden="true" />
                    <span className="workspace-account-copy">
                      <strong>{accountName}</strong>
                      <small>{accountEmail}</small>
                    </span>
                    <ChevronDown className="workspace-account-chevron" aria-hidden="true" />
                  </summary>
                  <div className="workspace-account-panel">
                    {entrepreneurWorkspace ? (
                      <>
                        <Link to="/entrepreneur" search={{ view: "profile" }}>
                          <CircleUserRound aria-hidden="true" /> Profile
                        </Link>
                        <Link to="/entrepreneur" search={{ view: "settings" }}>
                          <ShieldCheck aria-hidden="true" /> Settings
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link to="/dashboard" search={{ view: "profile" }}>
                          <CircleUserRound aria-hidden="true" /> Profile
                        </Link>
                        <Link to="/dashboard" search={{ view: "settings" }}>
                          <ShieldCheck aria-hidden="true" /> Settings
                        </Link>
                      </>
                    )}
                    <button type="button" onClick={() => void signOut()}>
                      <LogOut aria-hidden="true" /> Sign out
                    </button>
                  </div>
                </details>
              </>
            )}
          </div>
        </header>
        <div className="workspace-network-note">
          <CircleAlert size={14} />
          <span>Solana Devnet · Test tokens have no real-world value.</span>
        </div>
        <main className="workspace-main">{children}</main>
        <footer className="workspace-footer">
          MoonCreditFi · Ethical finance. Earned trust.
          <span>
            Returns aren't guaranteed; capital is at risk. Pool actions require wallet approval.
          </span>
        </footer>
      </div>
    </div>
  );
}

export function WorkspaceTitle({
  eyebrow,
  title,
  description,
  children,
  className,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`workspace-title ${className ?? ""}`.trim()}>
      <div>
        <nav className="workspace-breadcrumbs" aria-label="Breadcrumb">
          <ol>
            <li>
              <Link to="/">MoonCreditFi</Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight />
            </li>
            <li aria-current="page">{eyebrow}</li>
          </ol>
        </nav>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
}

function AccountGate({
  title = "Records unavailable",
  description = "Required data integrations are not configured yet.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="workspace-empty account-gate">
      <div className="icon-tile">
        <LockKeyhole />
      </div>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

const investorViews = [
  "Overview",
  "Profile",
  "My Investments",
  "Transactions",
  "Notifications",
  "Settings",
];
const entrepreneurViews = [
  "Overview",
  "Profile",
  "My Businesses",
  "Business Documents",
  "Funding Proposals",
  "Business Reports",
  "Notifications",
  "Settings",
];
const viewKey = (label: string) => label.toLowerCase().replaceAll(" ", "-");
export function validateWorkspaceSearch(search: Record<string, unknown>): { view?: string } {
  const allowed = [...investorViews, ...entrepreneurViews].map(viewKey);
  return typeof search["view"] === "string" && allowed.includes(search["view"])
    ? { view: search["view"] }
    : {};
}

function AccountProfileView() {
  const [profile, setProfile] = useState<MoonCreditProfile | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      setProfile(getMoonCreditProfile(data.user));
    });
  }, []);

  function toggleRole(role: MoonCreditRole) {
    setProfile((current) =>
      current
        ? {
            ...current,
            roles: current.roles.includes(role)
              ? current.roles.filter((item) => item !== role)
              : [...current.roles, role],
          }
        : current,
    );
  }

  if (!profile)
    return (
      <AccountGate
        title="Complete your profile"
        description="Finish account setup before editing your profile and workspace roles."
      />
    );

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const currentProfile = profile;
    if (!currentProfile) return;
    if (currentProfile.roles.length === 0) {
      toast.error("Keep at least one role enabled.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const next: MoonCreditProfile = {
      ...currentProfile,
      full_name: String(form.get("full_name") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      country: String(form.get("country") ?? "").trim(),
      city: String(form.get("city") ?? "").trim(),
      profile_image: String(form.get("profile_image") ?? "").trim() || undefined,
      roles: currentProfile.roles,
    };
    if (!next.full_name || !next.email || !next.phone || !next.country || !next.city) {
      toast.error("Complete all required profile fields.");
      return;
    }
    setBusy(true);
    try {
      await saveMoonCreditProfile(next);
      setProfile(next);
      toast.success("Profile and roles saved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save profile.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="onboarding-layout" onSubmit={save}>
      <section className="onboarding-card">
        <h2>Profile details</h2>
        <div className="onboarding-fields">
          <label>
            <span>
              Full name <b>Required</b>
            </span>
            <input name="full_name" required defaultValue={profile.full_name} />
          </label>
          <label>
            <span>
              Email address <b>Required</b>
            </span>
            <input name="email" type="email" required defaultValue={profile.email} />
          </label>
          <label>
            <span>
              Phone number <b>Required</b>
            </span>
            <input name="phone" type="tel" required defaultValue={profile.phone} />
          </label>
          <label>
            <span>
              Country <b>Required</b>
            </span>
            <input name="country" required defaultValue={profile.country} />
          </label>
          <label>
            <span>
              City <b>Required</b>
            </span>
            <input name="city" required defaultValue={profile.city} />
          </label>
          <label>
            <span>
              Profile image URL <b>Optional</b>
            </span>
            <input name="profile_image" type="url" defaultValue={profile.profile_image ?? ""} />
          </label>
        </div>
      </section>
      <section className="onboarding-card">
        <h2>Your roles</h2>
        <div className="role-options">
          {(["entrepreneur", "investor"] as MoonCreditRole[]).map((role) => (
            <button
              key={role}
              type="button"
              className={profile.roles.includes(role) ? "role-option selected" : "role-option"}
              aria-pressed={profile.roles.includes(role)}
              onClick={() => toggleRole(role)}
            >
              <ShieldCheck />
              <strong>{role === "entrepreneur" ? "Entrepreneur" : "Investor"}</strong>
              <span>
                {role === "entrepreneur"
                  ? "Register businesses and seek financing."
                  : "Discover opportunities and contribute USDC."}
              </span>
            </button>
          ))}
        </div>
        <Button variant="gold" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save profile and roles"}
        </Button>
      </section>
    </form>
  );
}

export function DashboardContent({
  entrepreneur,
  view,
  onViewChange,
}: {
  entrepreneur: boolean;
  view: string;
  onViewChange: (view: string) => void;
}) {
  const views = entrepreneur ? entrepreneurViews : investorViews;
  const current = views.find((item) => viewKey(item) === view) ?? "Overview";
  const walletRuntimeReady = useWalletRuntimeReady();
  const [LiveDashboardMetrics, setLiveDashboardMetrics] = useState<ComponentType<{
    entrepreneur: boolean;
  }> | null>(null);
  useEffect(() => {
    if (!walletRuntimeReady) return;
    let active = true;
    void loadClientDashboard()
      .then((module) => {
        if (active) setLiveDashboardMetrics(() => module.DashboardMetrics);
      })
      .catch((error) => console.error("Could not load live dashboard metrics.", error));
    return () => {
      active = false;
    };
  }, [walletRuntimeReady]);
  return (
    <Workspace>
      <WorkspaceTitle
        eyebrow={entrepreneur ? "ENTREPRENEUR" : "INVESTOR"}
        title={
          current === "Overview"
            ? entrepreneur
              ? "Business overview"
              : "Portfolio overview"
            : current
        }
        description={
          entrepreneur
            ? "Your businesses, proposals and live funding activity."
            : "Your investment positions and verified pool activity."
        }
        className="workspace-dashboard-title"
      />
      <div
        className="workspace-tabs"
        role="tablist"
        aria-label={entrepreneur ? "Entrepreneur views" : "Investor views"}
      >
        {views.map((item) => (
          <Button
            key={item}
            id={`workspace-tab-${viewKey(item)}`}
            role="tab"
            aria-selected={item === current}
            aria-controls="workspace-view-panel"
            variant="nav"
            className={item === current ? "selected" : ""}
            onClick={() => onViewChange(viewKey(item))}
          >
            {item}
          </Button>
        ))}
      </div>
      <section
        className="workspace-view-panel"
        id="workspace-view-panel"
        role="tabpanel"
        aria-labelledby={`workspace-tab-${viewKey(current)}`}
        tabIndex={0}
      >
        {current === "Overview" ? (
          <>
            <div className="workspace-metrics" aria-live="polite">
              {LiveDashboardMetrics ? (
                <LiveDashboardMetrics entrepreneur={entrepreneur} />
              ) : (
                <p>Loading live wallet metrics…</p>
              )}
            </div>
            <div className="workspace-section-heading">
              <h2>{entrepreneur ? "Business activity" : "Portfolio activity"}</h2>
              <span>Current chain state</span>
            </div>
            <div className="workspace-empty workspace-activity-note">
              <CircleAlert aria-hidden="true" />
              <h2>Transaction history is not indexed</h2>
              <p>
                Portfolio totals above reflect current Solana account state. This deployment does
                not yet index wallet transaction history or settlement events.
              </p>
              <Button asChild variant="quiet">
                <Link to="/pools">
                  Review pool records <ArrowUpRight />
                </Link>
              </Button>
            </div>
            <div className="workspace-paths">
              <Link to="/opportunities">
                <div className="icon-tile">
                  <Search />
                </div>
                <div>
                  <h3>Opportunities</h3>
                  <p>Review live funding terms and contribute.</p>
                </div>
                <ArrowUpRight />
              </Link>
              <Link to="/pools">
                <div className="icon-tile">
                  <Handshake />
                </div>
                <div>
                  <h3>Pool activity</h3>
                  <p>Your positions and on-chain funding totals.</p>
                </div>
                <ArrowUpRight />
              </Link>
            </div>
          </>
        ) : current === "Profile" || current === "Settings" ? (
          <AccountProfileView />
        ) : current === "Business Documents" ? (
          <AccountGate
            title="Document upload unavailable"
            description="Secure storage is not configured."
          />
        ) : (
          <AccountGate
            title={`${current} unavailable`}
            description="Required backend or blockchain integrations are not configured. No data is fabricated."
          />
        )}
      </section>
    </Workspace>
  );
}

export function OpportunitiesContent() {
  const [ClientOpportunities, setClientOpportunities] = useState<ComponentType | null>(null);
  const walletRuntimeReady = useWalletRuntimeReady();

  useEffect(() => {
    if (!walletRuntimeReady) return;
    let active = true;
    void loadClientOpportunities()
      .then((module) => {
        if (active) setClientOpportunities(() => module.OpportunitiesContentClient);
      })
      .catch((error) => console.error("Could not load live opportunities.", error));
    return () => {
      active = false;
    };
  }, [walletRuntimeReady]);

  if (ClientOpportunities) return <ClientOpportunities />;
  return (
    <Workspace>
      <WorkspaceTitle
        eyebrow="INVESTOR WORKSPACE"
        title="Funding opportunities"
        description="Loading verified pool data from Solana Devnet."
      />
      <div className="workspace-empty" aria-live="polite">
        <div className="icon-tile">
          <Handshake />
        </div>
        <h2>Connecting to Solana Devnet</h2>
        <p>Live pool and funding information is read directly from the MoonCreditFi program.</p>
      </div>
    </Workspace>
  );
}

export function PoolsContent() {
  const [ClientPools, setClientPools] = useState<ComponentType | null>(null);
  const walletRuntimeReady = useWalletRuntimeReady();

  useEffect(() => {
    if (!walletRuntimeReady) return;
    let active = true;
    void loadClientPools()
      .then((module) => {
        if (active) setClientPools(() => module.PoolsContentClient);
      })
      .catch((error) => console.error("Could not load pool operations.", error));
    return () => {
      active = false;
    };
  }, [walletRuntimeReady]);

  if (ClientPools) return <ClientPools />;
  return (
    <Workspace>
      <WorkspaceTitle
        eyebrow="PROFIT SHARING"
        title="Mudarabah pools"
        description="Loading live Solana Devnet pool data."
      />
      <div className="workspace-empty" aria-live="polite">
        <div className="icon-tile">
          <Handshake />
        </div>
        <h2>Connecting to Solana Devnet</h2>
        <p>Pool and proposal records are loaded directly from the MoonCreditFi program.</p>
      </div>
    </Workspace>
  );
}
