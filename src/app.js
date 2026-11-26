// Interface do chat (Etapa 1: modo demonstração local, dados fictícios).
import { responder, DATA_REFERENCIA, dataBR } from "./motor.js";
import { CONFIG } from "./config.js";

const $ = (id) => document.getElementById(id);
const CHAVE = "rota-conversas-v1";           // histórico só no navegador; NUNCA guarde credenciais aqui
const SUGESTOES = ["Mostrar minhas contas", "Consultar meus saldos", "Ver minhas últimas transações",
                   "Quanto gastei com alimentação?", "Resumir minhas movimentações"];

let conversas = JSON.parse(localStorage.getItem(CHAVE) || "[]");
let atual = null;

const salvar = () => localStorage.setItem(CHAVE, JSON.stringify(conversas.slice(0, 20)));

function novaConversa() {
  atual = { id: Date.now(), titulo: "Nova conversa", mensagens: [] };
  conversas.unshift(atual);
  desenharHistorico(); desenharMensagens(); salvar();
}

function desenharHistorico() {
  const ul = $("historico"); ul.replaceChildren();
  for (const c of conversas) {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.textContent = c.titulo; b.className = c.id === atual?.id ? "ativa" : "";
    b.onclick = () => { atual = c; desenharHistorico(); desenharMensagens(); };
    li.append(b); ul.append(li);
  }
}

function desenharBlocos(blocos) {
  const frag = document.createDocumentFragment();
  for (const b of blocos) {
    if (b.tipo === "texto") { const p = document.createElement("p"); p.textContent = b.texto; frag.append(p); }
    if (b.tipo === "tabela") {
      const wrap = document.createElement("div"); wrap.className = "tabela-scroll";
      const tb = document.createElement("table");
      const th = tb.createTHead().insertRow();
      b.colunas.forEach((c) => { const x = document.createElement("th"); x.textContent = c; th.append(x); });
      const body = tb.createTBody();
      b.linhas.forEach((l) => { const r = body.insertRow(); l.forEach((v) => { r.insertCell().textContent = v; }); });
      wrap.append(tb); frag.append(wrap);
    }
  }
  return frag;
}

function bolha(m) {
  const d = document.createElement("div"); d.className = `msg ${m.papel}`;
  if (m.papel === "usuario") d.textContent = m.texto; else d.append(desenharBlocos(m.blocos));
  return d;
}

function desenharMensagens() {
  const area = $("mensagens"); area.replaceChildren();
  if (!atual.mensagens.length) {
    const saud = document.createElement("div"); saud.className = "msg assistente";
    saud.append(desenharBlocos([{ tipo: "texto", texto: `Olá! Sou o ${CONFIG.assistente}. O que você quer entender sobre suas finanças?` }]));
    area.append(saud);
    const s = document.createElement("div"); s.className = "sugestoes";
    SUGESTOES.forEach((t) => { const b = document.createElement("button"); b.textContent = t; b.onclick = () => enviar(t); s.append(b); });
    area.append(s);
  }
  atual.mensagens.forEach((m) => area.append(bolha(m)));
  area.scrollTop = area.scrollHeight;
}

function enviar(texto) {
  texto = texto.trim();
  if (!texto) return;                                   // mensagem vazia é impedida
  atual.mensagens.push({ papel: "usuario", texto });
  if (atual.titulo === "Nova conversa") atual.titulo = texto.slice(0, 32);
  $("entrada").value = ""; $("enviar").disabled = true;
  desenharMensagens();
  const area = $("mensagens"); const carregando = document.createElement("div");
  carregando.className = "msg assistente carregando"; carregando.textContent = "Consultando dados locais…"; area.append(carregando);
  setTimeout(() => {                                    // simula carregamento; na Etapa 2 vira chamada ao backend
    try { atual.mensagens.push({ papel: "assistente", blocos: responder(texto).blocos }); }
    catch (e) { atual.mensagens.push({ papel: "assistente", blocos: [{ tipo: "texto", texto: "Não consegui concluir essa consulta agora. Tente novamente." }] }); }
    $("enviar").disabled = false; desenharHistorico(); desenharMensagens(); salvar(); $("entrada").focus();
  }, 350);
}

document.title = `${CONFIG.marca} · ${CONFIG.assistente}`;
$("marca").textContent = CONFIG.marca;
$("selo").textContent = `Demonstração · Dados fictícios · Modo local (sem integração) · Ref. ${dataBR(DATA_REFERENCIA)}`;
$("form").addEventListener("submit", (e) => { e.preventDefault(); enviar($("entrada").value); });
$("entrada").addEventListener("keydown", (e) => {       // Enter envia; Shift+Enter quebra linha
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviar($("entrada").value); }
});
$("nova").onclick = novaConversa;
if (conversas.length) { atual = conversas[0]; desenharHistorico(); desenharMensagens(); } else novaConversa();
