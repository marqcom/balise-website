(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const I = window.I18N;
  let lang = "fr";

  /* ---------- Langue ---------- */
  // On mémorise le français présent dans le HTML comme source.
  $$("[data-i18n]").forEach(el => (el.dataset.fr = el.innerHTML));
  $$("[data-i18n-alt]").forEach(el => (el.dataset.frAlt = el.alt));

  function t(key) {
    return lang === "fr" ? null : I.en[key];
  }

  function applyLang(next) {
    lang = next;
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach(el => {
      const v = lang === "fr" ? el.dataset.fr : t(el.dataset.i18n);
      if (v != null) el.innerHTML = v;
    });
    $$("[data-i18n-alt]").forEach(el => {
      el.alt = lang === "fr" ? el.dataset.frAlt : (t(el.dataset.i18nAlt) || el.alt);
    });
    $$(".lang__btn").forEach(b => b.classList.toggle("is-active", b.dataset.lang === lang));
    document.title = lang === "fr"
      ? "Balise · Une appli de bureau pour coder avec l'IA, organisée par projets"
      : "Balise · A desktop app for coding with AI, built around projects";
    try { localStorage.setItem("balise-lang", lang); } catch (e) {}
    renderSorter();
    renderTour();
    renderOs();
  }

  $$(".lang__btn").forEach(b => b.addEventListener("click", () => applyLang(b.dataset.lang)));

  /* ---------- Navigation ---------- */
  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 10);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Apparitions ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  $$(".reveal").forEach((el, i) => {
    el.style.transitionDelay = (el.closest(".bento") ? (i % 3) * 80 : 0) + "ms";
    io.observe(el);
  });

  /* ---------- Rangement animé ---------- */
  const sorter = $("#sorter");
  let sorted = false, userTouched = false;
  function renderSorter() {
    const d = I.dynamic[lang];
    $("#sorterTitle").textContent = sorted ? d.sortAfter : d.sortBefore;
    $("#sorterBtn span").textContent = sorted ? d.sortReset : d.sortBtn;
  }
  function setSorted(v) {
    sorted = v;
    sorter.classList.toggle("is-sorted", v);
    // léger décalage entre les cartes pour un effet de cascade
    $$(".chip", sorter).forEach((c, i) => (c.style.transitionDelay = (v ? i * 70 : (6 - i) * 40) + "ms"));
    renderSorter();
  }
  $("#sorterBtn").addEventListener("click", () => { userTouched = true; setSorted(!sorted); });
  new IntersectionObserver((entries, obs) => {
    if (entries[0].isIntersecting) {
      setTimeout(() => { if (!userTouched) setSorted(true); }, 1100);
      obs.disconnect();
    }
  }, { threshold: 0.6 }).observe(sorter);

  /* ---------- Visite guidée ---------- */
  const shots = ["home", "overview", "tasks", "timeline", "chat", "preview", "light"];
  let current = "home", autoplay = true, timer;
  const img = $("#tourImg");
  shots.forEach(s => { const p = new Image(); p.src = `assets/screens/${s}.png`; });

  function renderTour() {
    $("#tourCaption").textContent = I.dynamic[lang].captions[current];
    img.alt = I.dynamic[lang].captions[current];
  }
  function showShot(name) {
    if (name === current) return;
    current = name;
    $$(".tab").forEach(b => b.classList.toggle("is-active", b.dataset.shot === name));
    img.classList.add("is-out");
    setTimeout(() => {
      img.src = `assets/screens/${name}.png`;
      img.onload = () => img.classList.remove("is-out");
      if (img.complete) img.classList.remove("is-out");
    }, 220);
    renderTour();
  }
  $$(".tab").forEach(b => b.addEventListener("click", () => { autoplay = false; showShot(b.dataset.shot); }));
  const tourEl = $(".tour");
  new IntersectionObserver(entries => {
    clearInterval(timer);
    if (entries[0].isIntersecting) {
      timer = setInterval(() => {
        if (!autoplay) return clearInterval(timer);
        showShot(shots[(shots.indexOf(current) + 1) % shots.length]);
      }, 4500);
    }
  }, { threshold: 0.4 }).observe(tourEl);

  /* ---------- Cartes : halo qui suit la souris ---------- */
  $$(".card").forEach(c => c.addEventListener("pointermove", e => {
    const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", e.clientX - r.left + "px");
    c.style.setProperty("--my", e.clientY - r.top + "px");
  }));

  /* ---------- Installation ---------- */
  const CMDS = {
    win: { label: "PowerShell", prompt: "PS>", cmd: "irm https://raw.githubusercontent.com/marqcom/Balise/main/scripts/install-windows.ps1 | iex" },
    mac: { label: "Terminal", prompt: "$", cmd: "curl -fsSL https://raw.githubusercontent.com/marqcom/Balise/main/scripts/install-macos.sh | bash" },
    linux: { label: "Terminal", prompt: "$", cmd: "curl -fsSL https://raw.githubusercontent.com/marqcom/Balise/main/scripts/install-linux.sh | sh" }
  };
  const ua = navigator.userAgent;
  let os = /Mac/i.test(ua) ? "mac" : /Linux|X11/i.test(ua) && !/Android/i.test(ua) ? "linux" : "win";
  function renderOs() {
    const c = CMDS[os];
    $("#cmdText").textContent = c.cmd;
    $(".term__prompt").textContent = c.prompt;
    $("#termLabel").textContent = c.label;
    $("#osNote").textContent = I.dynamic[lang].os[os];
    $$(".ostab").forEach(b => b.classList.toggle("is-active", b.dataset.os === os));
  }
  $$(".ostab").forEach(b => b.addEventListener("click", () => { os = b.dataset.os; renderOs(); }));
  const copyBtn = $("#copyBtn");
  copyBtn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(CMDS[os].cmd); } catch (e) {
      const r = document.createRange(); r.selectNodeContents($("#cmdText"));
      getSelection().removeAllRanges(); getSelection().addRange(r); document.execCommand("copy");
    }
    const label = $("span", copyBtn);
    copyBtn.classList.add("is-done");
    label.textContent = I.dynamic[lang].copied;
    setTimeout(() => { copyBtn.classList.remove("is-done"); label.textContent = I.dynamic[lang].copy; }, 1800);
  });

  /* ---------- Lightbox ---------- */
  const lb = $("#lightbox"), lbImg = $("#lightboxImg");
  document.addEventListener("click", e => {
    const z = e.target.closest(".zoomable");
    if (z) { lbImg.src = z.currentSrc || z.src; lbImg.alt = z.alt; lb.hidden = false; return; }
    if (!lb.hidden && e.target.closest(".lightbox")) lb.hidden = true;
  });
  addEventListener("keydown", e => { if (e.key === "Escape") lb.hidden = true; });

  /* ---------- GitHub : étoiles et dernière version ---------- */
  fetch("https://api.github.com/repos/marqcom/Balise").then(r => r.ok && r.json()).then(d => {
    if (d && d.stargazers_count != null) {
      const el = $("#ghStars");
      el.textContent = "★ " + d.stargazers_count;
      el.hidden = false;
    }
  }).catch(() => {});
  fetch("https://api.github.com/repos/marqcom/Balise/releases/latest").then(r => r.ok && r.json()).then(d => {
    if (d && d.tag_name) $("#heroVersion").textContent = d.tag_name;
  }).catch(() => {});

  /* ---------- Démarrage ---------- */
  let initial = "fr";
  try { initial = localStorage.getItem("balise-lang") || ((navigator.language || "fr").toLowerCase().startsWith("fr") ? "fr" : "en"); } catch (e) {}
  applyLang(initial);
})();
