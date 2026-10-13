/* Shell behaviour: sidebar tabs, scrollspy, mobile drawer, theme toggle. No dependencies. */
(function () {
  "use strict";

  var TAB_KEY = "materials:sidebar-tab";
  var THEME_KEY = "materials:theme";

  function readStore(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (err) {
      return null;
    }
  }

  function writeStore(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (err) {
      /* storage unavailable (private mode, blocked): ignore */
    }
  }

  /* Theme: apply saved choice as early as possible. */
  var root = document.documentElement;
  var savedTheme = readStore(THEME_KEY);
  if (savedTheme === "dark" || savedTheme === "light") {
    root.setAttribute("data-theme", savedTheme);
  }

  function currentTheme() {
    var explicit = root.getAttribute("data-theme");
    if (explicit) return explicit;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function initTheme() {
    var button = document.querySelector("[data-theme-toggle]");
    if (!button) return;
    function label() {
      button.textContent = currentTheme() === "dark" ? "Light" : "Dark";
    }
    label();
    button.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      writeStore(THEME_KEY, next);
      label();
    });
  }

  function initTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll(".tabs [data-tab]"));
    var panels = Array.prototype.slice.call(document.querySelectorAll(".tabpanel[data-panel]"));
    if (!tabs.length) return;

    function select(name, focus) {
      tabs.forEach(function (tab) {
        var on = tab.getAttribute("data-tab") === name;
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
        if (on && focus) tab.focus();
      });
      panels.forEach(function (panel) {
        panel.hidden = panel.getAttribute("data-panel") !== name;
      });
    }

    /* A tab with no links (e.g. Sections on the home or a landing page) is not worth showing. */
    function hasLinks(name) {
      return panels.some(function (panel) {
        return panel.getAttribute("data-panel") === name && panel.querySelector("a");
      });
    }

    var names = tabs.map(function (tab) { return tab.getAttribute("data-tab"); });
    var saved = readStore(TAB_KEY);
    var initial = names.indexOf(saved) >= 0 && hasLinks(saved) ? saved : null;
    if (!initial) {
      /* Fall back to the first tab that has content, in tab order (Sections, Chapters, Pages). */
      initial = names.filter(hasLinks)[0] || names[0];
    }
    select(initial, false);

    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () {
        var name = tab.getAttribute("data-tab");
        select(name, false);
        writeStore(TAB_KEY, name);
      });
      tab.addEventListener("keydown", function (event) {
        var delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
        if (!delta) return;
        event.preventDefault();
        var next = tabs[(index + delta + tabs.length) % tabs.length];
        var name = next.getAttribute("data-tab");
        select(name, true);
        writeStore(TAB_KEY, name);
      });
    });
  }

  function initScrollspy() {
    var links = Array.prototype.slice.call(
      document.querySelectorAll('.tabpanel[data-panel="sections"] a[href^="#"]')
    );
    if (!links.length) return;

    var byId = {};
    links.forEach(function (link) {
      byId[decodeURIComponent(link.getAttribute("href").slice(1))] = link;
    });

    /* Section ids often sit on <section>; track that section's first heading instead. */
    var targets = [];
    Object.keys(byId).forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var heading = /^H[1-6]$/.test(el.tagName) ? el : el.querySelector("h1, h2, h3");
      if (heading) targets.push({ id: id, el: heading });
    });
    if (!targets.length) return;

    var topbar = document.querySelector(".topbar");
    var offset = topbar ? topbar.offsetHeight : 0;
    var sidebar = document.querySelector(".sidebar");
    var activeId = null;

    function update() {
      /* Current = last heading whose top has passed the line 30% down the viewport. */
      var line = offset + window.innerHeight * 0.3;
      var current = targets[0].id;
      for (var i = 0; i < targets.length; i += 1) {
        if (targets[i].el.getBoundingClientRect().top <= line) current = targets[i].id;
        else break;
      }
      /* At the page bottom the last short sections can never reach the line: pick the last. */
      var doc = document.documentElement;
      if (window.innerHeight + window.scrollY >= doc.scrollHeight - 2) {
        current = targets[targets.length - 1].id;
      }
      if (current === activeId) return;
      activeId = current;
      links.forEach(function (link) { link.classList.remove("is-active"); });
      var link = byId[current];
      link.classList.add("is-active");
      if (sidebar && sidebar.scrollHeight > sidebar.clientHeight) {
        var top = link.offsetTop;
        if (top < sidebar.scrollTop || top > sidebar.scrollTop + sidebar.clientHeight - 60) {
          sidebar.scrollTop = Math.max(0, top - sidebar.clientHeight / 3);
        }
      }
    }

    /* Recompute once per frame while scrolling. A scroll listener (not an
       IntersectionObserver) is needed so reaching the page bottom also updates. */
    var pending = false;
    function schedule() {
      if (pending) return;
      pending = true;
      window.requestAnimationFrame(function () {
        pending = false;
        update();
      });
    }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
  }

  function initDrawer() {
    var toggle = document.querySelector("[data-drawer-toggle]");
    var backdrop = document.querySelector(".drawer-backdrop");
    var sidebar = document.getElementById("sidebar");
    if (!toggle || !sidebar) return;

    function setOpen(open) {
      document.body.classList.toggle("drawer-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    }

    toggle.addEventListener("click", function () {
      setOpen(!document.body.classList.contains("drawer-open"));
    });
    if (backdrop) backdrop.addEventListener("click", function () { setOpen(false); });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setOpen(false);
    });
    sidebar.addEventListener("click", function (event) {
      var link = event.target.closest ? event.target.closest("a") : null;
      if (link && link.getAttribute("href").charAt(0) === "#") setOpen(false);
    });
  }

  function init() {
    initTheme();
    initTabs();
    initScrollspy();
    initDrawer();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
