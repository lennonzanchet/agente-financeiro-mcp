import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { History, Loader2, MessageSquarePlus, SendHorizontal, Trash2, X } from "lucide-react";
import { getLocalDemoData, REFERENCE_DATE } from "@/lib/rota/demo-data";
import { answer, DEFAULT_SUGGESTIONS, formatDate, type Reply } from "@/lib/rota/engine";
import { ReplyBlocks } from "@/components/rota/Blocks";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Rota Certa Viagens — Converse com o Rota" },
      { name: "description", content: "Pergunte ao Rota sobre contas, saldos e gastos. Demonstração com dados fictícios da Plaid Sandbox." },
      { property: "og:title", content: "Rota Certa Viagens — Converse com o Rota" },
      { property: "og:description", content: "Assistente financeiro educacional com dados fictícios." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChatPage,
});

type Msg = { id: string; role: "user" | "assistant"; text: string; reply?: Reply; error?: boolean; at: number };
type Conversation = { id: string; title: string; messages: Msg[]; updatedAt: number };
const STORAGE_KEY = "rota-conversations-v1";
const GREETING = "Olá! Sou o Rota. O que você quer entender sobre suas finanças?";

function newConversation(): Conversation {
  return { id: crypto.randomUUID(), title: "Nova conversa", messages: [], updatedAt: Date.now() };
}

function ChatPage() {
  const [convs, setConvs] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let stored: Conversation[] = [];
    try {
      stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as Conversation[];
    } catch {
      stored = [];
    }
    const first = newConversation();
    setConvs([first, ...stored.filter((c) => c.messages.length > 0)]);
    setActiveId(first.id);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(convs.filter((c) => c.messages.length > 0)));
  }, [convs, ready]);

  const active = convs.find((c) => c.id === activeId) ?? null;
  const messages = active?.messages ?? [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, loading]);

  const update = (id: string, fn: (c: Conversation) => Conversation) => setConvs((cs) => cs.map((c) => (c.id === id ? fn(c) : c)));

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text || loading || !active) return;
    const convId = active.id;
    const userMsg: Msg = { id: crypto.randomUUID(), role: "user", text, at: Date.now() };
    update(convId, (c) => ({ ...c, title: c.messages.length === 0 ? text.slice(0, 48) : c.title, messages: [...c.messages, userMsg], updatedAt: Date.now() }));
    setInput("");
    setLoading(true);
    // Short pause only to show the processing state; answers are computed locally.
    window.setTimeout(() => {
      let msg: Msg;
      try {
        const reply = answer(text, getLocalDemoData());
        msg = { id: crypto.randomUUID(), role: "assistant", text: "", reply, at: Date.now() };
      } catch {
        msg = { id: crypto.randomUUID(), role: "assistant", text: "Não consegui processar esse pedido agora. Tente novamente ou escolha uma sugestão.", error: true, at: Date.now() };
      }
      update(convId, (c) => ({ ...c, messages: [...c.messages, msg], updatedAt: Date.now() }));
      setLoading(false);
      inputRef.current?.focus();
    }, 450);
  };

  const retry = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (lastUser) send(lastUser.text);
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(input);
    }
  };

  const startNew = () => {
    const existingEmpty = convs.find((c) => c.messages.length === 0);
    if (existingEmpty) setActiveId(existingEmpty.id);
    else {
      const c = newConversation();
      setConvs((cs) => [c, ...cs]);
      setActiveId(c.id);
    }
    setHistoryOpen(false);
    inputRef.current?.focus();
  };

  const remove = (id: string) => {
    setConvs((cs) => cs.filter((c) => c.id !== id));
    if (id === activeId) startNew();
  };

  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const suggestions = messages.length === 0 ? DEFAULT_SUGGESTIONS : lastAssistant?.reply?.suggestions ?? DEFAULT_SUGGESTIONS;
  const past = convs.filter((c) => c.messages.length > 0).sort((a, b) => b.updatedAt - a.updatedAt);

  const historyPanel = (
    <div className="flex h-full flex-col">
      <button onClick={startNew} className="m-3 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-deep">
        <MessageSquarePlus className="h-4 w-4" /> Nova conversa
      </button>
      <p className="px-4 pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Histórico</p>
      <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
        {past.length === 0 && <p className="px-2 text-sm text-muted-foreground">Suas conversas aparecem aqui.</p>}
        {past.map((c) => (
          <div key={c.id} className={cn("group grid grid-cols-[minmax(0,1fr)_auto] items-center rounded-lg", c.id === activeId ? "bg-sidebar-accent" : "hover:bg-muted")}>
            <button onClick={() => { setActiveId(c.id); setHistoryOpen(false); }} className="min-w-0 px-3 py-2 text-left">
              <p className="truncate text-sm font-medium">{c.title}</p>
              <p className="text-xs text-muted-foreground">{c.messages.length} mensagens</p>
            </button>
            <button onClick={() => remove(c.id)} aria-label={`Apagar conversa ${c.title}`} className="mr-1 rounded-md p-2 text-muted-foreground hover:bg-background hover:text-destructive">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <div className="border-t p-4 text-xs leading-relaxed text-muted-foreground">
        Histórico salvo apenas neste navegador.
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh flex-col bg-background">
      <header className="shrink-0 border-b bg-card">
        <div className="flex items-center gap-3 px-4 py-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground" aria-hidden>R</div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-bold leading-tight">Rota Certa Viagens</h1>
            <p className="truncate text-xs text-muted-foreground">Assistente financeiro Rota</p>
          </div>
          <span className="hidden shrink-0 rounded-full bg-warning px-3 py-1 text-xs font-semibold text-warning-foreground sm:inline">Demonstração · Dados fictícios</span>
          <button onClick={() => setHistoryOpen(true)} className="rounded-lg p-2 text-muted-foreground hover:bg-muted md:hidden" aria-label="Abrir histórico">
            <History className="h-5 w-5" />
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t bg-muted px-4 py-1.5 text-[11px] text-muted-foreground">
          <span className="font-semibold text-warning-foreground sm:hidden">Demonstração · Dados fictícios</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-muted-foreground" /> Modo local · nenhuma API conectada
          </span>
          <span>Data de referência: {formatDate(REFERENCE_DATE)}</span>
          <span>Amostra: 4 contas · 12 transações (Plaid Sandbox)</span>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-72 shrink-0 border-r bg-sidebar md:block">{historyPanel}</aside>

        {historyOpen && (
          <div className="fixed inset-0 z-40 md:hidden">
            <button className="absolute inset-0 bg-foreground/30" aria-label="Fechar histórico" onClick={() => setHistoryOpen(false)} />
            <div className="absolute inset-y-0 left-0 w-80 max-w-[85%] bg-sidebar shadow-soft">
              <button onClick={() => setHistoryOpen(false)} className="absolute right-2 top-2 rounded-md p-2 text-muted-foreground" aria-label="Fechar">
                <X className="h-4 w-4" />
              </button>
              <div className="h-full pt-8">{historyPanel}</div>
            </div>
          </div>
        )}

        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
              <AssistantBubble>
                <p className="leading-relaxed">{GREETING}</p>
              </AssistantBubble>
              {messages.map((m) =>
                m.role === "user" ? (
                  <div key={m.id} className="flex justify-end">
                    <div className="max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-primary-foreground">{m.text}</div>
                  </div>
                ) : (
                  <AssistantBubble key={m.id} error={m.error}>
                    {m.reply ? <ReplyBlocks blocks={m.reply.blocks} /> : <p>{m.text}</p>}
                    {m.error && (
                      <button onClick={retry} className="mt-2 text-sm font-semibold text-primary underline">Tentar novamente</button>
                    )}
                  </AssistantBubble>
                ),
              )}
              {loading && (
                <AssistantBubble>
                  <p className="inline-flex items-center gap-2 text-muted-foreground" role="status">
                    <Loader2 className="h-4 w-4 animate-spin" /> Rota está analisando os dados de demonstração…
                  </p>
                </AssistantBubble>
              )}
              <div ref={endRef} />
            </div>
          </div>

          <div className="shrink-0 border-t bg-card">
            <div className="mx-auto max-w-3xl px-4 pt-3">
              <div className="flex gap-2 overflow-x-auto pb-2">
                {suggestions.map((s) => (
                  <button key={s} disabled={loading || !ready} onClick={() => send(s)} className="shrink-0 rounded-full border border-primary/30 bg-secondary px-3 py-1.5 text-sm font-medium text-secondary-foreground transition-colors hover:bg-accent disabled:opacity-50">
                    {s}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send(input);
                }}
                className="flex items-end gap-2 rounded-2xl border bg-background p-2 focus-within:ring-2 focus-within:ring-ring"
              >
                <label htmlFor="msg" className="sr-only">Mensagem para o Rota</label>
                <textarea
                  id="msg"
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKey}
                  placeholder="Pergunte sobre contas, saldos ou gastos…"
                  className="max-h-40 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-[15px] outline-hidden placeholder:text-muted-foreground"
                />
                <button type="submit" disabled={!input.trim() || loading || !ready} aria-label="Enviar mensagem" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-colors hover:bg-primary-deep disabled:opacity-40">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendHorizontal className="h-4 w-4" />}
                </button>
              </form>
              <p className="py-2 text-center text-[11px] text-muted-foreground">
                Respostas geradas por regras locais sobre dados de demonstração. Sem pagamentos nem transferências.
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function AssistantBubble({ children, error }: { children: ReactNode; error?: boolean | undefined }) {
  return (
    <div className="flex gap-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground" aria-hidden>R</div>
      <div className={cn("min-w-0 flex-1 rounded-2xl rounded-tl-md border bg-card px-4 py-3 shadow-soft", error && "border-destructive/40")}>{children}</div>
    </div>
  );
}
