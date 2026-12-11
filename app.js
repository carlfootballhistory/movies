"use strict";
let OVERALL, YEARCOUNT = {}, S, F, P, DIARY, ACT = {}, DIR = {}, FILMSTATS = {}, FRAN_OF = {}, REM_OF = {};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const fmtDate = s => { if (!s) return ""; const p = s.split("-"); if (p.length < 3) return p[0]; return `${+p[2]} ${MON[p[1]-1]} ${p[0]}`; };
const stars = r => r == null ? '<span class="muted">–</span>' : `<span class="stars" title="${r}">${"★".repeat(Math.floor(r))}${r % 1 ? "½" : ""}</span>`;
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const r2 = v => v == null ? "–" : v.toFixed(2);
const filmLink = id => { const f = F[id]; return f ? `<a href="#/film/${id}">${esc(f.t)}</a> <span class="muted">(${esc(f.y)})</span>` : esc(id); };
const personLink = id => { const p = P[id]; if (!p) return esc(id); return `<a href="#/person/${id}"${p.x ? ' class="dead"' : ""}>${esc(p.n)}${p.x ? " †" : ""}</a>`; };
const fran = encodeURIComponent;

function index() {
  F = S.films; P = S.people; DIARY = S.diary;
  for (const [id, f] of Object.entries(F)) {
    const vs = f.v.map(i => DIARY[i]);
    const rated = vs.map(v => v.r).filter(r => r != null);
    FILMSTATS[id] = { views: vs.length, avg: avg(rated), first: vs[0]?.d, last: vs[vs.length - 1]?.d };
    f.cast.forEach(([pid]) => (ACT[pid] ||= []).push(id));
    f.dir.forEach(pid => (DIR[pid] ||= []).push(id));
  }
  const allR = DIARY.map(d => d.r).filter(r => r != null); OVERALL = avg(allR);
  DIARY.forEach(d => { const y = d.d.slice(0, 4); YEARCOUNT[y] = (YEARCOUNT[y] || 0) + 1; });
  for (const [name, ids] of Object.entries(S.franchises)) ids.forEach(id => (FRAN_OF[id] ||= []).push(name));
  S.remakes.forEach(r => { (REM_OF[r.a] ||= []).push(r); (REM_OF[r.b] ||= []).push(r); });
}
const PS = new WeakMap();
function personStats(ids) {
  if (PS.has(ids)) return PS.get(ids);
  const res = calcStats(ids); PS.set(ids, res); return res;
}
function calcStats(ids) {
  const views = ids.flatMap(id => F[id].v.map(i => DIARY[i]));
  return { films: ids.length, views: views.length, avg: avg(views.map(v => v.r).filter(r => r != null)) };
}

// Sortable table helper
function table(cols, rows, opts = {}) {
  const id = "t" + Math.random().toString(36).slice(2);
  const limit = opts.limit || 200;
  setTimeout(() => {
    const el = document.getElementById(id); if (!el) return;
    let sortCol = opts.sort ?? null, dir = opts.desc ? -1 : 1, shown = limit;
    const draw = () => {
      let rs = rows.slice();
      if (sortCol != null) rs.sort((a, b) => { const x = cols[sortCol].v(a), y = cols[sortCol].v(b);
        return (x == null) - (y == null) || (x < y ? -1 : x > y ? 1 : 0) * dir; });
      el.querySelector("tbody").innerHTML = rs.slice(0, shown).map(r => "<tr>" + cols.map(c => `<td class="${c.n ? "n" : ""}">${c.h(r)}</td>`).join("") + "</tr>").join("");
      el.querySelector(".more").style.display = rs.length > shown ? "" : "none";
      el.querySelector(".more").textContent = `Show more (${rs.length - shown} left)`;
    };
    el.querySelectorAll("th").forEach((th, i) => th.onclick = () => { if (sortCol === i) dir = -dir; else { sortCol = i; dir = cols[i].n ? -1 : 1; } draw(); });
    el.querySelector(".more").onclick = () => { shown += 500; draw(); };
    draw();
  });
  return `<div id="${id}"><table class="${opts.cls || ""}"><thead><tr>${cols.map(c => `<th class="${c.n ? "n" : ""}">${c.t}</th>`).join("")}</tr></thead><tbody></tbody></table><button class="more"></button></div>`;
}
const filmCols = [
  { t: "Film", v: r => F[r].t.toLowerCase(), h: r => filmLink(r) },
  { t: "Year", n: 1, v: r => F[r].y, h: r => esc(F[r].y) },
  { t: "Director", v: r => F[r].dir.map(p => P[p]?.n).join(", "), h: r => F[r].dir.map(personLink).join(", ") },
  { t: "Views", n: 1, v: r => FILMSTATS[r].views, h: r => FILMSTATS[r].views },
  { t: "Rating", n: 1, v: r => FILMSTATS[r].avg, h: r => stars(FILMSTATS[r].avg != null ? Math.round(FILMSTATS[r].avg * 2) / 2 : null) },
  { t: "Last watched", n: 1, v: r => FILMSTATS[r].last, h: r => fmtDate(FILMSTATS[r].last) },
];
const peopleCols = (map, label) => [
  { t: "Name", v: r => P[r].n.toLowerCase(), h: r => personLink(r) },
  { t: label, n: 1, v: r => map[r].length, h: r => map[r].length },
  { t: "Diary views", n: 1, v: r => personStats(map[r]).views, h: r => personStats(map[r]).views },
  { t: "Avg rating", n: 1, v: r => personStats(map[r]).avg, h: r => r2(personStats(map[r]).avg) },
];

// Pages
const pages = {
  home() {
    const rated = DIARY.map(d => d.r).filter(r => r != null);
    const years = {}; DIARY.forEach(d => { const y = d.d.slice(0, 4); years[y] = (years[y] || 0) + 1; });
    const ys = Object.keys(years).sort(), mx = Math.max(...Object.values(years));
    const dist = {}; rated.forEach(r => dist[r] = (dist[r] || 0) + 1);
    const rs = [0.5,1,1.5,2,2.5,3,3.5,4,4.5,5], dm = Math.max(...rs.map(r => dist[r] || 0));
    const topA = Object.keys(ACT).sort((a, b) => ACT[b].length - ACT[a].length).slice(0, 15);
    const topD = Object.keys(DIR).sort((a, b) => DIR[b].length - DIR[a].length).slice(0, 15);
    const recentDead = Object.keys(P).filter(p => P[p].x?.died).sort((a, b) => P[b].x.died.localeCompare(P[a].x.died)).slice(0, 8);
    return `<h1>Film diary</h1><p class="muted">${DIARY.length.toLocaleString()} diary entries from ${fmtDate(DIARY[0].d)} to ${fmtDate(DIARY[DIARY.length-1].d)}</p>
    <div class="tiles">
      <div class="tile"><b>${DIARY.length.toLocaleString()}</b><span>Diary entries</span></div>
      <div class="tile"><b>${Object.keys(F).length.toLocaleString()}</b><span>Different films</span></div>
      <div class="tile"><b>${r2(avg(rated))}</b><span>Average rating</span></div>
      <div class="tile"><b>${DIARY.filter(d => d.rw).length.toLocaleString()}</b><span>Rewatches</span></div>
      <div class="tile"><b>${Object.keys(ACT).length.toLocaleString()}</b><span>Actors</span></div>
      <div class="tile"><b>${Object.keys(DIR).length.toLocaleString()}</b><span>Directors</span></div>
    </div>
    <div class="cols"><div><h2>Films per year watched</h2>
      <div class="bars">${ys.map(y => `<div style="height:${years[y]/mx*100}%"><span>${years[y]}</span></div>`).join("")}</div>
      <div class="barlabels">${ys.map(y => `<span><a href="#/diary/${y}">${y}</a></span>`).join("")}</div></div>
    <div><h2>Ratings given</h2>
      <div class="bars">${rs.map(r => `<div style="height:${(dist[r]||0)/dm*100}%"><span>${dist[r]||0}</span></div>`).join("")}</div>
      <div class="barlabels">${rs.map(r => `<span>${r}</span>`).join("")}</div></div></div>
    <h2>Recently watched</h2>
    <table><tbody>${DIARY.slice(-12).reverse().map(d => `<tr><td>${fmtDate(d.d)}</td><td>${filmLink(d.m)}${d.rw ? '<span class="pill">rewatch</span>' : ""}</td><td>${stars(d.r)}</td></tr>`).join("")}</tbody></table>
    <div class="cols"><div><h2>Most-watched actors</h2><table><tbody>${topA.map(p => `<tr><td>${personLink(p)}</td><td class="n">${ACT[p].length} films</td></tr>`).join("")}</tbody></table><p><a href="#/actors">All actors →</a></p></div>
    <div><h2>Most-watched directors</h2><table><tbody>${topD.map(p => `<tr><td>${personLink(p)}</td><td class="n">${DIR[p].length} films</td></tr>`).join("")}</tbody></table><p><a href="#/directors">All directors →</a></p></div></div>
    <h2>Recently passed away</h2><table><tbody>${recentDead.map(p => `<tr><td>${personLink(p)}</td><td>${fmtDate(P[p].x.died)}</td><td class="n">${P[p].x.age ?? ""}</td><td class="n">${(ACT[p]?.length || 0) + (DIR[p]?.length || 0)} films seen</td></tr>`).join("")}</tbody></table><p><a href="#/deceased">In memoriam →</a></p>`;
  },
  diary(year) {
    const ys = [...new Set(DIARY.map(d => d.d.slice(0, 4)))].sort().reverse();
    year ||= ys[0];
    const rows = DIARY.map((d, i) => i).filter(i => DIARY[i].d.startsWith(year)).reverse();
    const rated = rows.map(i => DIARY[i].r).filter(r => r != null);
    return `<h1>Diary ${esc(year)}</h1><div class="filters">${ys.map(y => y === year ? `<b>${y}</b>` : `<a href="#/diary/${y}">${y}</a>`).join(" · ")}</div>
      <p class="muted">${rows.length} entries · average rating ${r2(avg(rated))} · ${rows.filter(i => DIARY[i].rw).length} rewatches</p>
      ${table([
        { t: "Date", v: i => DIARY[i].d, h: i => fmtDate(DIARY[i].d) },
        { t: "Film", v: i => F[DIARY[i].m]?.t.toLowerCase(), h: i => filmLink(DIARY[i].m) + (DIARY[i].rw ? '<span class="pill">rewatch</span>' : "") },
        { t: "Director", v: i => F[DIARY[i].m]?.dir.map(p => P[p]?.n).join(), h: i => (F[DIARY[i].m]?.dir || []).map(personLink).join(", ") },
        { t: "Rating", n: 1, v: i => DIARY[i].r, h: i => stars(DIARY[i].r) },
      ], rows, { limit: 1000, cls: "diary" })}`;
  },
  films() {
    return `<h1>Films</h1><p class="muted">${Object.keys(F).length.toLocaleString()} films. Click a column to sort.</p>
      <div class="filters"><input id="ff" placeholder="Filter by title…"> <select id="fy"><option value="">Any decade</option>${[...new Set(Object.values(F).map(f => Math.floor(f.y / 10) * 10))].sort().map(d => `<option>${d}</option>`).join("")}</select></div><div id="fl"></div>`;
  },
  actors() { return peoplePage("Actors", ACT, "Films"); },
  directors() { return peoplePage("Directors", DIR, "Films"); },
  film(id) {
    const f = F[id]; if (!f) return notFound();
    const st = FILMSTATS[id];
    const views = f.v.map(i => DIARY[i]);
    return `<h1>${esc(f.t)} <span class="muted">(${esc(f.y)})</span></h1>
      <p>Directed by ${f.dir.map(personLink).join(", ") || '<span class="muted">not credited</span>'}${f.lb ? ` · <a href="${esc(f.lb)}" target="_blank" rel="noopener">Letterboxd ↗</a>` : ""}</p>
      <div class="tiles"><div class="tile"><b>${st.views}</b><span>Times watched</span></div><div class="tile"><b>${r2(st.avg)}</b><span>Average rating</span></div><div class="tile"><b>${fmtDate(st.first)}</b><span>First watched</span></div></div>
      ${FRAN_OF[id] ? `<p>Part of ${FRAN_OF[id].map(n => `<a href="#/franchise/${fran(n)}">${esc(n)}</a>`).join(", ")}</p>` : ""}
      ${REM_OF[id] ? REM_OF[id].map(r => `<p>${esc(r.rel)}: ${filmLink(r.a)} → ${filmLink(r.b)}</p>`).join("") : ""}
      <div class="cols"><div><h2>Cast</h2>${f.cast.length ? `<table><tbody>${f.cast.map(([p, role]) => `<tr><td>${personLink(p)}</td><td class="muted">${esc(role)}</td></tr>`).join("")}</tbody></table>` : '<p class="muted">No cast recorded yet.</p>'}</div>
      <div><h2>Viewings</h2><table><tbody>${views.map(v => `<tr><td>${fmtDate(v.d)}</td><td>${stars(v.r)}</td><td>${v.rw ? '<span class="pill">rewatch</span>' : ""}</td></tr>`).join("")}</tbody></table></div></div>`;
  },
  person(id) {
    const p = P[id]; if (!p) return notFound();
    const a = ACT[id] || [], d = DIR[id] || [], all = [...new Set([...a, ...d])], st = personStats(all), x = p.x;
    const views = all.flatMap(f => F[f].v.map(i => DIARY[i])).sort((u, v) => u.d.localeCompare(v.d));
    const overall = OVERALL;
    const diff = st.avg != null ? st.avg - overall : null;
    const rw = views.filter(v => v.rw).length;
    const rated = all.filter(f => FILMSTATS[f].avg != null).sort((u, v) => FILMSTATS[v].avg - FILMSTATS[u].avg || F[u].y - F[v].y);
    const best = rated.slice(0, 3), worst = rated.length > 3 ? rated.slice(-3).reverse() : [];
    const rank = (map) => { if (!map[id]) return null; const n = map[id].length; return 1 + Object.values(map).filter(l => l.length > n).length; };
    const ra = rank(ACT), rd = rank(DIR);
    const yrs = Object.keys(YEARCOUNT).sort(), byYear = yrs.map(y => views.filter(v => v.d.startsWith(y)).length);
    const rs = [0.5,1,1.5,2,2.5,3,3.5,4,4.5,5], byRating = rs.map(r => views.filter(v => v.r === r).length);
    const relYears = all.map(f => F[f].y).filter(Boolean);
    // collaborators
    const count = (ids) => { const c = {}; ids.forEach(i => { if (i !== id) c[i] = (c[i] || 0) + 1; }); return Object.entries(c).filter(e => e[1] > 1).sort((u, v) => v[1] - u[1] || P[u[0]].n.localeCompare(P[v[0]].n)).slice(0, 10); };
    const dirsOf = count(a.flatMap(f => F[f].dir));
    const costars = count(a.flatMap(f => F[f].cast.map(c => c[0])));
    const actorsFor = count(d.flatMap(f => F[f].cast.map(c => c[0])));
    const collab = (title, list, what) => list.length ? `<div><h2>${title}</h2><table><tbody>${list.map(([q, n]) => `<tr><td>${personLink(q)}</td><td class="n">${n} ${what}</td></tr>`).join("")}</tbody></table></div>` : "";
    const filmRow = f => `<tr><td>${filmLink(f)}</td><td class="n">${stars(Math.round(FILMSTATS[f].avg * 2) / 2)}</td></tr>`;
    return `<h1${x ? ' class="dead"' : ""}>${esc(p.n)}${x ? " †" : ""}</h1>
      <p class="muted">${[a.length && "Actor", d.length && "Director"].filter(Boolean).join(" · ")}</p>
      ${x ? `<div class="memo">${x.born ? `Born ${fmtDate(x.born)}<br>` : ""}Died ${fmtDate(x.died)}${x.age != null ? `, aged ${x.age}` : ""}${x.cause ? `<br>Cause of death: ${esc(x.cause)}` : ""}${x.src ? `<br><small class="muted">Source: ${esc(x.src)}</small>` : ""}</div>` : ""}
      <div class="tiles">
        <div class="tile"><b>${st.films}</b><span>Films seen</span></div>
        <div class="tile"><b>${st.views}</b><span>Diary entries</span></div>
        <div class="tile"><b>${rw}</b><span>Rewatches</span></div>
        <div class="tile"><b>${r2(st.avg)}</b><span>Average rating${diff != null ? ` <span class="${diff >= 0 ? "up" : "down"}">${diff >= 0 ? "+" : "−"}${Math.abs(diff).toFixed(2)}</span> vs your ${overall.toFixed(2)}` : ""}</span></div>
        ${ra ? `<div class="tile"><b>#${ra}</b><span>Most-watched actors</span></div>` : ""}
        ${rd ? `<div class="tile"><b>#${rd}</b><span>Most-watched directors</span></div>` : ""}
        <div class="tile"><b>${fmtDate(views[0]?.d)}</b><span>First watched${views[0] ? `: ${esc(F[views[0].m].t)}` : ""}</span></div>
        <div class="tile"><b>${fmtDate(views[views.length - 1]?.d)}</b><span>Latest watched${views.length ? `: ${esc(F[views[views.length - 1].m].t)}` : ""}</span></div>
        ${relYears.length ? `<div class="tile"><b>${Math.min(...relYears)}–${Math.max(...relYears)}</b><span>Release years of films seen</span></div>` : ""}
      </div>
      ${rated.length ? `<div class="cols"><div><h2>Highest rated</h2><table><tbody>${best.map(filmRow).join("")}</tbody></table></div>${worst.length ? `<div><h2>Lowest rated</h2><table><tbody>${worst.map(filmRow).join("")}</tbody></table></div>` : ""}</div>` : ""}
      <div class="cols"><div><h2>Viewings by year</h2>${bars(yrs, byYear, y => `<a href="#/diary/${y}">${y}</a>`)}</div>
      <div><h2>Your ratings</h2>${bars(rs, byRating)}</div></div>
      <div class="cols">${collab("Directors worked with most", dirsOf, "films")}${collab("Most frequent co-stars", costars, "films")}${collab("Actors cast most often", actorsFor, "films")}</div>
      ${d.length ? `<h2>As director (${d.length})</h2>${table(filmCols, d, { sort: 1 })}` : ""}
      ${a.length ? `<h2>As actor (${a.length})</h2>${table([filmCols[0], filmCols[1], { t: "Role", v: r => role(r, id), h: r => `<span class="muted">${esc(role(r, id))}</span>` }, filmCols[3], filmCols[4]], a, { sort: 1 })}` : ""}`;
  },
  deceased(tab) {
    tab ||= "actors";
    const tabs = [["actors", "Actors"], ["directors", "Directors"], ["100", "Aged 100+"], ["young", "Aged 30 and under"]];
    const nav = `<div class="filters">${tabs.map(([k, l]) => k === tab ? `<b>${l}</b>` : `<a href="#/deceased/${k}">${l}</a>`).join(" · ")}</div>`;
    const seen = r => new Set([...(ACT[r] || []), ...(DIR[r] || [])]).size;
    if (tab === "100" || tab === "young") {
      const ids = Object.keys(P).filter(p => P[p].x?.age != null && (tab === "100" ? P[p].x.age >= 100 : P[p].x.age <= 30) && (ACT[p] || DIR[p]));
      return `<h1>In memoriam</h1>${nav}<p class="muted">${ids.length} people from films in the diary who died ${tab === "100" ? "aged 100 or over" : "aged 30 or under"}.</p>
      ${table([
        { t: "Name", v: r => P[r].n.toLowerCase(), h: personLink },
        { t: "Age", n: 1, v: r => P[r].x.age, h: r => P[r].x.age },
        { t: "Born", n: 1, v: r => P[r].x.born, h: r => fmtDate(P[r].x.born) },
        { t: "Died", n: 1, v: r => P[r].x.died, h: r => fmtDate(P[r].x.died) },
        { t: "Cause of death", v: r => P[r].x.cause || "", h: r => esc(P[r].x.cause || "Not recorded") },
        { t: "Films seen", n: 1, v: seen, h: seen },
      ], ids, { sort: 1, desc: tab === "100" ? 1 : 0 })}`;
    }
    const map = tab === "directors" ? DIR : ACT;
    const ids = Object.keys(map).filter(p => P[p].x);
    return `<h1>In memoriam</h1>${nav}
      <p class="muted">${ids.length.toLocaleString()} ${tab} from films in the diary who have died.</p>
      ${table([
        { t: "Name", v: r => P[r].n.toLowerCase(), h: personLink },
        { t: "Born", n: 1, v: r => P[r].x.born, h: r => fmtDate(P[r].x.born) },
        { t: "Died", n: 1, v: r => P[r].x.died, h: r => fmtDate(P[r].x.died) },
        { t: "Age", n: 1, v: r => P[r].x.age, h: r => P[r].x.age ?? "" },
        { t: "Films seen", n: 1, v: r => map[r].length, h: r => map[r].length },
      ], ids, { sort: 2, desc: 1 })}`;
  },
  franchises() {
    const names = Object.keys(S.franchises);
    return `<h1>Franchises</h1><p class="muted">${names.length} series with at least two instalments watched.</p>
    ${table([
      { t: "Franchise", v: n => n.toLowerCase(), h: n => `<a href="#/franchise/${fran(n)}">${esc(n)}</a>` },
      { t: "Films", n: 1, v: n => S.franchises[n].length, h: n => S.franchises[n].length },
      { t: "Avg rating", n: 1, v: n => personStats(S.franchises[n]).avg, h: n => r2(personStats(S.franchises[n]).avg) },
    ], names, { sort: 1, desc: 1 })}`;
  },
  franchise(name) {
    name = decodeURIComponent(name || ""); const ids = S.franchises[name]; if (!ids) return notFound();
    return `<h1>${esc(name)}</h1><p><a href="#/franchises">← All franchises</a></p>${table(filmCols, ids)}`;
  },
  remakes() {
    return `<h1>Remakes, reboots & new adaptations</h1><p class="muted">${S.remakes.length} pairs where both versions were watched.</p>
    ${table([
      { t: "Earlier", v: r => F[r.a].t.toLowerCase(), h: r => filmLink(r.a) + " " + stars(FILMSTATS[r.a].avg) },
      { t: "Newer", v: r => F[r.b].t.toLowerCase(), h: r => filmLink(r.b) + " " + stars(FILMSTATS[r.b].avg) },
      { t: "Type", v: r => r.rel, h: r => esc(r.rel) },
      { t: "Preferred", v: r => r.pref, h: r => esc(r.pref) },
    ], S.remakes, { sort: 0 })}`;
  },
};
function bars(labels, vals, lab = l => l) {
  const mx = Math.max(1, ...vals);
  return `<div class="bars small">${vals.map(v => `<div style="height:${v / mx * 100}%"><span>${v || ""}</span></div>`).join("")}</div><div class="barlabels">${labels.map(l => `<span>${lab(l)}</span>`).join("")}</div>`;
}
function role(fid, pid) { return (F[fid].cast.find(c => c[0] === pid) || [])[1] || ""; }
function notFound() { return `<h1>Not found</h1><p><a href="#/">Back home</a></p>`; }
function peoplePage(title, map, label) {
  return `<h1>${title}</h1><p class="muted">${Object.keys(map).length.toLocaleString()} ${title.toLowerCase()}. Click a column to sort.</p>
    <div class="filters"><input id="pf" placeholder="Filter by name…"></div><div id="pl" data-kind="${title}"></div>`;
}
function afterRender(route) {
  if (route === "films") {
    const draw = () => { const q = $("#ff").value.toLowerCase(), dec = $("#fy").value;
      const ids = Object.keys(F).filter(id => F[id].t.toLowerCase().includes(q) && (!dec || Math.floor(F[id].y / 10) * 10 == dec));
      $("#fl").innerHTML = table(filmCols, ids, { sort: 5, desc: 1 }); };
    $("#ff").oninput = draw; $("#fy").onchange = draw; draw();
  }
  if (route === "actors" || route === "directors") {
    const map = route === "actors" ? ACT : DIR;
    const draw = () => { const q = $("#pf").value.toLowerCase();
      const ids = Object.keys(map).filter(id => P[id].n.toLowerCase().includes(q));
      $("#pl").innerHTML = table(peopleCols(map, "Films"), ids, { sort: 1, desc: 1 }); };
    $("#pf").oninput = draw; draw();
  }
}
function route() {
  const [name, arg] = location.hash.replace(/^#\/?/, "").split("/");
  const r = name || "home";
  const page = pages[r] || notFound;
  $("#app").innerHTML = page(arg);
  document.querySelectorAll("nav a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#/" + r));
  const h = $("#app h1"); document.title = (r === "home" ? "" : (h ? h.textContent + " · " : "")) + "Carl's Film Stats";
  afterRender(r);
  window.scrollTo(0, 0);
}

// Global search
function setupSearch() {
  const items = [...Object.entries(F).map(([id, f]) => ({ k: f.t.toLowerCase(), h: `#/film/${id}`, l: `${esc(f.t)} <small>(${esc(f.y)})</small>`, w: FILMSTATS[id].views + 1000 })),
    ...Object.entries(P).map(([id, p]) => ({ k: p.n.toLowerCase(), h: `#/person/${id}`, l: `${esc(p.n)}${p.x ? " †" : ""} <small>${[ACT[id] && ACT[id].length + " as actor", DIR[id] && DIR[id].length + " directed"].filter(Boolean).join(", ")}</small>`, w: (ACT[id]?.length || 0) + (DIR[id]?.length || 0) }))];
  const q = $("#q"), box = $("#results");
  q.oninput = () => {
    const s = q.value.trim().toLowerCase(); if (s.length < 2) { box.style.display = "none"; return; }
    const hits = items.filter(i => i.k.includes(s)).sort((a, b) => (b.k.startsWith(s) - a.k.startsWith(s)) || b.w - a.w).slice(0, 25);
    box.innerHTML = hits.map((h, i) => `<a href="${h.h}"${i ? "" : ' class="sel"'}>${h.l}</a>`).join("") || '<a class="muted">No matches</a>';
    box.style.display = "block";
  };
  q.onkeydown = e => { if (e.key === "Enter") { const a = box.querySelector("a.sel"); if (a && a.getAttribute("href")) location.hash = a.getAttribute("href"); } if (e.key === "Escape") box.style.display = "none"; };
  box.onclick = () => { box.style.display = "none"; q.value = ""; };
  document.addEventListener("click", e => { if (!e.target.closest(".search")) box.style.display = "none"; });
}

fetch("data/site.json").then(r => r.json()).then(data => {
  S = data; index(); setupSearch();
  $("#foot").innerHTML = `Built from Carl's film workbook on ${fmtDate(S.built)}. Cast and life-status coverage is partial.`;
  window.onhashchange = route; route();
}).catch(e => { $("#app").innerHTML = `<p>Could not load data: ${esc(e)}</p>`; });
