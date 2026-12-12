const D = window.RADAR_DATA || { rows: [] };
const $ = (id) => document.getElementById(id);
const money = (v) => v >= 1e9 ? "$" + (v / 1e9).toFixed(2) + "B"
  : v >= 1e6 ? "$" + (v / 1e6).toFixed(1) + "M" : "$" + Math.round(v / 1e3) + "K";
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const rows = (D.rows || []).map((r) => Array.isArray(r) ? {
  slug: r[0], name: r[1], rank: r[2], implied_value_usd: r[3], category: r[4],
  chains: r[5], tvl_usd: r[6], change_7d: r[7], watchlist: !!r[8],
  model: { category_multiple: r[9], growth_adjustment: r[10],
           longevity_adjustment: r[11], age_years: r[12], category_peers: r[13] } } : r);
$("stats").innerHTML = [
  [rows.length, "protocols ranked"],
  [rows.filter((r) => r.watchlist).length, "watchlist covered"],
  [money(rows.reduce((a, r) => a + r.implied_value_usd, 0)), "combined implied value"],
  [rows[0] ? money(rows[0].implied_value_usd) : "—", "top implied value"],
].map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join("");

for (const c of [...new Set(rows.map((r) => r.category))].sort())
  $("cat").insertAdjacentHTML("beforeend", `<option>${esc(c)}</option>`);
for (const c of [...new Set(rows.flatMap((r) => r.chains || []))].sort())
  $("chain").insertAdjacentHTML("beforeend", `<option>${esc(c)}</option>`);

let selected = null;
function view() {
  const q = $("q").value.toLowerCase(), cat = $("cat").value, chain = $("chain").value;
  let out = rows.filter((r) =>
    (!q || r.name.toLowerCase().includes(q) || r.slug.includes(q)) &&
    (!cat || r.category === cat) &&
    (!chain || (r.chains || []).includes(chain)) &&
    (!$("watch").checked || r.watchlist));
  const key = { rank: (r) => r.rank, implied: (r) => -r.implied_value_usd, tvl: (r) => -r.tvl_usd,
    growth: (r) => -(r.change_7d ?? -999), age: (r) => -(r.model?.age_years ?? 0) }[$("sort").value];
  return out.sort((a, b) => key(a) - key(b) || a.rank - b.rank);
}
function render() {
  const out = view();
  $("rows").innerHTML = out.map((r) => `<tr data-slug="${esc(r.slug)}" class="${r.slug === selected ? "sel" : ""}">
    <td class="muted">${r.rank}</td>
    <td><strong>${esc(r.name)}</strong>${r.watchlist ? ' <span class="badge">WATCHLIST</span>' : ""}<br><span class="muted">${esc(r.slug)}</span></td>
    <td>${esc(r.category)}</td><td class="muted">${esc((r.chains || []).slice(0, 3).join(", "))}</td>
    <td class="num">${money(r.tvl_usd)}</td>
    <td class="num ${r.change_7d >= 0 ? "pos" : "neg"}">${r.change_7d == null ? "—" : (r.change_7d >= 0 ? "+" : "") + Number(r.change_7d).toFixed(1) + "%"}</td>
    <td class="num"><strong>${money(r.implied_value_usd)}</strong></td>
    <td class="muted">›</td></tr>`).join("") ||
    `<tr><td colspan="8" class="muted">No protocols match these filters.</td></tr>`;
  for (const tr of document.querySelectorAll("#rows tr[data-slug]"))
    tr.onclick = () => { selected = tr.dataset.slug; render(); detail(rows.find((r) => r.slug === selected)); };
}
function detail(r) {
  if (!r) return;
  const m = r.model || {};
  $("detail").innerHTML = `<h2>${esc(r.name)}</h2>
    <div class="muted">#${r.rank} · ${esc(r.category)} · ${esc((r.chains || []).join(", "))}</div>
    <p class="hint">Records no token in the snapshot${r.watchlist ? " and is on the $50M+ TVL watchlist" : ""}.</p>
    <div class="kv">
      <span>Implied value</span><b>${money(r.implied_value_usd)}</b>
      <span>TVL</span><b>${money(r.tvl_usd)}</b>
      <span>7d TVL change</span><b>${r.change_7d == null ? "—" : Number(r.change_7d).toFixed(1) + "%"}</span>
      <span>Category multiple (${m.category_peers ?? 0} token peers)</span><b>${m.category_multiple ?? "—"}×</b>
      <span>Growth adjustment</span><b>${m.growth_adjustment ?? "—"}×</b>
      <span>Longevity adjustment</span><b>${m.longevity_adjustment ?? "—"}×</b>
      <span>Time recording no token</span><b>${m.age_years ?? "—"} yrs</b>
    </div>
    <h3>Farm plan</h3><ol>${farmSteps(r).map((s) => `<li>${esc(s)}</li>`).join("")}</ol>`;
}
for (const id of ["q", "cat", "chain", "watch", "sort"]) $(id).addEventListener("input", render);
// Deep links: #slug=<slug> opens a detail view, #cat=<category>&watch=1 a
// filtered view, #q=<text> a search. Used for screenshots and sharing.
const hash = new URLSearchParams(location.hash.slice(1));
if (hash.get("cat")) $("cat").value = hash.get("cat");
if (hash.get("chain")) $("chain").value = hash.get("chain");
if (hash.get("q")) $("q").value = hash.get("q");
if (hash.get("watch")) $("watch").checked = true;
if (hash.get("sort")) $("sort").value = hash.get("sort");
const start = rows.find((r) => r.slug === hash.get("slug")) || rows[0];
render();
if (start) { selected = start.slug; render(); detail(start); }

// Farm steps are rebuilt here from row fields (board.json carries the full
// text) so the static dashboard source stays small.
function farmSteps(r) {
  if (r.farm_steps) return r.farm_steps;
  const chain = (r.chains && r.chains[0]) || "its main chain";
  const cat = (r.category || "").toLowerCase();
  const core = /dex|exchange|amm/.test(cat) ? [
    `Provide liquidity in a core ${r.name} pool on ${chain} (stable/stable or blue-chip pair); budget $500-$2,000, setup ~20 min, rebalance monthly.`,
    `Route regular swaps through ${r.name}: 5-10 swaps/month at $50-$500 each, gas roughly $0.10-$3 per swap.`,
    `Use limit orders / advanced order types if offered and test new pool types early; ~30 min/month.`]
  : /lending|borrow|cdp/.test(cat) ? [
    `Supply a blue-chip asset to ${r.name} on ${chain}; budget $500-$3,000, setup ~15 min, leave supplied for months.`,
    `Borrow a small amount (health factor above 1.5), repay after a few weeks; interest typically $1-$20 at this size.`,
    `Repeat quarterly and join governance/delegation if available; ~20 min per quarter.`]
  : /bridge|cross/.test(cat) ? [
    `Bridge $200-$1,000 across ${r.name} in both directions; fees usually 0.05%-0.3% plus gas, ~10 min per transfer.`,
    `Repeat monthly with varied routes and sizes; total fees roughly $5-$30/month.`,
    `Try new chains/routes in their first weeks; ~15 min per new route.`]
  : /deriv|perp|future|option/.test(cat) ? [
    `Open small positions on ${r.name} ($100-$500 margin, low leverage); fees typically 0.02%-0.06% per trade.`,
    `Build steady volume over 2-3 months; keep fees under ~$50/month and never risk size you cannot lose.`,
    `Provide liquidity to the market-maker vault if one exists ($300-$1,000) for at least a month.`]
  : /yield|vault|farm/.test(cat) ? [
    `Deposit $300-$1,500 into a mainstream ${r.name} vault on ${chain}; setup ~15 min, check weekly, compound monthly.`,
    `Stay through at least one full reward epoch; gas for deposit/withdraw roughly $1-$10 total.`,
    `Spread across 2-3 strategies and try new vaults early; ~20 min per position.`]
  : [
    `Use the core ${r.name} product on ${chain} with real size ($200-$1,000), not dust; setup ~20 min.`,
    `Return weekly for 6-8 weeks, vary amounts, use secondary features; ~15 min/week plus gas.`,
    `Join official community channels and complete quest/testnet tasks; ~30 min setup, then ~10 min/week.`];
  return [
    `Start from official links only: connect a dedicated farming wallet on ${chain} and fund it with gas plus your farming budget (never your main savings wallet).`,
    ...core,
    `Track dates, amounts, tx hashes and fees in a spreadsheet. If a points program or checker appears, verify eligibility early and keep records until any claim window closes.`,
    `Risk check monthly (~10 min): protocol still live, TVL not collapsed, no exploit or wind-down announced. Farming a protocol that records no token is a bet, not a promise — cap exposure per protocol.`];
}
