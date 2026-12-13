/* APES MMA exercise library: UI logic. Data is loaded from data/p1.js to data/p4.js. */
(function () {
  "use strict";

  var CATS = [
    ["mma", "MMA"], ["box", "Boxing"], ["wre", "Wrestling"], ["bjj", "Brazilian Jiu-Jitsu"],
    ["jud", "Judo"], ["sam", "Sambo"], ["mt", "Muay Thai"], ["kb", "Kickboxing"],
    ["str", "Strength Training"], ["cal", "Calisthenics"], ["pwr", "Powerlifting"],
    ["ol", "Olympic Weightlifting"], ["fun", "Functional Fitness"], ["plyo", "Plyometrics"],
    ["spd", "Speed & Agility"], ["car", "Cardiovascular Conditioning"], ["core", "Core Training"],
    ["mob", "Mobility & Flexibility"], ["inj", "Injury Prevention & Prehabilitation"], ["neck", "Neck & Grip"]
  ];
  var CAT_NAME = {};
  CATS.forEach(function (c) { CAT_NAME[c[0]] = c[1]; });
  var DIFF = { 1: "Beginner", 2: "Intermediate", 3: "Advanced" };

  var KEYS = ["id", "name", "cat", "sub", "diff", "env", "equip", "type", "quality", "muscle",
    "objective", "primary", "secondary", "desc", "steps", "breathing", "mistakes", "cues",
    "beginner", "advanced", "sets", "rest", "safety", "combat"];

  var EX = (window.EXDATA || []).map(function (row) {
    var o = {};
    KEYS.forEach(function (k, i) { o[k] = row[i]; });
    o.diff = Number(o.diff);
    return o;
  });
  var BY_ID = {};
  EX.forEach(function (e) { BY_ID[e.id] = e; });

  function uniq(field) {
    var seen = {};
    EX.forEach(function (e) { if (e[field] && e[field] !== "—") seen[e[field]] = true; });
    return Object.keys(seen).sort();
  }
  var FILTERS = [
    ["muscle", "Muscle group", "muscle"], ["equip", "Equipment", "equip"], ["env", "Environment", "env"],
    ["diff", "Difficulty", "diff"], ["type", "Type", "type"], ["objective", "Objective", "objective"],
    ["quality", "Quality", "quality"]
  ];

  function store(key, val) {
    try {
      if (val === undefined) return JSON.parse(localStorage.getItem(key) || "[]");
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { return val === undefined ? [] : undefined; }
  }
  function favs() { return store("apes-fav"); }
  function recent() { return store("apes-recent"); }
  function pushRecent(id) {
    var r = recent().filter(function (x) { return x !== id; });
    r.unshift(id);
    store("apes-recent", r.slice(0, 12));
  }
  function toggleFav(id) {
    var f = favs(), i = f.indexOf(id);
    if (i >= 0) f.splice(i, 1); else f.push(id);
    store("apes-fav", f);
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function list(str, sep) {
    if (!str || str === "—") return "";
    return str.split(sep || "|").map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function ol(items) {
    return "<ol>" + items.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>";
  }
  function ul(items) {
    return "<ul>" + items.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>";
  }

  // Placeholder illustration: a clearly labelled stick-figure frame, not a real drawing.
  function placeholder(e) {
    return '<div class="ph" role="img" aria-label="Illustration placeholder for ' + esc(e.name) + '">' +
      '<svg viewBox="0 0 200 140" aria-hidden="true"><circle cx="100" cy="30" r="12"/>' +
      '<line x1="100" y1="42" x2="100" y2="90"/><line x1="100" y1="58" x2="70" y2="78"/>' +
      '<line x1="100" y1="58" x2="130" y2="74"/><line x1="100" y1="90" x2="82" y2="126"/>' +
      '<line x1="100" y1="90" x2="120" y2="126"/></svg>' +
      '<span>Illustration placeholder. Not yet drawn.</span></div>';
  }

  function card(e) {
    return '<a class="card" href="#/ex/' + esc(e.id) + '">' +
      '<span class="tag">' + esc(CAT_NAME[e.cat]) + '</span>' +
      '<strong>' + esc(e.name) + '</strong>' +
      '<small>' + esc(e.sub) + ' · ' + DIFF[e.diff] + '</small></a>';
  }

  function header(active) {
    return '<header class="top"><a class="brand" href="#/">APES MMA <span>Exercise Library</span></a>' +
      '<nav><a href="#/" class="' + (active === "home" ? "on" : "") + '">Home</a>' +
      '<a href="#/fav" class="' + (active === "fav" ? "on" : "") + '">Favourites</a>' +
      '<a href="#/recent" class="' + (active === "recent" ? "on" : "") + '">Recently viewed</a>' +
      '<a href="../index.html">Back to gym site</a>' +
      '<button id="theme" type="button">Light / dark</button></nav></header>';
  }
  var NOTICE = '<p class="notice"><strong>Educational reference.</strong> Entries have not been reviewed by a qualified professional. ' +
    'Learn new techniques with a qualified coach. Chokes, joint locks, throws and leg locks are dangerous without supervision. ' +
    'Stop if you feel pain, and check with a doctor before starting any new programme.</p>';

  function searchBar(q) {
    return '<form class="search" id="sf"><input id="sq" type="search" placeholder="Search by name, muscle, equipment or sub-category" value="' + esc(q || "") + '"></form>';
  }

  function filterBar(active) {
    var html = '<div class="filters">';
    html += '<select data-f="cat" aria-label="Sport"><option value="">All sports</option>' +
      CATS.map(function (c) { return '<option value="' + c[0] + '"' + (active.cat === c[0] ? " selected" : "") + ">" + esc(c[1]) + "</option>"; }).join("") + "</select>";
    FILTERS.forEach(function (f) {
      var vals = f[0] === "diff" ? [1, 2, 3] : uniq(f[2]);
      html += '<select data-f="' + f[0] + '" aria-label="' + f[1] + '"><option value="">' + f[1] + "</option>" +
        vals.map(function (v) {
          var label = f[0] === "diff" ? DIFF[v] : v;
          return '<option value="' + esc(v) + '"' + (String(active[f[0]] || "") === String(v) ? " selected" : "") + ">" + esc(label) + "</option>";
        }).join("") + "</select>";
    });
    html += '<select data-f="sort" aria-label="Sort"><option value="az">A to Z</option><option value="za"' +
      (active.sort === "za" ? " selected" : "") + '>Z to A</option><option value="dfa"' +
      (active.sort === "dfa" ? " selected" : "") + '>Difficulty, easy first</option><option value="dfd"' +
      (active.sort === "dfd" ? " selected" : "") + ">Difficulty, hard first</option></select>";
    html += "</div>";
    return html;
  }

  function applyFilters(list0, st) {
    var q = (st.q || "").toLowerCase();
    var out = list0.filter(function (e) {
      if (st.cat && e.cat !== st.cat) return false;
      if (st.muscle && e.muscle !== st.muscle) return false;
      if (st.equip && e.equip !== st.equip) return false;
      if (st.env && e.env !== st.env) return false;
      if (st.diff && String(e.diff) !== String(st.diff)) return false;
      if (st.type && e.type !== st.type) return false;
      if (st.objective && e.objective !== st.objective) return false;
      if (st.quality && e.quality !== st.quality) return false;
      if (q) {
        var hay = [e.name, e.sub, e.muscle, e.equip, e.primary, e.secondary, CAT_NAME[e.cat]].join(" ").toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    var s = st.sort || "az";
    out.sort(function (a, b) {
      if (s === "za") return b.name.localeCompare(a.name);
      if (s === "dfa") return a.diff - b.diff || a.name.localeCompare(b.name);
      if (s === "dfd") return b.diff - a.diff || a.name.localeCompare(b.name);
      return a.name.localeCompare(b.name);
    });
    return out;
  }

  function readState() {
    var st = {};
    document.querySelectorAll("select[data-f]").forEach(function (s) { st[s.getAttribute("data-f")] = s.value; });
    var q = document.getElementById("sq");
    st.q = q ? q.value.trim() : "";
    return st;
  }

  function parseQuery(qs) {
    var o = {};
    (qs || "").split("&").forEach(function (p) {
      if (!p) return;
      var kv = p.split("=");
      o[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || "").replace(/\+/g, " "));
    });
    return o;
  }

  function resultsView(title, items, st, active, subtitle) {
    var filtered = applyFilters(items, st);
    var shown = filtered.slice(0, 60);
    return header(active) +
      '<main class="wrap"><h1>' + esc(title) + '</h1>' + (subtitle ? '<p class="sub">' + esc(subtitle) + "</p>" : "") +
      NOTICE + searchBar(st.q) + filterBar(st) +
      '<p class="count">' + filtered.length + " exercise" + (filtered.length === 1 ? "" : "s") + "</p>" +
      (shown.length ? '<div class="grid">' + shown.map(card).join("") + "</div>" : '<p class="empty">No exercises match. Try clearing a filter.</p>') +
      (filtered.length > shown.length ? '<p class="count">Showing the first ' + shown.length + ". Use the filters to narrow the list.</p>" : "") +
      "</main>";
  }

  function home() {
    var counts = {};
    EX.forEach(function (e) { counts[e.cat] = (counts[e.cat] || 0) + 1; });
    return header("home") + '<main class="wrap"><h1>Combat Sports &amp; Human Performance Library</h1>' +
      '<p class="sub">' + EX.length + " exercises across " + CATS.length + " categories.</p>" + NOTICE +
      searchBar("") + '<div class="cats">' +
      CATS.map(function (c) {
        return '<a class="catcard" href="#/cat/' + c[0] + '"><strong>' + esc(c[1]) + "</strong><span>" + (counts[c[0]] || 0) + " exercises</span></a>";
      }).join("") + "</div></main>";
  }

  function detail(id) {
    var e = BY_ID[id];
    if (!e) return header("") + '<main class="wrap"><p class="empty">That exercise was not found.</p><a href="#/">Back to library</a></main>';
    pushRecent(id);
    var isFav = favs().indexOf(id) >= 0;
    var related = EX.filter(function (x) { return x.id !== id && x.cat === e.cat && x.muscle === e.muscle; }).slice(0, 6);
    var combat = list(e.combat, "·");
    var fields = [
      ["Category", CAT_NAME[e.cat]], ["Sub-category", e.sub], ["Difficulty", DIFF[e.diff]],
      ["Environment", e.env], ["Equipment", e.equip], ["Type", e.type], ["Quality", e.quality],
      ["Muscle group", e.muscle], ["Training objective", e.objective], ["Primary muscles", e.primary],
      ["Secondary muscles", e.secondary], ["Sets and reps", e.sets], ["Rest", e.rest]
    ];
    return header("") + '<main class="wrap detail">' +
      '<p><a href="#/cat/' + e.cat + '">← ' + esc(CAT_NAME[e.cat]) + "</a></p>" +
      "<h1>" + esc(e.name) + "</h1>" +
      '<div class="actions"><button type="button" id="favbtn" data-id="' + esc(id) + '">' + (isFav ? "★ Saved to favourites" : "☆ Save to favourites") + "</button>" +
      '<button type="button" id="printbtn">Print</button></div>' +
      NOTICE +
      '<div class="two">' + placeholder(e) +
      '<div><h2>Overview</h2><p>' + esc(e.desc) + "</p>" +
      '<dl class="facts">' + fields.map(function (f) { return "<dt>" + f[0] + "</dt><dd>" + esc(f[1]) + "</dd>"; }).join("") + "</dl></div></div>" +
      "<h2>Basics: how to do it</h2>" + ol(list(e.steps)) +
      "<h2>Breathing</h2><p>" + esc(e.breathing) + "</p>" +
      "<h2>Common mistakes</h2>" + ul(list(e.mistakes)) +
      "<h2>Coaching cues</h2>" + ul(list(e.cues)) +
      "<h2>Beginner modification</h2><p>" + esc(e.beginner) + "</p>" +
      "<h2>Advanced variation</h2><p>" + esc(e.advanced) + "</p>" +
      "<h2>Safety</h2><p>" + esc(e.safety) + "</p>" +
      (combat.length ? "<h2>Combat technique notes</h2>" + ul(combat) : "") +
      (related.length ? "<h2>Related exercises</h2><div class=\"grid\">" + related.map(card).join("") + "</div>" : "") +
      "</main>";
  }

  function render() {
    var h = location.hash || "#/";
    var app = document.getElementById("app");
    var html;
    var m, path = h.replace(/^#/, "");
    var qi = path.indexOf("?");
    var qs = qi >= 0 ? path.slice(qi + 1) : "";
    var p = qi >= 0 ? path.slice(0, qi) : path;
    var qp = parseQuery(qs);
    if ((m = p.match(/^\/ex\/(.+)$/))) {
      html = detail(decodeURIComponent(m[1]));
    } else if ((m = p.match(/^\/cat\/(.+)$/))) {
      var c = m[1];
      html = resultsView(CAT_NAME[c] || "Category", EX.filter(function (e) { return e.cat === c; }),
        Object.assign({ cat: c }, qp), "cat", CAT_NAME[c] + " exercises");
      html = html.replace(/(<select data-f="cat")[\s\S]*?<\/select>/, "");
    } else if (p === "/fav") {
      var fv = favs();
      html = resultsView("Favourites", EX.filter(function (e) { return fv.indexOf(e.id) >= 0; }), qp, "fav",
        fv.length ? "Saved on this device." : "You have not saved any exercises yet.");
    } else if (p === "/recent") {
      var rc = recent();
      html = resultsView("Recently viewed", rc.map(function (id) { return BY_ID[id]; }).filter(Boolean), {}, "recent",
        rc.length ? "Stored on this device only." : "Nothing viewed yet.");
    } else if (p === "/search") {
      html = resultsView("Search results", EX, qp, "home", "");
    } else {
      html = home();
    }
    app.innerHTML = html;
    bind();
    window.scrollTo(0, 0);
  }

  function bind() {
    var sf = document.getElementById("sf");
    if (sf) sf.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var q = document.getElementById("sq").value.trim();
      location.hash = "#/search?q=" + encodeURIComponent(q);
    });
    document.querySelectorAll("select[data-f]").forEach(function (s) {
      s.addEventListener("change", function () {
        // Re-filter the visible list in place, keeping the current view.
        var st = readState();
        var hashPath = (location.hash || "#/").replace(/^#/, "").split("?")[0];
        var parts = [];
        Object.keys(st).forEach(function (k) { if (st[k]) parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(st[k])); });
        if (hashPath.indexOf("/cat/") === 0) {
          st.cat = hashPath.slice(5);
          parts = parts.filter(function (x) { return x.indexOf("cat=") !== 0; });
        }
        location.hash = "#" + (hashPath.indexOf("/cat/") === 0 ? hashPath : "/search") + (parts.length ? "?" + parts.join("&") : "");
      });
    });
    var fb = document.getElementById("favbtn");
    if (fb) fb.addEventListener("click", function () {
      toggleFav(fb.getAttribute("data-id"));
      render();
    });
    var pb = document.getElementById("printbtn");
    if (pb) pb.addEventListener("click", function () { window.print(); });
    var tb = document.getElementById("theme");
    if (tb) tb.addEventListener("click", function () {
      var light = document.documentElement.getAttribute("data-theme") === "light";
      document.documentElement.setAttribute("data-theme", light ? "dark" : "light");
      try { localStorage.setItem("apes-theme", light ? "dark" : "light"); } catch (e) {}
    });
  }

  try {
    if (localStorage.getItem("apes-theme") === "light") document.documentElement.setAttribute("data-theme", "light");
  } catch (e) {}
  window.addEventListener("hashchange", render);
  render();
})();
