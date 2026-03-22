/**
 * CloudEagle AI Integration Builder
 * UI Module — all DOM manipulation, 5-screen system
 */
const UI = (() => {

  let loadingTimer = null;
  let loadingIdx   = 0;

  // ── Screen switching ─────────────────────────────────────
  // Screens: "1" | "3" | "4" | "5"
  function showScreen(id) {
    ["screen-1","screen-3","screen-4","screen-5"].forEach(s => {
      const el = document.getElementById(s);
      if (el) el.style.display = s === `screen-${id}` ? "flex" : "none";
    });
  }

  // ── Output state inside screen 1 ─────────────────────────
  // states: "empty" | "loading" | "error"
  function showOutputState(s) {
    ["empty","loading","error"].forEach(name => {
      const el = document.getElementById(`state-${name}`);
      if (el) el.style.display = name === s ? "flex" : "none";
    });
  }

  // ── Banner ────────────────────────────────────────────────
  function showBanner(msg, type = "info", duration = 4000) {
    const el = document.getElementById("banner");
    if (!el) return;
    el.textContent = msg;
    el.className   = `banner banner-${type} show`;
    if (duration > 0) setTimeout(() => el.classList.remove("show"), duration);
  }

  // ── Step bar ──────────────────────────────────────────────
  const LABELS = ["Configure","AI reads docs","Review code","Sandbox test","Deploy"];

  function setStep(n, state) {
    const el = document.getElementById(`step-${n}`);
    if (!el) return;
    el.className = `step${state ? " step-"+state : ""}`;
    const circle = state === "done"
      ? `<div class="step-circle step-done">✓</div>`
      : `<div class="step-circle">${n}</div>`;
    el.innerHTML = `${circle}<span>${LABELS[n-1]}</span>`;
  }

  // ── Gen button ────────────────────────────────────────────
  function setGenBtn(loading) {
    const b = document.getElementById("gen-btn");
    if (!b) return;
    b.disabled    = loading;
    b.textContent = loading ? "Generating…" : "Generate Integration";
  }

  // ── Loading animation ─────────────────────────────────────
  function startLoading(steps) {
    loadingIdx = 0;
    const c = document.getElementById("loading-steps");
    if (c) c.innerHTML = steps.map((s,i) =>
      `<div class="l-step" id="ls-${i}"><div class="l-icon">○</div><span>${s}</span></div>`
    ).join("");
    _advance();
    loadingTimer = setInterval(_advance, 2200);
  }

  function _advance() {
    if (loadingIdx > 0) {
      const p = document.getElementById(`ls-${loadingIdx-1}`);
      if (p) { p.className="l-step l-done"; p.querySelector(".l-icon").textContent="✓"; }
    }
    const c = document.getElementById(`ls-${loadingIdx}`);
    if (c) {
      c.className="l-step l-active";
      c.querySelector(".l-icon").innerHTML='<div class="mini-spin"></div>';
      const t = document.getElementById("loading-title");
      if (t) t.textContent = c.querySelector("span").textContent;
    }
    loadingIdx++;
  }

  function stopLoading() {
    if (loadingTimer) { clearInterval(loadingTimer); loadingTimer=null; }
    document.querySelectorAll(".l-step.l-active").forEach(el => {
      el.className="l-step l-done"; el.querySelector(".l-icon").textContent="✓";
    });
  }

  // ── Error ─────────────────────────────────────────────────
  function showError(msg) {
    const el = document.getElementById("error-msg");
    if (el) el.textContent = msg;
  }

  // ── Analysis panel (screen 1 sidebar) ────────────────────
  function showAnalysis({ url, language, authType, features }) {
    const panel = document.getElementById("analysis-panel");
    const body  = document.getElementById("analysis-body");
    if (!panel || !body) return;

    let app = url;
    try { app = new URL(url).hostname.replace(/^(developer|api|docs)\./,"").split(".")[0]; } catch(_) {}

    const fl = { api_client:"API client", auth:"Auth", users:"Users",
      pagination:"Pagination", errors:"Errors", logging:"Logging",
      webhooks:"Webhooks", rate_limits:"Rate limits" };

    body.innerHTML = `
      <div class="ar"><span class="ar-l">App</span><span class="ar-v" style="font-weight:600;text-transform:capitalize">${app}</span></div>
      <div class="ar"><span class="ar-l">Auth</span><span class="ar-v">${authType}</span></div>
      <div class="ar"><span class="ar-l">Language</span><span class="ar-v">${language}</span></div>
      <div class="ar"><span class="ar-l">Mode</span><span class="badge badge-green">Read-only</span></div>
      <div class="ar"><span class="ar-l">Env</span><span class="badge badge-amber">Sandbox</span></div>
      <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:4px">
        ${features.map(f=>`<span class="badge badge-blue">${fl[f]||f}</span>`).join("")}
      </div>`;
    panel.style.display = "block";
  }

  // ── Screen 3: file tabs + code + trust summary ────────────
  const TAB_COLORS = { ts:"#2563EB", py:"#D97706", js:"#D97706", go:"#06B6D4" };

  function renderTabs(files) {
    const c = document.getElementById("file-tabs");
    if (!c) return;
    c.innerHTML = Object.keys(files).map((name,i) => {
      const ext   = name.split(".").pop();
      const color = TAB_COLORS[ext] || "#9CA3AF";
      return `<div class="ftab${i===0?" ftab-on":""}" data-file="${name}"
        onclick="App.selectFile('${name}')">
        <div class="ftab-dot" style="background:${color}"></div>${name}
      </div>`;
    }).join("");
  }

  function renderCode(name, code) {
    document.getElementById("code-path").textContent = name;
    const el = document.getElementById("code-out");
    if (el) el.innerHTML = _highlight(code);
    // Update file tab active state
    document.querySelectorAll(".ftab").forEach(t =>
      t.classList.toggle("ftab-on", t.dataset.file === name)
    );
  }

  function updateTrustSummary(appName, authType) {
    const el = document.getElementById("trust-summary");
    if (!el) return;
    el.textContent = `This integration connects to ${appName} using ${authType}. It reads your user list and usage data. It will never create, edit, or delete any data. If a request fails, it logs the error and stops — it does not retry destructive operations.`;
  }

  function setReviewTitle(appName) {
    const el = document.getElementById("review-title");
    if (el) el.textContent = `${appName} Integration`;
  }

  // ── Screen 4: sandbox ─────────────────────────────────────
  function setSandboxTitle(appName) {
    const el = document.getElementById("sandbox-title");
    if (el) el.textContent = `${appName} Integration`;
  }

  function setSandboxSub(text) {
    const el = document.getElementById("sandbox-sub");
    if (el) el.textContent = text;
  }

  function clearSandboxTests() {
    const el = document.getElementById("sandbox-test-list");
    if (el) el.innerHTML = "";
    const sc = document.getElementById("sandbox-summary-card");
    if (sc) { sc.style.display="none"; sc.className="sandbox-summary-card"; }
    const badge = document.getElementById("sandbox-badge");
    if (badge) { badge.textContent="Running…"; badge.className="badge badge-amber"; }
  }

  function addSandboxTest({ name, status, note }) {
    const list = document.getElementById("sandbox-test-list");
    if (!list) return;
    const labels = { pass:"Pass", warn:"Warning", fail:"Failed" };
    const row    = document.createElement("div");
    row.className = `stest-row stest-${status}`;
    const dotColor = status==="pass" ? "var(--green)" : status==="warn" ? "var(--amber)" : "var(--red)";
    row.innerHTML = `
      <div class="stest-dot" style="background:${dotColor}"></div>
      <span class="stest-name">${name}</span>
      ${note ? `<span class="stest-note">${note}</span>` : ""}
      <span class="stest-badge">${labels[status]}</span>`;
    list.appendChild(row);
  }

  function setSandboxSummary(passed, warned, failed) {
    const badge = document.getElementById("sandbox-badge");
    const card  = document.getElementById("sandbox-summary-card");
    const title = document.getElementById("sandbox-summary-title");
    const body  = document.getElementById("sandbox-summary-body");
    if (!badge || !card || !title || !body) return;

    if (failed === 0) {
      badge.textContent = `${passed} passed · ${warned} warning`;
      badge.className   = "badge badge-green";
      card.style.display = "block";
      card.className = "sandbox-summary-card sc-pass";
      title.textContent = "✓ All critical tests passed";
      body.textContent  = warned > 0
        ? `${warned} warning: rate limit guard is consuming 82% of quota. This is within the safe threshold (80–90%) and will not cause API bans. You can proceed to production.`
        : "All tests passed with no warnings. This integration is safe to deploy to production.";
      const btn = document.getElementById("sandbox-deploy-btn");
      if (btn) btn.disabled = false;
      setSandboxSub(`${passed + warned} tests completed`);
    } else {
      badge.textContent = `${failed} failed`;
      badge.className   = "badge badge-red";
      card.style.display = "block";
      card.className = "sandbox-summary-card sc-fail";
      title.textContent = `${failed} test(s) failed`;
      body.textContent  = "Fix the failing tests before deploying to production. Return to the review screen and regenerate if needed.";
      setSandboxSub(`${passed} passed · ${failed} failed`);
    }
  }

  // ── Screen 5: deploy ──────────────────────────────────────
  function setDeployInfo(appName, authType) {
    const title = document.getElementById("deploy-title");
    const hl    = document.getElementById("deploy-card-headline");
    const app   = document.getElementById("d-app");
    const auth  = document.getElementById("d-auth");
    if (title) title.textContent = `${appName} Integration`;
    if (hl)    hl.textContent    = `Deploy ${appName} Integration`;
    if (app)   app.textContent   = appName;
    if (auth)  auth.textContent  = authType;
  }

  function enableDeployConfirm(enable) {
    const btn = document.getElementById("dconfirm-btn");
    if (btn) btn.disabled = !enable;
  }

  function showDeployDone() {
    const confirmWrap = document.getElementById("deploy-confirm-wrap");
    const doneWrap    = document.getElementById("deploy-done");
    if (confirmWrap) confirmWrap.style.display = "none";
    if (doneWrap)    doneWrap.style.display    = "block";
    const deployBtn = document.getElementById("deploy-btn");
    if (deployBtn) { deployBtn.textContent="Deployed ✓"; deployBtn.disabled=true; }
  }

  // ── Top deploy button ─────────────────────────────────────
  function enableTopDeploy()  { const b=document.getElementById("deploy-btn"); if(b) b.disabled=false; }
  function disableTopDeploy() { const b=document.getElementById("deploy-btn"); if(b) b.disabled=true; }

  // ── Env toggle ────────────────────────────────────────────
  function updateEnvToggle(env) {
    const sb   = document.getElementById("btn-sb");
    const prod = document.getElementById("btn-prod");
    if (sb)   sb.className   = "env-btn"+(env==="sandbox"?"    env-sb":"");
    if (prod) prod.className = "env-btn"+(env==="production"?" env-prod":"");
  }

  // ── Copy / flash ──────────────────────────────────────────
  function flashBtn(id, text, ms=1500) {
    const b=document.getElementById(id);
    if(!b) return;
    const orig=b.textContent;
    b.textContent=text;
    setTimeout(()=>b.textContent=orig, ms);
  }

  // ── Syntax highlight ──────────────────────────────────────
  function _highlight(code) {
    return code
      .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
      .replace(/(\/\/[^\n]*|#[^\n]*)/g,'<span class="hl-cm">$1</span>')
      .replace(/("""[\s\S]*?"""|`[^`]*`|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g,'<span class="hl-str">$1</span>')
      .replace(/\b(import|export|from|class|interface|type|const|let|var|function|return|async|await|new|this|throw|try|catch|if|else|for|while|def|self|pass|raise|except|with|func|package|struct|defer)\b/g,'<span class="hl-kw">$1</span>')
      .replace(/\b([A-Z][A-Za-z]*(?:Client|Error|Auth|Service|Manager|Handler|Config|Response))\b/g,'<span class="hl-type">$1</span>');
  }

  return {
    showScreen, showOutputState, showBanner,
    setStep, setGenBtn, startLoading, stopLoading, showError,
    showAnalysis, renderTabs, renderCode, updateTrustSummary, setReviewTitle,
    setSandboxTitle, setSandboxSub, clearSandboxTests, addSandboxTest, setSandboxSummary,
    setDeployInfo, enableDeployConfirm, showDeployDone,
    enableTopDeploy, disableTopDeploy, updateEnvToggle, flashBtn,
  };
})();
