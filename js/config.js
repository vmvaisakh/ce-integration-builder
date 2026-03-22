/**
 * CloudEagle AI Integration Builder
 * Configuration — edit this file only
 */
const CONFIG = Object.freeze({

  // ── Your Groq API key ──────────────────────────────────
  // Free at: https://console.groq.com (no credit card)
  GROQ_API_KEY: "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",


  // ── Model ─────────────────────────────────────────────
  // Groq free tier models:
  //   "llama-3.3-70b-versatile"   ← recommended (best quality, replaces 3.1-70b)
  //   "llama-3.1-8b-instant"      ← fastest (simpler APIs)
  //   "meta-llama/llama-4-scout-17b-16e-instruct"  ← newest (multimodal)
  // MODEL: "llama-3.3-70b-versatile",
  MODEL: "meta-llama/llama-4-scout-17b-16e-instruct",

  // ── API endpoint (Groq — allows browser CORS) ─────────
  API_URL: "https://api.groq.com/openai/v1/chat/completions",

  // ── Generation settings ────────────────────────────────
  MAX_TOKENS: 4096,
  TEMPERATURE: 0.2,   // low = more deterministic code output

  // ── App settings ──────────────────────────────────────
  DEFAULT_LANGUAGE: "TypeScript",
  DEFAULT_AUTH:     "OAuth 2.0",
  DEFAULT_URL:      "https://developer.calendly.com/api-docs/4b402d5ab3edd-calendly-developer",
});
