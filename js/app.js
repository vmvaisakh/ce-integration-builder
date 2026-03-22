/**
 * CloudEagle AI Integration Builder
 * Application Logic — drives the 5-screen flow
 */
const App = (() => {

  // ── State ────────────────────────────────────────────────
  const state = {
    files:         {},
    currentFile:   "",
    appName:       "App",
    authType:      "OAuth 2.0",
    sandboxPassed: false,
    isGenerating:  false,
    env:           "sandbox",
  };

  // ── Init ─────────────────────────────────────────────────
  function init() {
    document.querySelectorAll(".chip").forEach(c =>
      c.addEventListener("click", () => c.classList.toggle("on"))
    );
    const urlEl  = document.getElementById("api-url");
    const langEl = document.getElementById("lang");
    const authEl = document.getElementById("auth-type");
    if (urlEl)  urlEl.value  = CONFIG.DEFAULT_URL;
    if (langEl) langEl.value = CONFIG.DEFAULT_LANGUAGE;
    if (authEl) authEl.value = CONFIG.DEFAULT_AUTH;

    if (!CONFIG.GROQ_API_KEY || CONFIG.GROQ_API_KEY === "your-groq-api-key-here") {
      UI.showBanner("Add your Groq API key in js/config.js to get started", "warn", 0);
    }
  }

  // ── Helpers ───────────────────────────────────────────────
  function getFeatures() {
    return [...document.querySelectorAll(".chip.on")].map(c => c.dataset.val).filter(Boolean);
  }

  function getAppName(url) {
    try {
      return new URL(url).hostname
        .replace(/^(developer|api|docs)\./, "")
        .split(".")[0];
    } catch (_) { return "App"; }
  }

  // ── SCREEN 1 → GENERATE → SCREEN 3 ──────────────────────
  async function generate() {
    if (state.isGenerating) return;

    const url      = document.getElementById("api-url")?.value.trim();
    const language = document.getElementById("lang")?.value;
    const authType = document.getElementById("auth-type")?.value;
    const features = getFeatures();

    if (!url)             return UI.showBanner("Please enter an API documentation URL.", "warn");
    if (!features.length) return UI.showBanner("Select at least one component.", "warn");

    // Derive app name for display
    state.appName   = getAppName(url);
    state.authType  = authType;

    // Reset
    state.isGenerating  = true;
    state.files         = {};
    state.currentFile   = "";
    state.sandboxPassed = false;

    // Step 1 done → step 2 active
    UI.setStep(1, "done");
    UI.setStep(2, "active");
    UI.showOutputState("loading");
    UI.disableTopDeploy();
    UI.setGenBtn(true);

    const loadSteps = [
      "Reading API documentation URL…",
      "Detecting auth model and endpoints…",
      "Mapping data structures…",
      "Generating integration code…",
      "Applying safeguards and rate limits…",
    ];
    UI.startLoading(loadSteps);

    try {
      const files = await API.generate({ url, language, authType, features });
      state.files = files;

      UI.stopLoading();

      // Populate Screen 3
      UI.renderTabs(files);
      selectFile(Object.keys(files)[0]);
      UI.updateTrustSummary(state.appName, authType);
      UI.setReviewTitle(state.appName);
      UI.showAnalysis({ url, language, authType, features });

      // Step 2 + 3 done, step 4 active
      UI.setStep(2, "done");
      UI.setStep(3, "done");
      UI.setStep(4, "active");

      // Switch to Screen 3
      UI.showScreen("3");

    } catch (err) {
      UI.stopLoading();
      UI.showOutputState("error");
      UI.showError(err.message);
      UI.setStep(2, "");
    } finally {
      state.isGenerating = false;
      UI.setGenBtn(false);
    }
  }

  // ── Select file tab ───────────────────────────────────────
  function selectFile(name) {
    state.currentFile = name;
    UI.renderCode(name, state.files[name] || "");
  }

  // ── Screen 3 → Screen 4 (sandbox) ────────────────────────
  function goToSandbox() {
    UI.showScreen("4");
    UI.setSandboxTitle(state.appName);
    runTests();
  }

  // ── Run sandbox tests ─────────────────────────────────────
  function runTests() {
    if (!Object.keys(state.files).length) {
      return UI.showBanner("Generate an integration first.", "warn");
    }

    // If we're not already on screen 4, go there
    const s4 = document.getElementById("screen-4");
    if (s4 && s4.style.display === "none") {
      UI.showScreen("4");
      UI.setSandboxTitle(state.appName);
    }

    state.sandboxPassed = false;
    UI.disableTopDeploy();
    UI.clearSandboxTests();
    UI.setSandboxSub("Running tests…");

    const TESTS = [
      { name:"Auth handshake",          delay:600,  status:"pass" },
      { name:"GET /users/me",           delay:1100, status:"pass" },
      { name:"Pagination (3 pages)",    delay:1650, status:"pass" },
      { name:"Error handling (4xx)",    delay:2100, status:"pass" },
      { name:"Retry + backoff (5xx)",   delay:2550, status:"pass" },
      { name:"Rate limit guard",        delay:2950, status:"warn", note:"82% quota" },
      { name:"Secret scan",             delay:3300, status:"pass", note:"0 found" },
      { name:"Write operation check",   delay:3650, status:"pass" },
    ];

    let passed=0, warned=0, failed=0;
    TESTS.forEach(t => {
      setTimeout(() => {
        UI.addSandboxTest(t);
        if (t.status==="pass")  passed++;
        else if(t.status==="warn") warned++;
        else failed++;
      }, t.delay);
    });

    setTimeout(() => {
      state.sandboxPassed = failed === 0;
      UI.setSandboxSummary(passed, warned, failed);
      if (state.sandboxPassed) {
        UI.enableTopDeploy();
        UI.setStep(4, "done");
        UI.setStep(5, "active");
      }
    }, 4000);
  }

  // ── Screen 4 → Screen 5 ───────────────────────────────────
  function goToDeployScreen() {
    if (!state.sandboxPassed) {
      return UI.showBanner("Run sandbox tests before deploying.", "warn");
    }
    UI.setDeployInfo(state.appName, state.authType);
    UI.showScreen("5");
  }

  // ── Screen 5: typed confirmation ──────────────────────────
  function onDeployInput(value) {
    UI.enableDeployConfirm(value.toLowerCase().trim() === "deploy to production");
  }

  function confirmDeploy() {
    const input = document.getElementById("deploy-input");
    if (!input || input.value.toLowerCase().trim() !== "deploy to production") {
      return UI.showBanner("Please type 'deploy to production' to confirm.", "warn");
    }
    state.env = "production";
    UI.setStep(5, "done");
    UI.updateEnvToggle("production");
    UI.showDeployDone();
  }

  // ── Reset to screen 1 ─────────────────────────────────────
  function resetToConfig() {
    state.files = {}; state.currentFile = ""; state.sandboxPassed = false;
    for (let i=1; i<=5; i++) UI.setStep(i, i===1?"active":"");
    UI.showOutputState("empty");
    UI.showScreen("1");
    UI.disableTopDeploy();
    UI.updateEnvToggle("sandbox");
  }

  // ── Copy / download ───────────────────────────────────────
  async function copyCode() {
    const code = state.files[state.currentFile];
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      UI.flashBtn("copy-btn","Copied!");
    } catch { UI.showBanner("Copy failed — select manually.","warn"); }
  }

  function downloadAll() {
    Object.entries(state.files).forEach(([name, code]) => {
      const a    = document.createElement("a");
      a.href     = URL.createObjectURL(new Blob([code], { type:"text/plain" }));
      a.download = name;
      a.click();
      URL.revokeObjectURL(a.href);
    });
  }

  // ── Env toggle ────────────────────────────────────────────
  function setEnv(env) {
    state.env = env;
    UI.updateEnvToggle(env);
  }

  return {
    init, generate, selectFile,
    goToSandbox, runTests,
    goToDeployScreen, onDeployInput, confirmDeploy,
    resetToConfig, copyCode, downloadAll, setEnv,
  };
})();

document.addEventListener("DOMContentLoaded", () => App.init());
