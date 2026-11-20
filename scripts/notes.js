/* Notes app behaviour: theme, sidebar (collapse, drawer, tree state), search modal, contents
   scrollspy. No dependencies, no inline handlers, DOM built with textContent only (CSP safe).
   Loaded in <head> without defer so a saved theme applies before the first paint. */
(function () {
  "use strict";

  var THEME_KEY = "notes:theme";
  var SIDEBAR_KEY = "notes:sidebar";
  var TREE_KEY = "notes:tree";
  var SCROLL_KEY = "notes:sidebar-scroll";
  var SEARCH_URL = "/search-index.json";
  var SECTION_LABELS = { kb: "Knowledge Base", tasks: "Tasks", logs: "Logs" };
  var MAX_RESULTS = 12;

  function read(storage, key) {
    try {
      return storage.getItem(key);
    } catch (err) {
      return null;
    }
  }

  function write(storage, key, value) {
    try {
      storage.setItem(key, value);
    } catch (err) {
      /* storage unavailable: ignore */
    }
  }

  var root = document.documentElement;
  var savedTheme = read(window.localStorage, THEME_KEY);
  if (savedTheme === "dark" || savedTheme === "light") root.setAttribute("data-theme", savedTheme);

  function currentTheme() {
    var explicit = root.getAttribute("data-theme");
    if (explicit) return explicit;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function initTheme() {
    var button = document.querySelector("[data-theme-toggle]");
    if (!button) return;
    button.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      write(window.localStorage, THEME_KEY, next);
    });
  }

  /* ---- Sidebar -------------------------------------------------------------- */

  var narrow = window.matchMedia("(max-width: 767px)");

  function initSidebar() {
    var body = document.body;
    var toggle = document.querySelector("[data-sidebar-toggle]");
    if (read(window.localStorage, SIDEBAR_KEY) === "closed" && !narrow.matches) {
      body.classList.add("nt-sb-collapsed");
    }
    if (toggle) {
      toggle.addEventListener("click", function () {
        if (narrow.matches) {
          body.classList.toggle("nt-sb-open");
          return;
        }
        var collapsed = body.classList.toggle("nt-sb-collapsed");
        write(window.localStorage, SIDEBAR_KEY, collapsed ? "closed" : "open");
      });
    }
    var backdrop = document.querySelector(".nt-backdrop");
    if (backdrop) {
      backdrop.addEventListener("click", function () {
        body.classList.remove("nt-sb-open");
      });
    }
  }

  function initTree() {
    var nav = document.querySelector(".nt-nav");
    if (!nav) return;
    var nodes = Array.prototype.slice.call(nav.querySelectorAll("details[data-key]"));
    var saved = {};
    try {
      saved = JSON.parse(read(window.localStorage, TREE_KEY) || "{}") || {};
    } catch (err) {
      saved = {};
    }
    nodes.forEach(function (node) {
      var key = node.getAttribute("data-key");
      var onActivePath = node.querySelector('[aria-current="page"]') !== null;
      if (key in saved && !onActivePath) node.open = saved[key] === 1;
      if (onActivePath) node.open = true;
    });
    nav.addEventListener(
      "toggle",
      function (event) {
        var node = event.target;
        if (!node.getAttribute || !node.hasAttribute("data-key")) return;
        saved[node.getAttribute("data-key")] = node.open ? 1 : 0;
        write(window.localStorage, TREE_KEY, JSON.stringify(saved));
      },
      true
    );

    var stored = Number(read(window.sessionStorage, SCROLL_KEY));
    if (stored > 0) nav.scrollTop = stored;
    var active = nav.querySelector('[aria-current="page"]');
    if (active) {
      var top = active.offsetTop;
      if (top < nav.scrollTop || top > nav.scrollTop + nav.clientHeight - 40) {
        nav.scrollTop = Math.max(0, top - nav.clientHeight / 3);
      }
    }
    window.addEventListener("pagehide", function () {
      write(window.sessionStorage, SCROLL_KEY, String(nav.scrollTop));
    });
  }

  /* ---- Search --------------------------------------------------------------- */

  function initSearch() {
    var modal = document.getElementById("search-modal");
    if (!modal) return;
    var input = modal.querySelector("[data-search-input]");
    var list = modal.querySelector("[data-search-results]");
    var empty = modal.querySelector("[data-search-none]");
    var hint = modal.querySelector("[data-search-hint]");
    var docs = null;
    var loading = null;
    var results = [];
    var active = 0;

    function load() {
      if (docs) return Promise.resolve(docs);
      if (loading) return loading;
      loading = window
        .fetch(SEARCH_URL, { credentials: "same-origin", headers: { Accept: "application/json" } })
        .then(function (res) {
          if (res.status === 401) {
            window.location.assign("/auth?next=" + encodeURIComponent(window.location.pathname));
            return [];
          }
          if (!res.ok) throw new Error("search index " + res.status);
          return res.json();
        })
        .then(function (data) {
          docs = data.map(function (d) {
            return {
              doc: d,
              title: d.title.toLowerCase(),
              description: d.description.toLowerCase(),
              tags: d.tags.join(" ").toLowerCase(),
              content: d.content.toLowerCase(),
            };
          });
          return docs;
        })
        .catch(function () {
          loading = null;
          docs = null;
          return [];
        });
      return loading;
    }

    function score(entry, terms) {
      var total = 0;
      for (var i = 0; i < terms.length; i += 1) {
        var t = terms[i];
        var s = 0;
        if (entry.title.indexOf(t) === 0) s += 15;
        else if (entry.title.indexOf(t) > 0) s += 10;
        if (entry.description.indexOf(t) >= 0) s += 4;
        if (entry.tags.indexOf(t) >= 0) s += 4;
        if (entry.content.indexOf(t) >= 0) s += 1;
        if (s === 0) return 0;
        total += s;
      }
      return total;
    }

    function run(query) {
      var terms = query.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8);
      if (!terms.length || !docs) return [];
      var hits = [];
      docs.forEach(function (entry) {
        var s = score(entry, terms);
        if (s > 0) hits.push({ doc: entry.doc, score: s });
      });
      hits.sort(function (a, b) {
        return b.score - a.score;
      });
      var top = hits.slice(0, MAX_RESULTS).map(function (h) {
        return h.doc;
      });
      var groups = [];
      var byName = {};
      top.forEach(function (d) {
        if (!byName[d.section]) {
          byName[d.section] = [];
          groups.push(d.section);
        }
        byName[d.section].push(d);
      });
      var flat = [];
      groups.forEach(function (g) {
        flat = flat.concat(byName[g]);
      });
      flat.groups = groups.map(function (g) {
        return { name: g, items: byName[g] };
      });
      return flat;
    }

    function highlight() {
      var links = list.querySelectorAll("a.nt-result");
      Array.prototype.forEach.call(links, function (a, i) {
        a.classList.toggle("is-active", i === active);
        if (i === active && a.scrollIntoView) a.scrollIntoView({ block: "nearest" });
      });
    }

    function render(query) {
      list.textContent = "";
      var shown = results.groups || [];
      shown.forEach(function (group) {
        var heading = document.createElement("div");
        heading.className = "nt-results-group";
        heading.textContent = SECTION_LABELS[group.name] || group.name;
        list.appendChild(heading);
        group.items.forEach(function (d) {
          var a = document.createElement("a");
          a.className = "nt-result";
          a.href = d.href;
          var title = document.createElement("span");
          title.className = "nt-result-title";
          title.textContent = d.title;
          a.appendChild(title);
          if (d.description) {
            var desc = document.createElement("span");
            desc.className = "nt-result-desc";
            desc.textContent = d.description;
            a.appendChild(desc);
          }
          a.addEventListener("mouseenter", function () {
            active = Array.prototype.indexOf.call(list.querySelectorAll("a.nt-result"), a);
            highlight();
          });
          list.appendChild(a);
        });
      });
      list.hidden = results.length === 0;
      hint.hidden = query !== "";
      empty.hidden = !(query !== "" && results.length === 0);
      if (!empty.hidden) empty.textContent = 'No results for "' + query + '"';
      active = 0;
      highlight();
    }

    function open() {
      modal.hidden = false;
      input.value = "";
      results = [];
      render("");
      input.focus();
      load();
    }

    function close() {
      modal.hidden = true;
    }

    document.addEventListener("click", function (event) {
      var trigger = event.target.closest ? event.target.closest("[data-search-open]") : null;
      if (trigger) {
        event.preventDefault();
        open();
      }
    });
    document.addEventListener("keydown", function (event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        open();
      } else if (event.key === "Escape" && !modal.hidden) {
        close();
      }
    });
    modal.addEventListener("click", function (event) {
      if (event.target === modal || (event.target.closest && event.target.closest("[data-search-close]"))) {
        close();
      }
    });
    input.addEventListener("input", function () {
      var q = input.value.trim();
      load().then(function () {
        if (input.value.trim() !== q) return;
        results = run(q);
        render(q);
      });
    });
    input.addEventListener("keydown", function (event) {
      var links = list.querySelectorAll("a.nt-result");
      if (event.key === "ArrowDown") {
        event.preventDefault();
        active = Math.min(active + 1, links.length - 1);
        highlight();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        active = Math.max(active - 1, 0);
        highlight();
      } else if (event.key === "Enter" && links[active]) {
        event.preventDefault();
        window.location.assign(links[active].getAttribute("href"));
      }
    });
  }

  /* ---- Contents scrollspy ----------------------------------------------------- */

  function initToc() {
    var links = Array.prototype.slice.call(document.querySelectorAll(".nt-toc a[href^='#']"));
    var main = document.querySelector(".nt-main");
    if (!links.length || !main || !("IntersectionObserver" in window)) return;
    var byId = {};
    links.forEach(function (a) {
      byId[decodeURIComponent(a.getAttribute("href").slice(1))] = a;
    });
    var activeId = "";
    function setActive(id) {
      if (id === activeId || !byId[id]) return;
      activeId = id;
      links.forEach(function (a) {
        a.classList.remove("is-active");
      });
      byId[id].classList.add("is-active");
    }
    var observer = new IntersectionObserver(
      function (entries) {
        var visible = entries.filter(function (e) {
          return e.isIntersecting;
        });
        if (visible.length) setActive(visible[0].target.id);
      },
      { root: main, rootMargin: "0px 0px -70% 0px", threshold: 0 }
    );
    Object.keys(byId).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    setActive(links[0] ? decodeURIComponent(links[0].getAttribute("href").slice(1)) : "");
  }

  function initAccount() {
    document.addEventListener("click", function (event) {
      Array.prototype.forEach.call(document.querySelectorAll(".nt-account[open]"), function (menu) {
        if (!menu.contains(event.target)) menu.removeAttribute("open");
      });
    });
  }

  function init() {
    initAccount();
    initTheme();
    initSidebar();
    initTree();
    initSearch();
    initToc();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
