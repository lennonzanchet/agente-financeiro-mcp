// Motor de respostas: o CÓDIGO calcula, a resposta só apresenta o resultado.
// Funções puras (sem DOM), usadas no navegador e nos testes (node --test).
// Camada de serviço substituível: na Etapa 2 troque `dados.js` por chamadas ao backend
// (POST /accounts/get e /transactions/get da Plaid Sandbox) mantendo estas assinaturas.

import { contas as CONTAS, transacoes as TRANSACOES, DATA_REFERENCIA } from "./dados.js";

const fmt = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const usd = (v) => (v === null || v === undefined ? "Não informado" : `US$ ${fmt.format(v)}`);
const arred = (v) => Math.round(v * 100) / 100;
const semAcento = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function nomeConta(id, contas = CONTAS) {
  return contas.find((c) => c.id === id)?.nome ?? "Não informado";
}

export function listarContas(contas = CONTAS) {
  return contas.map((c) => ({ nome: c.nome, tipo: c.subtipo, moeda: "USD" }));
}

/** Separa dinheiro disponível, dívidas e limites. Saldo devedor NÃO é dinheiro disponível. */
export function resumoSaldos(contas = CONTAS) {
  const linhas = contas.map((c) => {
    const ehCredito = c.tipo === "credit";
    return {
      nome: c.nome,
      saldoAtual: ehCredito ? `${usd(c.saldoAtual)} de dívida` : usd(c.saldoAtual),
      disponivel: ehCredito && c.disponivel !== null ? `${usd(c.disponivel)} de crédito` : usd(c.disponivel),
    };
  });
  const dinheiro = arred(contas.filter((c) => c.tipo === "depository").reduce((s, c) => s + (c.disponivel ?? 0), 0));
  const dividas = arred(contas.filter((c) => c.tipo === "credit").reduce((s, c) => s + c.saldoAtual, 0));
  return { linhas, totalDisponivelEmContas: dinheiro, totalDividas: dividas };
}

export function ultimasTransacoes(n = 5, transacoes = TRANSACOES) {
  return [...transacoes].sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id)).slice(0, n);
}

export function transacoesPorPeriodo(inicio, fim, transacoes = TRANSACOES) {
  return transacoes.filter((t) => t.data >= inicio && t.data <= fim);
}

/**
 * Resumo de gastos por categoria.
 * - só valores positivos (saídas); entradas e transferências NÃO contam como consumo;
 * - transações pendentes ficam FORA dos totais confirmados e são informadas à parte.
 */
export function gastosPorCategoria(transacoes = TRANSACOES) {
  const consumo = transacoes.filter((t) => t.valor > 0 && t.categoria !== "Transferência");
  const confirmadas = consumo.filter((t) => !t.pendente);
  const pendentes = consumo.filter((t) => t.pendente);
  const mapa = {};
  for (const t of confirmadas) mapa[t.categoria] = arred((mapa[t.categoria] ?? 0) + t.valor);
  const porCategoria = Object.entries(mapa).map(([categoria, total]) => ({ categoria, total })).sort((a, b) => b.total - a.total);
  return {
    porCategoria,
    totalConfirmado: arred(confirmadas.reduce((s, t) => s + t.valor, 0)),
    totalPendente: arred(pendentes.reduce((s, t) => s + t.valor, 0)),
    registrosAnalisados: transacoes.length,
    periodo: periodoDe(transacoes),
  };
}

export function gastoEmCategoria(categoria, transacoes = TRANSACOES) {
  const alvo = semAcento(categoria);
  const r = gastosPorCategoria(transacoes);
  const achada = r.porCategoria.find((c) => semAcento(c.categoria) === alvo);
  const pendente = transacoes.filter((t) => t.valor > 0 && t.pendente && semAcento(t.categoria) === alvo)
    .reduce((s, t) => s + t.valor, 0);
  const qtd = transacoes.filter((t) => t.valor > 0 && !t.pendente && semAcento(t.categoria) === alvo).length;
  return { categoria, total: achada?.total ?? 0, pendente: arred(pendente), quantidade: qtd, periodo: r.periodo, registrosAnalisados: transacoes.length };
}

function periodoDe(transacoes) {
  if (!transacoes.length) return null;
  const datas = transacoes.map((t) => t.data).sort();
  return { inicio: datas[0], fim: datas[datas.length - 1] };
}

const dataBR = (iso) => iso.split("-").reverse().join("/");

/** Interpreta a pergunta por regras simples (SIMULAÇÃO local — não é IA). */
export function interpretar(texto) {
  const t = semAcento(texto);
  if (/(alimenta|comida|mercado|restaurante)/.test(t)) return { intencao: "gasto_categoria", categoria: "Alimentação" };
  if (/(viagem|viajei|passagem|hotel)/.test(t)) return { intencao: "gasto_categoria", categoria: "Viagem" };
  if (/(transporte|uber|aplicativo de transporte)/.test(t)) return { intencao: "gasto_categoria", categoria: "Transporte" };
  if (/(assinatura|streaming)/.test(t)) return { intencao: "gasto_categoria", categoria: "Assinaturas" };
  if (/(resum|categoria|movimenta)/.test(t)) return { intencao: "resumo" };
  if (/(ultima|recente|transac|extrato)/.test(t)) return { intencao: "ultimas" };
  if (/(saldo|disponivel|divida|limite|quanto tenho)/.test(t)) return { intencao: "saldos" };
  if (/(conta)/.test(t)) return { intencao: "contas" };
  return { intencao: "desconhecida" };
}

/** Devolve a resposta estruturada: { blocos: [{tipo:'texto'|'tabela', ...}] } */
export function responder(pergunta, dados = { contas: CONTAS, transacoes: TRANSACOES }) {
  const { intencao, categoria } = interpretar(pergunta);
  const { contas, transacoes } = dados;
  switch (intencao) {
    case "contas":
      return { blocos: [
        { tipo: "texto", texto: `Você tem ${contas.length} contas nesta demonstração (moeda USD):` },
        { tipo: "tabela", colunas: ["Conta", "Tipo", "Moeda"], linhas: listarContas(contas).map((c) => [c.nome, c.tipo, c.moeda]) },
      ] };
    case "saldos": {
      const r = resumoSaldos(contas);
      return { blocos: [
        { tipo: "tabela", colunas: ["Conta", "Saldo atual", "Disponível"], linhas: r.linhas.map((l) => [l.nome, l.saldoAtual, l.disponivel]) },
        { tipo: "texto", texto: `Dinheiro disponível em contas (checking + saving): ${usd(r.totalDisponivelEmContas)}. Dívidas nos cartões: ${usd(r.totalDividas)}. Dívida não é dinheiro disponível.` },
      ] };
    }
    case "ultimas": {
      const ult = ultimasTransacoes(5, transacoes);
      return { blocos: [
        { tipo: "texto", texto: "Suas 5 transações mais recentes (valor positivo = saída, negativo = entrada):" },
        { tipo: "tabela", colunas: ["Data", "Descrição", "Valor", "Conta", "Situação"],
          linhas: ult.map((t) => [dataBR(t.data), t.descricao, usd(t.valor), nomeConta(t.conta, contas), t.pendente ? "Pendente" : "Confirmada"]) },
      ] };
    }
    case "resumo": {
      const r = gastosPorCategoria(transacoes);
      return { blocos: [
        { tipo: "texto", texto: `Gastos confirmados por categoria, de ${dataBR(r.periodo.inicio)} a ${dataBR(r.periodo.fim)} (${r.registrosAnalisados} registros analisados; transferências e entradas não contam como consumo):` },
        { tipo: "tabela", colunas: ["Categoria", "Total"], linhas: r.porCategoria.map((c) => [c.categoria, usd(c.total)]) },
        { tipo: "texto", texto: `Total confirmado: ${usd(r.totalConfirmado)}. Pendentes (fora do total): ${usd(r.totalPendente)}.` },
      ] };
    }
    case "gasto_categoria": {
      const g = gastoEmCategoria(categoria, transacoes);
      let msg = `Em ${g.categoria} você gastou ${usd(g.total)} em ${g.quantidade} transação(ões) confirmada(s), de ${dataBR(g.periodo.inicio)} a ${dataBR(g.periodo.fim)} (${g.registrosAnalisados} registros analisados).`;
      if (g.pendente > 0) msg += ` Há ainda ${usd(g.pendente)} pendente(s), não incluído(s) no total.`;
      return { blocos: [{ tipo: "texto", texto: msg }] };
    }
    default:
      return { blocos: [{ tipo: "texto", texto: "Ainda não sei responder isso com os dados disponíveis. Posso mostrar contas, saldos, últimas transações ou gastos por categoria. Não invento números." }] };
  }
}

export { DATA_REFERENCIA, dataBR };
