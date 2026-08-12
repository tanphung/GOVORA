import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "genlayer-js";
import { testnetBradbury } from "genlayer-js/chains";
import { TransactionStatus } from "genlayer-js/types";
import { BRADBURY_EXPLORER, configuredDeployment } from "./config";
import { classifyReceipt } from "./receipt";
import "./styles.css";

const configuredAddress = import.meta.env.VITE_GOVORA_CONTRACT_ADDRESS as string | undefined;
const contractAddress = configuredDeployment(configuredAddress) ? configuredAddress : undefined;
const explorer = import.meta.env.VITE_GENLAYER_EXPLORER || BRADBURY_EXPLORER;
const readClient = createClient({ chain: testnetBradbury });
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
const SHOWCASE_REVIEW_TXS: Record<string, string> = {
  "P-1": "0xd65c11267d2b78fc1dd4c2f53ffa758ded8edb44a8f9e877403f793d48136fe3",
  "P-2": "0x9db767e0d406fb57ea2f0909f7c73aa859785366c6ed776f9118d79ad68cdfef",
};
const navigation = ["Home", "Discover", "My Govora", "Overview", "Proposals", "Constitution", "Treasury", "Obligations", "Members & roles", "Delegation", "Activity", "Reputation", "Settings"];

type Dao = {
  name: string;
  symbol: string;
  description: string;
  constitution_version: string;
  policy: { templates: Record<string, { quorum_bps: number; approval_bps: number; rounds: number }> };
  treasury: { deposited: string; reserved: string; released: string };
};
type Constitution = { version: string; text: string };
type Review = {
  decision?: string;
  category?: string;
  applied_clauses?: string;
  blocking_issues?: string;
  rationale?: string;
  requires_obligations?: boolean;
  procedure?: { quorum_bps: number; approval_bps: number; rounds: number };
};
type Proposal = {
  id: string;
  title: string;
  description: string;
  type: string;
  action: string;
  proposer: string;
  recipient: string;
  amount: string;
  milestones: string;
  constitution_version: string;
  status: string;
  review: Review;
  round: string;
  for: string;
  against: string;
  abstain: string;
};
type Member = { address: string; display_name: string; roles: string; reputation: number };
type EvidenceEvaluation = {
  outcome?: string;
  criterion_result?: string;
  extracted_fact?: string;
  rationale?: string;
};
type Obligation = {
  id: string;
  proposal_id: string;
  beneficiary: string;
  amount: string;
  criteria: string;
  state: string;
  evidence_url: string;
  evaluation: EvidenceEvaluation;
};
type Activity = { kind: string; detail: string; actor: string; timestamp: string };
type AppData = { dao: Dao; constitution: Constitution; proposals: Proposal[]; members: Member[]; obligations: Obligation[]; activity: Activity[] };
type Notice = { tone: "success" | "error" | "info"; message: string; tx?: string };

function parse<T>(raw: unknown, fallback: T): T {
  try { return typeof raw === "string" ? JSON.parse(raw) as T : fallback; }
  catch { return fallback; }
}
function short(value: string) { return value.length > 14 ? `${value.slice(0, 7)}…${value.slice(-5)}` : value; }
function gen(value: string) { return (Number(BigInt(value || "0")) / 1e18).toLocaleString(undefined, { maximumFractionDigits: 4 }); }
function bps(value?: number) { return value === undefined ? "—" : `${(value / 100).toFixed(value % 100 ? 2 : 0)}%`; }
function CopyAddress({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return <span className="copy-address" title={value}><span className="mono">{short(value)}</span><button type="button" aria-label={`Copy address ${value}`} onClick={() => { void navigator.clipboard.writeText(value); setCopied(true); window.setTimeout(() => setCopied(false), 1200); }}>{copied ? "Copied" : "Copy"}</button></span>;
}

async function readGovora(): Promise<AppData> {
  if (!contractAddress) throw new Error("A verified Bradbury deployment address has not been configured.");
  const call = (functionName: string, args: any[] = []) =>
    readClient.readContract({ address: contractAddress, functionName, args }) as Promise<unknown>;
  const [daoRaw, constitutionRaw, proposalIdsRaw, memberIdsRaw, obligationIdsRaw, activityRaw] = await Promise.all([
    call("get_dao"), call("get_constitution"), call("get_ids", ["PROPOSALS"]),
    call("get_ids", ["MEMBERS"]), call("get_ids", ["OBLIGATIONS"]), call("get_activity"),
  ]);
  const proposalIds = Array.isArray(proposalIdsRaw) ? proposalIdsRaw.map(String) : [];
  const memberIds = Array.isArray(memberIdsRaw) ? memberIdsRaw.map(String) : [];
  const obligationIds = Array.isArray(obligationIdsRaw) ? obligationIdsRaw.map(String) : [];
  const proposals = await Promise.all(proposalIds.map(async (id): Promise<Proposal> => {
    const outer = parse<Record<string, string>>(await call("get_proposal", [id]), {});
    const record = parse<Partial<Proposal>>(outer.proposal, {});
    return {
      id, title: record.title || "Unavailable proposal title", description: record.description || "",
      type: record.type || "UNKNOWN", action: record.action || "", proposer: record.proposer || "",
      recipient: record.recipient || "", amount: record.amount || "0", milestones: record.milestones || "0",
      constitution_version: record.constitution_version || "", status: outer.status || "UNKNOWN",
      review: parse<Review>(outer.review, {}), round: outer.round || "0", for: outer.for || "0",
      against: outer.against || "0", abstain: outer.abstain || "0",
    };
  }));
  const members = await Promise.all(memberIds.map(async (address): Promise<Member> => ({
    address,
    ...parse<Omit<Member, "address">>(await call("get_member", [address]), { display_name: "Unknown", roles: "", reputation: 0 }),
  })));
  const obligations = await Promise.all(obligationIds.map(async (id): Promise<Obligation> => {
    const outer = parse<{ obligation?: string; evaluation?: string }>(await call("get_obligation", [id]), {});
    return {
      id,
      ...parse<Omit<Obligation, "id" | "evaluation">>(outer.obligation, {
        proposal_id: "", beneficiary: "", amount: "0", criteria: "", state: "UNKNOWN", evidence_url: "",
      }),
      evaluation: parse<EvidenceEvaluation>(outer.evaluation, {}),
    };
  }));
  return {
    dao: parse<Dao>(daoRaw, {
      name: "", symbol: "", description: "", constitution_version: "",
      policy: { templates: {} }, treasury: { deposited: "0", reserved: "0", released: "0" },
    }),
    constitution: parse<Constitution>(constitutionRaw, { version: "", text: "" }),
    proposals, members, obligations,
    activity: Array.isArray(activityRaw)
      ? activityRaw.map(item => parse<Activity>(item, { kind: "UNKNOWN", detail: "", actor: "", timestamp: "" }))
      : [],
  };
}

function App() {
  const [page, setPage] = useState("Home");
  const [wallet, setWallet] = useState("");
  const [data, setData] = useState<AppData | null>(null);
  const [loading, setLoading] = useState(Boolean(contractAddress));
  const [notice, setNotice] = useState<Notice>({
    tone: "info",
    message: contractAddress ? "Reading live accepted Bradbury state…" : "Configure a verified Bradbury contract to load Govora.",
  });
  const refresh = useCallback(async () => {
    if (!contractAddress) return;
    setLoading(true);
    try {
      setData(await readGovora());
      setNotice({ tone: "success", message: "Live accepted state loaded. Receipt finality is shown separately." });
    } catch (error) {
      setNotice({ tone: "error", message: error instanceof Error ? error.message : "Unable to read Bradbury state." });
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  async function connect() {
    try {
      if (!window.ethereum) throw new Error("No GenLayer-compatible browser wallet was detected.");
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" }) as string[];
      if (!accounts?.[0]) throw new Error("Wallet did not return an account.");
      setWallet(accounts[0]);
      const chainHex = await window.ethereum.request({ method: "eth_chainId" }) as string;
      const onBradbury = Number.parseInt(chainHex, 16) === 4221;
      setNotice({
        tone: onBradbury ? "success" : "info",
        message: onBradbury
          ? `Wallet connected on Bradbury: ${short(accounts[0])}.`
          : `Wallet connected: ${short(accounts[0])}. The next write will request Bradbury chain 4221.`,
      });
    } catch (error) {
      setNotice({ tone: "error", message: error instanceof Error ? error.message : "Wallet connection failed." });
    }
  }

  async function write(functionName: string, args: any[] = [], value = 0n) {
    let submittedHash: string | undefined;
    try {
      if (!contractAddress || !wallet || !window.ethereum) throw new Error("Connect a wallet before writing.");
      const client = createClient({ chain: testnetBradbury, account: wallet as `0x${string}`, provider: window.ethereum });
      await client.connect("testnetBradbury");
      setNotice({ tone: "info", message: `Confirm ${functionName} in your wallet…` });
      const hash = await client.writeContract({ address: contractAddress, functionName, args, value });
      submittedHash = hash;
      setNotice({ tone: "info", message: "Submitted; waiting for accepted execution result.", tx: hash });
      let receipt: any;
      try {
        receipt = await readClient.waitForTransactionReceipt({
          hash,
          status: TransactionStatus.ACCEPTED,
          interval: 1_000,
          retries: 240,
        });
      } catch {
        receipt = await readClient.getTransaction({ hash });
      }
      const outcome = classifyReceipt(receipt);
      if (outcome.kind === "failed") {
        throw new Error(`${functionName} executed with an error.`);
      }
      if (outcome.kind === "unresolved") {
        throw new Error(`${functionName} reached ${outcome.lifecycle}; no state change is claimed.`);
      }
      if (outcome.kind === "pending") {
        throw new Error(`${functionName} is still ${outcome.lifecycle}; wait before retrying.`);
      }
      setNotice({
        tone: outcome.kind === "finalized" ? "success" : "info",
        message: outcome.kind === "finalized"
          ? `${functionName} is finalized with successful execution.`
          : `${functionName} is accepted and executed; waiting for Bradbury finalization.`,
        tx: hash,
      });
      await refresh();
    } catch (error) {
      setNotice({
        tone: "error",
        message: error instanceof Error
          ? `${error.message} Check the wallet network and the linked receipt before retrying.`
          : `${functionName} failed. Check the wallet network before retrying.`,
        tx: submittedHash,
      });
      throw error;
    }
  }

  async function submitProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const recipient = String(form.get("recipient") || "").trim() || ZERO_ADDRESS;
    try {
      await write("create_proposal", [
        String(form.get("title")), String(form.get("description")), String(form.get("type")),
        String(form.get("action")), recipient, BigInt(String(form.get("amount") || "0")),
        BigInt(String(form.get("milestones") || "0")),
      ]);
      event.currentTarget.reset();
    } catch (error) {
      setNotice({ tone: "error", message: error instanceof Error ? error.message : "Proposal transaction failed." });
    }
  }

  const treasury = data?.dao.treasury;
  const metrics = useMemo(() => [
    ["Available treasury", treasury ? `${gen((BigInt(treasury.deposited) - BigInt(treasury.reserved) - BigInt(treasury.released)).toString())} GEN` : "—", "Deposited minus reserved and released"],
    ["Members", data ? String(data.members.length) : "—", "Live role registry"],
    ["Proposals", data ? String(data.proposals.length) : "—", "All on-chain lifecycle records"],
    ["Active obligations", data ? String(data.obligations.filter(item => !["COMPLETED", "BREACHED", "CANCELED"].includes(item.state)).length) : "—", "Milestone tranches awaiting resolution"],
  ], [data, treasury]);

  return <main className="shell">
    <aside><a className="brand" href="#top"><span>G</span><div>Govora<small>AI-native DAO OS</small></div></a><nav aria-label="Govora sections">{navigation.map(item => <button className={page === item ? "active" : ""} aria-current={page === item ? "page" : undefined} onClick={() => setPage(item)} key={item}>{item}</button>)}</nav><div className="network"><i /> Bradbury<br /><small>Chain 4221 · GEN</small></div></aside>
    <section className="content" id="top">
      <header><div><p className="eyebrow">{page}</p><h1>{data?.dao.name || "Constitutions that govern."}</h1><p className="subhead">{data?.dao.description || "From community decisions to accountable execution."}</p></div><div className="actions"><button className="ghost" onClick={() => void refresh()} disabled={loading}>{loading ? "Refreshing…" : "Refresh state"}</button><button className="primary" onClick={() => void connect()}>{wallet ? short(wallet) : "Connect wallet"}</button></div></header>
      <div className={`notice ${notice.tone}`}>{notice.message}{notice.tx && <a href={`${explorer}/tx/${notice.tx}`} target="_blank" rel="noreferrer">Receipt ↗</a>}</div>
      {!contractAddress ? <section className="empty"><h2>Deployment address required</h2><p>No production mock fallback is enabled.</p></section> : <>
        {page === "Home" && <Home data={data} setPage={setPage} />}
        {page === "Discover" && <Discover data={data} setPage={setPage} />}
        {page === "My Govora" && <MyGovora data={data} wallet={wallet} setPage={setPage} />}
        {page === "Overview" && <Overview metrics={metrics} data={data} setPage={setPage} />}
        {page === "Proposals" && <Proposals data={data} submitProposal={submitProposal} write={write} />}
        {page === "Constitution" && <ConstitutionView data={data} />}
        {page === "Treasury" && <TreasuryView data={data} write={write} />}
        {page === "Obligations" && <ObligationsView data={data} write={write} />}
        {page === "Members & roles" && <MembersView data={data} write={write} />}
        {page === "Delegation" && <DelegationView write={write} />}
        {page === "Activity" && <ActivityView data={data} />}
        {page === "Reputation" && <ReputationView data={data} />}
        {page === "Settings" && <SettingsView contract={contractAddress} />}
      </>}
    </section>
  </main>;
}

function Home({ data, setPage }: { data: AppData | null; setPage: (value: string) => void }) {
  return <><section className="hero"><p className="eyebrow">Public Bradbury application</p><h2>Governance does not end when the vote passes.</h2><p>Govora turns a natural-language constitution into bounded procedure before voting, then keeps approved grants accountable through independently verified milestone obligations.</p><div className="inline-actions"><button className="primary" onClick={() => setPage("Overview")}>Open live DAO</button><button onClick={() => setPage("Proposals")}>Inspect proposals</button><a href={`${explorer}/address/${contractAddress}`} target="_blank" rel="noreferrer">Verify contract ↗</a></div></section><section className="three"><article className="panel"><p className="eyebrow">1 · Interpret</p><h2>Constitutional review</h2><p>Validators independently evaluate constitutional compliance. Contract code deterministically selects the bounded category, obligation requirement, and numeric procedure.</p></article><article className="panel"><p className="eyebrow">2 · Govern</p><h2>Human voting</h2><p>Members vote with deterministic delegation weight, quorum, thresholds, rounds, and replay protection.</p></article><article className="panel"><p className="eyebrow">3 · Prove</p><h2>Accountable execution</h2><p>Each grant milestone remains a separate obligation until public evidence is adjudicated and any child transfer is verified.</p></article></section><section className="panel"><div className="panelhead"><h2>Live showcase</h2><span className="badge">{data ? "Bradbury indexed" : "Loading"}</span></div><div className="facts"><span>DAO <b>{data?.dao.name || "Loading…"}</b></span><span>Members <b>{data?.members.length ?? "—"}</b></span><span>Proposals <b>{data?.proposals.length ?? "—"}</b></span><span>Obligations <b>{data?.obligations.length ?? "—"}</b></span></div></section></>;
}

function Discover({ data, setPage }: { data: AppData | null; setPage: (value: string) => void }) {
  return <><section className="panel"><div className="panelhead"><h2>Verified DAO deployments</h2><span className="badge">No mock registry</span></div><p>Discovery lists only deployments configured and verified for this release. Govora v1.5 is a single-DAO operating instance, not an unverified factory.</p><article className="dao-card"><div><p className="eyebrow">Bradbury · chain 4221</p><h2>{data?.dao.name || "Loading deployment…"}</h2><p>{data?.dao.description}</p></div><div className="inline-actions"><button onClick={() => setPage("Overview")}>Open DAO</button><a href={`${explorer}/address/${contractAddress}`} target="_blank" rel="noreferrer">Explorer ↗</a></div></article></section><section className="panel"><div className="panelhead"><h2>Launch another DAO</h2><span className="badge amber">Operator workflow</span></div><p>This version deliberately does not pretend a browser factory exists. A founder deploys the reviewed contract with the reproducible command in the deployment guide, verifies schema and state, then adds its public address to the client.</p><a href="https://docs.genlayer.com/developers/intelligent-contracts/deploying/cli-deployment" target="_blank" rel="noreferrer">Official GenLayer deployment guide ↗</a></section></>;
}

function MyGovora({ data, wallet, setPage }: { data: AppData | null; wallet: string; setPage: (value: string) => void }) {
  const address = wallet.toLowerCase();
  const member = data?.members.find(item => item.address.toLowerCase() === address);
  const proposals = data?.proposals.filter(item => item.proposer.toLowerCase() === address) || [];
  const obligations = data?.obligations.filter(item => item.beneficiary.toLowerCase() === address) || [];
  if (!wallet) return <section className="empty"><h2>Connect a wallet for your dashboard</h2><p>Public DAO state remains readable without a wallet. Connection is used only to identify your roles and records or submit writes.</p></section>;
  return <><section className="panel"><div className="panelhead"><h2>Your Govora profile</h2><CopyAddress value={wallet} /></div><div className="facts"><span>Membership <b>{member ? "Active" : "Not registered"}</b></span><span>Roles <b>{member?.roles.replaceAll("|", " · ") || "—"}</b></span><span>Proposals authored <b>{proposals.length}</b></span><span>Assigned obligations <b>{obligations.length}</b></span></div></section><section className="two"><article className="panel"><h2>Your proposals</h2>{proposals.length ? proposals.map(item => <p key={item.id}><b>{item.id}</b> · {item.title} · {item.status}</p>) : <p>No proposal authored by this connected wallet.</p>}<button onClick={() => setPage("Proposals")}>Open proposals</button></article><article className="panel"><h2>Your obligations</h2>{obligations.length ? obligations.map(item => <p key={item.id}><b>{item.id}</b> · {gen(item.amount)} GEN · {item.state}</p>) : <p>No obligation assigned to this connected wallet.</p>}<button onClick={() => setPage("Obligations")}>Open obligations</button></article></section></>;
}

function Overview({ metrics, data, setPage }: { metrics: string[][]; data: AppData | null; setPage: (value: string) => void }) {
  return <><section className="metrics">{metrics.map(([label, value, hint]) => <article key={label}><p>{label}</p><strong>{value}</strong><small>{hint}</small></article>)}</section><section className="two"><article className="panel"><div className="panelhead"><h2>Constitution in force</h2><span className="badge">v{data?.dao.constitution_version || "—"}</span></div><p>{data?.constitution.text || "Loading constitution…"}</p><button onClick={() => setPage("Constitution")}>Inspect rules</button></article><article className="panel"><div className="panelhead"><h2>Consensus-critical review</h2><span className="badge amber">GenLayer sourced</span></div><p>The UI renders review fields stored by the Bradbury contract and links the real receipt. It does not generate validator analysis or extend a decision with synthetic prose.</p><a href={`${explorer}/tx/${SHOWCASE_REVIEW_TXS["P-1"]}`} target="_blank" rel="noreferrer">Open showcase consensus receipt ↗</a></article></section></>;
}

function Proposals({ data, submitProposal, write }: { data: AppData | null; submitProposal: (event: FormEvent<HTMLFormElement>) => Promise<void>; write: (name: string, args?: any[]) => Promise<void> }) {
  const action = (name: string, id: string, extra: any[] = []) => write(name, [id, ...extra]).catch(() => undefined);
  return <><section className="panel"><div className="panelhead"><h2>Create proposal</h2><span className="badge">Real Bradbury write</span></div><form onSubmit={submitProposal} className="proposal-form"><label>Title<input name="title" minLength={6} maxLength={160} required /></label><label>Type<select name="type"><option>GENERAL</option><option>TREASURY</option><option>GRANT</option><option>CONSTITUTION</option><option>MEMBERSHIP</option><option>PARAMETER</option><option>EMERGENCY</option></select></label><label>Recipient<input name="recipient" placeholder="0x… (for GEN actions)" /></label><label className="wide">Description<textarea name="description" minLength={20} maxLength={6000} required /></label><label className="wide">Requested action<textarea name="action" maxLength={1000} /></label><label>AttoGEN<input name="amount" type="number" min="0" defaultValue="0" /></label><label>Milestones<input name="milestones" type="number" min="0" defaultValue="0" /></label><button className="primary" type="submit">Create on-chain draft</button></form></section>
    {data?.proposals.map(proposal => <article className="panel" key={proposal.id}><div className="panelhead"><h2>{proposal.id} · {proposal.title}</h2><span className="badge">{proposal.status}</span></div><p>{proposal.description}</p><div className="facts"><span>Type <b>{proposal.type}</b></span><span>Round <b>{proposal.round}</b></span><span>For / against / abstain <b>{proposal.for} / {proposal.against} / {proposal.abstain}</b></span><span>Budget <b>{gen(proposal.amount)} GEN</b></span></div>{proposal.review.decision && <ReviewOutput proposal={proposal} />}<div className="inline-actions">{["DRAFT", "NEEDS_REVISION"].includes(proposal.status) && <button onClick={() => void action("submit_for_review", proposal.id)}>Submit AI review</button>}{["CONSTITUTION_COMPLIANT", "ROUND_PASSED"].includes(proposal.status) && <button onClick={() => void action("open_voting", proposal.id)}>Open voting</button>}{proposal.status === "VOTING_ACTIVE" && <><button onClick={() => void action("cast_vote", proposal.id, ["FOR"])}>Vote for</button><button onClick={() => void action("cast_vote", proposal.id, ["AGAINST"])}>Vote against</button><button onClick={() => void action("close_voting", proposal.id)}>Close vote</button></>}{proposal.status === "PASSED" && <button onClick={() => void action("execute_proposal", proposal.id)}>Execute</button>}</div></article>)}</>;
}

function ReviewOutput({ proposal }: { proposal: Proposal }) {
  const review = proposal.review;
  const receipt = SHOWCASE_REVIEW_TXS[proposal.id];
  return <div className="truth"><b>GenLayer on-chain review output</b><span>Decision: {review.decision}</span>{review.rationale && <span>Rationale: {review.rationale}</span>}{review.applied_clauses && <span>Applied clauses: {review.applied_clauses}</span>}{review.blocking_issues && <span>Blocking issues: {review.blocking_issues}</span>}<span>Deterministic contract route: {review.category} · obligations {review.requires_obligations ? "required" : "not required"}</span><span>Deterministic procedure: quorum {bps(review.procedure?.quorum_bps)} · approval {bps(review.procedure?.approval_bps)} · {review.procedure?.rounds ?? "—"} round(s)</span><small>Rationale and clause text are rendered verbatim from `get_proposal`. Validator consensus checks the material decision; the UI does not create or complete an explanation.</small>{receipt && <a href={`${explorer}/tx/${receipt}`} target="_blank" rel="noreferrer">Verify review receipt ↗</a>}</div>;
}

function ConstitutionView({ data }: { data: AppData | null }) {
  return <section className="panel module"><div className="panelhead"><h2>Constitution v{data?.constitution.version || "—"}</h2><span className="badge">On-chain</span></div><pre>{data?.constitution.text}</pre><div className="table">{Object.entries(data?.dao.policy.templates || {}).map(([name, rule]) => <div className="row" key={name}><b>{name}</b><span>Quorum {bps(rule.quorum_bps)}</span><span>Approval {bps(rule.approval_bps)}</span><span>{rule.rounds} round(s)</span><span>Bounded</span></div>)}</div></section>;
}
function TreasuryView({ data, write }: { data: AppData | null; write: (name: string, args?: any[], value?: bigint) => Promise<void> }) {
  const treasury = data?.dao.treasury;
  return <><section className="metrics"><article><p>Deposited</p><strong>{treasury ? gen(treasury.deposited) : "—"} GEN</strong></article><article><p>Reserved</p><strong>{treasury ? gen(treasury.reserved) : "—"} GEN</strong></article><article><p>Released</p><strong>{treasury ? gen(treasury.released) : "—"} GEN</strong></article></section><section className="panel"><div className="panelhead"><h2>Deposit test GEN</h2><span className="badge amber">Payable write</span></div><form className="proposal-form" onSubmit={event => { event.preventDefault(); const value = new FormData(event.currentTarget).get("value"); void write("deposit", [], BigInt(String(value || "0"))); }}><label>AttoGEN<input name="value" type="number" min="1" required /></label><button className="primary">Deposit</button></form><p>Reserved milestone funds remain controlled by Govora until adjudication finality and child-transfer verification.</p></section></>;
}
function ObligationsView({ data, write }: { data: AppData | null; write: (name: string, args?: any[]) => Promise<void> }) {
  return <>{data?.obligations.length ? data.obligations.map(item => <article className="panel" key={item.id}><div className="panelhead"><h2>{item.id} · {item.proposal_id}</h2><span className="badge">{item.state}</span></div><p>{item.criteria}</p><div className="facts"><span>Tranche <b>{gen(item.amount)} GEN</b></span><span>Beneficiary <CopyAddress value={item.beneficiary} /></span></div>{item.evidence_url && <a href={item.evidence_url} target="_blank" rel="noreferrer">Evidence ↗</a>}{item.evaluation.outcome && <EvidenceOutput evaluation={item.evaluation} />}<form className="proposal-form" onSubmit={event => { event.preventDefault(); void write("claim_obligation", [item.id, String(new FormData(event.currentTarget).get("url"))]); }}><label className="wide">Stable evidence URL<input name="url" type="url" required /></label><button className="primary">Claim milestone</button></form>{item.state === "CLAIMED" && <button onClick={() => void write("evaluate_obligation", [item.id])}>Run validator evaluation</button>}</article>) : <section className="empty">No obligation records are indexed yet.</section>}</>;
}

function EvidenceOutput({ evaluation }: { evaluation: EvidenceEvaluation }) {
  return <div className="truth"><b>GenLayer on-chain evidence evaluation</b><span>Outcome: {evaluation.outcome}</span><span>Criterion result: {evaluation.criterion_result}</span>{evaluation.extracted_fact && <span>Extracted fact: {evaluation.extracted_fact}</span>}{evaluation.rationale && <span>Rationale: {evaluation.rationale}</span>}<small>Every line above is rendered verbatim from `get_obligation`. Validators independently compare outcome and criterion result; the UI never expands PASS/FAIL into a conclusion.</small></div>;
}
function MembersView({ data, write }: { data: AppData | null; write: (name: string, args?: any[]) => Promise<void> }) {
  return <><section className="panel"><div className="panelhead"><h2>Auditable member registry</h2><span>{data?.members.length || 0} members</span></div><div className="table">{data?.members.map(member => <div className="row" key={member.address}><CopyAddress value={member.address} /><b>{member.display_name}</b><span>{member.roles.replaceAll("|", " · ")}</span><span>Rep {member.reputation}</span><span>Active</span></div>)}</div></section><section className="panel"><div className="panelhead"><h2>Add a member</h2><span className="badge">Founder-gated</span></div><form className="proposal-form" onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget); void write("add_member", [String(form.get("address")), String(form.get("name")), String(form.get("roles"))]); }}><label>Wallet address<input name="address" pattern="0x[a-fA-F0-9]{40}" required /></label><label>Display name<input name="name" minLength={2} maxLength={80} required /></label><label>Roles<select name="roles"><option>MEMBER|VOTER</option><option>MEMBER|PROPOSER|VOTER</option><option>MEMBER|VOTER|DELEGATE</option><option>MEMBER|TREASURY_STEWARD|VOTER</option></select></label><button className="primary">Add on-chain member</button></form></section></>;
}
function DelegationView({ write }: { write: (name: string, args?: any[]) => Promise<void> }) {
  return <section className="panel"><div className="panelhead"><h2>Voting delegation</h2><span className="badge">Weighted</span></div><p>Delegated members cannot vote directly. Incoming delegation adds deterministic vote weight, and reciprocal cycles are rejected.</p><form className="proposal-form" onSubmit={event => { event.preventDefault(); void write("set_delegation", [String(new FormData(event.currentTarget).get("delegate"))]); }}><label className="wide">Delegate address<input name="delegate" pattern="0x[a-fA-F0-9]{40}" required /></label><button className="primary">Delegate</button></form><button onClick={() => void write("revoke_delegation")}>Revoke my delegation</button></section>;
}
function ActivityView({ data }: { data: AppData | null }) {
  return <section className="panel"><div className="panelhead"><h2>Execution history</h2><span>{data?.activity.length || 0} events</span></div><div className="timeline">{data?.activity.slice().reverse().map((item, index) => <div className="event" key={`${item.timestamp}-${index}`}><span className="badge">{item.kind}</span><b>{item.detail}</b><small>{item.timestamp} · {short(item.actor)}</small></div>)}</div></section>;
}
function ReputationView({ data }: { data: AppData | null }) {
  return <section className="panel"><div className="panelhead"><h2>On-chain reputation field</h2><span className="badge">Scoring inactive</span></div><p>This release renders the stored reputation number only. It does not infer scores from participation, validator output, or social data.</p><div className="table">{data?.members.map(member => <div className="row" key={member.address}><b>{member.display_name}</b><span>{short(member.address)}</span><span>{member.reputation} points</span><span>On-chain value</span><span>No derived analysis</span></div>)}</div></section>;
}
function SettingsView({ contract }: { contract: string }) {
  return <section className="panel module"><div className="panelhead"><h2>Production deployment</h2><a href={`${explorer}/address/${contract}`} target="_blank" rel="noreferrer">Explorer ↗</a></div><div className="deployment-address"><span>Contract</span><CopyAddress value={contract} /></div><pre>{`Network: testnet-bradbury\nChain ID: 4221\nRead state: accepted\nWrites: execution verified; finalization shown separately`}</pre><div className="truth"><b>No secret material in the client</b><span>The build contains only public chain configuration, contract address, explorer URL, and a showcase receipt.</span></div></section>;
}

createRoot(document.getElementById("root")!).render(<App />);
