"use strict";
/* Pocket Finance Tracker — a local-first, mobile-friendly expense tracker.
   All data lives in localStorage on this device only. */

const STORAGE_KEY = "pocket-finance-tracker:v1";

const TYPE_LABELS = { expense: "支出", income: "收入", investment: "投資", transfer: "轉帳" };
const CATEGORIES = {
  expense: ["伙食", "交通", "日用品", "娛樂", "醫療", "房租", "水電通訊", "保險", "其他"],
  income: ["薪資", "獎金", "補助", "利息股利", "其他收入"],
  investment: ["股票/ETF", "基金", "定存", "其他投資"],
  transfer: ["帳戶互轉", "儲蓄", "還款"]
};
const DEFAULT_ACCOUNTS = ["現金", "銀行帳戶", "信用卡", "電子支付"];

/* Example monthly plan — generic placeholder numbers, edit freely in the UI. */
function examplePlans() {
  const now = new Date();
  const plans = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    plans.push({
      id: uid(),
      month: monthKey(d),
      salary: 40000, bonus: i % 3 === 0 ? 10000 : 0, otherIncome: 0,
      fixedExpense: 20000, livingBudget: 12000, investment: 5000, saving: 3000,
      note: i === 0 ? "範例計畫，可直接修改" : ""
    });
  }
  return plans;
}

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function pad(n) { return String(n).padStart(2, "0"); }
function dateKey(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function monthKey(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1); }
function fmt(n) { return "NT$" + Math.round(Number(n) || 0).toLocaleString("zh-TW"); }
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

let state = load();
let currentType = "expense";
let editingId = null;

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.transactions)) return normalize(data);
    }
  } catch (e) { /* fall through to fresh state */ }
  return normalize({ transactions: [], plans: examplePlans(), assets: [] });
}
/* Sanitize anything coming from localStorage or an imported backup file:
   whitelist types, validate date/month/id formats, coerce numbers, and cap
   string lengths, so a tampered backup cannot inject markup or script. */
function cleanStr(v, max) { return String(v == null ? "" : v).slice(0, max || 200); }
function cleanNum(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
function cleanId(v) {
  const s = String(v == null ? "" : v);
  return /^[A-Za-z0-9_-]{1,64}$/.test(s) ? s : uid();
}
function cleanDate(v) {
  const s = String(v == null ? "" : v);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : dateKey(new Date());
}
function cleanMonth(v) {
  const s = String(v == null ? "" : v);
  return /^\d{4}-\d{2}$/.test(s) ? s : monthKey(new Date());
}
function normalize(data) {
  const txs = Array.isArray(data.transactions) ? data.transactions : [];
  const plans = Array.isArray(data.plans) ? data.plans : [];
  const assets = Array.isArray(data.assets) ? data.assets : [];
  return {
    transactions: txs.filter(t => t && typeof t === "object").map(t => ({
      id: cleanId(t.id),
      type: TYPE_LABELS[t.type] ? t.type : "expense",
      amount: cleanNum(t.amount),
      category: cleanStr(t.category, 50),
      account: cleanStr(t.account, 50),
      date: cleanDate(t.date),
      living: !!t.living,
      note: cleanStr(t.note, 500)
    })),
    plans: plans.filter(p => p && typeof p === "object").map(p => ({
      id: cleanId(p.id),
      month: cleanMonth(p.month),
      salary: cleanNum(p.salary), bonus: cleanNum(p.bonus),
      otherIncome: cleanNum(p.otherIncome),
      fixedExpense: cleanNum(p.fixedExpense),
      livingBudget: cleanNum(p.livingBudget),
      investment: cleanNum(p.investment), saving: cleanNum(p.saving),
      note: cleanStr(p.note, 500)
    })),
    assets: assets.filter(a => a && typeof a === "object").map(a => ({
      id: cleanId(a.id),
      date: cleanDate(a.date),
      cash: cleanNum(a.cash), invest: cleanNum(a.invest),
      otherAssets: cleanNum(a.otherAssets),
      loan: cleanNum(a.loan), otherLiabs: cleanNum(a.otherLiabs),
      note: cleanStr(a.note, 500)
    }))
  };
}
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

const $ = id => document.getElementById(id);

/* ---------- Tabs ---------- */
document.querySelectorAll(".bottom-nav button").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".bottom-nav button").forEach(b => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.id === "tab-" + btn.dataset.tab));
    renderAll();
  });
});

/* ---------- Quick entry form ---------- */
function setType(type) {
  currentType = type;
  document.querySelectorAll(".segmented button").forEach(b =>
    b.classList.toggle("active", b.dataset.type === type));
  renderChips();
  $("living").checked = type === "expense";
}
document.querySelectorAll(".segmented button").forEach(btn =>
  btn.addEventListener("click", () => setType(btn.dataset.type)));

function renderChips() {
  const wrap = $("categoryChips");
  wrap.innerHTML = "";
  CATEGORIES[currentType].forEach(cat => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = cat;
    b.classList.toggle("active", $("category").value === cat);
    b.addEventListener("click", () => { $("category").value = cat; renderChips(); });
    wrap.appendChild(b);
  });
  $("categoryList").innerHTML = Object.values(CATEGORIES).flat()
    .map(c => `<option value="${esc(c)}">`).join("");
  const accounts = [...new Set([...DEFAULT_ACCOUNTS, ...state.transactions.map(t => t.account).filter(Boolean)])];
  $("accountList").innerHTML = accounts.map(a => `<option value="${esc(a)}">`).join("");
}
$("category").addEventListener("input", renderChips);

function resetForm() {
  editingId = null;
  $("formTitle").textContent = "快速記一筆";
  $("amount").value = "";
  $("note").value = "";
  $("date").value = dateKey(new Date());
  $("cancelEditBtn").classList.add("hidden");
  setType("expense");
}

$("saveBtn").addEventListener("click", () => {
  const amount = Number($("amount").value);
  if (!amount || amount <= 0) { alert("請輸入金額"); $("amount").focus(); return; }
  const tx = {
    id: editingId || uid(),
    type: currentType,
    amount,
    category: $("category").value.trim() || "未分類",
    account: $("account").value.trim() || "現金",
    date: $("date").value || dateKey(new Date()),
    living: $("living").checked,
    note: $("note").value.trim()
  };
  if (editingId) {
    const i = state.transactions.findIndex(t => t.id === editingId);
    if (i >= 0) state.transactions[i] = tx;
  } else {
    state.transactions.push(tx);
  }
  save();
  resetForm();
  renderAll();
});
$("cancelEditBtn").addEventListener("click", resetForm);

function editTx(id) {
  const tx = state.transactions.find(t => t.id === id);
  if (!tx) return;
  editingId = id;
  $("formTitle").textContent = "編輯紀錄";
  setType(tx.type);
  $("amount").value = tx.amount;
  $("category").value = tx.category;
  $("account").value = tx.account;
  $("date").value = tx.date;
  $("living").checked = !!tx.living;
  $("note").value = tx.note || "";
  $("cancelEditBtn").classList.remove("hidden");
  renderChips();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function deleteTx(id) {
  if (!confirm("刪除這筆紀錄？")) return;
  state.transactions = state.transactions.filter(t => t.id !== id);
  save();
  renderAll();
}

/* ---------- Monthly summary + list ---------- */
function monthTxs(month) {
  return state.transactions.filter(t => t.date && t.date.slice(0, 7) === month);
}
function renderMonth() {
  const month = $("monthPicker").value || monthKey(new Date());
  const txs = monthTxs(month);
  const sum = type => txs.filter(t => t.type === type).reduce((s, t) => s + Number(t.amount), 0);
  const income = sum("income"), expense = sum("expense"), invest = sum("investment");
  const living = txs.filter(t => t.type === "expense" && t.living)
    .reduce((s, t) => s + Number(t.amount), 0);
  $("monthStats").innerHTML = [
    ["收入", fmt(income)], ["支出", fmt(expense)],
    ["投資", fmt(invest)], ["生活費", fmt(living)],
    ["結餘（收入－支出－投資）", fmt(income - expense - invest)],
    ["筆數", txs.length]
  ].map(([k, v]) => `<div class="stat"><span>${k}</span><strong>${v}</strong></div>`).join("");

  const list = [...txs].sort((a, b) => b.date.localeCompare(a.date));
  $("txList").innerHTML = list.length ? list.map(t => `
    <div class="item">
      <div class="top"><strong>${esc(t.category)}</strong>
        <span class="${t.type === "income" ? "pos" : "neg"}">${t.type === "income" ? "+" : "−"}${fmt(t.amount)}</span></div>
      <div class="meta">${esc(t.date)} · ${esc(TYPE_LABELS[t.type] || t.type)} · ${esc(t.account)}${t.living && t.type === "expense" ? " · 計入生活費" : ""}${t.note ? " · " + esc(t.note) : ""}</div>
      <div class="ops">
        <button data-edit="${esc(t.id)}">編輯</button>
        <button data-del="${esc(t.id)}">刪除</button>
      </div>
    </div>`).join("") : `<div class="empty">這個月還沒有紀錄</div>`;
  $("txList").querySelectorAll("[data-edit]").forEach(b =>
    b.addEventListener("click", () => editTx(b.dataset.edit)));
  $("txList").querySelectorAll("[data-del]").forEach(b =>
    b.addEventListener("click", () => deleteTx(b.dataset.del)));
}
$("monthPicker").addEventListener("change", renderMonth);

/* ---------- Monthly plans ---------- */
const PLAN_FIELDS = [
  ["salary", "薪資"], ["bonus", "獎金"], ["otherIncome", "其他收入"],
  ["fixedExpense", "固定支出"], ["livingBudget", "生活費預算"],
  ["investment", "投資"], ["saving", "儲蓄"]
];
function renderPlans() {
  const plans = [...state.plans].sort((a, b) => a.month.localeCompare(b.month));
  $("planList").innerHTML = plans.length ? plans.map(p => {
    const income = Number(p.salary || 0) + Number(p.bonus || 0) + Number(p.otherIncome || 0);
    const out = Number(p.fixedExpense || 0) + Number(p.livingBudget || 0) +
      Number(p.investment || 0) + Number(p.saving || 0);
    const actual = monthTxs(p.month);
    const actualLiving = actual.filter(t => t.type === "expense" && t.living)
      .reduce((s, t) => s + Number(t.amount), 0);
    return `<div class="item" data-plan="${esc(p.id)}">
      <div class="top"><strong>${esc(p.month)}</strong><span class="${income - out >= 0 ? "pos" : "neg"}">未分配 ${fmt(income - out)}</span></div>
      <div class="plan-grid">
        ${PLAN_FIELDS.map(([k, label]) =>
          `<label>${label}<input type="number" inputmode="decimal" min="0" data-field="${k}" value="${Number(p[k] || 0)}"></label>`).join("")}
      </div>
      <div class="meta">預估收入 ${fmt(income)} · 實際生活費 ${fmt(actualLiving)} / 預算 ${fmt(p.livingBudget)}</div>
      <label>備註<input data-field="note" value="${esc(p.note || "")}"></label>
      <div class="ops"><button data-del-plan="${esc(p.id)}">刪除此月份</button></div>
    </div>`;
  }).join("") : `<div class="empty">尚無計畫，按「新增月份」建立</div>`;

  $("planList").querySelectorAll("[data-plan]").forEach(card => {
    const plan = state.plans.find(p => p.id === card.dataset.plan);
    card.querySelectorAll("[data-field]").forEach(input => {
      input.addEventListener("change", () => {
        const f = input.dataset.field;
        plan[f] = f === "note" ? input.value : Number(input.value) || 0;
        save();
        renderPlans();
        renderWeeks();
      });
    });
  });
  $("planList").querySelectorAll("[data-del-plan]").forEach(b =>
    b.addEventListener("click", () => {
      if (!confirm("刪除這個月的計畫？")) return;
      state.plans = state.plans.filter(p => p.id !== b.dataset.delPlan);
      save(); renderPlans(); renderWeeks();
    }));
}
$("addPlanBtn").addEventListener("click", () => {
  const last = [...state.plans].sort((a, b) => a.month.localeCompare(b.month)).pop();
  let next;
  if (last) {
    const [y, m] = last.month.split("-").map(Number);
    next = monthKey(new Date(y, m, 1));
  } else {
    next = monthKey(new Date());
  }
  if (state.plans.some(p => p.month === next)) { alert(next + " 已有計畫"); return; }
  state.plans.push({ id: uid(), month: next, salary: 0, bonus: 0, otherIncome: 0,
    fixedExpense: 0, livingBudget: 0, investment: 0, saving: 0, note: "" });
  save(); renderPlans();
});

/* ---------- Weekly living expenses ----------
   Weeks run Monday–Sunday. The monthly living budget is split evenly across
   the weeks the month touches; cross-month weeks are counted per month. */
function mondayOf(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = (x.getDay() + 6) % 7; // Monday = 0
  x.setDate(x.getDate() - day);
  return x;
}
function weeksOfMonth(month) {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const last = new Date(y, m, 0);
  const weeks = [];
  for (let mon = mondayOf(first); mon <= last; mon.setDate(mon.getDate() + 7)) {
    const sun = new Date(mon); sun.setDate(sun.getDate() + 6);
    weeks.push({ start: new Date(mon), end: sun });
  }
  return weeks;
}
function renderWeeks() {
  const month = $("weekMonthPicker").value || monthKey(new Date());
  const plan = state.plans.find(p => p.month === month);
  const budget = plan ? Number(plan.livingBudget || 0) : 0;
  const weeks = weeksOfMonth(month);
  const perWeek = weeks.length ? budget / weeks.length : 0;
  const txs = monthTxs(month).filter(t => t.type === "expense" && t.living);
  let cumBudget = 0, cumActual = 0;
  $("weekList").innerHTML =
    (plan ? "" : `<div class="empty">這個月沒有計畫，生活費預算以 0 計算</div>`) +
    weeks.map((w, i) => {
      const actual = txs.filter(t => {
        const d = new Date(t.date + "T00:00:00");
        return d >= w.start && d <= w.end;
      }).reduce((s, t) => s + Number(t.amount), 0);
      cumBudget += perWeek; cumActual += actual;
      const pct = perWeek ? Math.min(100, actual / perWeek * 100) : 0;
      return `<div class="item">
        <div class="top"><strong>第 ${i + 1} 週</strong><span class="${actual > perWeek ? "neg" : "pos"}">${fmt(actual)} / ${fmt(perWeek)}</span></div>
        <div class="meta">${dateKey(w.start)} ～ ${dateKey(w.end)} · 本週剩餘 ${fmt(perWeek - actual)}</div>
        <div class="progress"><i class="${actual > perWeek ? "over" : ""}" data-pct="${pct}"></i></div>
        <div class="meta">月累計：實際 ${fmt(cumActual)} / 預算 ${fmt(cumBudget)} · 月剩餘 ${fmt(budget - cumActual)}</div>
      </div>`;
    }).join("");
  $("weekList").querySelectorAll("[data-pct]").forEach(bar => {
    bar.style.width = Math.min(100, Math.max(0, Number(bar.dataset.pct) || 0)) + "%";
  });
}
$("weekMonthPicker").addEventListener("change", renderWeeks);

/* ---------- Asset snapshots ---------- */
function renderAssets() {
  const list = [...state.assets].sort((a, b) => b.date.localeCompare(a.date));
  $("assetList").innerHTML = list.length ? list.map(a => {
    const assets = Number(a.cash || 0) + Number(a.invest || 0) + Number(a.otherAssets || 0);
    const liabs = Number(a.loan || 0) + Number(a.otherLiabs || 0);
    return `<div class="item">
      <div class="top"><strong>${esc(a.date)}</strong><span class="${assets - liabs >= 0 ? "pos" : "neg"}">淨資產 ${fmt(assets - liabs)}</span></div>
      <div class="meta">資產 ${fmt(assets)}（現金存款 ${fmt(a.cash)} · 投資 ${fmt(a.invest)} · 其他 ${fmt(a.otherAssets)}）<br>
      負債 ${fmt(liabs)}（貸款 ${fmt(a.loan)} · 其他 ${fmt(a.otherLiabs)}）${a.note ? "<br>" + esc(a.note) : ""}</div>
      <div class="ops"><button data-del-asset="${esc(a.id)}">刪除</button></div>
    </div>`;
  }).join("") : `<div class="empty">尚無快照</div>`;
  $("assetList").querySelectorAll("[data-del-asset]").forEach(b =>
    b.addEventListener("click", () => {
      if (!confirm("刪除這筆快照？")) return;
      state.assets = state.assets.filter(a => a.id !== b.dataset.delAsset);
      save(); renderAssets();
    }));
}
$("saveAssetBtn").addEventListener("click", () => {
  const num = id => Number($(id).value) || 0;
  state.assets.push({
    id: uid(),
    date: $("assetDate").value || dateKey(new Date()),
    cash: num("assetCash"), invest: num("assetInvest"), otherAssets: num("assetOther"),
    loan: num("liabLoan"), otherLiabs: num("liabOther"),
    note: $("assetNote").value.trim()
  });
  save();
  ["assetCash", "assetInvest", "assetOther", "liabLoan", "liabOther", "assetNote"]
    .forEach(id => { $(id).value = ""; });
  renderAssets();
});

/* ---------- Export / import ---------- */
function download(filename, content, mime) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("exportJsonBtn").addEventListener("click", () =>
  download("pocket-finance-backup-" + dateKey(new Date()) + ".json",
    JSON.stringify(state, null, 2), "application/json"));

$("importJsonInput").addEventListener("change", async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data || !Array.isArray(data.transactions)) throw new Error("格式不符");
    if (!confirm("匯入將覆蓋目前全部資料，確定？")) return;
    state = normalize(data);
    save(); renderAll();
    alert("匯入完成");
  } catch (err) {
    alert("匯入失敗：" + err.message);
  } finally {
    e.target.value = "";
  }
});

$("exportCsvBtn").addEventListener("click", () => {
  const rows = [["日期", "類型", "分類", "金額", "帳戶", "計入生活費", "備註"]];
  [...state.transactions].sort((a, b) => a.date.localeCompare(b.date)).forEach(t =>
    rows.push([t.date, TYPE_LABELS[t.type] || t.type, t.category, t.amount, t.account,
      t.living ? "是" : "否", t.note || ""]));
  /* Neutralize spreadsheet formula injection: a cell starting with
     = + - @ (or tab/CR) is prefixed with an apostrophe so Excel/Sheets
     treat it as text, not a formula. */
  const csvCell = v => {
    let s = String(v == null ? "" : v);
    if (/^[\t\r]/.test(s) || /^[=+\-@]/.test(s.trimStart())) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const csv = "﻿" + rows.map(r => r.map(csvCell).join(",")).join("\n");
  download("transactions-" + dateKey(new Date()) + ".csv", csv, "text/csv;charset=utf-8");
});

$("clearBtn").addEventListener("click", () => {
  if (!confirm("確定清除全部資料？此動作無法復原，建議先匯出備份。")) return;
  state = normalize({ transactions: [], plans: [], assets: [] });
  save(); renderAll();
});

/* ---------- PWA ---------- */
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("service-worker.js").catch(() => {});
}
let deferredInstall = null;
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  deferredInstall = e;
  $("installBtn").classList.remove("hidden");
});
$("installBtn").addEventListener("click", async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall = null;
  $("installBtn").classList.add("hidden");
});

/* ---------- Init ---------- */
function renderAll() { renderMonth(); renderPlans(); renderWeeks(); renderAssets(); renderChips(); }
$("monthPicker").value = monthKey(new Date());
$("weekMonthPicker").value = monthKey(new Date());
$("assetDate").value = dateKey(new Date());
$("account").value = "現金";
resetForm();
renderAll();
