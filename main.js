(function () {
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const desktopReel = window.matchMedia("(min-width: 1024px)");

  const header = document.querySelector(".header");
  const nav = document.getElementById("nav");
  const navToggle = document.querySelector(".nav-toggle");
  const folio = document.getElementById("folio");
  const badge = document.getElementById("cursor-badge");
  const caseEl = document.getElementById("case");
  const caseCopy = document.getElementById("case-copy");
  const caseVisual = document.getElementById("case-visual");

  let openCaseId = null;
  let lastFocus = null;

  function onScroll() {
    header.classList.toggle("is-stuck", window.scrollY > 8);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  navToggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("is-locked", open);
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("is-locked");
    });
  });

  const sections = [...document.querySelectorAll("[data-section]")];
  if ("IntersectionObserver" in window) {
    const sectionWatch = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) folio.textContent = entry.target.dataset.section;
        });
      },
      { rootMargin: "-40% 0px -50% 0px" }
    );
    sections.forEach((section) => sectionWatch.observe(section));

    const revealWatch = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          revealWatch.unobserve(entry.target);
        });
      },
      { threshold: 0.15 }
    );
    document.querySelectorAll("[data-reveal]").forEach((node, index) => {
      node.style.animationDelay = Math.min(index % 4, 3) * 70 + "ms";
      if (reduce) node.classList.add("is-in");
      else revealWatch.observe(node);
    });
  } else {
    document.querySelectorAll("[data-reveal]").forEach((node) => node.classList.add("is-in"));
  }

  function plural(count) {
    const n10 = count % 10;
    const n100 = count % 100;
    if (n10 === 1 && n100 !== 11) return "проект";
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return "проекта";
    return "проектов";
  }

  const countEl = document.getElementById("work-count");
  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      document.querySelectorAll("[data-filter]").forEach((item) => {
        item.setAttribute("aria-pressed", String(item === button));
      });
      let visible = 0;
      document.querySelectorAll(".project").forEach((card) => {
        const show = filter === "all" || card.dataset.type === filter;
        card.hidden = !show;
        if (show) visible += 1;
      });
      countEl.textContent = visible + " " + plural(visible);
    });
  });

  function visibleProjects() {
    return [...document.querySelectorAll(".project")].filter((card) => !card.hidden);
  }

  function openCase(id) {
    const article = document.getElementById(id);
    if (!article) return;
    openCaseId = id;
    lastFocus = document.activeElement;
    const plate = article.querySelector(".plate");
    const body = article.querySelector(".case-body");
    caseVisual.innerHTML = "";
    caseCopy.innerHTML = "";
    if (plate) caseVisual.appendChild(plate.cloneNode(true));
    if (body) caseCopy.innerHTML = body.innerHTML;
    const title = caseCopy.querySelector("h3");
    if (title) title.id = "case-title";
    caseEl.hidden = false;
    document.body.classList.add("is-locked");
    badge.hidden = true;
    const close = caseEl.querySelector("[data-close]");
    close.focus();
  }

  function closeCase() {
    caseEl.hidden = true;
    openCaseId = null;
    if (nav.classList.contains("is-open")) return;
    document.body.classList.remove("is-locked");
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  function stepCase(direction) {
    const list = visibleProjects();
    const index = list.findIndex((card) => card.id === openCaseId);
    if (index < 0) return;
    const next = list[(index + direction + list.length) % list.length];
    openCase(next.id);
  }

  document.querySelectorAll("[data-open-case]").forEach((node) => {
    node.addEventListener("click", () => openCase(node.dataset.openCase));
  });

  document.getElementById("case-prev").addEventListener("click", () => stepCase(-1));
  document.getElementById("case-next").addEventListener("click", () => stepCase(1));
  caseEl.querySelectorAll("[data-close]").forEach((node) => node.addEventListener("click", closeCase));

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!caseEl.hidden) closeCase();
    else if (nav.classList.contains("is-open")) {
      nav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("is-locked");
    }
  });

  document.querySelectorAll(".niches button").forEach((button) => {
    button.addEventListener("click", () => {
      const next = button.getAttribute("aria-expanded") !== "true";
      document.querySelectorAll(".niches button").forEach((item) => item.setAttribute("aria-expanded", "false"));
      button.setAttribute("aria-expanded", String(next));
    });
  });

  if (fine && !reduce) {
    document.querySelectorAll(".magnetic").forEach((button) => {
      button.addEventListener("mousemove", (event) => {
        const rect = button.getBoundingClientRect();
        const x = event.clientX - (rect.left + rect.width / 2);
        const y = event.clientY - (rect.top + rect.height / 2);
        button.style.setProperty("--mx", x * 0.28 + "px");
        button.style.setProperty("--my", y * 0.4 + "px");
      });
      button.addEventListener("mouseleave", () => {
        button.style.setProperty("--mx", "0px");
        button.style.setProperty("--my", "0px");
      });
    });

    let bx = 0;
    let by = 0;
    let tx = 0;
    let ty = 0;
    let tracking = false;

    function follow() {
      if (!tracking) return;
      bx += (tx - bx) * 0.22;
      by += (ty - by) * 0.22;
      badge.style.left = bx + "px";
      badge.style.top = by + "px";
      requestAnimationFrame(follow);
    }

    window.addEventListener("scroll", () => {
      badge.hidden = true;
      tracking = false;
    }, { passive: true });

    document.querySelectorAll(".work .project__open").forEach((card) => {
      card.addEventListener("mouseenter", () => {
        badge.hidden = false;
        tracking = true;
        follow();
      });
      card.addEventListener("mousemove", (event) => {
        tx = event.clientX;
        ty = event.clientY;
      });
      card.addEventListener("mouseleave", () => {
        badge.hidden = true;
        tracking = false;
      });
    });

    const reel = document.getElementById("reel");
    const plates = [...reel.querySelectorAll(".plate")];
    plates.forEach((plate) => {
      plate.dataset.base = plate.dataset.rotate || "0";
    });

    function placeReel(event) {
      if (!desktopReel.matches) {
        plates.forEach((plate) => {
          plate.style.transform = "";
        });
        return;
      }
      const rect = reel.getBoundingClientRect();
      const px = event ? (event.clientX - rect.left) / rect.width - 0.5 : 0;
      const py = event ? (event.clientY - rect.top) / rect.height - 0.5 : 0;
      plates.forEach((plate) => {
        const depth = Number(plate.dataset.depth || 12);
        const rotate = plate.dataset.base;
        plate.style.transform = "rotate(" + rotate + "deg) translate3d(" + px * depth + "px, " + py * depth + "px, 0)";
      });
    }

    placeReel(null);
    reel.addEventListener("mousemove", placeReel);
    reel.addEventListener("mouseleave", () => placeReel(null));
    desktopReel.addEventListener("change", () => placeReel(null));
  }
})();
