(() => {
  "use strict";
  const app = document.getElementById("app");
  const hero = document.getElementById("hero");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const parse = t => { const [m, s] = String(t).split(":").map(Number); return m * 60 + s; };

  const state = {
    t: parse("12:47"), start: parse("12:40"), end: parse("13:18"),
    loop: true, speed: 1, entire: false, mirror: false, playing: false,
    fav: true, status: "cours",
  };
  const STATUS = {
    apprendre: ["À apprendre", "var(--ink-3)"],
    cours: ["En cours", "var(--kai)"],
    retravailler: ["À retravailler", "var(--amber)"],
    maitrise: ["Maîtrisé", "var(--tatami)"],
  };

  /* ---------- thème ---------- */
  const requested = new URLSearchParams(location.search).get("theme");
  if (requested === "light" || requested === "dark") document.documentElement.dataset.theme = requested;
  const currentTheme = () => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  function syncThemeButtons() {
    $$("[data-theme-set]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.themeSet === currentTheme())));
  }
  syncThemeButtons();

  /* ---------- temps et transport ---------- */
  function paintTime() {
    const p = clamp((state.t - state.start) / Math.max(1, state.end - state.start) * 100, 0, 100);
    $("#heroClock").textContent = fmt(state.t);
    $("#miniClock").textContent = fmt(state.t);
    $("#miniEnd").textContent = fmt(state.end);
    $("#miniMode").textContent = state.loop ? "Boucle" : "Lecture";
    $("#scrubFill").style.width = p + "%";
    $("#scrubKnob").style.left = p + "%";
    $("#miniFill").style.width = p + "%";
  }
  function paintPlaying() {
    document.body.classList.toggle("is-playing", state.playing);
    hero.classList.toggle("is-playing", state.playing);
    $$("[data-act=play]").forEach(b => b.setAttribute("aria-label", state.playing ? "Pause" : "Lecture"));
  }
  let tick = null;
  function stop() { if (tick) clearInterval(tick); tick = null; }
  function playTimer() {
    stop();
    if (!state.playing) return;
    tick = setInterval(() => {
      state.t += 1;
      if (state.t >= state.end) {
        if (state.loop) state.t = state.start;
        else { state.t = state.end; state.playing = false; paintPlaying(); stop(); }
      }
      paintTime();
    }, 1000 / state.speed);
  }
  function setPlaying(on) { state.playing = on; paintPlaying(); playTimer(); }
  function seek(t, announce) {
    state.t = clamp(t, state.start, state.end);
    paintTime();
    if (announce) toast(announce);
  }

  /* ---------- favoris, statut, contrôles ---------- */
  function setFav(on) {
    state.fav = on;
    $$("[data-act=fav]").forEach(b => {
      b.setAttribute("aria-pressed", String(on));
      b.setAttribute("aria-label", on ? "Retirer des favoris" : "Ajouter aux favoris");
    });
    toast(on ? "Fiche gardée dans tes favoris" : "Retirée de tes favoris");
  }
  function setStatus(st) {
    state.status = st;
    const [label, color] = STATUS[st];
    $$(".status-tile").forEach(b => {
      const on = b.dataset.status === st;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", String(on));
    });
    const pill = $("#sectionStatus");
    pill.innerHTML = `<i></i>${label}`;
    pill.style.color = color;
    pill.style.background = `color-mix(in srgb, ${color} 10%, transparent)`;
    $("#dockStatus").textContent = label;
    $("#dockDot").dataset.st = st;
    toast(`Statut : ${label.toLowerCase()}`);
  }
  function setTool(btn, on) {
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", String(on));
  }
  function setSpeed() {
    state.speed = state.speed === 1 ? .75 : state.speed === .75 ? .5 : 1;
    const btn = $("[data-speed]");
    btn.textContent = String(state.speed).replace(".", ",") + "×";
    btn.setAttribute("aria-label", `Vitesse ${state.speed} fois`);
    if (state.playing) playTimer();
    toast(`Vitesse ${String(state.speed).replace(".", ",")}×`);
  }

  /* ---------- navigation ---------- */
  function scrollToId(id, smooth) {
    const el = document.getElementById(id);
    if (!el) return;
    const offset = ($("#mini")?.offsetHeight || 54) + 49 + 13;
    const top = el.getBoundingClientRect().top - app.getBoundingClientRect().top + app.scrollTop - offset;
    app.scrollTo({ top: Math.max(0, top), behavior: smooth && !reduced ? "smooth" : "auto" });
    if (id === "pratique") app.scrollBy({ top: 2, behavior: "auto" });
  }
  function setDocked() {
    const on = app.scrollTop > hero.offsetHeight - 72;
    document.body.classList.toggle("docked", on);
  }
  let ticking = false;
  function spy() {
    const y = app.getBoundingClientRect().top;
    let active = "essentiel";
    $$(".sec").forEach(sec => {
      if (sec.getBoundingClientRect().top - y < 150) active = sec.id;
    });
    $$(".chapters a").forEach(a => {
      if (a.getAttribute("href") === "#" + active) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }
  app.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { setDocked(); spy(); ticking = false; });
  }, { passive: true });

  /* ---------- toast ---------- */
  let toastT = null;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove("show"), 2100);
  }

  /* ---------- feuille ---------- */
  const sheet = $("#sheet"), scrim = $("#scrim"), sheetBody = $("#sheetBody");
  let lastFocus = null;
  function sheetShell(title, kicker, sub, body) {
    return `<div class="sheet-pad"><div class="sheet-head"><div><span class="micro">${kicker}</span><h2 id="sheetTitle">${title}</h2></div>
      <button class="sheet-close" type="button" data-close aria-label="Fermer"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      ${sub ? `<p class="sheet-sub">${sub}</p>` : ""}<div class="sheet-rule"></div>${body}</div>`;
  }
  function sheetAdjust() {
    const body = `
      <div class="range-visual" aria-hidden="true"><span class="rv-track"></span><span class="rv-span"></span><span class="rv-knob l"></span><span class="rv-knob r"></span>
        <span class="rv-label l">${fmt(state.start)}</span><span class="rv-label r">${fmt(state.end)}</span></div>
      <div class="adjust-row"><div class="adjust-copy"><b>Début</b><small>${fmt(state.start)}</small></div>
        <div class="stepper">${[-5,-1,1,5].map(d => `<button type="button" data-adj="start" data-d="${d}">${d>0?"+":"−"}${Math.abs(d)} s</button>`).join("")}</div></div>
      <div class="adjust-row"><div class="adjust-copy"><b>Fin</b><small>${fmt(state.end)}</small></div>
        <div class="stepper">${[-5,-1,1,5].map(d => `<button type="button" data-adj="end" data-d="${d}">${d>0?"+":"−"}${Math.abs(d)} s</button>`).join("")}</div></div>
      <button class="btn-block" type="button" data-close>${svgCheck()}Garder cet extrait</button>
      <button class="btn-line" type="button" data-reset>Revenir aux temps de la fiche</button>`;
    openSheet(sheetShell("Ajuster l’extrait", "Lecteur", `La boucle va de ${fmt(state.start)} à ${fmt(state.end)}. Règle-la au plus près du geste.`, body));
  }
  function sheetSource() {
    const body = `<ul class="src-list">
      <li><button type="button" data-step="12:41">12:41</button><span><b>« Turn the corner before you put your weight in. »</b><br>Il montre l’angle avec la main droite, puis engage l’épaule.</span></li>
      <li><button type="button" data-step="12:47">12:47</button><span><b>« Keep your elbow in the pocket. »</b><br>Le coude reste collé à la hanche pendant tout le passage.</span></li>
      <li><button type="button" data-step="12:56">12:56</button><span><b>« Now you’re outside. »</b><br>Il verrouille la hanche et passe côté faible.</span></li>
    </ul><button class="btn-block" type="button" data-close>Fermer</button>`;
    openSheet(sheetShell("La source", "Vérification", "Ce que dit l’instructeur, mot à mot, pendant l’extrait.", body));
  }
  function sheetRevision() {
    const body = `<p class="sheet-sub" style="font-size:15px;color:var(--ink)">Sans la fiche : quel est le premier contrôle qui déclenche le passage extérieur ?</p>
      <div class="sheet-rule"></div>
      <button class="btn-block" type="button" data-rev="facile">Je le retrouve facilement</button>
      <button class="btn-line" type="button" data-rev="moyen">Avec un peu d’hésitation</button>
      <button class="btn-line" type="button" data-rev="difficile">Je ne sais plus</button>`;
    openSheet(sheetShell("Réviser", "Mémorisation", "", body));
  }
  function openSheet(html) {
    lastFocus = document.activeElement;
    sheetBody.innerHTML = html;
    scrim.hidden = false; sheet.hidden = false;
    requestAnimationFrame(() => { scrim.classList.add("show"); sheet.classList.add("open"); });
    app.style.overflow = "hidden";
    setTimeout(() => $(".sheet-close", sheet)?.focus(), 60);
  }
  function closeSheet() {
    sheet.classList.remove("open"); scrim.classList.remove("show");
    app.style.overflow = "";
    setTimeout(() => { sheet.hidden = true; scrim.hidden = true; }, 320);
    lastFocus?.focus?.();
  }
  scrim.addEventListener("click", closeSheet);
  addEventListener("keydown", e => { if (e.key === "Escape" && !sheet.hidden) closeSheet(); });

  function svgCheck() { return `<svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5"/></svg>`; }

  /* ---------- révélation ---------- */
  if (!reduced && "IntersectionObserver" in window) {
    document.documentElement.classList.add("js");
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { root: app, threshold: .08 });
    $$(".reveal").forEach(el => io.observe(el));
  }

  /* ---------- interactions ---------- */
  document.addEventListener("click", e => {
    const theme = e.target.closest("[data-theme-set]");
    if (theme) {
      document.documentElement.dataset.theme = theme.dataset.themeSet;
      syncThemeButtons();
      toast(theme.dataset.themeSet === "light" ? "Thème clair : papier de dojo" : "Thème sombre : sumi");
      return;
    }
    const close = e.target.closest("[data-close]");
    if (close) { closeSheet(); return; }
    const reset = e.target.closest("[data-reset]");
    if (reset) { state.start = parse("12:40"); state.end = parse("13:18"); state.t = parse("12:47"); paintTime(); sheetAdjust(); toast("Extrait d’origine rétabli"); return; }
    const adj = e.target.closest("[data-adj]");
    if (adj) {
      const side = adj.dataset.adj, d = +adj.dataset.d;
      if (side === "start") state.start = clamp(state.start + d, 0, state.end - 2);
      else state.end = clamp(state.end + d, state.start + 2, 4000);
      state.t = clamp(state.t, state.start, state.end);
      paintTime(); sheetAdjust();
      const deck = $(".deck-range"); if (deck) deck.innerHTML = `${fmt(state.start)} <i>→</i> ${fmt(state.end)}`;
      $(".deck-dur").textContent = `${state.end - state.start} s`;
      return;
    }
    const rev = e.target.closest("[data-rev]");
    if (rev) { closeSheet(); toast(`Révision enregistrée : ${rev.dataset.rev}`); return; }
    const step = e.target.closest("[data-step]");
    if (step) {
      if (!sheet.hidden) closeSheet();
      const t = parse(step.dataset.step);
      seek(t, `Lecture à ${fmt(t)}`);
      setPlaying(true);
      $$(".step").forEach(li => li.classList.toggle("is-active", li.contains(step)));
      return;
    }
    const sheetBtn = e.target.closest("[data-sheet]");
    if (sheetBtn) {
      const kind = sheetBtn.dataset.sheet;
      if (kind === "adjust") sheetAdjust();
      else if (kind === "source") sheetSource();
      else if (kind === "revision") sheetRevision();
      return;
    }
    const scroll = e.target.closest("[data-scroll]");
    if (scroll) {
      if (scroll.dataset.scroll === "top") app.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      else scrollToId(scroll.dataset.scroll, true);
      return;
    }
    const toastBtn = e.target.closest("[data-toast]");
    if (toastBtn) { toast(toastBtn.dataset.toast); return; }
    const tile = e.target.closest("[data-status]");
    if (tile) { setStatus(tile.dataset.status); return; }
    const seg = e.target.closest(".seg button");
    if (seg) {
      $$("button", seg.parentElement).forEach(b => b.setAttribute("aria-pressed", String(b === seg)));
      const dim = seg.closest(".dim");
      const idx = [...seg.parentElement.children].indexOf(seg);
      if (dim) $$(".meter i", dim).forEach((bar, i) => bar.classList.toggle("on", i <= idx));
      const name = dim?.querySelector("b")?.textContent || "Réponse";
      toast(`${name} : ${seg.textContent.trim().toLowerCase()}`);
      return;
    }
    const toggle = e.target.closest("[data-toggle]");
    if (toggle) {
      const k = toggle.dataset.toggle, on = toggle.getAttribute("aria-pressed") !== "true";
      setTool(toggle, on);
      if (k === "loop") { state.loop = on; paintTime(); toast(on ? "Boucle activée" : "Boucle désactivée"); }
      if (k === "mirror") { state.mirror = on; hero.classList.toggle("is-mirror", on); toast(on ? "Miroir : gauche et droite inversés" : "Miroir désactivé"); }
      if (k === "entire") { state.entire = on; toast(on ? "Vidéo entière" : "Extrait seulement"); }
      if (k === "pip") toast(on ? "Petite fenêtre : disponible avec une vidéo du téléphone" : "Petite fenêtre fermée");
      return;
    }
    if (e.target.closest("[data-speed]")) { setSpeed(); return; }
    const act = e.target.closest("[data-act]");
    if (!act) return;
    switch (act.dataset.act) {
      case "fav": setFav(!state.fav); break;
      case "play": setPlaying(!state.playing); break;
      case "seek": seek(state.t + (+act.dataset.d || 0), `${(+act.dataset.d) > 0 ? "+" : "−"}5 s`); break;
      case "back": toast("Retour au cours — navigation existante"); break;
      case "full": toast("Plein écran : paysage et commandes sur la vidéo"); break;
    }
  });

  const note = $("#note");
  let noteT = null;
  note.addEventListener("input", () => {
    const saved = $("#saved");
    saved.style.opacity = ".35";
    clearTimeout(noteT);
    noteT = setTimeout(() => { saved.style.opacity = "1"; saved.innerHTML = `${svgCheck()}Enregistré`; }, 500);
  });

  // état initial
  paintTime(); paintPlaying();
  $$(".status-tile").forEach(b => b.setAttribute("aria-pressed", String(b.classList.contains("is-on"))));
  setDocked(); spy();

  window.maquette = { state, scrollToId, openSheet, closeSheet, sheetAdjust, sheetSource, sheetRevision, setStatus, setFav };
})();
