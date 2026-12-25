/**
 * Yuexin Lighting — global header search
 * Searches products by model / name / category / specs keywords, plus buying guides.
 * Lives in the header of every page (markup: #headerSearch).
 */
(function () {
  "use strict";

  var box = document.getElementById("headerSearch");
  if (!box) return;

  var form = box.querySelector(".header-search-form");
  var input = document.getElementById("headerSearchInput");
  var clearBtn = box.querySelector(".header-search-clear");
  var panel = document.getElementById("headerSearchResults");
  var toggle = box.querySelector(".header-search-toggle");
  if (!form || !input || !panel) return;

  var PRODUCTS_URL = "assets/data/products.json";
  var MAX_PRODUCTS = 6;
  var MAX_GUIDES = 2;

  var GUIDES = [
    { u: "moving-head-light-buying-guide.html", t: "Moving Head Light Buying Guide: Beam, Spot, Wash, Wattage, Zoom & DMX", k: "moving head buying guide beam spot wash wattage zoom dmx 230w 1000w led lamp" },
    { u: "beam-spot-wash-moving-head-difference.html", t: "Beam vs Spot vs Wash Moving Head — Differences Explained", k: "beam spot wash moving head difference optics gobo prism hybrid" },
    { u: "dmx512-stage-lighting-guide.html", t: "DMX512 Guide: Channels, Universes, Cables & Setup", k: "dmx dmx512 universe channel channels cable 3-pin 5-pin daisy chain termination address controller console" },
    { u: "outdoor-stage-lighting-ip-rating-guide.html", t: "Outdoor Stage Lighting IP Rating Guide: IP20 to IP67 Explained", k: "ip rating ip20 ip44 ip54 ip55 ip65 ip66 ip67 outdoor waterproof rain" },
    { u: "led-wall-wash-light-buying-guide.html", t: "LED Wall Wash Light Buying Guide: Wattage, Beam Angle & Installation", k: "led wall wash light buying guide rgbw pixel beam angle wattage installation" },
    { u: "fog-machine-buying-guide.html", t: "Fog Machine Buying Guide: Fog vs Haze, Wattage, Dry Ice & Cold Spark", k: "fog haze smoke dry ice cold spark machine wattage warm-up fluid dmx venue safety" },
    { u: "laser-stage-lighting-buying-guide.html", t: "Laser Stage Lighting Buying Guide: Power, ILDA/DMX, Scanner Speed & Safety", k: "laser ilda dmx scanner kpps power safety rgb outdoor" },
    { u: "stage-lighting-setup-guide-clubs-churches-rental.html", t: "Stage Lighting Setup Guide for Clubs, Churches & Rental Companies", k: "stage lighting setup clubs churches rental truss power plan dmx quantity" }
  ];

  var POPULAR = ["beam", "laser", "moving head", "fog machine", "DMX console", "battery", "par light"];

  var records = null;
  var loadState = 0; // 0 = not loaded, 1 = loading, 2 = loaded, 3 = failed
  var waiters = [];
  var items = [];
  var activeIndex = -1;

  function lower(v) { return (v || "").toString().toLowerCase(); }

  function buildRecords(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var p = list[i] || {};
      if (!p.model) continue;
      var specs = "";
      if (Array.isArray(p.specs)) {
        for (var s = 0; s < p.specs.length; s++) {
          var row = p.specs[s];
          if (Array.isArray(row)) specs += " " + row.join(" ");
          else specs += " " + row;
        }
      }
      var highlights = Array.isArray(p.highlights) ? p.highlights.join(" ") : "";
      var rec = {
        model: p.model,
        name: p.name || "",
        cat: p.category || "",
        sub: p.subcategory || "",
        img: p.img || "",
        url: lower(p.model) + ".html",
        m: lower(p.model),
        n: lower(p.name),
        c: lower(p.category),
        sc: lower(p.subcategory),
        kw: lower(highlights + " " + specs),
        app: lower(p.application)
      };
      out.push(rec);
    }
    return out;
  }

  function load(cb) {
    if (loadState === 2 || loadState === 3) { cb(); return; }
    waiters.push(cb);
    if (loadState === 1) return;
    loadState = 1;
    fetch(PRODUCTS_URL)
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (list) { records = buildRecords(Array.isArray(list) ? list : []); loadState = 2; })
      .catch(function () { records = []; loadState = 3; })
      .then(function () {
        var ws = waiters; waiters = [];
        for (var i = 0; i < ws.length; i++) { try { ws[i](); } catch (e) {} }
      });
  }

  function scoreRecord(r, tokens) {
    var total = 0;
    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i];
      if (r.m === t) { total += 120; continue; }
      if (r.m.indexOf(t) === 0) { total += 90; continue; }
      if (r.m.indexOf(t) > -1) { total += 70; continue; }
      if (r.n.indexOf(t) > -1) { total += 50; continue; }
      if (r.sc && r.sc.indexOf(t) > -1) { total += 36; continue; }
      if (r.c.indexOf(t) > -1) { total += 32; continue; }
      if (r.kw.indexOf(t) > -1) { total += 20; continue; }
      if (r.app && r.app.indexOf(t) > -1) { total += 8; continue; }
      return -1;
    }
    return total;
  }

  function searchProducts(tokens) {
    var hits = [];
    if (!records) return hits;
    for (var i = 0; i < records.length; i++) {
      var sc = scoreRecord(records[i], tokens);
      if (sc >= 0) hits.push({ r: records[i], sc: sc });
    }
    hits.sort(function (a, b) {
      if (b.sc !== a.sc) return b.sc - a.sc;
      return a.r.model < b.r.model ? -1 : a.r.model > b.r.model ? 1 : 0;
    });
    return hits;
  }

  function searchGuides(tokens) {
    var hits = [];
    for (var i = 0; i < GUIDES.length; i++) {
      var g = GUIDES[i];
      var hay = lower(g.t + " " + g.k + " guide");
      var ok = true;
      for (var j = 0; j < tokens.length; j++) {
        if (hay.indexOf(tokens[j]) === -1) { ok = false; break; }
      }
      if (ok) hits.push(g);
    }
    return hits;
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  function makeProductItem(r) {
    var a = el("a", "hs-item");
    a.href = r.url;
    a.setAttribute("role", "option");
    var thumb = el("span", "hs-thumb");
    if (r.img) {
      var im = document.createElement("img");
      im.src = r.img;
      im.alt = "";
      im.loading = "lazy";
      thumb.appendChild(im);
    }
    var text = el("span", "hs-text");
    text.appendChild(el("span", "hs-model", r.model));
    text.appendChild(el("span", "hs-name", r.name));
    a.appendChild(thumb);
    a.appendChild(text);
    if (r.cat) a.appendChild(el("span", "hs-cat", r.cat));
    return a;
  }

  function makeGuideItem(g) {
    var a = el("a", "hs-item");
    a.href = g.u;
    a.setAttribute("role", "option");
    var thumb = el("span", "hs-thumb hs-thumb-guide");
    var ic = el("i", "bi bi-journal-text");
    ic.setAttribute("aria-hidden", "true");
    thumb.appendChild(ic);
    var text = el("span", "hs-text");
    text.appendChild(el("span", "hs-model", g.t));
    text.appendChild(el("span", "hs-name", "Buying guide"));
    a.appendChild(thumb);
    a.appendChild(text);
    return a;
  }

  function setPanel(html) { panel.innerHTML = html; }

  function showPopular() {
    panel.innerHTML = "";
    panel.appendChild(el("div", "hs-group", "Popular searches"));
    var chips = el("div", "hs-chips");
    for (var i = 0; i < POPULAR.length; i++) {
      (function (term) {
        var b = el("button", "hs-chip", term);
        b.type = "button";
        b.addEventListener("mousedown", function (e) { e.preventDefault(); });
        b.addEventListener("click", function () {
          input.value = term;
          syncClear();
          renderResults();
          input.focus();
        });
        chips.appendChild(b);
      })(POPULAR[i]);
    }
    panel.appendChild(chips);
    openPanel();
  }

  function showLoading() {
    panel.innerHTML = "";
    panel.appendChild(el("div", "hs-empty", "Searching…"));
    openPanel();
  }

  function showError() {
    panel.innerHTML = "";
    panel.appendChild(el("div", "hs-empty", "Search data is unavailable right now. Press Enter to open the full products page."));
    openPanel();
  }

  function renderResults() {
    var q = (input.value || "").trim();
    var tokens = lower(q).split(/\s+/).filter(Boolean);
    if (!tokens.length) { hidePanel(); return; }
    if (loadState === 0 || loadState === 1) {
      showLoading();
      load(function () {
        if (document.activeElement === input || box.classList.contains("is-open")) {
          if ((input.value || "").trim()) renderResults();
        }
      });
      return;
    }
    if (loadState === 3) { showError(); return; }

    var ph = searchProducts(tokens);
    var gh = searchGuides(tokens);
    panel.innerHTML = "";

    if (!ph.length && !gh.length) {
      panel.appendChild(el("div", "hs-empty", "No products or guides match “" + q + "”. Try a model like YX-MH350P or a keyword like beam, laser, fog, DMX."));
      openPanel();
      return;
    }

    if (ph.length) {
      panel.appendChild(el("div", "hs-group", "Products"));
      for (var i = 0; i < ph.length && i < MAX_PRODUCTS; i++) panel.appendChild(makeProductItem(ph[i].r));
    }
    if (gh.length) {
      panel.appendChild(el("div", "hs-group", "Guides"));
      for (var j = 0; j < gh.length && j < MAX_GUIDES; j++) panel.appendChild(makeGuideItem(gh[j]));
    }

    var all = el("a", "hs-all");
    all.href = "products.html?q=" + encodeURIComponent(q);
    all.textContent = ph.length
      ? "View all " + ph.length + (ph.length === 1 ? " product" : " products") + " for “" + q + "” →"
      : "Browse products for “" + q + "” →";
    panel.appendChild(all);
    openPanel();
  }

  function collectItems() {
    items = Array.prototype.slice.call(panel.querySelectorAll("a.hs-item, a.hs-all"));
    activeIndex = -1;
  }

  function highlight(idx) {
    if (!items.length) return;
    if (activeIndex >= 0 && items[activeIndex]) items[activeIndex].classList.remove("is-active");
    if (idx < 0) idx = items.length - 1;
    if (idx >= items.length) idx = 0;
    activeIndex = idx;
    items[activeIndex].classList.add("is-active");
    if (items[activeIndex].scrollIntoView) items[activeIndex].scrollIntoView({ block: "nearest" });
  }

  function openPanel() {
    panel.hidden = false;
    collectItems();
  }

  function hidePanel() {
    panel.hidden = true;
    activeIndex = -1;
  }

  function syncClear() {
    if (clearBtn) clearBtn.hidden = !(input.value && input.value.length);
  }

  function go(url) { window.location.href = url; }

  input.addEventListener("input", function () {
    syncClear();
    renderResults();
  });

  input.addEventListener("focus", function () {
    if ((input.value || "").trim()) {
      renderResults();
    } else {
      load(function () {});
      showPopular();
    }
  });

  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (panel.hidden) { renderResults(); return; }
      highlight(activeIndex + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (panel.hidden) { renderResults(); return; }
      highlight(activeIndex - 1);
    } else if (e.key === "Enter") {
      if (activeIndex >= 0 && items[activeIndex]) {
        e.preventDefault();
        go(items[activeIndex].href);
        return;
      }
      var q = (input.value || "").trim();
      if (!q) { e.preventDefault(); return; }
      e.preventDefault();
      go("products.html?q=" + encodeURIComponent(q));
    } else if (e.key === "Escape") {
      hidePanel();
      input.blur();
      closeMobile();
    }
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = (input.value || "").trim();
    if (!q) return;
    go("products.html?q=" + encodeURIComponent(q));
  });

  if (clearBtn) {
    clearBtn.addEventListener("mousedown", function (e) { e.preventDefault(); });
    clearBtn.addEventListener("click", function () {
      input.value = "";
      syncClear();
      hidePanel();
      input.focus();
      showPopular();
    });
  }

  // Close when clicking outside
  document.addEventListener("mousedown", function (e) {
    if (!box.contains(e.target)) { hidePanel(); closeMobile(); }
  });

  // Mobile: icon button opens a full-width search bar under the header
  function closeMobile() {
    if (!toggle) return;
    if (box.classList.contains("is-open")) {
      box.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      var ic = toggle.querySelector("i");
      if (ic) ic.className = "bi bi-search";
      hidePanel();
    }
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      var opening = !box.classList.contains("is-open");
      if (opening) {
        box.classList.add("is-open");
        toggle.setAttribute("aria-expanded", "true");
        var ic = toggle.querySelector("i");
        if (ic) ic.className = "bi bi-x-lg";
        input.value = "";
        syncClear();
        load(function () {});
        showPopular();
        setTimeout(function () { input.focus(); }, 30);
      } else {
        closeMobile();
      }
    });
  }
})();