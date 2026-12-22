/* Shell behaviour: scrollspy, mobile drawer, theme toggle. No dependencies. */
(function () {
  "use strict";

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

  function initScrollspy() {
    var links = Array.prototype.slice.call(
      document.querySelectorAll('.pane a[href^="#"]')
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

  /* Print buttons, and /all?print, which opens the print dialog once fonts are ready. */
  function initPrint() {
    document.querySelectorAll("[data-print]").forEach(function (button) {
      button.addEventListener("click", function () { window.print(); });
    });
    if (new URLSearchParams(window.location.search).has("print")) {
      document.fonts.ready.then(function () { window.print(); });
    }
  }

  function init() {
    initTheme();
    initScrollspy();
    initDrawer();
    initPrint();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
