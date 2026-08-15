export type ShowcaseTransaction = {
  hash: `0x${string}`;
  label: string;
  actor: string;
  relatedId?: string;
  submittedAt?: string;
};

// Representative real transactions from the v1.7.4 Bradbury deployment. The UI
// fetches every receipt at runtime and never assigns lifecycle or verdict here.
export const SHOWCASE_TRANSACTIONS: ShowcaseTransaction[] = [
  { hash: "0x59030b61287d8447a01a7b0b43ea8b99ffb7308ef3c5e6bce3605fa7cd945ba4", label: "Deploy Govora v1.7.4", actor: "0xe78def025ce53c9b46ac56cf19f720391119fa5b" },
  { hash: "0xcce750751389444bee1a240dcdb3404a2529b092e5a703a446617dc5b8e093c5", label: "Founder registers Anika as proposer and voter", actor: "0xe78def025ce53c9b46ac56cf19f720391119fa5b" },
  { hash: "0xf87d5017349c4de66b228f599fbb839c6038eaed0d49bfc7544f8ab41d731ab7", label: "Anika delegates future-round power to Minh", actor: "0xDeBb2FF8cB7b55006336bD6F3525b4009b1535FC" },
  { hash: "0x1b0aad264549efd84262aae638bc5a9ab95b272f827a4bbc616c6ad4746d7fbd", label: "Validator review of the initial P-1 design", actor: "0xe78def025ce53c9b46ac56cf19f720391119fa5b", relatedId: "P-1" },
  { hash: "0x4c10255b0612f5e7808678ea56c300811f53fed7cff4cbb79ce5a56fe6d6aba6", label: "Validator review of remediated P-2", actor: "0xe78def025ce53c9b46ac56cf19f720391119fa5b", relatedId: "P-2" },
  { hash: "0xe0726cc2bf964b60313ed68dc9b106c2a45deb7084c2736f456200c5f584ecdb", label: "Anika revokes only future-round delegation", actor: "0xDeBb2FF8cB7b55006336bD6F3525b4009b1535FC", relatedId: "P-2" },
  { hash: "0x83262cb8df0db6293b0e3619a2e74dc9b6483fcb352e406adf6d487d0e1e5f68", label: "Minh votes FOR with snapshotted weight two", actor: "0x49A031EA660fbD74555466Cf99d35C135336AA17", relatedId: "P-2" },
  { hash: "0xd03d325732982dd6bc0e14806ad9f0585cfe2d2220789fe1dec90c2373a7e201", label: "Execute P-2 and reserve staged obligations", actor: "0xe78def025ce53c9b46ac56cf19f720391119fa5b", relatedId: "P-2" },
  { hash: "0x1c87ca1b1e735340fa4f4bfd031f1373363921a58be164e3b88c9188db6f8c46", label: "Anika claims O-1 with the official source", actor: "0xDeBb2FF8cB7b55006336bD6F3525b4009b1535FC", relatedId: "O-1" },
  { hash: "0x029253d3d56d88d6e094ab14a3de8c7072572d83d9774334d35dfeab5ee5ae92", label: "O-1 evidence verdict: insufficient", actor: "0xe78def025ce53c9b46ac56cf19f720391119fa5b", relatedId: "O-1" },
];
