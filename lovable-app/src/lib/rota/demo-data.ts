// Local fictitious sample in Plaid format (positive amount = outflow, negative = inflow).
// Replaceable service layer: Stage 2 swaps this source for a server-side Plaid Sandbox call.
export type Account = {
  id: string;
  name: string;
  type: "depository" | "credit";
  subtype: string;
  currency: string;
  current: number | null;
  available: number | null;
  limit: number | null;
  mask: string;
};

export type Transaction = {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  amount: number;
  category: string;
  accountId: string;
  pending: boolean;
};

export const REFERENCE_DATE = "2026-09-25";

export const ACCOUNTS: Account[] = [
  { id: "checking", name: "Plaid Checking", type: "depository", subtype: "checking", currency: "USD", current: 110, available: 100, limit: null, mask: "0000" },
  { id: "saving", name: "Plaid Saving", type: "depository", subtype: "savings", currency: "USD", current: 210, available: 200, limit: null, mask: "1111" },
  { id: "credit", name: "Plaid Credit Card", type: "credit", subtype: "credit card", currency: "USD", current: 410, available: null, limit: null, mask: "3333" },
  { id: "business", name: "Plaid Business Credit Card", type: "credit", subtype: "credit card", currency: "USD", current: 5020, available: 4980, limit: null, mask: "9999" },
];

export const TRANSACTIONS: Transaction[] = [
  { id: "t1", date: "2026-09-24", name: "Café da Esquina", amount: 12.5, category: "Alimentação", accountId: "checking", pending: false },
  { id: "t2", date: "2026-09-24", name: "Mercado Bom Preço", amount: 54.2, category: "Alimentação", accountId: "credit", pending: false },
  { id: "t3", date: "2026-09-23", name: "Restaurante Sabor", amount: 38.9, category: "Alimentação", accountId: "credit", pending: true },
  { id: "t4", date: "2026-09-22", name: "Depósito de salário", amount: -1500, category: "Entrada", accountId: "checking", pending: false },
  { id: "t5", date: "2026-09-21", name: "Transporte por aplicativo", amount: 18.4, category: "Transporte", accountId: "checking", pending: false },
  { id: "t6", date: "2026-09-20", name: "Transferência para poupança", amount: 200, category: "Transferência", accountId: "checking", pending: false },
  { id: "t7", date: "2026-09-20", name: "Transferência da conta", amount: -200, category: "Transferência", accountId: "saving", pending: false },
  { id: "t8", date: "2026-09-19", name: "Passagem aérea", amount: 320, category: "Viagem", accountId: "business", pending: false },
  { id: "t9", date: "2026-09-18", name: "Hotel Praia", amount: 410, category: "Viagem", accountId: "business", pending: false },
  { id: "t10", date: "2026-09-15", name: "Padaria Pão Quente", amount: 9.8, category: "Alimentação", accountId: "checking", pending: false },
  { id: "t11", date: "2026-09-12", name: "Streaming mensal", amount: 15.99, category: "Assinaturas", accountId: "credit", pending: false },
  { id: "t12", date: "2026-08-30", name: "Mercado Bom Preço", amount: 71.35, category: "Alimentação", accountId: "credit", pending: false },
];

/** Service interface: the chat only talks to this, so Stage 2 can swap the source. */
export type FinanceData = { accounts: Account[]; transactions: Transaction[]; referenceDate: string };
export function getLocalDemoData(): FinanceData {
  return { accounts: ACCOUNTS, transactions: TRANSACTIONS, referenceDate: REFERENCE_DATE };
}
