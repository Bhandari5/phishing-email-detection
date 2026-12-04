/* =========================================================
   Phishing Email Detector - front-end script
   Shared: theme switch, mobile menu, toast, chart lightbox
   Detector page: sends the email to /api/analyse and shows the result
   ========================================================= */
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);

  // ---------- Theme ----------
  const moon = '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>';
  const sun = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
  const setIcon = () => { $("#themeIcon").innerHTML = document.documentElement.dataset.theme === "dark" ? sun : moon; };
  setIcon();
  $("#themeBtn").addEventListener("click", () => {
    const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = t;
    localStorage.setItem("theme", t);
    setIcon();
  });

  // ---------- Mobile menu ----------
  const nav = $("nav.main");
  $("#menuBtn").addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    $("#menuBtn").setAttribute("aria-expanded", String(open));
  });

  // ---------- Toast ----------
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }

  // ---------- Chart lightbox (model page) ----------
  const lb = $("#lightbox");
  if (lb) {
    $$(".fig").forEach((f) => f.addEventListener("click", () => {
      lb.querySelector("img").src = f.dataset.src;
      lb.classList.add("show");
    }));
    lb.addEventListener("click", () => lb.classList.remove("show"));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") lb.classList.remove("show"); });
  }

  // =========================================================
  // Detector page only
  // =========================================================
  const box = $("#email");
  if (!box) return;

  const MAX = Number(document.body.dataset.maxChars) || 20000;
  let last = null;   // last result, for copy / download

  const updateCounter = () => {
    $("#counter").textContent = `${box.value.length.toLocaleString()} / ${MAX.toLocaleString()} characters`;
  };
  box.addEventListener("input", updateCounter);

  const SAMPLES = {
    bank: "Subject: URGENT: Your account has been suspended\n\nDear Customer,\n\nWe detected unusual activity on your online banking account. For your security, your account has been temporarily suspended.\n\nTo restore access, you must verify your identity within 24 hours by clicking the link below and confirming your login details and password:\n\nhttp://192.168.45.12/secure-banking/verify\n\nFailure to verify immediately will result in permanent closure of your account.\n\nThank you,\nOnline Security Department",
    prize: "Subject: CONGRATULATIONS!!! You are our lucky WINNER\n\nDear Friend,\n\nYour email address has been selected in our international lottery draw and you have WON $1,500,000.00 USD!!!\n\nTo claim your prize, reply with your full name, home address, phone number and bank account details so we can transfer the funds. A small processing fee is required.\n\nThis offer expires in 48 hours. Act now!\n\nRegards,\nMr. James Williams\nClaims Agent",
    parcel: "Subject: Delivery attempt failed - action required\n\nHello,\n\nWe tried to deliver your parcel today but nobody was available to sign for it. Your package is being held at our depot.\n\nPlease confirm your address and pay the redelivery fee of £1.99 here: https://bit.ly/parcel-redeliver\n\nIf you do not respond within 2 days the parcel will be returned to the sender.\n\nCustomer Service Team",
    meeting: "Subject: Notes from today's project meeting\n\nHi team,\n\nThanks for joining the meeting this afternoon. I've attached the notes and the updated timeline for the next sprint.\n\nAction points:\n- Sarah will finish the database schema by Thursday\n- Ahmed will review the test plan\n- I'll set up the demo for the client on Monday\n\nLet me know if I missed anything.\n\nThanks,\nJohn",
    invoice: "Subject: Re: Invoice 4471 for October\n\nHi Priya,\n\nThanks for your email. I've checked the invoice against our purchase order and everything looks correct. I've forwarded it to our finance team and payment should go out with the next run at the end of the month.\n\nI'll be out of the office on Friday, so please contact David if you need anything before then.\n\nBest regards,\nMark",
    // Real emails from the dataset's 30% test set (never seen in training). The text was already
    // lowercased and stripped of punctuation by the dataset author.
    ds_dating: "hey loser special offer want get woman first pickup dating seduction guide written men women increase se x ual attraction give extra edge improve e x appeal 1000 gain self confidence command respect work get dates satisfied get money back e book kind available get 2 free adult videos every order check great guide http www enhancemefast 2 com defaultl 7 htm best regards rosario cardenas vp sales system information",
    ds_pharmacy: "cheapestt medss mediccationns lowesst pricess everyy 80 offf pricess wontt get lowerr selll vic od v ia gra x ana x http www pr 3 sdlugs com refid 87",
    ds_tags: "toby elliott eidjmsriyahooinccom known issue related tag renaming one kicked process fix itll take couple days run everyone tags accounts back normal thanks toby nov 1 2007 215 pm larson timothy e wrote pulled foruser tag though said listing 5 items 1 tim tim larson amt2 unix systems administrator intercall division west corporation eschew obfuscation nontext portions message removed thu 07 aug 2008 044802 0700 ydndelicious tag listing",
    ds_linux: "carlos e r vyjwdtrpcautelefonicanet begin pgp signed message hash sha1 friday 20080215 0756 0800 maura edelweiss monville wrote one software repositories hangs anyway matter choose use zypper directly somebody said one answers im worried may using factory repos cheers carlos e r begin pgp signature version gnupg v204svn0 gnulinux id8dbqfhtfifttmyhg2nr9uraue5akcwrdsausbhk9a8ul9nabze4taigcfq4tn exe948tlxnkghyenfpuvwb8 lneb end pgp signature wed 06 aug 2008 093439 0100 opensuse wine error",
    ds_italy: "emma kennedy dpcteaqmlfhairtricitycom pictures love bites meant censor ones ________________________________ dqcxzgkebrekxpencrackmicecom mailtodqcxzgkebrekxpencrackmicecom behalf eoin parker sent 16 october 2007 1240 undisclosedrecipients subject italy pics rome tuscany coast httppicasawebgooglecomdorothykellyitalyoctober2007authkeyqxbth svgb9a wed 06 aug 2008 145502 0100 italy pics",
    ds_laptop: "vcyonjqkttcompuservecom httpwwwpclojackcomimagesemaillogo_2gif dont victim httpwwwpclojackcomimagesemailbulletgif tracks missing computer anywhere world httpwwwpclojackcomimagesemailbulletgif sends stealth signal email address choice containing computers exact location httpwwwpclojackcomimagesemailbulletgif removed unauthorized parties even attempt wipe computers hard drive using format fdisk commands httpwwwpclojackcomimagesemailbulletgif windows mac operating systems protects desktops laptops httpwwwpclojackcomimagesemailopens2gif protect cost effective solution httpwwwpclojackcomimagesemailreadmorejpg removed mailing list enter email form click remove email address fri 9 aug 2002 075223 0100 dont victim protect laptop",
  };
  $$("[data-sample]").forEach((b) => b.addEventListener("click", () => {
    box.value = SAMPLES[b.dataset.sample];
    updateCounter();
    analyse();
  }));

  // Open /detector?sample=bank (or prize, parcel, meeting, invoice) to run a demo straight away
  const demo = new URLSearchParams(location.search).get("sample");
  if (demo && SAMPLES[demo]) {
    box.value = SAMPLES[demo];
    updateCounter();
    setTimeout(() => analyse(true), 0);
  }

  $("#clearBtn").addEventListener("click", () => {
    box.value = "";
    updateCounter();
    box.focus();
    $("#verdict").hidden = true;
    $("#emptyState").hidden = false;
    $("#results").classList.remove("show");
    hideError();
    last = null;
  });

  // ---------- File upload / drag and drop ----------
  function readEmailFile(file) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { showError("That file is too large. Please use a file under 2 MB."); return; }
    const reader = new FileReader();
    reader.onload = () => {
      let text = String(reader.result);
      if (/\.eml$/i.test(file.name)) text = parseEml(text);
      box.value = text.slice(0, MAX);
      updateCounter();
      toast(`Loaded ${file.name}`);
    };
    reader.readAsText(file);
  }
  function parseEml(raw) {
    // Keep the subject line, drop technical headers, keep the body
    const split = raw.search(/\r?\n\r?\n/);
    const headers = split > 0 ? raw.slice(0, split) : "";
    let body = split > 0 ? raw.slice(split).trim() : raw;
    const subject = (headers.match(/^Subject:\s*(.*)$/mi) || [])[1];
    body = body.replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/[ \t]+/g, " ");
    return (subject ? `Subject: ${subject}\n\n` : "") + body;
  }
  $("#uploadBtn").addEventListener("click", () => $("#file").click());
  $("#file").addEventListener("change", (e) => { readEmailFile(e.target.files[0]); e.target.value = ""; });
  const drop = $("#drop");
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("dragging"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("dragging"); }));
  drop.addEventListener("drop", (e) => readEmailFile(e.dataTransfer.files[0]));

  // ---------- Errors ----------
  function showError(msg) { const e = $("#error"); e.textContent = msg; e.style.display = "block"; }
  function hideError() { $("#error").style.display = "none"; }

  // ---------- Analyse ----------
  async function analyse(fromHistory) {
    const text = box.value;
    if (!text.trim()) { showError("Please paste an email first."); box.focus(); return; }
    hideError();
    const btn = $("#analyseBtn");
    btn.disabled = true;
    btn.classList.add("loading");
    $("#analyseLabel").textContent = "Analysing...";
    try {
      const res = await fetch("/api/analyse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: text }),
      });
      const data = await res.json().catch(() => ({ error: "The server returned an unexpected response." }));
      if (!res.ok || data.error) throw new Error(data.error || "Something went wrong.");
      last = { ...data, text };
      render(data);
      if (!fromHistory) saveHistory(text, data);
    } catch (err) {
      showError(err.message === "Failed to fetch" ? "Cannot reach the server. Is app.py still running?" : err.message);
    } finally {
      btn.disabled = false;
      btn.classList.remove("loading");
      $("#analyseLabel").textContent = "Analyse email";
    }
  }
  $("#analyseBtn").addEventListener("click", () => analyse());
  box.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") analyse(); });

  const ADVICE = {
    high: "Do not click links, open attachments or reply with personal details. Report it and delete it.",
    medium: "Be careful. Check the sender and verify any request through an official website or phone number.",
    low: "This looks like a normal email, but always stay alert for unexpected requests.",
  };
  const RISK_TEXT = { high: "High risk", medium: "Suspicious", low: "Low risk" };

  function render(d) {
    $("#emptyState").hidden = true;
    $("#verdict").hidden = false;

    // Gauge + number (animated)
    const arc = $("#gaugeArc");
    arc.style.strokeDashoffset = 251.3;
    requestAnimationFrame(() => requestAnimationFrame(() => { arc.style.strokeDashoffset = 251.3 * (1 - d.prob / 100); }));
    countUp($("#probNum"), d.prob);

    const colour = d.risk === "high" ? "var(--danger)" : d.risk === "medium" ? "var(--warn)" : "var(--safe)";
    $("#labelText").textContent = d.label;
    $("#labelText").style.color = colour;
    const badge = $("#riskBadge");
    badge.textContent = RISK_TEXT[d.risk];
    badge.className = "badge " + d.risk;
    $("#advice").textContent = ADVICE[d.risk];

    // Evidence tug-of-war
    const p = d.push_phishing, l = Math.abs(d.push_legit), total = p + l || 1;
    $("#tugPhish").style.width = (p / total * 100) + "%";
    $("#tugLegit").style.width = (l / total * 100) + "%";
    $("#tugPhishTxt").textContent = `Phishing evidence +${p.toFixed(2)}`;
    $("#tugLegitTxt").textContent = `Legitimate evidence −${l.toFixed(2)}`;

    $("#sWords").textContent = d.stats.words.toLocaleString();
    $("#sKnown").textContent = d.stats.known_features.toLocaleString();
    $("#sSignals").textContent = d.signals.filter((s) => s.level !== "info").length;
    $("#sScore").textContent = (d.score > 0 ? "+" : "") + d.score.toFixed(2);

    renderHighlight(d.segments);
    renderContrib(d.words);
    renderSignals(d.signals);
    $("#results").classList.add("show");
  }

  function countUp(el, target) {
    const start = performance.now(), dur = 900;
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur), eased = 1 - Math.pow(1 - t, 3);
      el.textContent = (target * eased).toFixed(1) + "%";
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function renderHighlight(segments) {
    const view = $("#emailView");
    view.textContent = "";
    const maxW = Math.max(0.0001, ...segments.filter((s) => s.w).map((s) => Math.abs(s.w)));
    const frag = document.createDocumentFragment();
    for (const s of segments) {
      if (!s.w) { frag.appendChild(document.createTextNode(s.t)); continue; }
      const m = document.createElement("mark");
      const strength = 0.15 + 0.65 * Math.min(1, Math.abs(s.w) / maxW);
      const base = s.w > 0 ? "255,93,108" : "47,211,138";
      m.style.background = `rgba(${base},${strength.toFixed(2)})`;
      m.title = `${s.w > 0 ? "Towards phishing" : "Towards legitimate"}: ${s.w > 0 ? "+" : ""}${s.w}`;
      m.textContent = s.t;
      frag.appendChild(m);
    }
    view.appendChild(frag);
  }

  function renderContrib(words) {
    const list = $("#contrib");
    list.textContent = "";
    $("#noWords").hidden = words.length > 0;
    const maxW = Math.max(0.0001, ...words.map((w) => Math.abs(w.weight)));
    for (const w of words) {
      const row = document.createElement("div"); row.className = "c-row";
      const left = document.createElement("div"); left.className = "c-left";
      const mid = document.createElement("div"); mid.className = "c-word"; mid.textContent = w.word; mid.title = w.word;
      const right = document.createElement("div"); right.className = "c-right";
      const bar = document.createElement("div"); bar.className = "c-bar";
      const val = document.createElement("span"); val.className = "c-val";
      val.textContent = (w.weight > 0 ? "+" : "") + w.weight.toFixed(2);
      if (w.weight < 0) left.append(val, bar); else right.append(bar, val);
      row.append(left, mid, right);
      list.appendChild(row);
      requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = (Math.abs(w.weight) / maxW * 100) + "%"; }));
    }
  }

  function signalCard(level, name, detail) {
    const el = document.createElement("div"); el.className = "signal";
    const dot = document.createElement("div"); dot.className = "dot " + level;
    const body = document.createElement("div");
    const b = document.createElement("b"); b.textContent = name;
    const sp = document.createElement("span"); sp.textContent = detail;
    body.append(b, sp);
    el.append(dot, body);
    return el;
  }

  function renderSignals(signals) {
    const list = $("#signals");
    list.textContent = "";
    if (!signals.length) {
      list.appendChild(signalCard("ok", "No common warning signs found", "No suspicious links, urgent wording or requests for personal details were detected."));
      return;
    }
    const order = { high: 0, medium: 1, low: 2, info: 3 };
    for (const s of [...signals].sort((a, b) => order[a.level] - order[b.level])) {
      list.appendChild(signalCard(s.level, s.name, s.detail));
    }
  }

  // ---------- History (this browser tab only) ----------
  const HKEY = "phishing-detector-history";
  const getHistory = () => { try { return JSON.parse(sessionStorage.getItem(HKEY)) || []; } catch { return []; } };
  function saveHistory(text, d) {
    const h = getHistory().filter((x) => x.text !== text);
    h.unshift({ text: text.slice(0, 5000), label: d.label, prob: d.prob, risk: d.risk, time: Date.now() });
    sessionStorage.setItem(HKEY, JSON.stringify(h.slice(0, 8)));
    renderHistory();
  }
  function renderHistory() {
    const h = getHistory(), list = $("#history");
    $("#historyCard").hidden = h.length === 0;
    list.textContent = "";
    for (const item of h) {
      const b = document.createElement("button"); b.className = "h-item";
      const badge = document.createElement("span"); badge.className = "badge " + item.risk; badge.textContent = `${item.label} · ${item.prob}%`;
      const snip = document.createElement("span"); snip.className = "h-snip"; snip.textContent = item.text.replace(/\s+/g, " ").slice(0, 140);
      const time = document.createElement("span"); time.className = "h-time"; time.textContent = new Date(item.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      b.append(badge, snip, time);
      b.addEventListener("click", () => { box.value = item.text; updateCounter(); window.scrollTo({ top: 0, behavior: "smooth" }); analyse(true); });
      list.appendChild(b);
    }
  }
  $("#clearHistory").addEventListener("click", () => { sessionStorage.removeItem(HKEY); renderHistory(); toast("History cleared"); });
  renderHistory();

  // ---------- Copy / download report ----------
  function summary(d) {
    const lines = [
      "Phishing Email Detector report",
      "==============================",
      `Date: ${new Date().toLocaleString()}`,
      `Result: ${d.label} (${d.prob}% phishing probability, ${RISK_TEXT[d.risk]})`,
      "Model: Logistic Regression (TF-IDF + chi-square)",
      "",
      "Top words behind the decision (+ phishing, - legitimate):",
      ...d.words.map((w) => `  ${w.word.padEnd(22)} ${w.weight > 0 ? "+" : ""}${w.weight}`),
      "",
      "Warning signs:",
      ...(d.signals.length ? d.signals.map((s) => `  [${s.level.toUpperCase()}] ${s.name} - ${s.detail}`) : ["  None found"]),
      "",
      `Advice: ${ADVICE[d.risk]}`,
    ];
    return lines.join("\n");
  }
  $("#copyBtn").addEventListener("click", async () => {
    if (!last) return;
    try { await navigator.clipboard.writeText(summary(last)); toast("Summary copied"); }
    catch { toast("Could not copy. Your browser blocked clipboard access."); }
  });
  $("#downloadBtn").addEventListener("click", () => {
    if (!last) return;
    const text = summary(last) + "\n\n--- Email analysed ---\n" + last.text;
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `phishing-report-${Date.now()}.txt` });
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });
})();
