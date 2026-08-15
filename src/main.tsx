import { FormEvent, ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "genlayer-js";
import { testnetBradbury } from "genlayer-js/chains";
import { TransactionStatus } from "genlayer-js/types";
import { BRADBURY_EXPLORER, configuredDeployment } from "./config";
import { classifyReceipt, ReceiptOutcome } from "./receipt";
import { SHOWCASE_TRANSACTIONS, ShowcaseTransaction } from "./showcase";
import "./styles.css";

const configuredAddress = import.meta.env.VITE_GOVORA_CONTRACT_ADDRESS as string | undefined;
const contractAddress = configuredDeployment(configuredAddress) ? configuredAddress : undefined;
const explorer = import.meta.env.VITE_GENLAYER_EXPLORER || BRADBURY_EXPLORER;
const readClient = createClient({ chain: testnetBradbury });
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
const LOCAL_TX_KEY = "govora:bradbury:transactions:v2";
const pages = ["Overview", "Proposals", "Obligations", "Members", "Activity", "Constitution"] as const;
type Page = (typeof pages)[number];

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
  consensus_fields?: string;
  leader_analysis_fields?: string;
  requires_obligations?: boolean;
  procedure?: { quorum_bps: number; approval_bps: number; rounds: number };
};
type Proposal = {
  id: string; title: string; description: string; type: string; action: string;
  proposer: string; recipient: string; amount: string; milestones: string;
  milestone_criteria: string[]; constitution_version: string; created_at?: string;
  status: string; review: Review; round: string; eligible_snapshot: string; for: string; against: string; abstain: string;
};
type Member = { address: string; display_name: string; roles: string; reputation: number };
type EvidenceEvaluation = { outcome?: string; criterion_result?: string; evidence_excerpt?: string; rationale?: string; failure_category?: string; source_url?: string; consensus_fields?: string; leader_analysis_fields?: string };
type Obligation = {
  id: string; proposal_id: string; beneficiary: string; amount: string; criteria: string;
  state: string; evidence_url: string; claimed_at?: string; release_semantics?: string; evaluation: EvidenceEvaluation;
};
type Activity = { kind: string; detail: string; actor: string; timestamp: string };
type AppData = { dao: Dao; constitution: Constitution; proposals: Proposal[]; members: Member[]; obligations: Obligation[]; activity: Activity[] };
type Notice = { tone: "success" | "error" | "info"; message: string; tx?: string };
type ReceiptRecord = ShowcaseTransaction & ReceiptOutcome & { consensus: string };

function parse<T>(raw: unknown, fallback: T): T {
  try { return typeof raw === "string" ? JSON.parse(raw) as T : fallback; }
  catch { return fallback; }
}
function short(value: string) { return value.length > 14 ? `${value.slice(0, 7)}…${value.slice(-5)}` : value; }
function gen(value: string) { return (Number(BigInt(value || "0")) / 1e18).toLocaleString(undefined, { maximumFractionDigits: 5 }); }
function bps(value?: number) { return value === undefined ? "—" : `${(value / 100).toFixed(value % 100 ? 2 : 0)}%`; }
function formatTime(value?: string) {
  if (!value) return "Recorded on Bradbury";
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}
function statusTone(status: string) {
  if (["FINALIZED", "EXECUTED", "COMPLETED", "COMPLIANT", "PASSED", "FINISHED_WITH_RETURN"].some(item => status.includes(item))) return "good";
  if (["ERROR", "FAILED", "BREACHED", "REJECTED", "UNDETERMINED"].some(item => status.includes(item))) return "bad";
  return "waiting";
}
function loadLocalTransactions(): ShowcaseTransaction[] {
  try {
    const value = JSON.parse(localStorage.getItem(LOCAL_TX_KEY) || "[]");
    return Array.isArray(value) ? value.filter(item => /^0x[0-9a-fA-F]{64}$/.test(item?.hash)) : [];
  } catch { return []; }
}
function saveLocalTransaction(transaction: ShowcaseTransaction) {
  const current = loadLocalTransactions().filter(item => item.hash.toLowerCase() !== transaction.hash.toLowerCase());
  localStorage.setItem(LOCAL_TX_KEY, JSON.stringify([transaction, ...current].slice(0, 40)));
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
      id, title: record.title || "Unavailable proposal", description: record.description || "", type: record.type || "UNKNOWN",
      action: record.action || "", proposer: record.proposer || "", recipient: record.recipient || "", amount: record.amount || "0",
      milestones: record.milestones || "0", milestone_criteria: Array.isArray(record.milestone_criteria) ? record.milestone_criteria : [],
      constitution_version: record.constitution_version || "", created_at: record.created_at, status: outer.status || "UNKNOWN",
      review: parse<Review>(outer.review, {}), round: outer.round || "0", eligible_snapshot: outer.eligible_snapshot || "0", for: outer.for || "0", against: outer.against || "0", abstain: outer.abstain || "0",
    };
  }));
  const members = await Promise.all(memberIds.map(async (address): Promise<Member> => ({
    address, ...parse<Omit<Member, "address">>(await call("get_member", [address]), { display_name: "Unknown", roles: "", reputation: 0 }),
  })));
  const obligations = await Promise.all(obligationIds.map(async (id): Promise<Obligation> => {
    const outer = parse<{ obligation?: string; evaluation?: string }>(await call("get_obligation", [id]), {});
    return {
      id, ...parse<Omit<Obligation, "id" | "evaluation">>(outer.obligation, {
        proposal_id: "", beneficiary: "", amount: "0", criteria: "", state: "UNKNOWN", evidence_url: "",
      }), evaluation: parse<EvidenceEvaluation>(outer.evaluation, {}),
    };
  }));
  return {
    dao: parse<Dao>(daoRaw, { name: "", symbol: "", description: "", constitution_version: "", policy: { templates: {} }, treasury: { deposited: "0", reserved: "0", released: "0" } }),
    constitution: parse<Constitution>(constitutionRaw, { version: "", text: "" }), proposals, members, obligations,
    activity: Array.isArray(activityRaw) ? activityRaw.map(item => parse<Activity>(item, { kind: "UNKNOWN", detail: "", actor: "", timestamp: "" })) : [],
  };
}

function CopyAddress({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return <span className="address" title={value}><code>{short(value)}</code><button type="button" onClick={() => {
    void navigator.clipboard.writeText(value); setCopied(true); window.setTimeout(() => setCopied(false), 1000);
  }}>{copied ? "Copied" : "Copy"}</button></span>;
}
function Pill({ children, value = String(children) }: { children: ReactNode; value?: string }) {
  return <span className={`pill ${statusTone(value)}`}><i />{children}</span>;
}
function SectionHead({ eyebrow, title, meta }: { eyebrow: string; title: string; meta?: ReactNode }) {
  return <div className="section-head"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div>{meta}</div>;
}

function App() {
  const [page, setPage] = useState<Page>("Overview");
  const [wallet, setWallet] = useState("");
  const [data, setData] = useState<AppData | null>(null);
  const [loading, setLoading] = useState(Boolean(contractAddress));
  const [receipts, setReceipts] = useState<ReceiptRecord[]>([]);
  const [notice, setNotice] = useState<Notice>({ tone: "info", message: contractAddress ? "Loading accepted Bradbury state…" : "Configure a verified Bradbury deployment." });

  const refreshState = useCallback(async (quiet = false) => {
    if (!contractAddress) return;
    if (!quiet) setLoading(true);
    try {
      setData(await readGovora());
      if (!quiet) setNotice({ tone: "success", message: "Live contract state loaded from Bradbury." });
    } catch (error) {
      if (!quiet) setNotice({ tone: "error", message: error instanceof Error ? error.message : "Unable to read Bradbury state." });
    } finally { if (!quiet) setLoading(false); }
  }, []);

  const refreshReceipts = useCallback(async () => {
    const merged = [...loadLocalTransactions(), ...SHOWCASE_TRANSACTIONS].filter((item, index, all) =>
      all.findIndex(other => other.hash.toLowerCase() === item.hash.toLowerCase()) === index,
    );
    const verified = await Promise.all(merged.map(async item => {
      try {
        const receipt: any = await readClient.getTransaction({ hash: item.hash as any });
        const outcome = classifyReceipt(receipt);
        return { ...item, ...outcome, consensus: String(receipt.resultName ?? receipt.result_name ?? "PENDING") } as ReceiptRecord;
      } catch { return null; }
    }));
    setReceipts(verified.filter((item): item is ReceiptRecord => item !== null));
  }, []);

  useEffect(() => {
    void refreshState(); void refreshReceipts();
    const timer = window.setInterval(() => { void refreshState(true); void refreshReceipts(); }, 12_000);
    return () => window.clearInterval(timer);
  }, [refreshState, refreshReceipts]);

  async function connect() {
    try {
      if (!window.ethereum) throw new Error("No GenLayer-compatible browser wallet was detected.");
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" }) as string[];
      if (!accounts?.[0]) throw new Error("Wallet did not return an account.");
      const chainHex = await window.ethereum.request({ method: "eth_chainId" }) as string;
      setWallet(accounts[0]);
      setNotice({ tone: Number.parseInt(chainHex, 16) === 4221 ? "success" : "info", message: Number.parseInt(chainHex, 16) === 4221 ? `Connected on Bradbury as ${short(accounts[0])}.` : `Connected as ${short(accounts[0])}; writes will request chain 4221.` });
    } catch (error) { setNotice({ tone: "error", message: error instanceof Error ? error.message : "Wallet connection failed." }); }
  }

  async function write(functionName: string, args: any[] = [], value = 0n, relatedId?: string) {
    let submittedHash: string | undefined;
    try {
      if (!contractAddress || !wallet || !window.ethereum) throw new Error("Connect a wallet before writing.");
      const client = createClient({ chain: testnetBradbury, account: wallet as `0x${string}`, provider: window.ethereum });
      await client.connect("testnetBradbury");
      setNotice({ tone: "info", message: `Confirm ${functionName.replaceAll("_", " ")} in your wallet…` });
      const hash = await client.writeContract({ address: contractAddress, functionName, args, value });
      submittedHash = hash;
      saveLocalTransaction({ hash, label: functionName.replaceAll("_", " "), actor: wallet, relatedId, submittedAt: new Date().toISOString() });
      await refreshReceipts();
      setNotice({ tone: "info", message: "Submitted; waiting for an accepted execution result.", tx: hash });
      let receipt: any;
      try { receipt = await readClient.waitForTransactionReceipt({ hash, status: TransactionStatus.ACCEPTED, interval: 1_000, retries: 240 }); }
      catch { receipt = await readClient.getTransaction({ hash }); }
      const outcome = classifyReceipt(receipt);
      if (outcome.kind === "failed") throw new Error(`${functionName} executed with an error.`);
      if (["unresolved", "pending"].includes(outcome.kind)) throw new Error(`${functionName} is ${outcome.lifecycle}; no state change is claimed.`);
      setNotice({ tone: outcome.kind === "finalized" ? "success" : "info", message: outcome.kind === "finalized" ? `${functionName} finalized with successful execution.` : `${functionName} accepted with successful execution; finality remains visible in the ledger.`, tx: hash });
      await Promise.all([refreshState(true), refreshReceipts()]);
    } catch (error) {
      setNotice({ tone: "error", message: error instanceof Error ? `${error.message} Inspect the linked receipt before retrying.` : `${functionName} failed.`, tx: submittedHash });
      throw error;
    }
  }

  async function submitProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const milestones = BigInt(String(form.get("milestones") || "0"));
    const criteria = String(form.get("criteria") || "").split(/\r?\n/).map(value => value.trim()).filter(Boolean);
    try {
      if (BigInt(criteria.length) !== milestones) throw new Error("Enter exactly one evidence criterion per milestone, one per line.");
      await write("create_proposal", [String(form.get("title")), String(form.get("description")), String(form.get("type")), String(form.get("action")), String(form.get("recipient") || "").trim() || ZERO_ADDRESS, BigInt(String(form.get("amount") || "0")), milestones, JSON.stringify(criteria)]);
      formElement.reset();
    } catch (error) { setNotice({ tone: "error", message: error instanceof Error ? error.message : "Proposal transaction failed." }); }
  }

  const treasury = data?.dao.treasury;
  const metrics = useMemo(() => [
    ["Available", treasury ? `${gen((BigInt(treasury.deposited) - BigInt(treasury.reserved) - BigInt(treasury.released)).toString())} GEN` : "—", "Unreserved treasury"],
    ["Members", data ? String(data.members.length) : "—", "Role registry"],
    ["Decisions", data ? String(data.proposals.length) : "—", "Proposal records"],
    ["Chain events", data ? String(data.activity.length) : "—", "Contract activity"],
  ], [data, treasury]);
  const member = data?.members.find(item => item.address.toLowerCase() === wallet.toLowerCase());

  return <div className="app-shell">
    <header className="topbar">
      <button className="wordmark" onClick={() => setPage("Overview")}><span>G</span><b>Govora</b><small>Accountable governance</small></button>
      <nav aria-label="Primary navigation">{pages.map(item => <button key={item} className={page === item ? "active" : ""} onClick={() => setPage(item)}>{item}</button>)}</nav>
      <button className="wallet-button" onClick={() => void connect()}><i />{wallet ? short(wallet) : "Connect wallet"}</button>
    </header>
    <main>
      <section className="network-strip"><span><i />Bradbury live</span><span>Chain 4221</span><span>Accepted state · receipt-aware finality</span><a href={`${explorer}/address/${contractAddress}`} target="_blank" rel="noreferrer">Contract ↗</a></section>
      <div className={`notice ${notice.tone}`}><span>{notice.message}</span>{notice.tx && <a href={`${explorer}/tx/${notice.tx}`} target="_blank" rel="noreferrer">Inspect receipt ↗</a>}</div>
      {!contractAddress ? <Empty title="Verified deployment required">Govora has no mock production fallback.</Empty> : <>
        {page === "Overview" && <Overview data={data} metrics={metrics} receipts={receipts} loading={loading} refresh={() => void Promise.all([refreshState(), refreshReceipts()])} navigate={setPage} />}
        {page === "Proposals" && <Proposals data={data} submit={submitProposal} write={write} />}
        {page === "Obligations" && <Obligations data={data} receipts={receipts} write={write} />}
        {page === "Members" && <Members data={data} wallet={wallet} member={member} write={write} />}
        {page === "Activity" && <ActivityLedger data={data} receipts={receipts} />}
        {page === "Constitution" && <ConstitutionView data={data} />}
      </>}
    </main>
    <footer><span>Govora v1.7.4 · Public Bradbury state</span><span>Frontend renders contract views and fetched receipts only.</span></footer>
  </div>;
}

function Empty({ title, children }: { title: string; children: ReactNode }) {
  return <section className="empty"><span>◇</span><h2>{title}</h2><p>{children}</p></section>;
}
function Metrics({ items }: { items: string[][] }) {
  return <section className="metrics">{items.map(([label, value, hint]) => <article key={label}><p>{label}</p><strong>{value}</strong><small>{hint}</small></article>)}</section>;
}
function Overview({ data, metrics, receipts, loading, refresh, navigate }: { data: AppData | null; metrics: string[][]; receipts: ReceiptRecord[]; loading: boolean; refresh: () => void; navigate: (page: Page) => void }) {
  const latest = data?.activity.at(-1);
  return <>
    <section className="hero">
      <div><p className="eyebrow">A DAO that must prove delivery</p><h1>Governance does not end when the vote passes.</h1><p>Govora binds constitutional review, member voting, milestone evidence and treasury release into one auditable Bradbury workflow.</p><div className="hero-actions"><button className="primary" onClick={() => navigate("Proposals")}>Inspect live decisions</button><button onClick={() => navigate("Activity")}>Open on-chain docket</button></div></div>
      <aside className="hero-proof"><div><span>Live contract</span><Pill value={data ? "FINALIZED" : "PENDING"}>{data ? "State indexed" : "Loading"}</Pill></div><h3>{data?.dao.name || "Reading Bradbury…"}</h3><p>{data?.dao.description}</p><dl><div><dt>Latest event</dt><dd>{latest?.kind || "—"}</dd></div><div><dt>Verified receipts</dt><dd>{receipts.length}</dd></div><div><dt>Constitution</dt><dd>v{data?.constitution.version || "—"}</dd></div></dl><button className="text-button" onClick={refresh}>{loading ? "Refreshing…" : "Refresh all sources ↻"}</button></aside>
    </section>
    <Metrics items={metrics} />
    <section className="split">
      <article className="card"><SectionHead eyebrow="Trust boundary" title="Why GenLayer is required" meta={<Pill value="FINALIZED">Consensus-critical</Pill>} /><p>A proposal can satisfy natural-language rules while still needing deterministic quorum and treasury controls. Validators decide only the bounded constitutional or evidence question; contract code routes categories, counts votes and moves state.</p><div className="flow"><span>Proposal</span><b>→</b><span>Validator review</span><b>→</b><span>Human vote</span><b>→</b><span>Evidence verdict</span><b>→</b><span>Release</span></div></article>
      <article className="card"><SectionHead eyebrow="Data provenance" title="No frontend-made analysis" /><p>Review rationale, applied clauses, evidence facts and verdicts appear only when returned by the deployed contract. Receipt status is fetched from Bradbury. Govora never converts a bare PASS/FAIL into invented prose.</p><a className="link" href={`${explorer}/address/${contractAddress}`} target="_blank" rel="noreferrer">Inspect deployed source and state ↗</a></article>
    </section>
    <section className="card"><SectionHead eyebrow="Recent verified transactions" title="Bradbury receipt rail" meta={<button className="text-button" onClick={() => navigate("Activity")}>View full docket →</button>} /><ReceiptTable receipts={receipts.slice(0, 5)} /></section>
  </>;
}

function Proposals({ data, submit, write }: { data: AppData | null; submit: (event: FormEvent<HTMLFormElement>) => Promise<void>; write: (name: string, args?: any[], value?: bigint, relatedId?: string) => Promise<void> }) {
  const act = (name: string, id: string, extra: any[] = []) => write(name, [id, ...extra], 0n, id).catch(() => undefined);
  return <>
    <SectionHead eyebrow="Decision room" title="Proposals and constitutional review" meta={<Pill value="FINALIZED">Contract state</Pill>} />
    <details className="composer"><summary>Create a Bradbury proposal <span>Real wallet transaction</span></summary><form onSubmit={submit}>
      <label>Title<input name="title" minLength={6} maxLength={160} required /></label><label>Type<select name="type"><option>GENERAL</option><option>GRANT</option><option>TREASURY</option><option>CONSTITUTION</option><option>MEMBERSHIP</option><option>PARAMETER</option><option>EMERGENCY</option></select></label>
      <label>Recipient<input name="recipient" placeholder="0x… for funded actions" /></label><label>AttoGEN<input name="amount" type="number" min="0" defaultValue="0" /></label><label>Milestones<input name="milestones" type="number" min="0" max="12" defaultValue="0" /></label>
      <label className="wide">Description<textarea name="description" minLength={20} maxLength={6000} required /></label><label className="wide">Requested action<textarea name="action" maxLength={1000} required /></label><label className="wide">Milestone evidence criteria <small>One specific, falsifiable criterion per line. Leave empty when milestones = 0.</small><textarea name="criteria" placeholder="Evidence page must show…" /></label><button className="primary">Create on-chain draft</button>
    </form></details>
    <div className="stack">{data?.proposals.slice().reverse().map(proposal => <article className="proposal" key={proposal.id}>
      <div className="proposal-top"><div><span className="proposal-id">{proposal.id} · {proposal.type}</span><h2>{proposal.title}</h2></div><Pill value={proposal.status}>{proposal.status.replaceAll("_", " ")}</Pill></div>
      <p>{proposal.description}</p><div className="proposal-meta"><span>Proposer <CopyAddress value={proposal.proposer} /></span><span>Round <b>{proposal.round}</b></span><span>Eligible snapshot <b>{proposal.eligible_snapshot}</b></span><span>Votes <b>{proposal.for} for · {proposal.against} against · {proposal.abstain} abstain</b></span><span>Budget <b>{gen(proposal.amount)} GEN</b></span></div>
      {proposal.milestone_criteria.length > 0 && <div className="criteria"><b>Binding milestone criteria</b>{proposal.milestone_criteria.map((item, index) => <span key={item}>{index + 1}. {item}</span>)}</div>}
      {proposal.review.decision && <ReviewOutput proposal={proposal} />}
      <div className="row-actions">{["DRAFT", "NEEDS_REVISION"].includes(proposal.status) && <button onClick={() => void act("submit_for_review", proposal.id)}>Submit validator review</button>}{["CONSTITUTION_COMPLIANT", "ROUND_PASSED"].includes(proposal.status) && <button onClick={() => void act("open_voting", proposal.id)}>Open voting</button>}{proposal.status === "VOTING_ACTIVE" && <><button onClick={() => void act("cast_vote", proposal.id, ["FOR"])}>Vote for</button><button onClick={() => void act("cast_vote", proposal.id, ["AGAINST"])}>Vote against</button><button onClick={() => void act("close_voting", proposal.id)}>Close voting</button></>}{proposal.status === "PASSED" && <button onClick={() => void act("execute_proposal", proposal.id)}>Execute proposal</button>}</div>
    </article>) || <Empty title="No proposals indexed">Create the first on-chain decision.</Empty>}</div>
  </>;
}

function ReviewOutput({ proposal }: { proposal: Proposal }) {
  const review = proposal.review;
  const receipt = SHOWCASE_TRANSACTIONS.find(item => item.relatedId === proposal.id && item.label.toLowerCase().includes("review"));
  return <div className="validator-output"><div className="validator-head"><span>GenLayer constitutional consensus</span><Pill value={review.decision || "PENDING"}>{review.decision}</Pill></div><div className="validator-grid"><div><small>Leader rationale stored by contract</small><p>{review.rationale || "No rationale stored."}</p></div><div><small>Leader-applied clauses</small><p>{review.applied_clauses || "No clause text stored."}</p></div>{review.blocking_issues && <div><small>Leader blocking issues</small><p>{review.blocking_issues}</p></div>}</div><div className="route"><span>Consensus fields <b>{review.consensus_fields || "decision|category|requires_obligations"}</b></span><span>Contract route <b>{review.category}</b></span><span>Obligations <b>{review.requires_obligations ? "Required" : "Not required"}</b></span><span>Quorum <b>{bps(review.procedure?.quorum_bps)}</b></span><span>Approval <b>{bps(review.procedure?.approval_bps)}</b></span></div><small className="provenance">Rendered verbatim from `get_proposal`. Validators independently compare the decision; narrative fields are explicitly identified as leader analysis, never frontend-authored consensus.</small>{receipt && <a className="link" href={`${explorer}/tx/${receipt.hash}`} target="_blank" rel="noreferrer">Verify consensus receipt ↗</a>}</div>;
}

function Obligations({ data, receipts, write }: { data: AppData | null; receipts: ReceiptRecord[]; write: (name: string, args?: any[], value?: bigint, relatedId?: string) => Promise<void> }) {
  return <><SectionHead eyebrow="Accountability" title="Milestone obligations" meta={<span>{data?.obligations.length || 0} tranches</span>} /><div className="stack">{data?.obligations.slice().reverse().map(item => <article className="obligation" key={item.id}>
    <div className="proposal-top"><div><span className="proposal-id">{item.id} · {item.proposal_id}</span><h2>{item.criteria}</h2></div><Pill value={item.state}>{item.state.replaceAll("_", " ")}</Pill></div><div className="proposal-meta"><span>Tranche <b>{gen(item.amount)} GEN</b></span><span>Beneficiary <CopyAddress value={item.beneficiary} /></span>{item.claimed_at && <span>Claimed <b>{formatTime(item.claimed_at)}</b></span>}</div>
    {item.evidence_url && <a className="evidence-link" href={item.evidence_url} target="_blank" rel="noreferrer"><span>Public evidence</span><b>{item.evidence_url}</b><i>↗</i></a>}{item.evaluation.outcome && <EvidenceOutput evaluation={item.evaluation} />}
    {["PENDING", "NEEDS_EVIDENCE"].includes(item.state) && <form className="claim-form" onSubmit={event => { event.preventDefault(); void write("claim_obligation", [item.id, String(new FormData(event.currentTarget).get("url"))], 0n, item.id); }}><label>Stable evidence URL<input name="url" type="url" required placeholder="https://github.com/…" /></label><button>Claim milestone</button></form>}
    <div className="row-actions">{item.state === "CLAIMED" && <button onClick={() => void write("evaluate_obligation", [item.id], 0n, item.id)}>Run validator evaluation</button>}{item.state === "COMPLETED_PENDING_FINALIZATION" && (() => { const evaluationReceipt = receipts.find(receipt => receipt.relatedId === item.id && receipt.label.toLowerCase().includes("evaluation") && receipt.execution === "FINISHED_WITH_RETURN"); return evaluationReceipt?.lifecycle === "FINALIZED" ? <button onClick={() => void write("release_obligation", [item.id], 0n, item.id)}>Commit EOA transfer at finality</button> : <span className="finality-lock">Release locked · evaluation receipt {evaluationReceipt?.lifecycle || "loading"}</span>; })()}{item.state === "RELEASE_COMMITTED_ON_FINALIZATION" && (() => { const releaseReceipt = receipts.find(receipt => receipt.relatedId === item.id && receipt.label.toLowerCase().includes("release")); return <span className="finality-lock">EOA transfer · parent {releaseReceipt?.lifecycle || "receipt loading"} · {releaseReceipt?.execution || "execution loading"}</span>; })()}</div>
  </article>) || <Empty title="No obligations indexed">Passed grants create independently releasable milestone tranches.</Empty>}</div></>;
}
function EvidenceOutput({ evaluation }: { evaluation: EvidenceEvaluation }) {
  return <div className="validator-output evidence"><div className="validator-head"><span>GenLayer evidence consensus</span><Pill value={evaluation.outcome || "PENDING"}>{evaluation.outcome}</Pill></div><div className="validator-grid"><div><small>Consensus criterion result</small><p>{evaluation.criterion_result}</p></div><div><small>Leader source-backed verbatim excerpt</small><p>{evaluation.evidence_excerpt}</p></div><div className="wide"><small>Leader rationale stored by contract</small><p>{evaluation.rationale}</p></div></div><div className="route"><span>Consensus fields <b>{evaluation.consensus_fields || "outcome|criterion_result"}</b></span>{evaluation.failure_category && <span>Failure category <b>{evaluation.failure_category}</b></span>}</div><small className="provenance">Rendered verbatim from `get_obligation`. Leader execution rejects excerpts absent from its fetched source; validators independently fetch and derive the material outcome/result. Excerpt and rationale are stored leader analysis, never frontend-authored consensus.</small></div>;
}

function Members({ data, wallet, member, write }: { data: AppData | null; wallet: string; member?: Member; write: (name: string, args?: any[], value?: bigint, relatedId?: string) => Promise<void> }) {
  return <><SectionHead eyebrow="People and power" title="On-chain member registry" meta={<span>{data?.members.length || 0} active members</span>} />
    {wallet && <section className="profile"><div><p className="eyebrow">Connected identity</p><h2>{member?.display_name || "Unregistered wallet"}</h2><CopyAddress value={wallet} /></div><div><small>Roles</small><p>{member?.roles.replaceAll("|", " · ") || "No DAO role"}</p></div><div><small>Stored reputation</small><strong>{member?.reputation ?? 0}</strong></div></section>}
    <section className="member-grid">{data?.members.map(item => <article key={item.address}><div className="avatar">{item.display_name.slice(0, 1).toUpperCase()}</div><div><h3>{item.display_name}</h3><CopyAddress value={item.address} /></div><div className="roles">{item.roles.split("|").map(role => <span key={role}>{role.replaceAll("_", " ")}</span>)}</div></article>)}</section>
    <section className="split"><details className="composer"><summary>Add member <span>Founder-gated</span></summary><form onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget); void write("add_member", [String(form.get("address")), String(form.get("name")), String(form.get("roles"))]); }}><label>Address<input name="address" pattern="0x[a-fA-F0-9]{40}" required /></label><label>Name<input name="name" minLength={2} required /></label><label className="wide">Roles<select name="roles"><option>MEMBER|VOTER</option><option>MEMBER|PROPOSER|VOTER</option><option>MEMBER|VOTER|DELEGATE</option></select></label><button>Add on-chain member</button></form></details><details className="composer"><summary>Delegate vote <span>Member write</span></summary><form onSubmit={event => { event.preventDefault(); void write("set_delegation", [String(new FormData(event.currentTarget).get("delegate"))]); }}><label className="wide">Delegate address<input name="delegate" pattern="0x[a-fA-F0-9]{40}" required /></label><button>Set delegation</button><button type="button" className="muted" onClick={() => void write("revoke_delegation")}>Revoke mine</button></form></details></section>
  </>;
}

function ActivityLedger({ data, receipts }: { data: AppData | null; receipts: ReceiptRecord[] }) {
  return <><SectionHead eyebrow="Proof, not screenshots" title="On-chain activity docket" meta={<Pill value="FINALIZED">Live Bradbury</Pill>} /><section className="card"><SectionHead eyebrow="Transaction lifecycle" title="Verified receipts" meta={<span>Auto-refresh · 12s</span>} /><ReceiptTable receipts={receipts} /></section><section className="card"><SectionHead eyebrow="Contract event log" title="State transition history" meta={<span>{data?.activity.length || 0} events</span>} /><div className="timeline">{data?.activity.slice().reverse().map((item, index) => <article key={`${item.timestamp}-${index}`}><span className="timeline-mark" /><div><Pill value={item.kind}>{item.kind.replaceAll("_", " ")}</Pill><h3>{item.detail}</h3><p><CopyAddress value={item.actor} /> · {formatTime(item.timestamp)}</p></div></article>)}</div></section></>;
}
function ReceiptTable({ receipts }: { receipts: ReceiptRecord[] }) {
  if (!receipts.length) return <div className="skeleton-list"><i /><i /><i /></div>;
  return <div className="receipt-table">{receipts.map(item => <article key={item.hash}><div><span className="tx-icon">↗</span><div><b>{item.label}</b><a href={`${explorer}/tx/${item.hash}`} target="_blank" rel="noreferrer">{short(item.hash)}</a></div></div><span>{item.relatedId || "Network"}</span><CopyAddress value={item.actor} /><div className="receipt-status"><Pill value={item.lifecycle}>{item.lifecycle}</Pill><small>{item.execution} · {item.consensus}</small></div></article>)}</div>;
}

function ConstitutionView({ data }: { data: AppData | null }) {
  return <><SectionHead eyebrow="Rules in force" title={`Constitution v${data?.constitution.version || "—"}`} meta={<Pill value="FINALIZED">On-chain text</Pill>} /><section className="constitution"><blockquote>{data?.constitution.text || "Loading constitution…"}</blockquote><div><h3>Deterministic policy templates</h3>{Object.entries(data?.dao.policy.templates || {}).map(([name, rule]) => <article key={name}><b>{name.replaceAll("_", " ")}</b><span>Quorum {bps(rule.quorum_bps)}</span><span>Approval {bps(rule.approval_bps)}</span><span>{rule.rounds} round{rule.rounds === 1 ? "" : "s"}</span></article>)}</div></section></>;
}

createRoot(document.getElementById("root")!).render(<App />);
