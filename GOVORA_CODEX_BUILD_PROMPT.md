# CODEX BUILD PROMPT — GOVORA

## 0. Mission

Build **Govora**, a complete, polished, submission-ready **AI-native DAO Operating System on GenLayer**.

This is **not** a prototype, proof of concept, thin demo, renamed boilerplate, or a collection of disconnected contracts. Deliver a cohesive DApp that someone can realistically use to create and operate a DAO from end to end.

The defining product idea is:

> **Govora lets communities create DAOs whose natural-language constitution is actively enforced through GenLayer AI-validator consensus across proposal routing, constitutional review, and post-vote obligations.**

The product must combine familiar DAO functionality with a GenLayer-native governance model. AI must not be a chatbot, recommendation widget, proposal summary button, or superficial score. AI-validator consensus must own decisions that change the DAO’s real state.

Use the GenLayer skill already installed in the environment. Independently inspect the latest official GenLayer documentation and current toolchain before implementation. Do not rely on stale commands, package versions, RPC details, or assumptions. Use only current official GenLayer sources for protocol behavior and Bradbury deployment.

Do not stop after scaffolding or after one happy-path transaction. Continue until the repository, tests, documentation, production frontend build, and Bradbury deployment are complete and verified.

---

## 1. Product identity

### Name

**Govora**

### Product descriptor

**AI-Native DAO Operating System**

### Primary tagline

**From community decisions to accountable execution.**

### Supporting message

**Constitutions that govern, not just documents.**

### Positioning

Govora is a standalone DAO platform native to GenLayer. It is not a plugin for Snapshot, Safe, Tally, Aragon, DeXe, or another DAO stack. Those products are market validation and comparison points, not integration dependencies.

Govora must offer a complete DAO workflow:

1. Create a DAO.
2. Define and version a natural-language constitution.
3. Configure membership, roles, voting, delegation, and treasury rules.
4. Create proposals with explicit actions and evidence requirements.
5. Use GenLayer consensus to interpret the constitution and determine the proposal’s required governance process.
6. Let members vote under the resulting transparent rules.
7. Execute approved actions safely.
8. Track post-vote obligations and milestones.
9. Use GenLayer validators to independently verify real evidence for obligations.
10. Preserve a complete public execution and reputation history.

---

## 2. Non-negotiable product principles

### 2.1 AI must be consensus-critical

The GenLayer component must make decisions that affect actual state. At minimum, GenLayer consensus must be used for:

- Constitutional compliance review.
- Proposal classification and routing under the DAO constitution.
- Determining which governance procedure applies when qualitative rules are involved.
- Evaluating post-vote obligations against independently verifiable evidence.
- Producing a finalized adjudication record that changes proposal, obligation, treasury, or reputation state.

Do not build an AI assistant that merely advises users. Do not call an LLM off-chain and then trust a backend result.

### 2.2 Deterministic logic stays deterministic

Do not use AI for matters that can and should be enforced directly, including:

- Address and role authorization.
- Treasury balances and arithmetic.
- Vote counting.
- Quorum calculations.
- Voting start and end times.
- Duplicate-vote prevention.
- Delegation graph validity.
- Proposal action hashes.
- Replay protection.
- Deadline comparison.
- One-time execution rules.
- Whether an approved transaction payload was altered.

AI should interpret meaning and evidence. Code should enforce numbers, permissions, hashes, and state transitions.

### 2.3 Validators must verify the actual outcome

A validator must never accept a result merely because:

- It is valid JSON.
- Required keys exist.
- A score is within a range.
- A summary is non-empty.
- The leader used an approved enum.

Validators must independently apply the constitution and evaluation criteria. For obligations involving real-world facts, validators must independently fetch and inspect the referenced public sources or equivalent authoritative evidence.

### 2.4 No fabricated validator transparency

The interface must display all consensus information actually available from Bradbury, but must never invent private reasoning for a validator.

Present two clearly separated layers:

1. **Consensus rationale** — the detailed structured explanation accepted as the transaction result and stored or retrievable from the contract.
2. **Network validator metadata** — validator address, provider/model when exposed, vote, round, transaction status, receipt data, hashes, and appeal information.

If Bradbury does not expose prose written by each validator, do not render fake cards such as “Validator 2 reasoned that…”. Explicitly label what is a consensus-approved rationale and what is an individual validator vote.

### 2.5 No hidden AI rules

Before voting starts, members must be able to see:

- The proposal category.
- The constitution clauses applied.
- The required quorum.
- The approval threshold.
- The voting duration.
- Whether multiple rounds are required.
- Whether milestones or obligations are mandatory.
- Any constitutional conflicts or blocking issues.
- The evidence that will later be required.

The proposer must be able to revise a rejected or incomplete draft before it enters voting. AI must not reinterpret material terms after members have voted.

### 2.6 No paid infrastructure requirement

The product must be buildable and testable using free tooling, local resources, official Bradbury faucet funds, and free hosting tiers where available. Do not introduce a mandatory paid API, keeper service, database, indexer, or proprietary dependency.

### 2.7 Pull-based obligation checks

Do not require a paid keeper.

- A beneficiary may claim a milestone when complete.
- Any authorized or public caller may trigger an overdue check.
- The frontend must surface obligations requiring action.
- The deadline may pass without an automatic transaction; the state is resolved the next time an eligible caller invokes the check.

---

## 3. Target users

Design for these concrete user groups:

### DAO founder

Creates a DAO, chooses a governance template, writes the constitution, configures roles, and seeds the treasury.

### DAO member

Discovers DAOs, joins or is invited, reads proposals, delegates voting power, votes, and follows execution.

### Proposer

Creates a proposal, defines requested actions, links evidence, responds to constitutional review, and tracks voting and obligations.

### Delegate

Receives delegated voting power, maintains a public profile, votes, and builds an auditable participation record.

### Treasury steward

Monitors available and committed funds, approved actions, milestone reserves, completed transfers, and failed executions.

### Milestone beneficiary

Submits public evidence references and claims an obligation when the agreed result is complete.

### Public observer

Explores DAOs, constitutions, proposals, votes, validator consensus, treasury history, and member reputation without requiring write access.

---

## 4. Core product modules

The DApp must include all modules below as integrated product areas, not placeholder pages.

### 4.1 DAO Factory

Allow a user to create a functioning DAO through a guided flow.

Required configuration:

- DAO name, symbol, description, logo/avatar, and public links.
- Membership model.
- Initial members and roles.
- Governance template.
- Voting settings and allowed ranges.
- Delegation policy.
- Treasury initialization.
- Constitution text.
- Initial constitution clause extraction and confirmation.
- Optional sample proposal creation after launch.

Provide sensible templates such as:

- Community DAO.
- Grant DAO.
- Protocol governance DAO.
- Investment/research collective.

Templates are starting configurations, not separate thin products.

### 4.2 DAO discovery

Create a polished public discovery experience with:

- Search.
- Filters.
- Sorting.
- DAO cards with meaningful metrics.
- Featured or recently active DAOs.
- Governance type.
- Member count.
- Active proposals.
- Treasury balance.
- Constitution version.
- Completion/accountability rate.

Include proper empty, loading, error, and disconnected-wallet states.

### 4.3 DAO overview

Each DAO must have a coherent home page containing:

- Purpose and description.
- Constitution summary and current version.
- Governance configuration.
- Member and role overview.
- Treasury summary.
- Active proposals.
- Upcoming and overdue obligations.
- Recent execution history.
- Consensus activity.
- Public reputation/accountability metrics.

### 4.4 Members and roles

Support a clear role and permission system.

At minimum include:

- Founder or initial administrator.
- Member.
- Proposer.
- Voter.
- Delegate.
- Treasury steward/executor where applicable.
- Constitution steward or reviewer if enabled by the DAO.

Requirements:

- Role assignment must be auditable.
- Role changes must follow DAO rules and, where material, occur through proposals.
- The UI must clearly explain what each role can do.
- Prevent privilege escalation and unauthorized direct changes.
- Show current roles, historical changes, and relevant proposal links.

### 4.5 Treasury

Provide a real Bradbury GEN treasury experience.

Required capabilities:

- Deposit GEN.
- View available balance.
- View funds reserved for approved proposals and obligations.
- View committed, released, returned, and pending amounts.
- Create treasury transfer actions through proposals.
- Prevent overspending and double execution.
- Release milestone tranches only after the corresponding adjudication is finalized.
- Show transaction hashes and lifecycle statuses.
- Clearly separate accepted state from finalized state.

The dashboard must make treasury accounting understandable at a glance.

### 4.6 Constitution

The constitution is Govora’s central differentiator.

Required capabilities:

- Natural-language constitution editor.
- Version history.
- Clause identifiers.
- Structured clause view.
- Human confirmation of extracted clauses.
- Diff between versions.
- Constitution amendments only through the configured governance process.
- Active version attached to each proposal at submission time.
- Past proposals remain linked to the constitution version under which they were assessed.

Support qualitative clauses such as:

- Large treasury grants must use staged payments and independent evidence.
- Constitution changes require a supermajority and two voting rounds.
- Emergency powers must expire after a fixed duration.
- Proposals affecting a named protected area require additional review.
- Public deliverables must remain accessible for a defined period.

The system must clearly distinguish enforceable structured parameters from clauses that require GenLayer interpretation.

### 4.7 Proposals

Support a complete proposal lifecycle.

Proposal types must include at least:

- General governance decision.
- Treasury transfer.
- Grant with obligations/milestones.
- Constitution amendment.
- Membership or role change.
- Parameter/configuration change.

Proposal creation must capture:

- Title.
- Plain-language description.
- Motivation.
- Requested actions.
- Budget and recipients if applicable.
- Evidence references.
- Proposed milestones and deadlines.
- Risks and dependencies.
- Discussion period if enabled.

Lifecycle:

- Draft.
- Submitted for constitutional review.
- Needs revision.
- Constitution compliant and classified.
- Voting scheduled.
- Voting active.
- Passed or rejected.
- Awaiting finalization.
- Executable or partially executable.
- Obligations active.
- Completed, breached, canceled, expired, or unresolved.

A proposal detail page must show the entire lifecycle in one timeline.

### 4.8 GenLayer constitutional review and proposal routing

When a draft is submitted for review, GenLayer validators must independently determine:

- Whether the proposal is sufficiently clear to be voted on.
- Which proposal category applies.
- Which constitution clauses are relevant.
- Whether the proposal conflicts with the active constitution.
- Which configured governance procedure is required.
- Whether milestone obligations are mandatory.
- Whether additional evidence or clarification is needed.

The final structured result must include:

- Decision status.
- Proposal category.
- Constitution version.
- Applied clause identifiers.
- Clause-by-clause findings.
- Required governance procedure.
- Required quorum and approval rule, selected only from ranges/templates authorized by the DAO.
- Required number of voting rounds.
- Required obligations or evidence classes.
- Blocking issues.
- Detailed consensus rationale.
- Uncertainty or insufficient-evidence flags.

Do not allow the model to invent arbitrary governance parameters outside the DAO’s configured policy boundaries.

### 4.9 Voting

Voting must be complete and credible.

Support at least:

- One-member-one-vote.
- Token/weight-based voting where available in the Govora model.
- Reputation-weighted voting as an optional DAO configuration.

Required features:

- Quorum.
- Simple majority and supermajority.
- Voting periods.
- For, against, and abstain.
- Snapshot of eligible voting power at the correct stage.
- Duplicate-vote prevention.
- Clear vote receipts.
- Real-time progress.
- Final result calculation.
- Multi-round flow for constitution amendments when required.
- Transparent rule explanation on every proposal.

Do not use AI to count votes or decide the winner.

### 4.10 Delegation

Delegation must be a genuine feature, not a static profile field.

Required capabilities:

- Delegate and revoke.
- View current incoming and outgoing delegation.
- Prevent invalid cycles or ambiguous delegation behavior.
- Define how delegation interacts with proposal snapshots.
- Delegate profile with voting participation and rationale history.
- Show whether a vote was cast directly or through delegated power.
- Preserve audit history.

### 4.11 Obligations and milestones

Approved proposals may create obligations that survive the initial execution.

Each obligation must include:

- Proposal ID.
- Beneficiary/responsible party.
- Human-readable condition.
- Structured evaluation criteria.
- Public evidence sources or permitted source types.
- Deadline.
- Grace period if configured.
- Reserved treasury amount or permission consequence.
- Current state.
- Claim history.
- Evaluation transaction history.
- Final outcome and rationale.

Required states should cover:

- Pending.
- Claimable.
- Claimed.
- Under review.
- Completed.
- Partially completed if the proposal explicitly allows partial outcomes.
- Needs evidence.
- Overdue.
- Breached.
- Canceled.
- Undetermined.

Required flow:

1. Proposal passes.
2. Initial deterministic action executes.
3. Reserved funds or permissions remain controlled by Govora.
4. Beneficiary submits evidence references when ready, or another caller checks after the deadline.
5. Validators independently inspect public evidence.
6. A structured verdict reaches consensus.
7. Only after finalization does Govora release, return, expire, or update the relevant state.

Do not promise that Govora can claw back funds already transferred to an uncontrolled external wallet. Design proposal actions so future obligations retain the funds or permissions needed for enforcement.

### 4.12 AI-validator obligation evaluation

For an obligation, validators must evaluate real evidence rather than trusting the claimant’s description.

The claimant may submit references such as:

- Public deployment URL.
- Blockchain explorer URL.
- Contract address.
- Public repository release or immutable commit.
- Public documentation.
- Public audit report.
- Public API endpoint.
- Other sources explicitly allowed in the obligation.

The intelligent adjudication must produce a structured result containing:

- Outcome.
- Criteria evaluated.
- Pass/fail/insufficient-evidence result for every criterion.
- Evidence URL or source identifier used for each finding.
- Relevant extracted fact.
- Reasoning tied to the agreed criterion.
- Contradictory or unavailable evidence.
- Final recommendation/state transition.
- Consensus rationale.

Validators must independently fetch sources. They must not merely accept text copied into the claim.

Account for web data variability:

- Prefer stable URLs and immutable identifiers.
- Use commit hashes, release identifiers, contract addresses, and fixed documents where possible.
- Avoid volatile counters unless the criterion explicitly requires them.
- Return insufficient evidence rather than inventing certainty.

### 4.13 Consensus transparency and validator detail

This is a high-priority product area and must be visually excellent.

Every AI-reviewed proposal and obligation must have a **Consensus Details** experience showing:

#### Consensus result

- Final decision.
- Detailed consensus rationale.
- Applied constitution clauses or obligation criteria.
- Evidence table.
- State transition caused by the result.
- Accepted timestamp.
- Finalized timestamp.
- Appeal window and appeal state when available.

#### Transaction lifecycle

Display the actual GenLayer stages where available:

- Pending.
- Proposing.
- Committing.
- Revealing.
- Accepted.
- Finalized.
- Undetermined/canceled/timeout/error states.

#### Validator panel

For each validator when exposed by the network receipt:

- Validator address.
- Leader or validator role.
- Provider/model metadata if publicly exposed.
- Agree/disagree vote.
- Round number.
- Result or receipt hash when available.

#### Raw transparency

- Transaction hash.
- Link or copy action.
- Raw receipt view/download.
- Raw consensus output view.
- Source links.
- Clear labels explaining which information comes from the contract result and which comes from network metadata.

Never fabricate prose for individual validators. If only votes are exposed, say so plainly.

### 4.14 Execution history

Create a DAO-wide immutable activity history covering:

- DAO creation.
- Constitution changes.
- Role changes.
- Proposal creation and classification.
- Votes and delegation changes.
- Proposal outcomes.
- Treasury deposits and releases.
- Obligation claims and adjudications.
- Appeals and finalization.
- Failed or canceled transactions.

Users must be able to filter and open the underlying transaction details.

### 4.15 Internal reputation

Reputation must derive from verifiable activity within Govora, not arbitrary AI scoring.

Possible components:

- Proposal participation.
- Voting participation.
- Delegated voting responsibility.
- Successfully completed obligations.
- Breached obligations.
- Accepted proposals that completed successfully.
- Constructive governance activity defined by transparent deterministic rules.

Requirements:

- Explain exactly how reputation is calculated.
- Never infer reputation from social media popularity.
- Do not allow reputation to be purchased directly.
- Preserve the underlying activity links.
- Let each DAO decide whether reputation affects voting power.

---

## 5. Governance templates and procedure routing

Govora should support complete governance without allowing an LLM to arbitrarily make up rules.

Create bounded governance templates such as:

### Standard proposal

- One voting round.
- Standard quorum.
- Standard majority.
- No automatic treasury transfer unless an explicit action is approved.

### Large treasury proposal

- Higher quorum.
- Higher approval threshold within DAO-configured limits.
- Mandatory staged obligations.
- Required evidence definitions.

### Constitution amendment

- Two voting rounds or a supermajority as configured.
- Constitution diff visible before voting.
- Delayed activation.

### Emergency proposal

- Shorter vote duration if enabled.
- Narrow scope.
- Expiring permissions.
- Mandatory retrospective report or follow-up proposal.

### Membership/role proposal

- Explicit target address and role.
- Conflict checks against constitution rules.
- Auditable activation.

GenLayer classifies a proposal into an authorized template and explains why. Deterministic logic applies the template.

---

## 6. User experience requirements

The frontend must feel like a complete modern governance product rather than a developer console.

### Required pages

- Public landing page.
- DAO discovery.
- Create DAO flow.
- DAO overview.
- Constitution editor and history.
- Member and role management.
- Treasury dashboard.
- Proposal list.
- Create/edit proposal flow.
- Proposal details and lifecycle.
- Voting interface.
- Delegation directory and profile.
- Obligations dashboard.
- Obligation details and claim flow.
- Consensus detail page or drawer.
- DAO execution history.
- Member reputation profile.
- User dashboard showing joined DAOs, votes, delegations, proposals, and obligations.
- Settings and network status.

### UX quality

- Responsive desktop, tablet, and mobile layouts.
- Strong information hierarchy.
- Accessible forms and keyboard interaction.
- Useful validation messages.
- No unreadable raw hashes without labels and copy controls.
- No generic AI-gradient landing page with empty marketing copy.
- No placeholder buttons.
- No unfinished routes.
- No fake metrics.
- No lorem ipsum.
- No mocked validator data in the production Bradbury build.
- Every write action shows wallet confirmation and transaction progress.
- Every error state offers a useful next action.

### Data presentation

- Use concise visual summaries, tables, timelines, badges, and expandable technical details.
- Constitution and consensus reasoning must be readable by non-developers.
- Preserve advanced raw details for reviewers and technical users.
- Explain accepted versus finalized clearly.

---

## 7. Wallet and network behavior

- Use the current official GenLayer-compatible account and frontend workflow.
- Clearly show the connected address and Bradbury network state.
- Detect wrong or unavailable network conditions.
- Never expose private keys or secrets.
- Provide safe local/test account setup documentation.
- All production Bradbury data must come from deployed contracts and actual transaction receipts.
- Do not silently fall back to mocked data after deployment.

---

## 8. Security and adversarial requirements

Treat user-authored constitutions, proposals, evidence pages, and linked documents as untrusted input.

The completed project must address and test:

- Prompt injection inside proposal text.
- Prompt injection inside constitution text.
- Prompt injection inside fetched evidence pages.
- Malicious instructions embedded in README or documentation.
- Oversized and malformed inputs.
- Unsupported URLs and redirects.
- Unavailable or contradictory evidence.
- Mutable evidence after claim submission.
- Duplicate claim attempts.
- Double proposal execution.
- Double milestone payout.
- Role escalation.
- Unauthorized treasury actions.
- Vote replay and duplicate votes.
- Delegation cycles and invalid delegation.
- Constitution version mismatch.
- Proposal action changed after voting.
- Incorrect use of accepted state before finality.
- Consensus undetermined.
- Validator timeout/leader timeout where surfaced.
- Failed child/internal message or transfer.
- XSS and unsafe rendering of user content.
- Secret leakage through repository, logs, or frontend configuration.

The contract-defined evaluation instructions must clearly separate system rules from untrusted evidence content. Restrict inputs and outputs. Prefer enumerated outcomes and clause/criterion references. Never let fetched web text redefine the validator’s task.

---

## 9. Test requirements

The test suite is a deliverable, not an afterthought. Tests must be deterministic where possible, reproducible, documented, and runnable by reviewers.

Use the current official GenLayer testing workflow and the installed GenLayer skill. Include direct-mode tests, consensus/simulator tests where appropriate, frontend tests, and end-to-end tests.

### 9.1 DAO Factory tests

- Successful DAO creation.
- Invalid or missing required fields.
- Duplicate or conflicting configuration.
- Founder and initial role assignment.
- Initial constitution version.
- Initial treasury behavior.

### 9.2 Role and permission tests

- Authorized role action succeeds.
- Unauthorized action fails.
- Role proposal and activation.
- No direct privilege escalation.
- Historical role state is preserved.

### 9.3 Constitution tests

- Constitution creation.
- Clause extraction and confirmation.
- Versioning.
- Amendment proposal.
- Old proposal remains bound to old version.
- Invalid amendment cannot bypass governance.

### 9.4 Proposal tests

- Every supported proposal type.
- Draft editing.
- Submission for review.
- Needs-revision path.
- Constitution-compliant path.
- Constitution-conflict path.
- Missing evidence path.
- Proposal action immutability after voting begins.
- Cancellation rules.

### 9.5 AI-validator proposal review tests

- Valid structured result with correct constitutional outcome is accepted.
- Valid JSON with an incorrect outcome is rejected by independent validation.
- Proposal prompt injection does not override the review task.
- Constitution prompt injection does not bypass bounded policy.
- Different wording with equivalent meaning reaches consensus.
- Contradictory constitution clauses produce a safe unresolved/revision state.
- The result cites correct clause identifiers.
- Governance parameters stay inside authorized bounds.

### 9.6 Voting tests

- Eligibility snapshot.
- Direct vote.
- Delegated vote.
- Duplicate vote prevention.
- Abstain behavior.
- Quorum reached and not reached.
- Majority and supermajority.
- Voting before start and after end fails.
- Multi-round constitution amendment.
- Correct final result.

### 9.7 Delegation tests

- Delegate.
- Revoke.
- Re-delegate under defined rules.
- Self-delegation behavior.
- Cycle prevention.
- Snapshot interaction.
- Voting power accounting.

### 9.8 Treasury tests

- Deposit.
- Available versus reserved accounting.
- Insufficient funds.
- Approved transfer.
- Rejected proposal cannot transfer.
- Double execution prevention.
- Milestone reserve.
- Release only after finalized adjudication.
- Failed transfer handling.
- Return of unused reserved funds.

### 9.9 Obligation tests

- Obligation creation from approved proposal.
- Early claim.
- Claim at deadline.
- Check after deadline without prior claim.
- Successful completion.
- Partial completion only when explicitly allowed.
- Needs-evidence result.
- Breach.
- Grace period.
- Duplicate claim prevention.
- One-time payout.
- Funds returned or permission expired on breach where configured.

### 9.10 AI-validator evidence tests

- Validators independently inspect stable public evidence.
- Valid JSON with false evidence interpretation is rejected.
- Source unavailable.
- Redirect to unsupported domain.
- Evidence changed between requests.
- Contradictory sources.
- Immutable commit/release evidence.
- Malicious web-page prompt injection.
- Insufficient evidence produces a safe non-success state.
- Evidence citations and criterion findings are complete.

### 9.11 Consensus lifecycle tests

- Pending through finalized UI/state behavior.
- Accepted state is not treated as irreversible.
- Finalized state triggers the intended consequence.
- Undetermined state.
- Error/timeout state where reproducible.
- Appeal metadata and changed final outcome where supported by the current test environment.

### 9.12 Reputation tests

- Activity-based updates.
- Successful and breached obligation effects.
- No arbitrary manual score modification.
- DAO configuration enabling/disabling voting impact.
- Historical traceability.

### 9.13 Frontend tests

- Public browsing without wallet.
- Wallet/account connection.
- DAO creation flow.
- Proposal creation and review.
- Vote and delegation flows.
- Treasury deposit and proposal transfer.
- Obligation claim.
- Consensus details rendering from real receipt-shaped fixtures.
- Loading, empty, error, wrong-network, accepted, finalized, and undetermined states.
- Responsive and accessibility checks.
- Unsafe user content is escaped/sanitized.

### 9.14 End-to-end scenario

Automate or document a reproducible full scenario:

1. Create a DAO.
2. Confirm the initial constitution.
3. Add members or use seeded test members.
4. Deposit test GEN.
5. Create a grant proposal with two milestones.
6. Run constitutional review.
7. Display the full consensus details.
8. Vote and pass the proposal.
9. Execute the initial tranche.
10. Submit real public evidence for a milestone.
11. Run independent validator evaluation.
12. Wait for or verify finalization.
13. Release the milestone tranche.
14. Show treasury, execution history, obligation state, and reputation updates.

### 9.15 Test reporting

Produce a clear test report containing:

- Test categories.
- Commands used.
- Number of passing/failing/skipped tests.
- Known limitations.
- Bradbury smoke-test results.
- Screenshots or logs for critical consensus flows where useful.

No failing test may be hidden. Skipped tests require a documented reason.

---

## 10. Bradbury deployment requirements

Deploy the completed Govora contracts to **GenLayer Testnet Bradbury** using the current official GenLayer workflow.

Required actions:

1. Confirm the current Bradbury network configuration from official documentation.
2. Use official faucet GEN; do not spend real funds unnecessarily.
3. Deploy every required Intelligent Contract.
4. Complete all required post-deployment initialization.
5. Record contract addresses, deployment transaction hashes, network, timestamp, and version.
6. Verify the deployed contracts are readable and writable.
7. Execute a Bradbury smoke test for all critical flows.
8. Create realistic sample DAO data on Bradbury for reviewers.
9. Ensure the frontend points to the real deployed addresses.
10. Confirm there is no production fallback to local mock data.
11. Store deployment metadata in the repository in a clear machine-readable and human-readable form.
12. Provide a repeatable deployment procedure with no secrets committed.

At minimum, the deployed sample data should demonstrate:

- One complete public DAO.
- One active constitution.
- Several members and roles.
- A funded treasury using test GEN.
- At least one completed proposal.
- At least one proposal with an active obligation.
- At least one real AI consensus transaction whose receipt can be inspected in the Govora UI.

If a free frontend deployment environment is available in the Codex environment, deploy the production frontend as well and record the live URL. If credentials are unavailable, produce a verified production build and complete deployment documentation, but Bradbury contract deployment remains mandatory.

---

## 11. Real evidence for the deployed showcase

The showcase must not rely solely on arbitrary claimant text.

Create a stable public evidence scenario using real accessible sources tied to the Govora project, such as:

- The public Govora repository.
- A tagged release or immutable commit.
- Published documentation.
- A live deployed application page.
- Bradbury contract addresses and transactions.

Example showcase obligation:

> “Release Govora v1.0 with a publicly accessible application, published documentation, and the Bradbury deployment addresses recorded in the repository.”

The validator evaluation must independently fetch the public sources and check the agreed criteria. The evaluation must not merely accept the proposer’s statement that the release exists.

---

## 12. Repository and documentation deliverables

The repository must be complete, public-ready, and easy for the GenLayer team to review.

Include at least:

### README

- What Govora does.
- The trust problem it solves.
- Why GenLayer is essential.
- Key features.
- Architecture overview.
- Local setup.
- Test instructions.
- Bradbury deployment details.
- Live links and contract addresses.
- Screenshots.
- Known limitations.

### Product specification

Document users, workflows, states, governance models, and product decisions.

### Architecture document

Explain:

- Frontend responsibilities.
- Intelligent Contract responsibilities.
- Deterministic versus non-deterministic logic.
- Contract boundaries.
- Data and transaction flows.
- Bradbury interaction.
- Finalization-dependent actions.

### Validator design document

Explain in detail:

- Leader task.
- Independent validator task.
- Equivalence criteria.
- Structured outputs.
- Evidence fetching.
- Source stability.
- Failure and insufficient-evidence handling.
- Prompt injection defenses.
- Why format-only validation is insufficient.
- What the UI can and cannot truthfully show per validator.

### Threat model

Cover governance, treasury, AI, web evidence, frontend, and deployment threats.

### Test plan and test report

Include the full matrix and actual results.

### Deployment guide

Include current commands/process, environment variables, faucet/network notes, deployed addresses, and smoke tests.

### User guide

Explain all major workflows with clear steps and screenshots.

### Demo script

Create a concise reviewer demo that shows:

- DAO creation.
- Constitution.
- AI proposal routing.
- Voting.
- Treasury.
- Obligation evaluation.
- Validator consensus transparency.
- Finalized execution.

### Submission notes

Write a plain, specific submission description answering:

- What Govora does.
- What trust problem it solves.
- Why GenLayer is required.
- How validators verify actual outcomes.
- How to use the deployed product.
- What is deployed on Bradbury.
- What differentiates Govora from GovernAI and conventional DAO platforms.
- Credible future roadmap.

Avoid generic AI-written marketing language.

### Additional repository quality

- License.
- Contributing guide.
- Security reporting policy.
- Environment example files.
- No secrets.
- Clean scripts/tasks for setup, testing, building, and deployment.
- Clear versioning and release notes.

---

## 13. Differentiation requirements

The project must make the difference from GovernAI and conventional DAO tools unmistakable.

### Govora is not

- A proposal summarizer.
- An AI score for proposals.
- A governance chatbot.
- A generic DAO factory with an AI tab.
- A renamed DeXe/Aragon clone.
- A standalone Intelligent Contract presented as a full project.
- A milestone escrow with DAO branding.

### Govora is

- A complete DAO operating environment.
- Constitution-driven.
- GenLayer-native.
- Human-governed, with AI enforcing agreed rules rather than replacing voters.
- Lifecycle-aware before voting, during voting, at execution, and after execution.
- Capable of managing obligations that remain active after a proposal passes.
- Transparent about consensus evidence, validator votes, transaction states, and limitations.

The strongest product narrative is:

> Traditional DAO platforms help communities vote and execute transactions. Govora helps a DAO define governance in natural language, route each proposal through the right constitutional process, and keep approved proposals accountable until their obligations are actually completed.

---

## 14. Quality bar

Do not declare completion unless all of the following are true:

- All listed core modules exist and work together.
- No primary page is a placeholder.
- All write flows use actual GenLayer transactions.
- AI decisions are made in Intelligent Contracts, not trusted backend calls.
- Validators independently verify substantive outcomes.
- Consensus rationale and actual validator metadata are displayed accurately.
- Accepted and finalized states are handled correctly.
- Treasury releases cannot occur twice.
- Obligations cannot be marked complete solely from claimant text.
- Tests cover happy paths, edge cases, and adversarial cases.
- The full test suite passes, or any unavoidable network-specific limitation is explicitly documented.
- Contracts are deployed to Bradbury.
- Bradbury addresses and transaction hashes are recorded.
- The frontend is configured for the real deployment.
- Sample data allows a reviewer to understand the product immediately.
- Documentation is complete and matches the actual implementation.
- The repository contains full source code.
- The final product is visually coherent and usable.

---

## 15. Work style for Codex

- Work autonomously and make reasonable product decisions where details are unspecified.
- Do not ask for confirmation on ordinary implementation choices.
- Use the installed GenLayer skill and current official documentation.
- Do not reduce the scope to an MVP.
- Do not submit only scaffolding or a plan.
- Do not leave TODOs for core functionality.
- Do not use fake on-chain data to make the UI appear complete.
- Do not claim a deployment succeeded unless it was actually verified.
- Do not fabricate validator reasoning not exposed by the protocol.
- Fix failures encountered during tests or deployment rather than documenting them as acceptable by default.
- Keep a concise build log of important decisions, commands, deployed addresses, and test results.

If a requested detail is impossible because of a current Bradbury or GenLayer protocol limitation, implement the strongest truthful alternative, document the limitation precisely, and ensure the UI communicates it without pretending the feature exists.

---

## 16. Final handoff checklist

At completion, provide a final report containing:

1. Repository path and branch.
2. Feature summary.
3. Architecture summary.
4. Test commands and final results.
5. Bradbury contract addresses.
6. Deployment transaction hashes.
7. Bradbury smoke-test transactions.
8. Live frontend URL, or the verified production build location if hosting credentials were unavailable.
9. Demo accounts/sample DAO information appropriate for testnet review.
10. Known protocol limitations.
11. Exact steps for a reviewer to reproduce the primary workflow.
12. Location of the submission notes and demo script.

The final result should be suitable for a strict GenLayer project review where lightweight, repetitive, minimally differentiated, or incomplete projects are rejected.

---

## 17. Official references to verify before building

Use the latest versions of the official documentation rather than assuming these pages have not changed:

- GenLayer documentation: https://docs.genlayer.com/
- When to use GenLayer: https://docs.genlayer.com/developers/intelligent-contracts/when-to-use-genlayer
- Equivalence Principle: https://docs.genlayer.com/developers/intelligent-contracts/equivalence-principle
- Non-determinism: https://docs.genlayer.com/developers/intelligent-contracts/features/non-determinism
- Web access: https://docs.genlayer.com/developers/intelligent-contracts/features/web-access
- Prompt injection: https://docs.genlayer.com/developers/intelligent-contracts/security-and-best-practices/prompt-injection
- Testing: https://docs.genlayer.com/developers/intelligent-contracts/testing
- DApp workflow: https://docs.genlayer.com/developers/decentralized-applications/dapp-development-workflow
- Writing transactions: https://docs.genlayer.com/developers/decentralized-applications/writing-data
- Transaction statuses: https://docs.genlayer.com/understand-genlayer-protocol/core-concepts/transactions/transaction-statuses
- Messages and finalization: https://docs.genlayer.com/developers/intelligent-contracts/features/messages
- Value transfers: https://docs.genlayer.com/developers/intelligent-contracts/features/value-transfers
- Networks: https://docs.genlayer.com/developers/networks
- Network configuration: https://docs.genlayer.com/developers/intelligent-contracts/deploying/network-configuration
- CLI deployment: https://docs.genlayer.com/developers/intelligent-contracts/deploying/cli-deployment
- Transaction receipt API: https://docs.genlayer.com/api-references/genlayer-node/gen/gen_getTransactionReceipt

