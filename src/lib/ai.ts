type Msg = { role: "system" | "user" | "assistant"; content: string };

function provider() {
  if (process.env.AI_BASE_URL) {
    return {
      url: process.env.AI_BASE_URL.replace(/\/$/, ""),
      key: process.env.AI_API_KEY ?? "",
      model: process.env.AI_MODEL ?? "gpt-4o-mini",
    };
  }
  if (process.env.GEMINI_API_KEY) {
    return {
      url: "https://generativelanguage.googleapis.com/v1beta/openai",
      key: process.env.GEMINI_API_KEY,
      model: process.env.AI_MODEL ?? "gemini-2.0-flash",
    };
  }
  if (process.env.OPENAI_API_KEY) {
    return { url: "https://api.openai.com/v1", key: process.env.OPENAI_API_KEY, model: process.env.AI_MODEL ?? "gpt-4o-mini" };
  }
  // Keyless public OpenAI-compatible endpoint (works out of the box; set a key above for production quality).
  return { url: "https://text.pollinations.ai/openai", key: "", model: process.env.AI_MODEL ?? "openai" };
}

// The keyless public endpoint allows ~1 reply / 45s per network, so calls are queued and retried after the wait.
let chain: Promise<unknown> = Promise.resolve();

export function chat(messages: Msg[], opts: { temperature?: number; timeoutMs?: number } = {}): Promise<string> {
  if (provider().key) return doChat(messages, opts);
  const run = chain.then(() => doChat(messages, opts));
  chain = run.catch(() => undefined);
  return run;
}

async function doChat(messages: Msg[], opts: { temperature?: number; timeoutMs?: number }): Promise<string> {
  const p = provider();
  let lastErr: unknown;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 110_000);
      const res = await fetch(`${p.url}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(p.key ? { Authorization: `Bearer ${p.key}` } : {}) },
        body: JSON.stringify({ model: p.model, messages, temperature: opts.temperature ?? 0.4 }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!res.ok) {
        if (res.status === 402 || res.status === 429) {
          const body = await res.text().catch(() => "");
          const m = body.match(/[Rr]etry after (\d+)s/);
          await new Promise((r) => setTimeout(r, ((m ? Number(m[1]) : 20) + 1) * 1000));
          lastErr = new Error("AI rate limited");
          continue;
        }
        throw new Error(`AI ${res.status}`);
      }
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const out = data.choices?.[0]?.message?.content?.trim();
      if (!out) throw new Error("empty");
      return out;
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("AI failed");
}

export function parseJson<T>(s: string): T | null {
  const cleaned = s.replace(/```json|```/g, "");
  const a = cleaned.indexOf("{");
  const b = cleaned.lastIndexOf("}");
  if (a < 0 || b < 0) return null;
  try {
    return JSON.parse(cleaned.slice(a, b + 1)) as T;
  } catch {
    return null;
  }
}
