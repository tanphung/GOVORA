import json

from gltest import get_contract_factory
from gltest.assertions import tx_execution_succeeded


CONSTITUTION = """Govora integration constitution.
Public grants must use explicit milestone criteria and independently verifiable public evidence.
General proposals are permitted when they do not bypass member voting or treasury controls.
Constitutional changes require the configured multi-round supermajority procedure.
"""


def test_constitutional_consensus_is_stored_with_provenance():
    factory = get_contract_factory("Govora")
    contract = factory.deploy(
        args=[
            "Govora Integration DAO",
            "GOVI",
            "A hosted StudioNet integration test for validator consensus.",
            CONSTITUTION,
        ]
    )

    create_receipt = contract.create_proposal(
        args=[
            "Publish the public contributor guide",
            "Adopt and publish a contributor guide without moving treasury funds.",
            "GENERAL",
            "Publish the guide in the public repository",
            "0x0000000000000000000000000000000000000000",
            0,
            0,
            "[]",
        ]
    ).transact()
    assert tx_execution_succeeded(create_receipt)

    review_receipt = contract.submit_for_review(args=["P-1"]).transact()
    assert tx_execution_succeeded(review_receipt)

    proposal = json.loads(contract.get_proposal(args=["P-1"]).call())
    review = json.loads(proposal["review"])
    assert review["decision"] in ("COMPLIANT", "NEEDS_REVISION")
    assert review["consensus_fields"] == "decision|category|requires_obligations"
    assert review["leader_analysis_fields"] == "applied_clauses|blocking_issues|rationale"
    assert len(review["rationale"]) >= 4


def test_web_evidence_consensus_returns_source_backed_excerpt():
    factory = get_contract_factory("Govora")
    contract = factory.deploy(
        args=["Govora Evidence DAO", "GOVE", "A hosted evidence-consensus integration test.", CONSTITUTION]
    )
    beneficiary = contract.get_ids(args=["MEMBERS"]).call()[0]
    receipt = contract.deposit(args=[]).transact(value=10)
    assert tx_execution_succeeded(receipt)
    receipt = contract.create_proposal(args=[
        "Verify official external-message finality",
        "Fund one milestone only after validators verify the official GenLayer Messages documentation.",
        "GRANT", "Publish finality guidance", beneficiary, 10, 1,
        json.dumps(["Official GenLayer Messages documentation states external messages execute only on finalized parent transactions."]),
    ]).transact()
    assert tx_execution_succeeded(receipt)
    assert tx_execution_succeeded(contract.submit_for_review(args=["P-1"]).transact())
    assert tx_execution_succeeded(contract.open_voting(args=["P-1"]).transact())
    assert tx_execution_succeeded(contract.cast_vote(args=["P-1", "FOR"]).transact())
    assert tx_execution_succeeded(contract.close_voting(args=["P-1"]).transact())
    assert tx_execution_succeeded(contract.execute_proposal(args=["P-1"]).transact())
    assert tx_execution_succeeded(contract.claim_obligation(args=[
        "O-1", "https://docs.genlayer.com/developers/intelligent-contracts/features/messages"
    ]).transact())
    assert tx_execution_succeeded(contract.evaluate_obligation(args=["O-1"]).transact())
    outer = json.loads(contract.get_obligation(args=["O-1"]).call())
    evaluation = json.loads(outer["evaluation"])
    assert evaluation["outcome"] == "COMPLETED"
    assert evaluation["criterion_result"] == "PASS"
    assert len(evaluation["evidence_excerpt"]) >= 4
    assert evaluation["consensus_fields"] == "outcome|criterion_result|source-backed excerpt"
