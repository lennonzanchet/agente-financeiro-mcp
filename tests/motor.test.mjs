// Rode com: node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import { usd, resumoSaldos, ultimasTransacoes, gastosPorCategoria, gastoEmCategoria, interpretar, responder } from "../src/motor.js";
import { contas, transacoes } from "../src/dados.js";

test("formata USD no padrão brasileiro e trata ausente", () => {
  assert.equal(usd(110), "US$ 110,00");
  assert.equal(usd(5020), "US$ 5.020,00");
  assert.equal(usd(null), "Não informado");
});

test("saldos: dívida não é dinheiro disponível", () => {
  const r = resumoSaldos(contas);
  assert.equal(r.totalDisponivelEmContas, 300);            // 100 + 200
  assert.equal(r.totalDividas, 5430);                      // 410 + 5020
  const cartao = r.linhas.find((l) => l.nome === "Plaid Credit Card");
  assert.equal(cartao.saldoAtual, "US$ 410,00 de dívida");
  assert.equal(cartao.disponivel, "Não informado");
  const emp = r.linhas.find((l) => l.nome === "Plaid Business Credit Card");
  assert.equal(emp.disponivel, "US$ 4.980,00 de crédito");
});

test("5 transações mais recentes, ordenadas por data", () => {
  const u = ultimasTransacoes(5, transacoes);
  assert.equal(u.length, 5);
  assert.ok(u[0].data >= u[4].data);
});

test("resumo por categoria exclui transferências, entradas e pendentes", () => {
  const r = gastosPorCategoria(transacoes);
  // Alimentação confirmada: 12,50 + 54,20 + 9,80 + 71,35 = 147,85 (o restaurante de 38,90 está pendente)
  assert.equal(r.porCategoria.find((c) => c.categoria === "Alimentação").total, 147.85);
  assert.equal(r.totalPendente, 38.9);
  assert.ok(!r.porCategoria.some((c) => c.categoria === "Transferência" || c.categoria === "Entrada"));
  // total confirmado = 147,85 + transporte 18,40 + viagem 730 + assinaturas 15,99
  assert.equal(r.totalConfirmado, 912.24);
  assert.equal(r.registrosAnalisados, 12);
});

test("gasto em categoria informa pendente à parte e funciona sem acento", () => {
  const g = gastoEmCategoria("alimentacao", transacoes);
  assert.equal(g.total, 147.85);
  assert.equal(g.pendente, 38.9);
  assert.equal(g.quantidade, 4);
});

test("interpretação de intenções e pergunta sem suporte", () => {
  assert.equal(interpretar("Quanto gastei com alimentação?").intencao, "gasto_categoria");
  assert.equal(interpretar("Consultar meus saldos").intencao, "saldos");
  assert.equal(interpretar("Mostrar minhas contas").intencao, "contas");
  assert.equal(interpretar("Ver minhas últimas transações").intencao, "ultimas");
  assert.equal(interpretar("Resumir minhas movimentações").intencao, "resumo");
  const r = responder("Qual a previsão do tempo?");
  assert.match(r.blocos[0].texto, /Não invento números/);
});
