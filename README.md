# CloudEagle AI Integration Builder — Demo
## Runs in browser. Zero install. Free model (Groq).

### Quick start (60 seconds)

**Step 1 — Get a free Groq API key**
1. Go to https://console.groq.com
2. Sign up (no credit card)
3. Create API Key → copy it

**Step 2 — Add your key**
Open `js/config.js` and replace the placeholder:
```js
GROQ_API_KEY: "your-key-here",
```

**Step 3 — Run**
Open `index.html` in any browser. That's it.

---

### What it does
- Paste any SaaS API docs URL
- AI reads the docs and generates TypeScript/Python/JS/Go integration code
- Sandbox tests validate the code (8 checks)
- Deploy gate requires typed confirmation

### Why Groq?
- Free tier — no credit card
- Fastest inference (~4s) — speed is a trust signal
- Browser-friendly — no proxy server needed (Groq allows CORS)
- Llama 3.1 70B — strong enough for standard REST APIs

### Model
Llama 3.1 70B via Groq API (OpenAI-compatible)

### Demo note
The model uses the URL as context from its training knowledge.
In production, the backend fetches and parses the actual docs page.
Works best with well-known APIs: Calendly, BambooHR, Slack, Zoom, HubSpot.
