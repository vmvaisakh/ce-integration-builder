/**
 * CloudEagle AI Integration Builder
 * API Layer — Groq/Llama calls + prompt engineering
 */
const API = (() => {

  // ── Generate integration code ────────────────────────────
  async function generate({ url, language, authType, features }) {
    if (!CONFIG.GROQ_API_KEY || CONFIG.GROQ_API_KEY === "your-groq-api-key-here") {
      throw new Error(
        "No API key found.\n\nOpen js/config.js and add your Groq API key.\nGet a free key at: https://console.groq.com"
      );
    }

    const prompt = buildPrompt({ url, language, authType, features });

    const res = await fetch(CONFIG.API_URL, {
      method:  "POST",
      headers: {
        "Content-Type":  "application/json",
        "Authorization": `Bearer ${CONFIG.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model:       CONFIG.MODEL,
        max_tokens:  CONFIG.MAX_TOKENS,
        temperature: CONFIG.TEMPERATURE,
        messages: [
          {
            role:    "system",
            content: systemPrompt(),
          },
          {
            role:    "user",
            content: prompt,
          },
        ],
      }),
    });

    if (!res.ok) {
      let msg = `Groq API error (${res.status})`;
      try {
        const err = await res.json();
        msg = err.error?.message || msg;
        if (res.status === 401) msg = "Invalid API key. Check js/config.js and try again.";
        if (res.status === 429) msg = "Rate limit hit. Wait a moment and try again.";
      } catch (_) {}
      throw new Error(msg);
    }

    const data = await res.json();
    const text = data.choices?.[0]?.message?.content || "";
    return parseFiles(text, language);
  }

  // ── System prompt ────────────────────────────────────────
  function systemPrompt() {
    return `You are a senior engineer at CloudEagle.ai, a SaaS management platform.
Your job is to generate production-ready integration code for connecting SaaS applications to CloudEagle.

STRICT RULES — follow these exactly:
1. NEVER hardcode credentials — always use process.env.VARIABLE_NAME or equivalent
2. Generate ONLY read/GET operations — this is for SaaS discovery, not data mutation
3. Rate limit at 80% of the API's documented rate limit
4. Add a plain-English comment at the TOP of EVERY file:
   Line 1: "// What this file does: [one sentence a non-developer can understand]"
   Line 2: "// What it will NEVER do: [what it will not modify or create]"
5. Write idiomatic, clean code with proper error handling
6. Use async/await throughout
7. Output ONLY the file sections — no markdown, no explanations outside the files`;
  }

  // ── Prompt builder ───────────────────────────────────────
  function buildPrompt({ url, language, authType, features }) {
    const ext = { TypeScript:"ts", Python:"py", JavaScript:"js", Go:"go" }[language] || "ts";

    const featureMap = {
      api_client:  `typed ${language} API client class with constructor, base URL, and retry logic`,
      auth:        `complete ${authType} authentication with token management and refresh logic`,
      users:       "async functions to list users, get user details, and retrieve usage/activity data",
      pagination:  "async generator or helper for cursor-based and offset-based pagination",
      errors:      "custom error classes: APIError, AuthError, RateLimitError, NotFoundError",
      logging:     "structured request/response logging with timestamps",
      webhooks:    "webhook event handler with payload validation",
      rate_limits: "client-side rate limiter enforcing 80% of documented API quota",
    };

    const featureList = features
      .map(f => featureMap[f])
      .filter(Boolean)
      .join(", ");

    return `Generate a CloudEagle integration for this API:

API Documentation URL: ${url}
Language: ${language}
Authentication: ${authType}
Components needed: ${featureList}

Use your knowledge of this API (from the URL and your training) to generate accurate, working code.

Generate exactly these 4 files using ===FILE:filename=== markers:

===FILE:client.${ext}===
[Main API client — authentication, base HTTP methods, retry logic]

===FILE:auth.${ext}===
[${authType} authentication setup and token management]

===FILE:users.${ext}===
[User discovery, usage data retrieval, pagination]

===FILE:errors.${ext}===
[Custom error classes and error handling utilities]

Remember:
- Plain-English comment at top of EVERY file
- Read-only GET operations only
- process.env for all credentials
- Rate limit at 80% of documented quota
- Output ONLY the ===FILE:=== sections, nothing else`;
  }

  // ── Parse AI output into files ───────────────────────────
  function parseFiles(text, language) {
    const ext   = { TypeScript:"ts", Python:"py", JavaScript:"js", Go:"go" }[language] || "ts";
    const files = {};
    const regex = /===FILE:([^=\n]+)===([\s\S]*?)(?====FILE:|$)/g;
    let   match;

    while ((match = regex.exec(text)) !== null) {
      const name = match[1].trim();
      const code = match[2].trim()
        .replace(/^```[\w]*\n?/, "")
        .replace(/\n?```$/, "");
      if (code) files[name] = code;
    }

    // Fallback: put everything in one file
    if (!Object.keys(files).length && text.trim()) {
      files[`integration.${ext}`] = text.trim();
    }

    return files;
  }

  return { generate };
})();
