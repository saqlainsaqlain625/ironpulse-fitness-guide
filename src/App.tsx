import { useEffect, useRef, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { Dumbbell, Settings, Trash2, Send, Check, Bot, AlertCircle, X } from "lucide-react";

type Msg = { id: string; role: "user" | "assistant"; content: string; error?: boolean };

const WEBHOOK_KEY = "ironpulse_webhook_url";
const SESSION_KEY = "ironpulse_session_id";
const DEFAULT_WEBHOOK_URL = "https://saqoo.app.n8n.cloud/webhook/6c5b3141-d354-46a3-8c63-1d3eb8ae15bd";
const CHIPS = ["Timings & Packages", "Check Membership (M-101)", "Book Free Trial", "Deadlift Technique"];

const WELCOME: Msg = {
  id: "welcome",
  role: "assistant",
  content: "Hey! 💪 I'm the **IronPulse** assistant. Ask me about timings, packages, your membership, a free trial or training technique.",
};

export function App() {
  const [webhook, setWebhook] = useState(DEFAULT_WEBHOOK_URL);
  const [draftUrl, setDraftUrl] = useState(DEFAULT_WEBHOOK_URL);
  const [showSettings, setShowSettings] = useState(false);
  const [offline, setOffline] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [messages, setMessages] = useState<Msg[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedUrl = localStorage.getItem(WEBHOOK_KEY)?.trim();
    const url = savedUrl || DEFAULT_WEBHOOK_URL;
    setWebhook(url);
    setDraftUrl(url);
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
    if (!url) {
      localStorage.removeItem(WEBHOOK_KEY);
      setWebhook(DEFAULT_WEBHOOK_URL);
      setDraftUrl(DEFAULT_WEBHOOK_URL);
      setOffline(false);
      setShowSettings(false);
      toast.success("Restored default Webhook URL");
      return;
    }
    try {
      new URL(url);
    } catch {
      toast.error("Please enter a valid URL (https://...)");
      return;
    }
    localStorage.setItem(WEBHOOK_KEY, url);
    setWebhook(url);
    setOffline(false);
    setShowSettings(false);
    toast.success("Webhook URL saved");
  };

  const clearChat = () => {
    const sid = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, sid);
    setSessionId(sid);
    setMessages([WELCOME]);
    setOffline(false);
    toast.success("Chat cleared");
  };

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || loading) return;
    const targetUrl = webhook || DEFAULT_WEBHOOK_URL;
    setInput("");
    setMessages((m) => [...m, { id: crypto.randomUUID(), role: "user", content: message }]);
    setLoading(true);
    try {
      const res = await fetch(targetUrl, {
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
      if (!reply) throw new Error('Response did not include a "reply" field');
      setOffline(false);
      setMessages((m) => [...m, { id: crypto.randomUUID(), role: "assistant", content: reply }]);
    } catch {
      setOffline(true);
      toast.error("Assistant is currently in standby", {
        description: "The n8n workflow may be paused or temporarily unreachable.",
      });
      setMessages((m) => [
        ...m,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          error: true,
          content:
            "The **IronPulse AI Assistant** is currently in standby because the live n8n workflow is paused or temporarily unreachable. Please try again shortly, or open **Settings** in the top-right header to connect a custom n8n webhook URL.",
        },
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
                <span className={`size-2 rounded-full ${offline ? "bg-amber-400" : "bg-primary"}`} />
                {offline ? "AI Assistant in standby" : "AI Assistant connected"}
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
              placeholder="Paste your n8n Production Webhook URL (leave blank for default)"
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
        {offline && (
          <div
            role="status"
            className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-xs text-foreground sm:text-sm"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-primary" />
              <p className="text-muted-foreground">
                <span className="font-semibold text-foreground">Assistant in standby:</span> The live n8n workflow is temporarily paused or unreachable. Try again shortly, or click{" "}
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="font-medium text-primary underline underline-offset-2 hover:opacity-80"
                >
                  Settings
                </button>{" "}
                to use a different webhook URL.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOffline(false)}
              aria-label="Dismiss notice"
              className="shrink-0 rounded p-0.5 text-muted-foreground transition hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
        )}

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
                <div className={`chat-md max-w-[80%] rounded-2xl rounded-tl-sm border px-4 py-2.5 text-sm ${m.error ? "border-primary/40 bg-primary/10" : "border-border bg-card"}`}>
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

export default App;
