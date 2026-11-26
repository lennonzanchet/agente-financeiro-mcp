// Dados LOCAIS e FICTÍCIOS (modo demonstração, Etapa 1 do guia).
// Amostra pequena no formato da Plaid Sandbox. NÃO são as 14 contas / 48 transações
// do ensaio do Expert — são só 4 contas e 12 transações inventadas para a demo.
// Convenção Plaid: valor POSITIVO = saída (gasto); NEGATIVO = entrada.

export const DATA_REFERENCIA = "2026-09-25";
export const MOEDA = "USD";

export const contas = [
  { id: "acc_1", nome: "Plaid Checking",            tipo: "depository", subtipo: "checking", saldoAtual: 110.0,  disponivel: 100.0 },
  { id: "acc_2", nome: "Plaid Saving",              tipo: "depository", subtipo: "savings",  saldoAtual: 210.0,  disponivel: 200.0 },
  { id: "acc_3", nome: "Plaid Credit Card",         tipo: "credit",     subtipo: "credit card", saldoAtual: 410.0,  disponivel: null,   limite: null },
  { id: "acc_4", nome: "Plaid Business Credit Card",tipo: "credit",     subtipo: "credit card", saldoAtual: 5020.0, disponivel: 4980.0, limite: 10000.0 },
];

export const transacoes = [
  { id: "t01", data: "2026-09-24", descricao: "Café da Esquina",             valor: 12.5,    categoria: "Alimentação",   conta: "acc_1", pendente: false },
  { id: "t02", data: "2026-09-24", descricao: "Mercado Bom Preço",           valor: 54.2,    categoria: "Alimentação",   conta: "acc_3", pendente: false },
  { id: "t03", data: "2026-09-23", descricao: "Restaurante Sabor",           valor: 38.9,    categoria: "Alimentação",   conta: "acc_3", pendente: true  },
  { id: "t04", data: "2026-09-22", descricao: "Depósito de salário",         valor: -1500.0, categoria: "Entrada",       conta: "acc_1", pendente: false },
  { id: "t05", data: "2026-09-21", descricao: "Transporte por aplicativo",   valor: 18.4,    categoria: "Transporte",    conta: "acc_1", pendente: false },
  { id: "t06", data: "2026-09-20", descricao: "Transferência para poupança", valor: 200.0,   categoria: "Transferência", conta: "acc_1", pendente: false },
  { id: "t07", data: "2026-09-20", descricao: "Transferência da conta",      valor: -200.0,  categoria: "Transferência", conta: "acc_2", pendente: false },
  { id: "t08", data: "2026-09-19", descricao: "Passagem aérea",              valor: 320.0,   categoria: "Viagem",        conta: "acc_4", pendente: false },
  { id: "t09", data: "2026-09-18", descricao: "Hotel Praia",                 valor: 410.0,   categoria: "Viagem",        conta: "acc_4", pendente: false },
  { id: "t10", data: "2026-09-15", descricao: "Padaria Pão Quente",          valor: 9.8,     categoria: "Alimentação",   conta: "acc_1", pendente: false },
  { id: "t11", data: "2026-09-12", descricao: "Streaming mensal",            valor: 15.99,   categoria: "Assinaturas",   conta: "acc_3", pendente: false },
  { id: "t12", data: "2026-08-30", descricao: "Mercado Bom Preço",           valor: 71.35,   categoria: "Alimentação",   conta: "acc_3", pendente: false },
];
