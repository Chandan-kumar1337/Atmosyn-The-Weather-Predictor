"use strict";
const $ = (s) => document.querySelector(s);

/* ---------- form definition: keys match the FastAPI Pydantic model exactly ---------- */
const NUM = [
  { key: "temperature", label: "Temperature", unit: "°C", min: -50, max: 60, step: 0.1, def: 18, tip: "Air temperature in degrees Celsius." },
  { key: "humidity", label: "Humidity", unit: "%", min: 0, max: 100, step: 1, def: 60, tip: "Relative humidity, 0–100%." },
  { key: "wind_speed", label: "Wind speed", unit: "km/h", min: 0, max: 200, step: 0.5, def: 10, tip: "Wind speed in kilometres per hour." },
  { key: "precipitation", label: "Precipitation", unit: "%", min: 0, max: 100, step: 1, def: 20, tip: "Precipitation percentage, 0–100." },
  { key: "atmospheric_pressure", label: "Atmospheric pressure", unit: "hPa", min: 850, max: 1100, step: 0.5, def: 1012, tip: "Sea-level pressure in hectopascals." },
  { key: "uv_index", label: "UV index", unit: "0–15", min: 0, max: 15, step: 1, def: 5, tip: "Whole number from 0 to 15.", int: true },
  { key: "visibility", label: "Visibility", unit: "km", min: 0, max: 50, step: 0.5, def: 10, tip: "How far you can see, in kilometres." },
];
const CAT = [
  { key: "cloud_cover", label: "Cloud cover", opts: ["clear", "partly cloudy", "cloudy", "overcast"], def: "partly cloudy", tip: "Sky condition." },
  { key: "season", label: "Season", opts: ["Summer", "Winter", "Spring", "Autumn"], def: "Summer", tip: "Current season." },
  { key: "location", label: "Location", opts: ["inland", "mountain", "coastal"], def: "inland", tip: "Type of terrain." },
];
const state = {};
const KNOWN = ["Sunny", "Rainy", "Cloudy", "Snowy"]; // classes found in Model_Pipeline.pkl

/* ---------- build form ---------- */
const fields = $("#fields");
NUM.forEach((f) => {
  const d = document.createElement("div");
  d.className = "f";
  d.innerHTML = `<label for="n-${f.key}">${f.label}<span class="tip" title="${f.tip}">?</span></label>
  <div class="num"><input id="n-${f.key}" type="number" inputmode="decimal" min="${f.min}" max="${f.max}" step="${f.step}"><span>${f.unit}</span></div>
  <input type="range" aria-label="${f.label} slider" min="${f.min}" max="${f.max}" step="${f.step}">
  <div class="err" role="alert"></div>`;
  fields.append(d);
  const n = d.querySelector("input[type=number]"), r = d.querySelector("input[type=range]");
  const set = (v, from) => {
    if (from !== "n") n.value = v;
    if (from !== "r") r.value = v;
    validate(f, d, n.value);
    renderIntel();
  };
  n.addEventListener("input", () => set(n.value, "n"));
  r.addEventListener("input", () => set(r.value, "r"));
  f.set = set; f.el = d; f.n = n;
  set(f.def);
});
CAT.forEach((f) => {
  const d = document.createElement("div");
  d.className = "f full";
  d.innerHTML = `<span class="lbl" id="l-${f.key}">${f.label}<span class="tip" title="${f.tip}">?</span></span><div class="seg" role="radiogroup" aria-labelledby="l-${f.key}"></div>`;
  const seg = d.querySelector(".seg");
  f.opts.forEach((o) => {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "radio"); b.textContent = o; b.dataset.v = o;
    b.onclick = () => pick(f, o);
    seg.append(b);
  });
  fields.append(d);
  f.seg = seg;
  pick(f, f.def);
});
function pick(f, v) {
  state[f.key] = v;
  f.seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-checked", b.dataset.v === v));
  renderIntel();
}
function validate(f, wrap, raw) {
  const v = raw === "" ? NaN : Number(raw);
  let msg = "";
  if (Number.isNaN(v)) msg = "Enter a number.";
  else if (v < f.min || v > f.max) msg = `Use a value from ${f.min} to ${f.max}.`;
  else if (f.int && !Number.isInteger(v)) msg = "Use a whole number.";
  wrap.classList.toggle("bad", !!msg);
  wrap.querySelector(".err").textContent = msg;
  if (!msg) state[f.key] = v;
  return !msg;
}
$("#reset").onclick = () => { NUM.forEach((f) => f.set(f.def)); CAT.forEach((f) => pick(f, f.def)); };

/* ---------- intelligence cards (descriptions of inputs, not predictions) ---------- */
function band(v, steps) { for (const [max, t, d] of steps) if (v <= max) return [t, d]; }
function renderIntel() {
  if (!$("#intelCards") || NUM.some((f) => state[f.key] === undefined) || CAT.some((f) => state[f.key] === undefined)) return;
  const s = state;
  const cards = [
    ["Temperature", `${s.temperature}°C`, ...band(s.temperature, [[-1, "Freezing", "At or below freezing point."], [10, "Cold", "Cool enough for a jacket."], [24, "Mild", "Comfortable for most people."], [33, "Warm", "Warm to hot conditions."], [Infinity, "Extreme heat", "Take care outdoors."]])],
    ["Humidity", `${s.humidity}%`, ...band(s.humidity, [[30, "Dry", "Air feels crisp."], [60, "Comfortable", "A balanced level."], [80, "Humid", "Air feels heavy."], [Infinity, "Saturated", "Close to condensation."]])],
    ["Wind", `${s.wind_speed} km/h`, ...band(s.wind_speed, [[12, "Calm", "Light air."], [38, "Breezy", "Moves leaves and flags."], [61, "Strong", "Hard to walk into."], [Infinity, "Gale force", "Dangerous outdoors."]])],
    ["Pressure", `${s.atmospheric_pressure} hPa`, ...band(s.atmospheric_pressure, [[1000, "Low", "Often linked to unsettled skies."], [1020, "Normal", "Near the sea-level average."], [Infinity, "High", "Often linked to settled skies."]])],
    ["UV exposure", `UV ${s.uv_index}`, ...band(s.uv_index, [[2, "Low", "Minimal protection needed."], [5, "Moderate", "Cover up at midday."], [7, "High", "Sunscreen advised."], [10, "Very high", "Limit midday sun."], [Infinity, "Extreme", "Avoid direct sun."]])],
    ["Visibility", `${s.visibility} km`, ...band(s.visibility, [[1, "Poor", "Fog or heavy precipitation."], [4, "Reduced", "Haze or mist."], [10, "Good", "Clear enough for most needs."], [Infinity, "Excellent", "Long, clear views."]])],
  ];
  $("#intelCards").innerHTML = cards.map(([k, v, t, d]) => `<div class="card"><small>${k} · ${v}</small><h3>${t}</h3><p>${d}</p></div>`).join("");
}

/* ---------- illustrations ---------- */
const CLOUD = '<path d="M34 98a24 24 0 0 1 4-47 32 32 0 0 1 60 10 21 21 0 0 1-2 37z" fill="#e6eef9"/>';
const ILLU = {
  Sunny: `<svg viewBox="0 0 150 150"><g stroke="#ffd36b" stroke-width="7" stroke-linecap="round"><path d="M75 12v16M75 122v16M12 75h16M122 75h16M30 30l11 11M109 109l11 11M30 120l11-11M109 41l11-11"/></g><circle cx="75" cy="75" r="30" fill="#ffe08a"/></svg>`,
  Cloudy: `<svg viewBox="0 0 150 150"><g transform="translate(6 -4)">${CLOUD}</g><g opacity=".6" transform="translate(30 26) scale(.8)">${CLOUD}</g></svg>`,
  Rainy: `<svg viewBox="0 0 150 150"><g transform="translate(6 -14)">${CLOUD}</g><g stroke="#6fc3e8" stroke-width="6" stroke-linecap="round"><path d="M44 104l-6 18M72 104l-6 18M100 104l-6 18"/></g></svg>`,
  Snowy: `<svg viewBox="0 0 150 150"><g transform="translate(6 -14)">${CLOUD}</g><g fill="#fff"><circle cx="42" cy="112" r="5"/><circle cx="72" cy="122" r="5"/><circle cx="102" cy="112" r="5"/><circle cx="57" cy="132" r="4"/><circle cx="88" cy="136" r="4"/></g></svg>`,
  generic: `<svg viewBox="0 0 150 150"><circle cx="75" cy="75" r="40" fill="none" stroke="#d3c9ff" stroke-width="6" stroke-dasharray="10 10"/></svg>`,
};
const SUMMARY = {
  Sunny: "The model reads these conditions as clear and sunny.",
  Rainy: "The model expects rain under these conditions.",
  Cloudy: "The model expects a cloudy sky under these conditions.",
  Snowy: "The model expects snow under these conditions.",
};

/* ---------- prediction ---------- */
const api = () => $("#apiUrl").value.replace(/\/+$/, "");
const show = (id) => ["empty", "loading", "error", "done"].forEach((x) => ($("#" + x).hidden = x !== id));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

$("#form").addEventListener("submit", async (e) => {
  e.preventDefault();
  let ok = true;
  NUM.forEach((f) => { if (!validate(f, f.el, f.n.value)) ok = false; });
  if (!ok) { $("#form .bad input")?.focus(); return; }
  const body = {};
  [...NUM, ...CAT].forEach((f) => (body[f.key] = state[f.key]));
  const btn = $("#predictBtn"); btn.disabled = true;
  show("loading");
  $("#result").scrollIntoView({ block: "nearest", behavior: "smooth" });
  const steps = ["Sending readings…", "Encoding conditions…", "Running 200 decision trees…", "Counting the votes…"];
  let i = 0; $("#loadText").textContent = steps[0];
  const tick = setInterval(() => ($("#loadText").textContent = steps[Math.min(++i, steps.length - 1)]), 700);
  try {
    const [res] = await Promise.all([fetch(api() + "/predict", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }), sleep(2000)]);
    if (!res.ok) {
      let detail = "";
      try { const j = await res.json(); detail = Array.isArray(j.detail) ? j.detail.map((d) => `${d.loc.slice(1).join(".")}: ${d.msg}`).join("; ") : j.detail; } catch {}
      throw new Error(`The server rejected the request (${res.status}). ${detail || ""}`);
    }
    const data = await res.json();
    if (!Array.isArray(data.Classes) || data.Classes.length !== data.Probability.length)
      throw new Error("The API response has no class labels. Replace main.py with the updated version from this project, then restart it.");
    renderResult(data, body);
  } catch (err) {
    const net = err instanceof TypeError;
    $("#errorText").textContent = net ? `Could not reach ${api()}. Start the backend with “uvicorn main:app --reload” and check the API address above.` : err.message;
    document.body.dataset.weather = "idle"; setFx("idle");
    show("error");
  } finally { clearInterval(tick); btn.disabled = false; }
});

function renderResult(data, input) {
  const label = String(data.Predicted_Weather);
  const theme = KNOWN.includes(label) ? label : "generic";
  document.body.dataset.weather = theme; setFx(theme);
  const pairs = data.Classes.map((c, i) => [c, data.Probability[i]]).sort((a, b) => b[1] - a[1]);
  const top = data.Probability[data.Classes.indexOf(label)] ?? pairs[0][1];
  $("#illu").innerHTML = ILLU[theme];
  $("#label").textContent = label;
  $("#confNum").textContent = (top * 100).toFixed(1) + "%";
  $("#summary").textContent = SUMMARY[label] || "The model returned a class this page has no custom theme for.";
  $("#bars").innerHTML = pairs.map(([c, p]) => `<div class="bar"><span>${c}</span><div class="t"><i data-w="${(p * 100).toFixed(1)}"></i></div><b>${(p * 100).toFixed(1)}%</b></div>`).join("");
  $("#chips").innerHTML = Object.entries(input).map(([k, v]) => `<span>${k.replace(/_/g, " ")}: <b>${v}</b></span>`).join("");
  show("done");
  requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll(".bar i").forEach((b) => (b.style.width = b.dataset.w + "%"))));
  saveHistory({ t: Date.now(), label, conf: top, input });
}

/* ---------- history ---------- */
const HK = "atmosyn-history";
const loadH = () => { try { return JSON.parse(localStorage.getItem(HK)) || []; } catch { return []; } };
function saveHistory(item) {
  const h = [item, ...loadH()].slice(0, 20);
  try { localStorage.setItem(HK, JSON.stringify(h)); } catch {}
  renderHistory();
}
function renderHistory() {
  const h = loadH();
  $("#histList").innerHTML = h.length ? h.map((x) => `<div class="h"><small>${new Date(x.t).toLocaleString()}</small><span><b>${x.label}</b> · ${(x.conf * 100).toFixed(1)}%</span><small>${x.input.temperature}°C · ${x.input.humidity}% · ${x.input.cloud_cover} · ${x.input.location}</small></div>`).join("") : '<p class="nohist">No predictions saved yet. Run one above and it will appear here.</p>';
}
$("#clearHist").onclick = () => { try { localStorage.removeItem(HK); } catch {} renderHistory(); };

/* ---------- weather particles ---------- */
const cv = $("#fx"), cx = cv.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let W, H, mode = "idle", P = [], ripples = [];
function size() { W = cv.width = innerWidth; H = cv.height = innerHeight; seed(); }
function seed() {
  const n = still ? 0 : Math.min(260, Math.floor(W / 5));
  P = Array.from({ length: mode === "Rainy" ? n * 1.6 : n }, () => mk(true));
}
function mk(init) {
  const x = Math.random() * W, y = init ? Math.random() * H : -20;
  if (mode === "Rainy") return { x, y, l: 12 + Math.random() * 18, v: 14 + Math.random() * 10 };
  if (mode === "Snowy") return { x, y, r: 1 + Math.random() * 3, v: 0.6 + Math.random() * 1.4, ph: Math.random() * 6 };
  return { x, y: init ? y : H + 10, r: 1 + Math.random() * 2.4, v: -(0.1 + Math.random() * 0.4), ph: Math.random() * 6 };
}
function setFx(m) { mode = m; ripples = []; seed(); }
function frame(t) {
  cx.clearRect(0, 0, W, H);
  const gold = mode === "Sunny";
  for (const p of P) {
    if (mode === "Rainy") {
      cx.strokeStyle = "rgba(170,210,240,.5)"; cx.lineWidth = 1.2;
      cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x - 2, p.y + p.l); cx.stroke();
      p.y += p.v; p.x -= 0.6;
      if (p.y > H) { if (Math.random() < 0.25) ripples.push({ x: p.x, y: H - 4 - Math.random() * 30, r: 1, a: 0.5 }); Object.assign(p, mk(false)); }
    } else {
      p.ph += 0.01; p.x += Math.sin(p.ph) * (mode === "Snowy" ? 0.6 : 0.3); p.y += mode === "Snowy" ? p.v : p.v;
      cx.fillStyle = mode === "Snowy" ? "rgba(255,255,255,.85)" : gold ? "rgba(255,226,140,.5)" : "rgba(220,235,255,.28)";
      cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.3); cx.fill();
      if (p.y > H + 10 || p.y < -20) Object.assign(p, mk(false));
    }
  }
  ripples = ripples.filter((r) => r.a > 0.02);
  for (const r of ripples) {
    cx.strokeStyle = `rgba(170,210,240,${r.a})`; cx.lineWidth = 1;
    cx.beginPath(); cx.ellipse(r.x, r.y, r.r, r.r * 0.35, 0, 0, 6.3); cx.stroke();
    r.r += 0.7; r.a *= 0.96;
  }
  if (!still) requestAnimationFrame(frame);
}
addEventListener("resize", size);
size(); requestAnimationFrame(frame);

/* ---------- nav + reveal ---------- */
$("#burger").onclick = (e) => { const o = $("#menu").classList.toggle("open"); e.currentTarget.setAttribute("aria-expanded", o); };
$("#menu").addEventListener("click", () => { $("#menu").classList.remove("open"); $("#burger").setAttribute("aria-expanded", false); });
const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io.unobserve(e.target))), { threshold: 0.08 });
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
renderHistory(); renderIntel();
