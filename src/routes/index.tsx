import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { Dumbbell, Settings, Trash2, Send, Check, Bot } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "IronPulse Fitness Gym — AI Assistant" },
      { name: "description", content: "Ask the IronPulse AI assistant about timings, packages, memberships, free trials and technique." },
      { property: "og:title", content: "IronPulse Fitness Gym — AI Assistant" },
      { property: "og:description", content: "Ask the IronPulse AI assistant about timings, packages, memberships, free trials and technique." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Msg = { id: string; role: "user" | "assistant"; content: string; error?: boolean };

const WEBHOOK_KEY = "ironpulse_webhook_url";
const SESSION_KEY = "ironpulse_session_id";
const CHIPS = ["Timings & Packages", "Check Membership (M-101)", "Book Free Trial", "Deadlift Technique"];

const WELCOME: Msg = {
  id: "welcome",
  role: "assistant",
  content: "Hey! 💪 I'm the **IronPulse** assistant. Ask me about timings, packages, your membership, a free trial or training technique.",
};

function Index() {
  const [webhook, setWebhook] = useState("");
  const [draftUrl, setDraftUrl] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [messages, setMessages] = useState<Msg[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const url = localStorage.getItem(WEBHOOK_KEY) ?? "";
    setWebhook(url);
    setDraftUrl(url);
    if (!url) setShowSettings(true);
    let sid = localStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid = crypto.randomUUID();
      localStorage.setItem(SESSION_KEY, sid);
    }
    setSessionId(sid);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const saveUrl = () => {
    const url = draftUrl.trim();
    try {
      new URL(url);
    } catch {
      toast.error("Please enter a valid URL (https://...)");
      return;
    }
    localStorage.setItem(WEBHOOK_KEY, url);
    setWebhook(url);
    setShowSettings(false);
    toast.success("Webhook URL saved");
  };

  const clearChat = () => {
    const sid = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, sid);
    setSessionId(sid);
    setMessages([WELCOME]);
    toast.success("Chat cleared");
  };

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || loading) return;
    if (!webhook) {
      toast.error("Add your n8n Webhook URL in settings first");
      setShowSettings(true);
      return;
    }
    setInput("");
    setMessages((m) => [...m, { id: crypto.randomUUID(), role: "user", content: message }]);
    setLoading(true);
    try {
      const res = await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, sessionId }),
      });
      if (!res.ok) throw new Error(`Webhook responded with status ${res.status}`);
      const raw = await res.text();
      let reply = "";
      try {
        const data: unknown = JSON.parse(raw);
        const obj = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | undefined;
        const r = obj?.["reply"];
        reply = typeof r === "string" ? r : "";
      } catch {
        reply = raw;
      }
      if (!reply) throw new Error("Response did not include a \"reply\" field");
      setMessages((m) => [...m, { id: crypto.randomUUID(), role: "assistant", content: reply }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      toast.error("Couldn't reach the assistant", { description: msg });
      setMessages((m) => [
        ...m,
        { id: crypto.randomUUID(), role: "assistant", error: true, content: `⚠️ Couldn't reach the assistant. ${msg}. Check your Webhook URL and that the workflow is active.` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(input);
  };

  return (
    <div className="flex h-screen flex-col bg-background font-sans text-foreground">
      <header className="border-b border-border bg-card/60 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow">
              <Dumbbell className="size-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-bold uppercase tracking-wide sm:text-xl">
                IronPulse <span className="text-primary">Fitness Gym</span>
              </h1>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className={`size-2 rounded-full ${webhook ? "bg-primary" : "bg-destructive"}`} />
                {webhook ? "AI Assistant connected" : "Webhook not set"}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => setShowSettings((s) => !s)}
              aria-label="Settings"
              className="rounded-lg border border-border p-2 text-muted-foreground transition hover:border-primary hover:text-primary"
            >
              <Settings className="size-4" />
            </button>
            <button
              onClick={clearChat}
              className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground transition hover:border-primary hover:text-primary"
            >
              <Trash2 className="size-4" /> <span className="hidden sm:inline">Clear Chat</span>
            </button>
          </div>
        </div>
        {showSettings && (
          <div className="mx-auto flex max-w-4xl gap-2 px-4 pb-3">
            <input
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && saveUrl()}
              placeholder="Paste your n8n Production Webhook URL"
              aria-label="n8n Webhook URL"
              className="min-w-0 flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
            />
            <button onClick={saveUrl} className="flex shrink-0 items-center gap-1.5 rounded-lg bg-gradient-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
              <Check className="size-4" /> Save
            </button>
          </div>
        )}
      </header>

      <main className="mx-auto flex w-full max-w-4xl min-h-0 flex-1 flex-col px-4">
        <div className="flex flex-wrap gap-2 py-4">
          {CHIPS.map((c) => (
            <button
              key={c}
              onClick={() => void send(c)}
              disabled={loading}
              className="rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary transition hover:bg-primary hover:text-primary-foreground disabled:opacity-50"
            >
              {c}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto rounded-2xl border border-border bg-card/40 p-4">
          {messages.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-gradient-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-glow">
                  {m.content}
                </div>
              </div>
            ) : (
              <div key={m.id} className="flex items-start gap-2.5">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                  <Bot className="size-4" />
                </div>
                <div className={`chat-md max-w-[80%] rounded-2xl rounded-tl-sm border px-4 py-2.5 text-sm ${m.error ? "border-destructive/50 bg-destructive/10" : "border-border bg-card"}`}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                </div>
              </div>
            ),
          )}
          {loading && (
            <div className="flex items-center gap-2.5" aria-label="Assistant is typing">
              <div className="flex size-8 items-center justify-center rounded-full bg-secondary text-primary">
                <Bot className="size-4" />
              </div>
              <div className="flex gap-1 rounded-2xl border border-border bg-card px-4 py-3">
                {[0, 150, 300].map((d) => (
                  <span key={d} className="size-2 animate-bounce rounded-full bg-primary" style={{ animationDelay: `${d}ms` }} />
                ))}
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={onSubmit} className="flex gap-2 py-4">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about classes, packages, memberships..."
            aria-label="Message"
            className="min-w-0 flex-1 rounded-xl border border-input bg-card px-4 py-3 text-sm outline-hidden focus:border-primary"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="flex shrink-0 items-center gap-2 rounded-xl bg-gradient-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition disabled:opacity-50"
          >
            <Send className="size-4" /> Send
          </button>
        </form>
      </main>
    </div>
  );
}
