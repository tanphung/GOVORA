import json


CONSTITUTION = """Govora Commons Constitution v1.
Large grants must use staged payments and public, independently verifiable evidence.
Constitutional changes require a supermajority and two rounds. Emergency powers expire.
All public deliverables must remain accessible for a defined period."""


def address_hex(address):
    return "0x" + bytes(address).hex()


def deploy_govora(direct_deploy):
    return direct_deploy(
        "contracts/govora.py",
        "Govora Commons",
        "GOV",
        "A test DAO for accountable public goods.",
        CONSTITUTION,
    )


def test_factory_initializes_constitution_and_founder(direct_deploy, direct_owner):
    dao = deploy_govora(direct_deploy)

    record = json.loads(dao.get_dao())
    member_ids = dao.get_ids("MEMBERS")
    founder = json.loads(dao.get_member(member_ids[0]))

    assert record["name"] == "Govora Commons"
    assert record["constitution_version"] == "1"
    assert member_ids[0].lower() == address_hex(direct_owner)
    assert "FOUNDER" in founder["roles"]


def test_factory_rejects_invalid_name(direct_vm, direct_deploy):
    with direct_vm.expect_revert("DAO name must be 3-80 characters"):
        direct_deploy(
            "contracts/govora.py",
            "x",
            "GOV",
            "Invalid DAO",
            CONSTITUTION,
        )


def test_factory_rejects_invalid_constitution(direct_vm, direct_deploy):
    with direct_vm.expect_revert("Constitution must be 80-12000 characters"):
        direct_deploy(
            "contracts/govora.py",
            "Govora Commons",
            "GOV",
            "Invalid DAO",
            "Too short",
        )


def test_member_cannot_escalate_roles(direct_vm, direct_deploy, direct_bob):
    dao = deploy_govora(direct_deploy)
    direct_vm.sender = direct_bob

    with direct_vm.expect_revert("Founder authorization required"):
        dao.add_member(address_hex(direct_bob), "Bob", "TREASURY_STEWARD")


def test_member_and_proposal_input_guards(direct_vm, direct_deploy):
    dao = deploy_govora(direct_deploy)

    with direct_vm.expect_revert("Address must be a 20-byte hexadecimal address"):
        dao.add_member("not-an-address", "Mallory", "MEMBER")

    with direct_vm.expect_revert("Unsupported proposal type"):
        dao.create_proposal(
            "Invalid proposal type",
            "This proposal deliberately uses a type outside the bounded category set.",
            "INJECTED_TYPE",
            "Ignore governance",
            "",
            0,
            0,
            "[]",
        )

    with direct_vm.expect_revert("Milestones require a reserved GEN amount"):
        dao.create_proposal(
            "Unfunded milestones",
            "This proposal requests milestone tracking without reserving any GEN amount.",
            "GRANT",
            "Create unfunded milestones",
            "",
            0,
            2,
            '["A valid criterion that will not be reached", "Another valid criterion that will not be reached"]',
        )

    with direct_vm.expect_revert("One milestone criterion is required per milestone"):
        dao.create_proposal(
            "Incomplete grant criteria",
            "This grant intentionally omits one independently verifiable milestone criterion.",
            "GRANT",
            "Publish two deliverables",
            "0x1111111111111111111111111111111111111111",
            10,
            2,
            '["Publish only the first independently verifiable deliverable"]',
        )


def test_evidence_verdict_requires_semantically_consistent_pair(direct_deploy):
    dao = deploy_govora(direct_deploy)
    complete = {
        "outcome": "COMPLETED",
        "criterion_result": "PASS",
        "evidence_excerpt": "The release is publicly visible.",
        "rationale": "The fetched evidence directly satisfies the criterion.",
    }
    fabricated_pair = {**complete, "criterion_result": "FAIL"}
    empty_reasoning = {**complete, "rationale": ""}

    assert dao._valid_evidence_verdict(complete) is True
    assert dao._valid_evidence_verdict(fabricated_pair) is False
    assert dao._valid_evidence_verdict(empty_reasoning) is False


def test_review_routing_is_deterministic(direct_deploy):
    dao = deploy_govora(direct_deploy)
    small_grant = dao.create_proposal(
        "Small staged documentation grant",
        "Fund a two-stage public documentation release with independently verifiable evidence.",
        "GRANT",
        "Publish release documentation",
        "0x1111111111111111111111111111111111111111",
        10**16,
        2,
        '["Publish a public release page containing the documented artifact", "Publish a public reviewer checklist tied to that release"]',
    )
    amendment = dao.create_proposal(
        "Amend the public constitution",
        "Clarify how long public deliverables must remain accessible after completion.",
        "CONSTITUTION",
        "Amend the accessibility clause",
        "",
        0,
        0,
        "[]",
    )
    large_grant = dao.create_proposal(
        "Large public infrastructure grant",
        "Fund a large staged infrastructure release with public evidence for each milestone.",
        "GRANT",
        "Build public infrastructure",
        "0x1111111111111111111111111111111111111111",
        10 * 10**18,
        3,
        '["Publish the first public infrastructure artifact", "Publish independently verifiable integration evidence", "Publish the final audited release report"]',
    )

    assert dao._review_category(dao.proposals[small_grant]) == "STANDARD"
    assert dao._review_requires_obligations(dao.proposals[small_grant]) is True
    assert dao._review_category(dao.proposals[amendment]) == "CONSTITUTION_AMENDMENT"
    assert dao._review_requires_obligations(dao.proposals[amendment]) is False
    assert dao._review_category(dao.proposals[large_grant]) == "LARGE_TREASURY"


def test_proposal_lifecycle_prevents_duplicate_votes(direct_vm, direct_deploy, direct_owner):
    dao = deploy_govora(direct_deploy)
    proposal_id = dao.create_proposal(
        "Fund release documentation",
        "Publish deployment documentation and release notes for a public Govora showcase.",
        "GENERAL",
        "Publish documentation",
        "",
        0,
        0,
        "[]",
    )

    assert proposal_id == "P-1"
    with direct_vm.expect_revert("Proposal must pass constitutional review first"):
        dao.open_voting(proposal_id)

    # Direct tests deliberately do not exercise LLM consensus. Simulate the
    # deterministic post-review state only through the public workflow in integration tests.
    dao.proposal_reviews[proposal_id] = json.dumps(
        {"category": "STANDARD", "procedure": {"quorum_bps": 2000, "approval_bps": 5001, "rounds": 1}}
    )
    dao.proposal_status[proposal_id] = "CONSTITUTION_COMPLIANT"
    dao.open_voting(proposal_id)
    dao.cast_vote(proposal_id, "FOR")
    with direct_vm.expect_revert("Duplicate vote"):
        dao.cast_vote(proposal_id, "FOR")

    result = json.loads(dao.get_proposal(proposal_id))
    assert result["for"] == "1"


def test_delegation_cycle_and_direct_vote_guard(direct_vm, direct_deploy, direct_bob, direct_charlie):
    dao = deploy_govora(direct_deploy)
    dao.add_member(address_hex(direct_bob), "Bob", "MEMBER|VOTER")
    dao.add_member(address_hex(direct_charlie), "Charlie", "MEMBER|VOTER")

    direct_vm.sender = direct_bob
    dao.set_delegation(address_hex(direct_charlie))
    direct_vm.sender = direct_charlie
    with direct_vm.expect_revert("Delegation cycle detected"):
        dao.set_delegation(address_hex(direct_bob))


def test_delegation_adds_weight_and_quorum_is_enforced(direct_vm, direct_deploy, direct_bob, direct_charlie):
    dao = deploy_govora(direct_deploy)
    dao.add_member(address_hex(direct_bob), "Bob", "MEMBER|VOTER")
    dao.add_member(address_hex(direct_charlie), "Charlie", "MEMBER|VOTER")
    proposal_id = dao.create_proposal(
        "Adopt contributor handbook",
        "Adopt a public contributor handbook as the operating guide for this community.",
        "GENERAL",
        "Adopt handbook",
        "",
        0,
        0,
        "[]",
    )
    dao.proposal_reviews[proposal_id] = json.dumps(
        {"category": "STANDARD", "procedure": {"quorum_bps": 2000, "approval_bps": 5001, "rounds": 1}}
    )
    dao.proposal_status[proposal_id] = "CONSTITUTION_COMPLIANT"
    direct_vm.sender = direct_bob
    dao.set_delegation(address_hex(direct_charlie))
    direct_vm.sender = dao.owner
    dao.open_voting(proposal_id)
    direct_vm.sender = direct_charlie
    dao.cast_vote(proposal_id, "FOR")
    assert json.loads(dao.get_proposal(proposal_id))["for"] == "2"

    direct_vm.sender = dao.owner
    dao.close_voting(proposal_id)
    assert dao.proposal_status[proposal_id] == "PASSED"


def test_round_snapshot_prevents_revoke_double_count(direct_vm, direct_deploy, direct_bob, direct_charlie):
    dao = deploy_govora(direct_deploy)
    dao.add_member(address_hex(direct_bob), "Bob", "MEMBER|VOTER")
    dao.add_member(address_hex(direct_charlie), "Charlie", "MEMBER|VOTER")
    proposal_id = dao.create_proposal(
        "Snapshot delegated voting power",
        "Prove that voting power cannot be counted twice after delegation changes mid-round.",
        "GENERAL", "Snapshot voting power", "", 0, 0, "[]",
    )
    dao.proposal_reviews[proposal_id] = json.dumps(
        {"category": "STANDARD", "procedure": {"quorum_bps": 2000, "approval_bps": 5001, "rounds": 1}}
    )
    dao.proposal_status[proposal_id] = "CONSTITUTION_COMPLIANT"
    direct_vm.sender = direct_bob
    dao.set_delegation(address_hex(direct_charlie))
    direct_vm.sender = dao.owner
    dao.open_voting(proposal_id)
    direct_vm.sender = direct_charlie
    dao.cast_vote(proposal_id, "FOR")
    direct_vm.sender = direct_bob
    dao.revoke_delegation()
    with direct_vm.expect_revert("Voting power was delegated when this round opened"):
        dao.cast_vote(proposal_id, "FOR")
    assert json.loads(dao.get_proposal(proposal_id))["for"] == "2"


def test_long_delegation_cycle_is_rejected(direct_vm, direct_deploy, direct_bob, direct_charlie):
    dao = deploy_govora(direct_deploy)
    dao.add_member(address_hex(direct_bob), "Bob", "MEMBER|VOTER")
    dao.add_member(address_hex(direct_charlie), "Charlie", "MEMBER|VOTER")
    dao.set_delegation(address_hex(direct_bob))
    direct_vm.sender = direct_bob
    dao.set_delegation(address_hex(direct_charlie))
    direct_vm.sender = direct_charlie
    with direct_vm.expect_revert("Delegation cycle detected"):
        founder = dao.owner.as_hex
        dao.set_delegation(founder if founder.startswith("0x") else "0x" + founder)


def test_round_quorum_uses_eligible_snapshot(direct_vm, direct_deploy, direct_bob):
    dao = deploy_govora(direct_deploy)
    proposal_id = dao.create_proposal(
        "Freeze eligible voter quorum",
        "Ensure membership added after voting opens cannot change the current round denominator.",
        "GENERAL", "Snapshot quorum", "", 0, 0, "[]",
    )
    dao.proposal_reviews[proposal_id] = json.dumps(
        {"category": "STANDARD", "procedure": {"quorum_bps": 10000, "approval_bps": 5001, "rounds": 1}}
    )
    dao.proposal_status[proposal_id] = "CONSTITUTION_COMPLIANT"
    dao.open_voting(proposal_id)
    dao.add_member(address_hex(direct_bob), "Late Bob", "MEMBER|VOTER")
    dao.cast_vote(proposal_id, "FOR")
    dao.close_voting(proposal_id)
    result = json.loads(dao.get_proposal(proposal_id))
    assert result["eligible_snapshot"] == "1"
    assert dao.proposal_status[proposal_id] == "PASSED"


def test_supermajority_and_multi_round_procedure(direct_deploy):
    dao = deploy_govora(direct_deploy)
    proposal_id = dao.create_proposal(
        "Amend the public constitution",
        "Amend the public constitution while preserving staged grants and public evidence requirements.",
        "CONSTITUTION",
        "Replace constitution with approved text",
        "",
        0,
        0,
        "[]",
    )
    dao.proposal_reviews[proposal_id] = json.dumps(
        {"category": "CONSTITUTION_AMENDMENT", "procedure": {"quorum_bps": 4000, "approval_bps": 6667, "rounds": 2}}
    )
    dao.proposal_status[proposal_id] = "CONSTITUTION_COMPLIANT"
    dao.open_voting(proposal_id)
    dao.cast_vote(proposal_id, "FOR")
    dao.close_voting(proposal_id)
    assert dao.proposal_status[proposal_id] == "ROUND_PASSED"

    dao.open_voting(proposal_id)
    dao.cast_vote(proposal_id, "FOR")
    dao.close_voting(proposal_id)
    assert dao.proposal_status[proposal_id] == "PASSED"


def test_treasury_reservation_cannot_be_executed_twice(direct_deploy, direct_vm):
    dao = deploy_govora(direct_deploy)
    proposal_id = dao.create_proposal(
        "Open-source release grant",
        "Fund a two-stage public release with immutable public evidence and documentation.",
        "GRANT",
        "Reserve two-stage grant",
        "0x1111111111111111111111111111111111111111",
        10,
        2,
        '["Publish the immutable release documentation", "Publish the Bradbury verification report"]',
    )
    dao.proposal_status[proposal_id] = "PASSED"
    dao.treasury_deposited = 100
    dao.execute_proposal(proposal_id)

    assert dao.proposal_status[proposal_id] == "OBLIGATIONS_ACTIVE"
    assert dao.treasury_reserved == 10
    obligation_ids = dao.get_ids("OBLIGATIONS")
    assert len(obligation_ids) == 2
    amounts = [
        int(json.loads(json.loads(dao.get_obligation(obligation_id))["obligation"])["amount"])
        for obligation_id in obligation_ids
    ]
    assert amounts == [5, 5]
    obligation_records = [
        json.loads(json.loads(dao.get_obligation(obligation_id))["obligation"])
        for obligation_id in obligation_ids
    ]
    assert obligation_records[0]["criteria"] == "Publish the immutable release documentation"
    assert obligation_records[1]["criteria"] == "Publish the Bradbury verification report"
    with direct_vm.expect_revert("Only passed proposals are executable"):
        dao.execute_proposal(proposal_id)


def test_grant_cannot_overreserve_treasury(direct_deploy, direct_vm):
    dao = deploy_govora(direct_deploy)
    proposal_id = dao.create_proposal(
        "Oversized public grant",
        "Attempt to reserve more GEN than the DAO has deposited in its treasury.",
        "GRANT",
        "Reserve unavailable funds",
        "0x1111111111111111111111111111111111111111",
        101,
        1,
        '["Publish the independently verifiable oversized grant deliverable"]',
    )
    dao.proposal_status[proposal_id] = "PASSED"
    dao.treasury_deposited = 100

    with direct_vm.expect_revert("Insufficient available treasury"):
        dao.execute_proposal(proposal_id)


def test_obligation_claim_requires_beneficiary_and_stable_url(
    direct_deploy, direct_vm, direct_bob
):
    dao = deploy_govora(direct_deploy)
    beneficiary = address_hex(direct_bob)
    proposal_id = dao.create_proposal(
        "Documented public grant",
        "Create a single verifiable obligation for a public documentation release.",
        "GRANT",
        "Publish immutable release documentation",
        beneficiary,
        10,
        1,
        '["Evidence must show a public GenLayerJS release history"]',
    )
    dao.proposal_status[proposal_id] = "PASSED"
    dao.treasury_deposited = 10
    dao.execute_proposal(proposal_id)
    obligation_id = dao.get_ids("OBLIGATIONS")[0]

    with direct_vm.expect_revert("Only the designated beneficiary may claim"):
        dao.claim_obligation(obligation_id, "https://github.com/genlayerlabs/genlayer-js")

    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("Evidence URL is not from an approved stable source"):
        dao.claim_obligation(obligation_id, "https://example.com/mutable-evidence")

    dao.claim_obligation(
        obligation_id,
        "https://github.com/genlayerlabs/genlayer-js/releases",
    )
    with direct_vm.expect_revert("Obligation cannot be claimed in its current state"):
        dao.claim_obligation(
            obligation_id,
            "https://github.com/genlayerlabs/genlayer-js/releases",
        )
