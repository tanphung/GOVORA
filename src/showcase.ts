export type ShowcaseTransaction = {
  hash: `0x${string}`;
  label: string;
  actor: string;
  relatedId?: string;
  submittedAt?: string;
};

// Representative real transactions from the v1.6 Bradbury deployment. The UI
// fetches every receipt at runtime and never assigns lifecycle or verdict here.
export const SHOWCASE_TRANSACTIONS: ShowcaseTransaction[] = [
  { hash: "0xd1ee8d0a0244aded330633e985a589ffd030d6bdeb7eb37c67b50278ab90c3c3", label: "Deploy Govora v1.6", actor: "0xe78def025ce53c9b46ac56cf19f720391119fa5b" },
  { hash: "0xf91db57a2bb3a230ecebbfc1f5d07fadb80a2cfef72dfa7b82eba5305ab4d36c", label: "Anika submits P-1 constitutional review", actor: "0xDeBb2FF8cB7b55006336bD6F3525b4009b1535FC", relatedId: "P-1" },
  { hash: "0x3df4b132efdee665536878c46e2488690e2f871aed249e1f88642585bc558c16", label: "Minh votes FOR P-1 with delegated weight", actor: "0x49A031EA660fbD74555466Cf99d35C135336AA17", relatedId: "P-1" },
  { hash: "0x5fe146983a2900cb5cfe6428b36cad85140ed0faa0d71f62240a1b9ef6b5935b", label: "Minh submits P-2 constitutional review", actor: "0x49A031EA660fbD74555466Cf99d35C135336AA17", relatedId: "P-2" },
  { hash: "0x2dad60138266eb02af45583f3fd451f9ed39aed6915f00bfb3de8ebf7e7542b2", label: "Execute P-2 and create two obligations", actor: "0xe78def025ce53c9b46ac56cf19f720391119fa5b", relatedId: "P-2" },
  { hash: "0x26c97bb1539f25d0a3d71444ef7daec1c8e726468b0288930c725bb9b3c9d8ac", label: "O-1 initial evidence verdict: insufficient", actor: "0x49A031EA660fbD74555466Cf99d35C135336AA17", relatedId: "O-1" },
  { hash: "0xafaa2d6a72c672e6468f27d3aad14abde7afab60e43c6d2ab07c0c07bfdcb0bb", label: "Anika remediates O-1 evidence source", actor: "0xDeBb2FF8cB7b55006336bD6F3525b4009b1535FC", relatedId: "O-1" },
  { hash: "0xdc60b9204c584f2840c8360ee78517c93d89f7939b894674437b437969648aad", label: "O-1 independent web re-evaluation: pass", actor: "0x49A031EA660fbD74555466Cf99d35C135336AA17", relatedId: "O-1" },
  { hash: "0x41bfee9858a5641163d537e90336421f466f535d22bd3bcc3f8282ab84457459", label: "Founder releases finalized O-1 tranche", actor: "0xe78def025ce53c9b46ac56cf19f720391119fa5b", relatedId: "O-1" },
];
