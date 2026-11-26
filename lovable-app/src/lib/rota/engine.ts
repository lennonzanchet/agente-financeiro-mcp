// Deterministic, rule-based intent parsing and calculations (no LLM).
import type { Account, FinanceData, Transaction } from "./demo-data";

export const NOT_INFORMED = "Não informado";
const NON_SPEND = new Set(["Entrada", "Transferência"]);
const CATEGORIES: { name: string; keys: RegExp }[] = [
  { name: "Alimentação", keys: /\b(alimenta\w*|comida|refeic\w*|restaurante\w*|mercado\w*|supermercado\w*|padaria\w*|cafe\w*|lanche\w*)\b/ },
  { name: "Viagem", keys: /\b(viage\w*|passage\w*|hote\w*|hospedage\w*|voo\w*)\b/ },
  { name: "Transporte", keys: /\b(transporte\w*|uber|taxi\w*|aplicativo de transporte|corrida\w*)\b/ },
  { name: "Assinaturas", keys: /\b(assinatura\w*|streaming|mensalidade\w*)\b/ },
];
const MONTHS = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export function formatMoney(v: number | null | undefined, currency = "USD"): string {
  if (v === null || v === undefined || Number.isNaN(v)) return NOT_INFORMED;
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(v).replace(/\u00a0/g, " ");
}
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}
const round = (n: number) => Math.round(n * 100) / 100;
export function normalize(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
}
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
function validDate(y: number, m: number, d: number) {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export type Period = { start: string; end: string; label: string };

export function parsePeriod(raw: string, referenceDate: string): Period | null {
  const t = normalize(raw);
  const refYear = Number(referenceDate.slice(0, 4));
  const refMonth = Number(referenceDate.slice(5, 7));
  const dates = [...t.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/g)].map((m) => {
    const d = Number(m[1]), mo = Number(m[2]), y = m[3] ? Number(m[3]) : refYear;
    return validDate(y, mo, d) ? iso(y, mo, d) : null;
  });
  if (dates.length > 0) {
    if (dates.some((d) => d === null)) return null;
    const list = (dates as string[]).sort();
    const start = list[0]!, end = list[list.length - 1]!;
    return { start, end, label: start === end ? formatDate(start) : `${formatDate(start)} a ${formatDate(end)}` };
  }
  const days = t.match(/ultim[oa]s? (\d{1,3}) dias/);
  if (days) {
    const n = Number(days[1]);
    const ref = new Date(`${referenceDate}T00:00:00Z`);
    const startD = new Date(ref.getTime() - (n - 1) * 86400000);
    const start = startD.toISOString().slice(0, 10);
    return { start, end: referenceDate, label: `últimos ${n} dias (${formatDate(start)} a ${formatDate(referenceDate)})` };
  }
  let month: number | null = null;
  let year = refYear;
  if (/\b(este|esse|neste|nesse) mes\b/.test(t)) month = refMonth;
  else if (/\bmes passado\b/.test(t)) { month = refMonth === 1 ? 12 : refMonth - 1; if (refMonth === 1) year -= 1; }
  else {
    const idx = MONTHS.findIndex((m) => new RegExp(`\\b${m}\\b`).test(t));
    if (idx >= 0) { month = idx + 1; if (month > refMonth) year -= 1; }
  }
  if (month !== null) {
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const name = MONTHS[month - 1]!.replace("marco", "março");
    return { start: iso(year, month, 1), end: iso(year, month, last), label: `${name} de ${year} (${formatDate(iso(year, month, 1))} a ${formatDate(iso(year, month, last))})` };
  }
  return null;
}

export function detectCategory(raw: string): string | null {
  const t = normalize(raw);
  return CATEGORIES.find((c) => c.keys.test(t))?.name ?? null;
}
export function detectAccount(raw: string, accounts: Account[]): Account | null {
  const t = normalize(raw);
  const find = (id: string) => accounts.find((a) => a.id === id) ?? null;
  if (/\b(business|empresarial)\b/.test(t)) return find("business");
  if (/\b(checking|conta corrente|corrente)\b/.test(t)) return find("checking");
  if (/\b(saving|savings|poupanca)\b/.test(t)) return find("saving");
  if (/\b(credit card|cartao de credito)\b/.test(t)) return find("credit");
  return null;
}

const isSpend = (tx: Transaction) => tx.amount > 0 && !NON_SPEND.has(tx.category);

export type Filter = { period?: Period; accountId?: string; category?: string };
function inScope(tx: Transaction, f: Filter) {
  if (f.period && (tx.date < f.period.start || tx.date > f.period.end)) return false;
  if (f.accountId && tx.accountId !== f.accountId) return false;
  return true;
}
function dataRange(txs: Transaction[]): Period | null {
  if (txs.length === 0) return null;
  const ds = txs.map((t) => t.date).sort();
  return { start: ds[0]!, end: ds[ds.length - 1]!, label: `${formatDate(ds[0]!)} a ${formatDate(ds[ds.length - 1]!)}` };
}

export function computeBalances(data: FinanceData) {
  const dep = data.accounts.filter((a) => a.type === "depository");
  const cred = data.accounts.filter((a) => a.type === "credit");
  const availableCash = round(dep.reduce((s, a) => s + (a.available ?? 0), 0));
  const debt = round(cred.reduce((s, a) => s + (a.current ?? 0), 0));
  const creditInformed = cred.filter((a) => a.available !== null);
  const availableCredit = round(creditInformed.reduce((s, a) => s + (a.available ?? 0), 0));
  return { availableCash, debt, availableCredit, creditInformedCount: creditInformed.length, creditCount: cred.length };
}

export function computeSpend(data: FinanceData, f: Filter) {
  const scoped = data.transactions.filter((t) => inScope(t, f));
  const spend = scoped.filter((t) => isSpend(t) && (!f.category || t.category === f.category));
  const confirmed = spend.filter((t) => !t.pending);
  const pending = spend.filter((t) => t.pending);
  const byCat = new Map<string, { total: number; count: number }>();
  for (const t of confirmed) {
    const c = byCat.get(t.category) ?? { total: 0, count: 0 };
    byCat.set(t.category, { total: c.total + t.amount, count: c.count + 1 });
  }
  return {
    analyzed: scoped.length,
    confirmedTotal: round(confirmed.reduce((s, t) => s + t.amount, 0)),
    confirmedCount: confirmed.length,
    pendingTotal: round(pending.reduce((s, t) => s + t.amount, 0)),
    pendingCount: pending.length,
    rows: spend,
    categories: [...byCat.entries()].map(([category, v]) => ({ category, total: round(v.total), count: v.count })).sort((a, b) => b.total - a.total),
    range: f.period ?? dataRange(scoped),
  };
}

// ---------- Reply model ----------
export type TxView = { id: string; date: string; name: string; account: string; category: string; amount: string; direction: "Saída" | "Entrada"; pending: boolean };
export type Block =
  | { type: "text"; text: string }
  | { type: "note"; text: string }
  | { type: "stats"; items: { label: string; value: string; hint?: string; tone?: "positive" | "negative" | "neutral" }[] }
  | { type: "accounts"; accounts: { name: string; kind: string; currency: string; current: string; available: string; limit: string; mask: string; isDebt: boolean }[] }
  | { type: "transactions"; title: string; rows: TxView[] }
  | { type: "categories"; title: string; rows: { category: string; total: number; formatted: string; count: number }[] };
export type Reply = { intent: string; blocks: Block[]; suggestions: string[] };

export const DEFAULT_SUGGESTIONS = ["Mostrar minhas contas", "Consultar meus saldos", "Ver minhas últimas transações", "Quanto gastei com alimentação?", "Resumir minhas movimentações"];

function txView(t: Transaction, data: FinanceData): TxView {
  const acc = data.accounts.find((a) => a.id === t.accountId);
  return { id: t.id, date: formatDate(t.date), name: t.name, account: acc?.name ?? NOT_INFORMED, category: t.category || NOT_INFORMED, amount: formatMoney(Math.abs(t.amount), acc?.currency ?? "USD"), direction: t.amount > 0 ? "Saída" : "Entrada", pending: t.pending };
}
const kindLabel = (a: Account) => (a.type === "depository" ? (a.subtype === "savings" ? "Poupança" : "Conta corrente") : "Cartão de crédito");
const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;

export function answer(question: string, data: FinanceData): Reply {
  const t = normalize(question);
  const period = parsePeriod(question, data.referenceDate);
  const category = detectCategory(question);
  const account = detectAccount(question, data.accounts);
  const filter: Filter = {};
  if (period) filter.period = period;
  if (account) filter.accountId = account.id;
  if (category) filter.category = category;

  if (/\b(pagar|pague|pagamento|transferir|transfira|transferencia para|mandar dinheiro|enviar dinheiro|pix|emprestimo|contratar|financiamento|financiar|investir|sacar|boleto|parcelar)\b/.test(t) && !/\b(gast|mostr|ver|list|quais|quanto)/.test(t)) {
    return { intent: "write_blocked", blocks: [{ type: "text", text: "Não consigo fazer pagamentos, transferências, contratação de crédito ou qualquer operação bancária. Esta demonstração só lê contas, saldos e transações fictícias para ajudar você a entender seus gastos." }], suggestions: ["Consultar meus saldos", "Resumir minhas movimentações"] };
  }
  if (/\b(em reais|para reais|converter|conversao|cotacao|dolar hoje)\b/.test(t)) {
    return { intent: "no_conversion", blocks: [{ type: "text", text: "Os valores desta amostra estão em dólar (USD) e não há conversão de moeda implementada. Por isso mostro tudo em US$, sem converter para reais." }], suggestions: ["Consultar meus saldos", "Quanto gastei em setembro?"] };
  }
  if (/\b(previs\w*|prever|vou gastar|proximo mes|futuro|recorren\w*|economizar quanto|posso viajar|consigo viajar|tempo real|atualiz\w*)\b/.test(t)) {
    return { intent: "unsupported", blocks: [{ type: "text", text: "Não faço previsões, não identifico recorrências e não atualizo dados em tempo real. Posso apenas mostrar o que está nos registros fictícios desta demonstração (data de referência 25/09/2026)." }, { type: "note", text: "Para planejar uma viagem, veja quanto dinheiro está disponível e quanto já foi gasto com Viagem." }], suggestions: ["Consultar meus saldos", "Quanto gastei com viagem?", "Resumir minhas movimentações"] };
  }
  const unknownCat = t.match(/\bgast\w* (?:com|em) ([a-z]+)/);
  if (!category && unknownCat && !period && !account && !["que", "o", "a", "os", "as", "cada", "total", "tudo"].includes(unknownCat[1]!)) {
    return { intent: "unknown_category", blocks: [{ type: "text", text: `Não encontrei a categoria "${unknownCat[1]}" nos registros. As categorias de consumo disponíveis nesta amostra são: Alimentação, Viagem, Transporte e Assinaturas.` }], suggestions: ["Quanto gastei com alimentação?", "Quanto gastei com viagem?", "Resumir minhas movimentações"] };
  }
  if (/\b(oi|ola|ajuda|o que voce faz|como funciona|bom dia|boa tarde|boa noite)\b/.test(t) && t.length < 40) {
    return { intent: "help", blocks: [{ type: "text", text: "Posso mostrar suas contas, saldos, últimas transações e quanto você gastou por categoria ou período — por exemplo \"quanto gastei em setembro?\" ou \"gastos entre 15/09 e 24/09\"." }], suggestions: DEFAULT_SUGGESTIONS };
  }

  if (/\b(resum\w*|por categoria|categorias|panorama|visao geral)\b/.test(t)) return summaryReply(data, filter);
  if (category || /\b(gast\w*|gasto\w*|consum\w*|despes\w*|saidas?)\b/.test(t)) return spendReply(data, filter);
  if (/\b(entradas?|recebi|receb\w*|salario|renda)\b/.test(t)) return incomeReply(data, filter);
  if (/\b(transac\w*|moviment\w*|extrato|compras?|ultimas|lancamentos?)\b/.test(t)) return txReply(data, filter, t);
  if (/\b(saldos?|disponivel|dividas?|devo|limites?|credito|quanto tenho|dinheiro)\b/.test(t)) return balanceReply(data);
  if (/\b(contas?|cartoes|cartao|moedas?)\b/.test(t)) return accountsReply(data);

  return { intent: "fallback", blocks: [{ type: "text", text: "Não entendi esse pedido com as regras locais desta demonstração, e prefiro não inventar uma resposta. Tente uma das sugestões abaixo." }], suggestions: DEFAULT_SUGGESTIONS };
}

function accountsReply(data: FinanceData): Reply {
  const currencies = [...new Set(data.accounts.map((a) => a.currency))].join(", ");
  return {
    intent: "accounts",
    blocks: [
      { type: "text", text: `Encontrei ${plural(data.accounts.length, "conta", "contas")} nesta amostra de demonstração. Moeda: ${currencies}.` },
      { type: "accounts", accounts: data.accounts.map((a) => ({ name: a.name, kind: kindLabel(a), currency: a.currency || NOT_INFORMED, current: formatMoney(a.current, a.currency), available: formatMoney(a.available, a.currency), limit: formatMoney(a.limit, a.currency), mask: a.mask, isDebt: a.type === "credit" })) },
    ],
    suggestions: ["Consultar meus saldos", "Ver minhas últimas transações"],
  };
}

function balanceReply(data: FinanceData): Reply {
  const b = computeBalances(data);
  return {
    intent: "balances",
    blocks: [
      { type: "stats", items: [
        { label: "Dinheiro disponível", value: formatMoney(b.availableCash), hint: "Soma do disponível em conta corrente e poupança", tone: "positive" },
        { label: "Dívidas nos cartões", value: formatMoney(b.debt), hint: "Saldo devedor — não é dinheiro disponível", tone: "negative" },
        { label: "Crédito disponível", value: formatMoney(b.availableCredit), hint: `Informado em ${b.creditInformedCount} de ${b.creditCount} cartões`, tone: "neutral" },
      ] },
      { type: "accounts", accounts: data.accounts.map((a) => ({ name: a.name, kind: kindLabel(a), currency: a.currency, current: formatMoney(a.current, a.currency), available: formatMoney(a.available, a.currency), limit: formatMoney(a.limit, a.currency), mask: a.mask, isDebt: a.type === "credit" })) },
      { type: "note", text: "Nos cartões, o saldo atual é o valor devido. Limite total não informado nesta amostra. Saldos da data de referência 25/09/2026, sem atualização em tempo real." },
    ],
    suggestions: ["Ver minhas últimas transações", "Resumir minhas movimentações"],
  };
}

function txReply(data: FinanceData, f: Filter, t: string): Reply {
  const scoped = data.transactions.filter((x) => inScope(x, f)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const latest = !f.period;
  const rows = latest ? scoped.slice(0, 5) : scoped;
  const acc = f.accountId ? data.accounts.find((a) => a.id === f.accountId)?.name : null;
  if (rows.length === 0) {
    const range = dataRange(data.transactions);
    return { intent: "transactions_empty", blocks: [{ type: "text", text: `Não encontrei transações${f.period ? ` em ${f.period.label}` : ""}${acc ? ` na ${acc}` : ""}. Os registros desta amostra vão de ${range?.label ?? NOT_INFORMED}.` }], suggestions: ["Ver minhas últimas transações", "Quanto gastei em setembro?"] };
  }
  const head = latest
    ? `Estas são as ${plural(rows.length, "transação mais recente", "transações mais recentes")}${acc ? ` da ${acc}` : ""}, de ${scoped.length} registros analisados.`
    : `Encontrei ${plural(rows.length, "transação", "transações")} em ${f.period!.label}${acc ? ` na ${acc}` : ""}.`;
  void t;
  return {
    intent: "transactions",
    blocks: [{ type: "text", text: head }, { type: "transactions", title: latest ? "Mais recentes" : "Transações do período", rows: rows.map((x) => txView(x, data)) }, { type: "note", text: "Saída = dinheiro que saiu; Entrada = dinheiro que entrou. Itens pendentes ainda não foram confirmados." }],
    suggestions: ["Resumir minhas movimentações", "Quanto gastei com alimentação?"],
  };
}

function spendReply(data: FinanceData, f: Filter): Reply {
  const s = computeSpend(data, f);
  const acc = f.accountId ? data.accounts.find((a) => a.id === f.accountId)?.name : null;
  const scope = `${f.category ? ` com ${f.category}` : ""}${acc ? ` na ${acc}` : ""}`;
  const periodLabel = s.range?.label ?? NOT_INFORMED;
  if (s.analyzed === 0) {
    const range = dataRange(data.transactions);
    return { intent: "spend_empty", blocks: [{ type: "text", text: `Não há registros${f.period ? ` em ${f.period.label}` : ""}${acc ? ` na ${acc}` : ""}. Os dados desta amostra vão de ${range?.label ?? NOT_INFORMED}.` }], suggestions: ["Quanto gastei em setembro?", "Resumir minhas movimentações"] };
  }
  const blocks: Block[] = [
    { type: "text", text: s.confirmedCount + s.pendingCount === 0 ? `Não encontrei gastos${scope} em ${periodLabel}.` : `Gasto confirmado${scope}: ${formatMoney(s.confirmedTotal)} em ${plural(s.confirmedCount, "transação", "transações")}.` },
    { type: "stats", items: [
      { label: "Consumo confirmado", value: formatMoney(s.confirmedTotal), hint: plural(s.confirmedCount, "transação", "transações"), tone: "negative" },
      { label: "Pendente (fora do total)", value: formatMoney(s.pendingTotal), hint: plural(s.pendingCount, "transação", "transações"), tone: "neutral" },
    ] },
  ];
  if (!f.category && s.categories.length > 0) blocks.push({ type: "categories", title: "Consumo confirmado por categoria", rows: s.categories.map((c) => ({ ...c, formatted: formatMoney(c.total) })) });
  if (s.rows.length > 0) blocks.push({ type: "transactions", title: "Transações consideradas", rows: s.rows.map((x) => txView(x, data)) });
  blocks.push({ type: "note", text: `Período analisado: ${periodLabel} · ${plural(s.analyzed, "registro analisado", "registros analisados")}. Entradas e transferências não contam como consumo.` });
  return { intent: "spend", blocks, suggestions: ["Quanto gastei com viagem?", "Gastos entre 15/09 e 24/09", "Resumir minhas movimentações"] };
}

function incomeReply(data: FinanceData, f: Filter): Reply {
  const scoped = data.transactions.filter((x) => inScope(x, f));
  const inc = scoped.filter((x) => x.amount < 0 && x.category === "Entrada");
  const conf = inc.filter((x) => !x.pending);
  const range = f.period ?? dataRange(scoped);
  return {
    intent: "income",
    blocks: [
      { type: "text", text: inc.length === 0 ? "Não encontrei entradas nesse recorte." : `Entradas confirmadas: ${formatMoney(round(-conf.reduce((s, x) => s + x.amount, 0)))} em ${plural(conf.length, "registro", "registros")}.` },
      ...(inc.length > 0 ? [{ type: "transactions", title: "Entradas", rows: inc.map((x) => txView(x, data)) } as Block] : []),
      { type: "note", text: `Período analisado: ${range?.label ?? NOT_INFORMED} · ${plural(scoped.length, "registro analisado", "registros analisados")}. Transferências entre contas próprias não contam como entrada.` },
    ],
    suggestions: ["Resumir minhas movimentações", "Consultar meus saldos"],
  };
}

function summaryReply(data: FinanceData, f: Filter): Reply {
  const base: Filter = {};
  if (f.period) base.period = f.period;
  if (f.accountId) base.accountId = f.accountId;
  const s = computeSpend(data, base);
  const scoped = data.transactions.filter((x) => inScope(x, base));
  if (scoped.length === 0) return spendReply(data, base);
  const income = round(-scoped.filter((x) => x.amount < 0 && x.category === "Entrada" && !x.pending).reduce((a, x) => a + x.amount, 0));
  const transfers = scoped.filter((x) => x.category === "Transferência");
  return {
    intent: "summary",
    blocks: [
      { type: "text", text: `Resumo de ${s.range?.label ?? NOT_INFORMED}, com ${plural(scoped.length, "registro analisado", "registros analisados")}.` },
      { type: "stats", items: [
        { label: "Entradas confirmadas", value: formatMoney(income), tone: "positive" },
        { label: "Consumo confirmado", value: formatMoney(s.confirmedTotal), hint: plural(s.confirmedCount, "transação", "transações"), tone: "negative" },
        { label: "Pendente (fora do total)", value: formatMoney(s.pendingTotal), hint: plural(s.pendingCount, "transação", "transações"), tone: "neutral" },
        { label: "Transferências entre contas", value: plural(transfers.length, "registro", "registros"), hint: "Não contam como consumo", tone: "neutral" },
      ] },
      { type: "categories", title: "Consumo confirmado por categoria", rows: s.categories.map((c) => ({ ...c, formatted: formatMoney(c.total) })) },
      { type: "note", text: "Valores positivos na Plaid são saídas e negativos são entradas. Totais calculados apenas sobre a amostra local." },
    ],
    suggestions: ["Quanto gastei com alimentação?", "Quanto gastei em setembro?", "Ver minhas últimas transações"],
  };
}
