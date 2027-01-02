/* ==========================================================================
   THIỆP CƯỚI ĐIỆN TỬ — CHẾ ĐỘ KHÁCH XEM (READ-ONLY)
   Chủ web chỉ cần chép & đổi tên file vào thư mục media/ là web tự cập nhật!
   ========================================================================== */

(function () {
  "use strict";

  const state = window.DEFAULT_WEDDING_CONFIG;
  const scope = state.shop ? "_"+state.shop.scope : "";
  const RSVP_KEY = "hn_th_wedding_rsvps_v2"+scope;
  const GUEST_SESSION_KEY = "hn_th_wedding_guest_v2"+scope;
  let guestInfo = { name: "", side: "groom" };
  let rsvps = [];
  let galleryPhotos = [];
  let currentLightboxIndex = 0;

  // Audio state
  let audioCtx = null;
  let masterGain = null;
  let musicTimer = null;
  let isMusicPlaying = false;
  let localAudioEl = null;
  let hasCustomMp3 = false;

  // Film slideshow state
  let hasCustomVideo = false;
  let cinemaSlideIndex = 0;
  let cinemaTimer = null;
  let isCinemaPlaying = true;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function showToast(message) {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toast.classList.remove("show"), 2900);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function getByPath(obj, path) {
    return path.split(".").reduce((acc, part) => (acc ? acc[part] : undefined), obj);
  }

  // Kiểm tra file có tồn tại trong thư mục media/ hay không
  async function fileExists(url) {
    if(Folio.pages)return false;
    try {
      const res = await fetch(url, { method: "HEAD", cache: "no-store" });
      return res.ok;
    } catch {
      return false;
    }
  }

  // ------------------------------------------------------------------------
  // TỰ ĐỘNG PHÁT HIỆN ẢNH QR, VIDEO & NHẠC TRONG media/
  // ------------------------------------------------------------------------
  async function detectQr(candidates, imgSel, placeholderSel) {
    const img = $(imgSel);
    const placeholder = $(placeholderSel);
    if (!img || !placeholder) return;

    for (const url of candidates) {
      if (await fileExists(url)) {
        img.src = url;
        img.hidden = false;
        placeholder.hidden = true;
        return;
      }
    }
    img.hidden = true;
    placeholder.hidden = false;
  }

  async function detectCustomAudio() {
    if (state.shop?.music==="off" || (state.shop?.music==="upload" && !state.shop.mp3)) {
      $("#toggleMusicBtn").hidden=true;
      return;
    }
    if (state.shop?.music && !state.shop.mp3) return;
    const mp3Url = state.shop?.mp3 || "media/7-nhac-nen/nhac-cuoi.mp3";
    if (state.shop?.mp3 || await fileExists(mp3Url)) {
      hasCustomMp3 = true;
      localAudioEl = new Audio(mp3Url);
      localAudioEl.loop = true;
      if(state.shop) InviteEditions.followAudio(localAudioEl);
      localAudioEl.volume = 0.7;
    }
  }

  async function detectAlbumPhotos() {
    const basePhotos = (state.gallery.photos || []).map((p) => ({ ...p }));
    const detected = [...basePhotos];

    // Tự động tìm thêm 7.jpg ... 24.jpg trong media/4-album/
    for (let i = basePhotos.length + 1; !state.shop && i <= 24; i++) {
      const candidateJpg = `media/4-album/${i}.jpg`;
      if (await fileExists(candidateJpg)) {
        detected.push({ id: `auto_${i}`, src: candidateJpg, caption: `Khoảnh khắc ${i}` });
      } else {
        const candidatePng = `media/4-album/${i}.png`;
        if (await fileExists(candidatePng)) {
          detected.push({ id: `auto_${i}`, src: candidatePng, caption: `Khoảnh khắc ${i}` });
        } else {
          break;
        }
      }
    }
    galleryPhotos = detected;
    renderGallery();
  }

  // ------------------------------------------------------------------------
  // AUDIO ENGINE (MP3 TRONG media/7-nhac-nen/ HOẶC CANON IN D PIANO)
  // ------------------------------------------------------------------------
  function ensureAudioCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) {
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.65;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playSfx(type = "chime") {
    if(state.shop?.teaser)return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const tone = (freq, start, dur, vol = 0.05, oscType = "sine") => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = oscType;
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(vol, start + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.05);
    };

    if (type === "open") {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        tone(f, now + i * 0.085, 1.35, 0.045, "triangle");
      });
    } else if (type === "success") {
      tone(587.33, now, 0.5, 0.042, "sine");
      tone(880.0, now + 0.1, 0.75, 0.048, "triangle");
    } else {
      tone(783.99, now, 0.35, 0.028, "sine");
      tone(1174.66, now + 0.05, 0.4, 0.02, "sine");
    }
  }

  function playMusic() {
    if(state.shop?.teaser)return;
    if (isMusicPlaying || state.shop?.music==="off") return;
    if (state.shop?.music && !hasCustomMp3) {
      if(state.shop.music==="upload") return;
      weddingPlayer.start(state.shop.music);
      isMusicPlaying=true;
      $("#toggleMusicBtn").classList.add("is-playing");
      return;
    }

    if (hasCustomMp3 && localAudioEl) {
      localAudioEl
        .play()
        .then(() => {
          isMusicPlaying = true;
          $("#toggleMusicBtn").classList.add("is-playing");
        })
        .catch(() => {});
      return;
    }

    const ctx = ensureAudioCtx();
    if (!ctx) return;

    const delay = ctx.createDelay();
    delay.delayTime.value = 0.34;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.32;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1800;

    delay.connect(filter);
    filter.connect(feedback);
    feedback.connect(delay);
    filter.connect(wet);
    wet.connect(masterGain);

    const chords = [
      { bass: 146.83, notes: [293.66, 369.99, 440.0, 587.33] },
      { bass: 110.0, notes: [220.0, 277.18, 329.63, 554.37] },
      { bass: 123.47, notes: [246.94, 293.66, 369.99, 493.88] },
      { bass: 92.5, notes: [277.18, 369.99, 440.0, 440.0] },
      { bass: 98.0, notes: [196.0, 293.66, 392.0, 493.88] },
      { bass: 146.83, notes: [293.66, 369.99, 440.0, 587.33] },
      { bass: 98.0, notes: [196.0, 246.94, 293.66, 392.0] },
      { bass: 110.0, notes: [220.0, 329.63, 440.0, 554.37] },
    ];

    let bar = 0;
    let beat = 0;

    const trigger = (freq, start, dur, amp, type = "triangle") => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(amp, start + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(masterGain);
      gain.connect(delay);
      osc.start(start);
      osc.stop(start + dur + 0.08);
    };

    const tick = () => {
      if (!isMusicPlaying) return;
      const chord = chords[bar % chords.length];
      const now = ctx.currentTime;
      if (beat === 0) trigger(chord.bass, now, 3.0, 0.052, "sine");
      const n = chord.notes[beat % chord.notes.length];
      trigger(n, now, 1.85, 0.04, "triangle");
      if (beat === 2) trigger(n * 2, now + 0.25, 1.5, 0.02, "sine");
      beat++;
      if (beat >= 4) {
        beat = 0;
        bar++;
      }
    };

    isMusicPlaying = true;
    $("#toggleMusicBtn").classList.add("is-playing");
    tick();
    musicTimer = setInterval(tick, 660);
  }

  function stopMusic() {
    isMusicPlaying = false;
    weddingPlayer.stop();
    clearInterval(musicTimer);
    if (localAudioEl) localAudioEl.pause();
    $("#toggleMusicBtn").classList.remove("is-playing");
  }

  // ------------------------------------------------------------------------
  // THEME SWITCHER (CHỈ ĐỔI GÓC NHÌN CHO KHÁCH, KHÔNG SỬA DỮ LIỆU)
  // ------------------------------------------------------------------------
  function applyTheme(themeName, notify = false) {
    document.documentElement.setAttribute("data-theme", themeName);
    if(state.shop){
      const paper=state.shop.paper;
      const palette=themeName==="shop"
        ? {pen:paper.ink,plate:paper.metal,vellum:paper.paper,silk:paper.silk}
        : {pen:"var(--primary-dark)",plate:"var(--accent)",vellum:"var(--bg-alt)",silk:"var(--accent-soft)"};
      for(const [key,value] of Object.entries(palette))document.documentElement.style.setProperty("--"+key,value);
    }
    $$(".theme-option").forEach((btn) => {
      const selected=btn.dataset.setTheme===themeName;
      btn.classList.toggle("active",selected);
      btn.setAttribute("aria-pressed",String(selected));
    });
    if (notify) {
      playSfx("chime");
      showToast(`Đã đổi tông màu hiển thị.`);
    }
  }

  // ------------------------------------------------------------------------
  // RENDER STATIC CONFIG CONTENT
  // ------------------------------------------------------------------------
  function renderFields() {
    $$("[data-field]").forEach((el) => {
      const val = getByPath(state, el.dataset.field);
      if (val !== undefined) el.textContent = val;
    });
    if(state.shop && state.hero.summary.includes(" | ")){
      const [date,...extra]=state.hero.summary.split(" | ");
      const detail=document.createElement("span");
      detail.textContent=extra.join(" · ");
      $("#hero .hero-summary").replaceChildren(date,detail);
    }
    document.title = `${state.hero.coupleNames} • Thiệp Cưới ${state.envelope.dateText.replace(/\s*•\s*/g, ".")}`;
  }

  function renderTimeline() {
    const container = $("#timelineContainer");
    if (!container) return;
    container.innerHTML = (state.story.milestones || [])
      .map((m, idx) => {
        const reverse = idx % 2 === 1 ? "is-reverse" : "";
        return `
          <article class="timeline-item ${reverse} reveal">
            <span class="timeline-dot" aria-hidden="true"></span>
            <div class="timeline-media">
              <img src="${escapeHtml(m.image)}" alt="${escapeHtml(m.title)}" loading="lazy" />
            </div>
            <div class="timeline-content">
              <span class="timeline-date">${escapeHtml(m.date)}</span>
              <h3>${escapeHtml(m.title)}</h3>
              <p>${escapeHtml(m.description)}</p>
            </div>
          </article>
        `;
      })
      .join("");
    Atelier.storyPages(container,state.shop);
    observeReveals();
  }

  function renderEvents() {
    const container = $("#eventsContainer");
    if (!container) return;
    const icons = [
      `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/></svg>`,
      `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/></svg>`,
      `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 22h8M12 15v7M6 3h12l-1.5 6.5A4.5 4.5 0 0 1 12 15a4.5 4.5 0 0 1-4.5-5.5L6 3z"/></svg>`,
    ];

    container.innerHTML = (state.events.items || [])
      .map(
        (ev, idx) => `
        <article class="event-card reveal">
          <span class="event-badge">${escapeHtml(ev.badge)}</span>
          <div class="event-icon">${icons[idx % icons.length]}</div>
          <h3>${escapeHtml(ev.title)}</h3>
          <p class="event-time">${escapeHtml(ev.time)}</p>
          <p class="event-location">${escapeHtml(ev.location)}</p>
          <div class="event-actions">
            <a href="${escapeHtml(ev.mapUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
              ${escapeHtml(ev.buttonText || "Xem bản đồ chỉ đường")}
            </a>
            <button type="button" class="btn btn-outline btn-sm toggle-map-btn" data-map-query="${escapeHtml(ev.location)}">
              Bản đồ trực tiếp
            </button>
            <button type="button" class="btn btn-outline btn-sm add-calendar-btn" data-event-index="${idx}">
              Lưu vào lịch (.ics)
            </button>
          </div>
          <div class="event-map-wrap" hidden></div>
        </article>
      `
      )
      .join("");

    if(state.shop){
      const paper=state.shop.paper;
      $$(".event-card",container).forEach((card,i)=>{
        Atelier.dateCard(card,paper,state.events.items[i].isoStart,state.shop.language==="en");
      });
    }
    $$(".add-calendar-btn", container).forEach((btn) => {
      btn.addEventListener("click", () => {
        const ev = state.events.items[Number(btn.dataset.eventIndex)];
        if (ev) downloadIcs(ev);
      });
    });

    $$(".toggle-map-btn", container).forEach((btn) => {
      btn.addEventListener("click", () => {
        const wrap = btn.closest(".event-card").querySelector(".event-map-wrap");
        if (!wrap) return;
        const willShow = wrap.hidden;
        if (willShow && !wrap.firstChild) {
          const q = encodeURIComponent(btn.dataset.mapQuery || "");
          wrap.innerHTML = `<iframe title="Bản đồ ${escapeHtml(btn.dataset.mapQuery)}" loading="lazy" referrerpolicy="no-referrer" style="width:100%;height:220px;border:0;border-radius:12px;margin-top:12px" src="https://maps.google.com/maps?q=${q}&z=15&output=embed"></iframe>`;
        }
        wrap.hidden = !willShow;
        btn.textContent = willShow ? "Ẩn bản đồ" : "Bản đồ trực tiếp";
      });
    });

    observeReveals();
  }

  function downloadIcs(ev) {
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Wedding Invitation//VI",
      "BEGIN:VEVENT",
      `DTSTART${ev.allDay ? ";VALUE=DATE" : ""}:${ev.isoStart}`,
      ...(ev.isoEnd ? [`DTEND:${ev.isoEnd}`] : []),
      `SUMMARY:${ev.title} - ${state.hero.coupleNames}`,
      `LOCATION:${ev.location}`,
      `DESCRIPTION:${state.hero.quote}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${ev.title.toLowerCase().replace(/\s+/g, "-")}.ics`;
    a.click();
    URL.revokeObjectURL(a.href);
    playSfx("success");
    showToast("Đã tải sự kiện vào lịch của bạn!");
  }

  function renderConcierge() {
    const dcGrid = $("#dressCodeGrid");
    if (dcGrid && state.dressCode?.palette) {
      dcGrid.innerHTML = state.dressCode.palette
        .map(
          (c) => `
          <div class="swatch-card">
            <div class="swatch-circle" style="background: ${escapeHtml(c.hex)};"></div>
            <span class="swatch-name">${escapeHtml(c.name)}</span>
            <span class="swatch-desc">${escapeHtml(c.desc)}</span>
          </div>
        `
        )
        .join("");
    }

    const cGrid = $("#conciergeGrid");
    if (cGrid && state.concierge?.items) {
      cGrid.innerHTML = state.concierge.items
        .map(
          (it, idx) => `
          <article class="concierge-card reveal">
            <span class="concierge-num">0${idx + 1}</span>
            <h3>${escapeHtml(it.title)}</h3>
            <p>${escapeHtml(it.detail)}</p>
            <span class="concierge-meta">${escapeHtml(it.meta)}</span>
          </article>
        `
        )
        .join("");
    }
    observeReveals();
  }

  function renderGallery() {
    const grid = $("#galleryGrid");
    if (!grid) return;
    grid.innerHTML = galleryPhotos
      .map(
        (p, idx) => `
        <div class="gallery-item reveal" data-gallery-idx="${idx}">
          <img src="${escapeHtml(p.src)}" alt="${escapeHtml(p.caption || "Ảnh cưới")}" loading="lazy" />
          <div class="gallery-caption">${escapeHtml(p.caption || "")}</div>
        </div>
      `
      )
      .join("");

    if(!state.shop?.inviteKey || state.shop.album){
      Atelier.signatureSpread(grid,galleryPhotos,openLightbox,state.envelope.dateText);
    }
    Atelier.renderPrintAlbum(grid,galleryPhotos,openLightbox);
    const closing=$("#closingPortrait");
    if(closing && galleryPhotos.length){
      closing.src=galleryPhotos[galleryPhotos.length-1].src;
      closing.onerror=()=>closing.remove();
    }
    $$(".gallery-item", grid).forEach((item) => {
      item.tabIndex=0;
      item.setAttribute("role","button");
      item.addEventListener("keydown",event=>{
        if(event.key==="Enter"||event.key===" "){
          event.preventDefault();
          item.click();
        }
      });
      item.addEventListener("click", () => openLightbox(Number(item.dataset.galleryIdx)));
    });

    observeReveals();
    if (state.shop?.tier?.video!==false && !hasCustomVideo && !toEmbedUrl(state.film?.videoUrl || "")) {
      buildCinemaSlideshow();
    }
  }

  // ------------------------------------------------------------------------
  // 0. GUEST GATE & 3D ENVELOPE
  // ------------------------------------------------------------------------
  function sideDisplayLabel(side) {
    if (side === "bride") return `Khách quý của Cô dâu ${state.invitation.brideFamily.fullName}`;
    if (side === "both") return `Bạn thân của ${state.hero.coupleNames}`;
    return `Khách quý của Chú rể ${state.invitation.groomFamily.fullName}`;
  }

  function applyGuestPersonalization() {
    const greetEl = $("#envelopeGuestGreeting");
    const subEl = $("#envelopeGuestSub");
    const rsvpName = $("#rsvpName");
    $(".env-card-kicker").textContent = guestInfo.name && guestInfo.name.length <= 36
      ? "Kính mời " + guestInfo.name
      : state.envelope.label;

    if (rsvpName) rsvpName.value = guestInfo.name;
    $("#rsvpForm").elements.side.value = {
      both: "Bạn chung", bride: "Nhà Gái", groom: "Nhà Trai"
    }[guestInfo.side] || "Bạn chung";
    if (guestInfo.name) {
      if (greetEl) greetEl.textContent = `Trân trọng kính mời: ${guestInfo.name}`;
      if (subEl) subEl.textContent = sideDisplayLabel(guestInfo.side);
    } else {
      if (greetEl) greetEl.textContent = state.envelope.label;
      if (subEl) subEl.textContent = "";
    }
  }

  function initEnvelope() {
    const gate = $("#guestGateScreen");
    const gateForm = $("#guestGateForm");
    const gateInput = $("#gateGuestName");
    const screen = $("#envelopeScreen");
    const wrapper = $("#envelopeWrapper");
    const openBtn = $("#openEnvelopeBtn");
    const reopenBtn = $("#reopenEnvelopeBtn");
    const changeGuestBtn = $("#changeGuestBtn");



    const names = $("#coverNames");
    const parts = state.hero.coupleNames.split("&");
    if (parts.length === 2) {
      const amp = document.createElement("i");
      amp.textContent = "&";
      names.replaceChildren(parts[0], amp, parts[1]);
    }
    const photos = [...new Set([state.hero.backgroundImage, ...state.story.milestones.map(m => m.image)].filter(Boolean))].slice(0, 3);
    const slides = $("#coverSlides");
    const photo = $("#coverPhoto");
    photo.src = photos[0];
    document.addEventListener("coverchange", () => {
      clearTimeout(slideTimer);
      photos[0] = state.hero.backgroundImage;
      activeSlide = 0;
      photo.src = photos[0];
      for (const [index, dot] of Array.from(slides.children).entries()) {
        dot.setAttribute("aria-pressed", index === 0);
      }
    });
    let activeSlide = 0;
    let slideTimer;
    function scheduleSlide() {
      clearTimeout(slideTimer);
      if (state.shop?.customPhoto || photos.length < 2 || gate.classList.contains("is-hidden") || !weddingMotion.enabled || document.hidden) return;
      slideTimer = setTimeout(() => showSlide((activeSlide + 1) % photos.length), 7200);
    }
    async function showSlide(i) {
      activeSlide = i;
      for (const [index, item] of Array.from(slides.children).entries()) {
        item.setAttribute("aria-pressed", index === i);
      }
      scheduleSlide();
      const next = new Image();
      next.src = photos[i];
      try { await next.decode(); } catch { return; }
      if (i !== activeSlide || photo.src === next.src) return;
      if (weddingMotion.enabled) {
        const old = photo.cloneNode();
        old.removeAttribute("id");
        old.alt = "";
        old.style.transform = getComputedStyle(photo).transform;
        photo.after(old);
        old.animate([{opacity:1},{opacity:0}], {duration:1050,fill:"forwards"}).onfinish = () => old.remove();
      }
      photo.src = next.src;
      photo.getAnimations().forEach(animation => animation.currentTime = 0);
    }
    new MutationObserver(scheduleSlide).observe(gate, {attributes:true, attributeFilter:["class"]});
    document.addEventListener("visibilitychange", scheduleSlide);
    $("#motionToggle").addEventListener("click", scheduleSlide);
    scheduleSlide();
    if (photos.length > 1) photos.forEach((src, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("aria-label", "Ảnh bìa " + (i + 1));
      dot.setAttribute("aria-pressed", i === 0);
      dot.addEventListener("click", () => showSlide(i));
      slides.append(dot);
    });

    function lockPage(locked) {
      for (const element of document.body.children) {
        if (element !== gate && element !== screen && element.id !== "motionToggle") element.inert = locked;
      }
      document.body.classList.toggle("envelope-locked", locked);
    }
    lockPage(true);
    $("#skipGuest").addEventListener("click", () => {
      guestInfo = {name:state.shop?.guest||"",side:state.shop?.side||"both"};
      applyGuestPersonalization();
      gate.classList.add("is-hidden");
      if(state.shop){
        screen.classList.remove("is-hidden");
        openBtn.click();
        return;
      }
      weddingMotion.burst();
      lockPage(false);
      document.body.classList.add("hero-ready");
      if(!state.shop?.teaser)$("#siteHeader a").focus({ preventScroll: true });
    });

    const params = new URLSearchParams(window.location.search);
    const urlGuest = (params.get("guest") || "").trim();
    const urlSide = params.get("side") || "groom";

    if (urlGuest) {
      guestInfo = { name: urlGuest, side: ["groom", "bride", "both"].includes(urlSide) ? urlSide : "groom" };
      applyGuestPersonalization();
      gate.classList.add("is-hidden");
      screen.classList.remove("is-hidden");
    } else {
      try {
        const saved = sessionStorage.getItem(GUEST_SESSION_KEY);
        if (saved) {
          guestInfo = JSON.parse(saved);
          gateInput.value = guestInfo.name || "";
          gateForm.elements.gateSide.value = guestInfo.side;
        }
      } catch {
        // ignore
      }
      if(state.shop?.guest){
        gateInput.value=state.shop.guest;
        gateForm.elements.gateSide.value=state.shop.side||"both";
      }
      gate.classList.remove("is-hidden");
      screen.classList.add("is-hidden");
    }

    gateForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = (gateInput.value || "").trim();
      if (!name) return;
      const side = gateForm.querySelector('input[name="gateSide"]:checked')?.value || "groom";
      guestInfo = { name, side };
      try {
        sessionStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(guestInfo));
      } catch {
        // ignore
      }
      applyGuestPersonalization();
      gate.classList.add("is-hidden");
      screen.classList.remove("is-hidden");
      openBtn.click();
    });

    changeGuestBtn.addEventListener("click", () => {
      screen.classList.add("is-hidden");
      gate.classList.remove("is-hidden");
      gateInput.value = guestInfo.name || "";
      gateForm.elements.gateSide.value = guestInfo.side;
      gateInput.focus();
    });

    openBtn.addEventListener("click", () => {
      if (wrapper.classList.contains("is-opening")) return;
      wrapper.classList.add("is-opening");
      if(state.shop)screen.dataset.playing=state.shop.opening;
      changeGuestBtn.disabled = true;
      playSfx("open");
      const seal = openBtn.getBoundingClientRect();
      weddingMotion.burst(seal.left + seal.width/2, seal.top + seal.height/2);
      playMusic();

      const finishOpening=()=>{
        clearTimeout(timer);
        document.removeEventListener("motionchange",motionChanged);
        screen.querySelectorAll(".paperOpening,.lensScene,.ceremony").forEach(layer=>layer.remove());
        screen.classList.add("is-hidden");
        changeGuestBtn.disabled = false;
        lockPage(false);
        if(!state.shop?.teaser){
          const hero=$("#hero");
          hero.tabIndex=-1;
          hero.focus({preventScroll:true});
        }
        document.body.classList.add("hero-ready");
        screen.dispatchEvent(new Event("openingfinished"));
      };
      const motionChanged=e=>{if(!e.detail)finishOpening();};
      const timer=setTimeout(finishOpening,weddingMotion.enabled&&!state.shop?.objectOpened?1850:0);
      document.addEventListener("motionchange",motionChanged);
    });

    const previewSection=state.shop?.personal?state.shop.reviewSection:state.shop?.sampleSection;
    if(previewSection){
      gate.classList.add("is-hidden");
      screen.classList.add("is-hidden");
      lockPage(false);
      document.body.classList.add("hero-ready");
      InviteScene.reviewSection(previewSection,true);
    }
    reopenBtn.addEventListener("click", () => {
      applyGuestPersonalization();
      wrapper.classList.remove("is-opening");
      delete screen.dataset.playing;
      screen.classList.remove("is-hidden");
      lockPage(true);
      openBtn.focus();
      playSfx("chime");
    });
  }

  // ------------------------------------------------------------------------
  // FILM / VIDEO (TỰ PHÁT media/6-video/phim-cuoi.mp4, YOUTUBE HOẶC SLIDESHOW)
  // ------------------------------------------------------------------------
  function toEmbedUrl(url) {
    if (!url) return "";
    const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    if (yt) return `https://www.youtube.com/embed/${yt[1]}?rel=0&modestbranding=1`;
    const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
    return "";
  }

  async function initFilmShowcase() {
    if(state.shop?.tier?.video===false || $("#film")?.hidden)return;
    const videoEl = $("#weddingFilmVideo");
    const embedEl = $("#weddingFilmEmbed");
    const slideEl = $("#cinemaSlideshow");
    const heroVideoBg = $("#heroVideoBg");

    const localVideoUrl = state.film?.videoFile || "media/6-video/phim-cuoi.mp4";
    const embedUrl = state.shop ? "" : toEmbedUrl(state.film?.videoUrl || "");

    if (state.shop?.film || (!state.shop && await fileExists(localVideoUrl))) {
      hasCustomVideo = true;
      videoEl.src = localVideoUrl;
      videoEl.hidden = false;
      embedEl.hidden = true;
      slideEl.hidden = true;
      stopCinemaSlideshow();

      if (heroVideoBg && state.film?.useHeroVideo) {
        heroVideoBg.src = localVideoUrl;
        heroVideoBg.hidden = false;
        heroVideoBg.play().catch(() => {});
      }
      return;
    }

    if (embedUrl) {
      embedEl.src = embedUrl;
      embedEl.hidden = false;
      videoEl.hidden = true;
      slideEl.hidden = true;
      stopCinemaSlideshow();
      return;
    }

    videoEl.hidden = true;
    embedEl.hidden = true;
    slideEl.hidden = false;
    buildCinemaSlideshow();

    const playPauseBtn = $("#cinemaPlayPauseBtn");
    const playIcon = $("#cinemaPlayIcon");
    if (playPauseBtn) {
      playPauseBtn.addEventListener("click", () => {
        isCinemaPlaying = !isCinemaPlaying;
        playIcon.textContent = isCinemaPlaying ? "❚❚" : "▶";
        if (isCinemaPlaying) startCinemaSlideshow();
        else stopCinemaSlideshow();
      });
    }
  }

  function buildCinemaSlideshow() {
    const track = $("#cinemaSlidesTrack");
    const dots = $("#cinemaDots");
    const chapter = $("#cinemaChapter");
    if (!track || !dots || !galleryPhotos.length) return;

    cinemaSlideIndex = cinemaSlideIndex % galleryPhotos.length;

    track.innerHTML = galleryPhotos
      .map(
        (p, i) =>
          `<div class="cinema-slide ${i === cinemaSlideIndex ? "is-active" : ""}" style="background-image: url('${escapeHtml(p.src)}');"></div>`
      )
      .join("");

    dots.innerHTML = galleryPhotos
      .map((_, i) => `<button type="button" class="cinema-dot ${i === cinemaSlideIndex ? "is-active" : ""}" data-slide="${i}" aria-label="Cảnh ${i + 1}"></button>`)
      .join("");

    if (chapter) {
      chapter.textContent = `${String(cinemaSlideIndex + 1).padStart(2, "0")} / ${String(galleryPhotos.length).padStart(2, "0")}`;
    }

    $$(".cinema-dot", dots).forEach((dot) => {
      dot.addEventListener("click", () => goToCinemaSlide(Number(dot.dataset.slide)));
    });

    startCinemaSlideshow();
  }

  function goToCinemaSlide(idx) {
    const slides = $$(".cinema-slide");
    const dots = $$(".cinema-dot");
    const chapter = $("#cinemaChapter");
    if (!slides.length) return;
    cinemaSlideIndex = (idx + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle("is-active", i === cinemaSlideIndex));
    dots.forEach((d, i) => d.classList.toggle("is-active", i === cinemaSlideIndex));
    if (chapter) {
      chapter.textContent = `${String(cinemaSlideIndex + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
    }
  }

  function startCinemaSlideshow() {
    stopCinemaSlideshow();
    if (!isCinemaPlaying) return;
    cinemaTimer = setInterval(() => goToCinemaSlide(cinemaSlideIndex + 1), 5600);
  }

  function stopCinemaSlideshow() {
    clearInterval(cinemaTimer);
  }

  // ------------------------------------------------------------------------
  // DOWNLOAD PERSONALIZED INVITATION PNG
  // ------------------------------------------------------------------------
  // The top wedding plan carries the invitation artwork into the guest's saved PNG.
  // Only the local illustration is decoded. Names and venue stay on the canvas.
  async function drawWeddingPrint(ctx,styles) {
    const shop=state.shop;
    const en=shop.language==="en";
    const svg=Folio.signatureFor(shop.id)?Folio.signatureScene(shop.id):Folio.landscape(Folio.journeyFor(shop.id));
    const illustration=new Image();
    illustration.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(
      svg.replace("<svg ",'<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="540" '));
    await Promise.all([illustration.decode(),document.fonts.ready]);
    const ink=styles.getPropertyValue("--pen").trim(),foil=styles.getPropertyValue("--plate").trim();
    const paper=styles.getPropertyValue("--vellum").trim();
    ctx.fillStyle=paper;
    ctx.fillRect(0,0,1080,1480);
    ctx.strokeStyle=foil;
    ctx.lineWidth=3;
    ctx.strokeRect(38,38,1004,1404);
    ctx.lineWidth=1;
    ctx.strokeRect(50,50,980,1380);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(82,82,916,458,[225,225,0,0]);
    ctx.clip();
    ctx.drawImage(illustration,82,82,916,458);
    ctx.restore();
    ctx.stroke();
    ctx.textAlign="center";
    ctx.fillStyle=ink;
    const text=(value,y,size,face="PaperRoman,Georgia,serif")=>{
      ctx.font=size+"px "+face;
      ctx.fillText(value,540,y,872);
    };
    const guest=guestInfo.name||shop.guest;
    text(guest?(en?"With love to ":"Kính mời ")+guest:(en?"SAVE THE DATE":"LỄ THÀNH HÔN"),637,34);
    const names=state.hero.coupleNames.split(/\s*&\s*/);
    if(names.length===2){
      text(names[0],773,97);
      text("&",847,58);
      text(names[1],955,97);
    }else text(state.hero.coupleNames,840,96);
    ctx.fillStyle=foil;
    ctx.fillRect(392,1021,296,3);
    ctx.fillStyle=ink;
    text(state.envelope.dateText,1122,56);
    const venue=shop.venue||(!shop.inviteKey&&!shop.personal?"Diamond Palace · 11:30":"");
    ctx.font="32px Arial,sans-serif";
    const lines=[""];
    for(const word of venue.trim().split(/\s+/)){
      const last=lines.length-1,phrase=(lines[last]+" "+word).trim();
      if(lines[last]&&ctx.measureText(phrase).width>858&&last<4)lines.push(word);
      else lines[last]=phrase;
    }
    lines.forEach((line,i)=>text(line,1212+42*i,32,"Arial,sans-serif"));
  }

  function initDownloadCard() {
    const btn = $("#downloadCardBtn");
    if (!btn) return;
    const illustrated=state.shop?.tier?.liveWedding;
    if(illustrated)btn.textContent=state.shop.language==="en"?"Save illustrated card (PNG)":"Lưu thiệp minh họa (PNG)";
    btn.addEventListener("click", async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1480;
      const ctx = canvas.getContext("2d");

      const styles = getComputedStyle(document.documentElement);
      if(illustrated){
        btn.disabled=true;
        try{
          await drawWeddingPrint(ctx,styles);
          saveInvitation(canvas);
          return;
        }catch{
          // If SVG decoding is unavailable, keep the standard printable invitation.
          ctx.resetTransform();
        }finally{btn.disabled=false}
      }
      const bg = styles.getPropertyValue("--bg").trim() || "#faf7f2";
      const primary = styles.getPropertyValue("--primary").trim() || "#22201e";
      const accent = styles.getPropertyValue("--accent").trim() || "#b89861";
      const muted = styles.getPropertyValue("--text-muted").trim() || "#6f675d";

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.strokeRect(56, 56, 968, 1368);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(72, 72, 936, 1336);

      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(540, 220, 74, 88, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = primary;
      ctx.textAlign = "center";
      ctx.font = '500 54px "Cormorant Garamond", PaperRoman,Georgia, serif';
      ctx.fillText(state.shop?.initials || "N & H", 540, 238);

      ctx.fillStyle = accent;
      ctx.font = '600 24px "Be Vietnam Pro", sans-serif';
      ctx.fillText("SAVE THE DATE", 540, 390);

      ctx.fillStyle = muted;
      ctx.font = 'italic 34px "Cormorant Garamond", PaperRoman,Georgia, serif';
      ctx.fillText(guestInfo.name ? `Trân trọng kính mời: ${guestInfo.name}` : state.envelope.label, 540, 468);

      ctx.fillStyle = primary;
      ctx.font = '400 108px "Great Vibes", cursive';
      ctx.fillText(state.hero.coupleNames, 540, 660, 920);

      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(340, 730);
      ctx.lineTo(740, 730);
      ctx.stroke();

      ctx.fillStyle = primary;
      ctx.font = '600 44px "Playfair Display", PaperRoman,Georgia, serif';
      ctx.fillText(state.envelope.dateText, 540, 825);

      ctx.fillStyle = muted;
      ctx.font = '400 26px "Be Vietnam Pro", sans-serif';
      ctx.fillText(state.shop?.dayLabel || "Chủ Nhật, ngày 18 tháng 04 năm 2027", 540, 892);
      if (!state.shop?.dayLabel) ctx.fillText("Tức ngày 12 tháng 03 năm Đinh Mùi", 540, 936);

      ctx.fillStyle = accent;
      ctx.font = '600 24px "Be Vietnam Pro", sans-serif';
      ctx.fillText(state.shop?.occasion?.toLocaleUpperCase("vi") || "TIỆC CƯỚI CHUNG VUI", 540, 1055);

      ctx.fillStyle = primary;
      ctx.font = '600 32px "Playfair Display", PaperRoman,Georgia, serif';
      ctx.fillText(state.shop?.venue || "Trung tâm Tiệc cưới Diamond Palace", 540, 1110, 900);
      ctx.font = '400 26px "Be Vietnam Pro", sans-serif';
      ctx.fillStyle = muted;
      if (!state.shop?.venue) ctx.fillText("Sảnh Ruby • 11:30", 540, 1156);

      ctx.font = 'italic 30px "Cormorant Garamond", PaperRoman,Georgia, serif';
      ctx.fillStyle = primary;
      ctx.fillText("“Tình yêu không phải là nhìn nhau,", 540, 1275);
      ctx.fillText("mà là cùng nhau nhìn về một hướng.”", 540, 1318);

      saveInvitation(canvas);
    });
    function saveInvitation(canvas){
      const link = document.createElement("a");
      const safeName = (guestInfo.name || "thiep-cuoi").replace(/[^a-zA-Z0-9\u00C0-\u1EF9]+/g, "-");
      link.download = `thiep-cuoi-${safeName}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();

      playSfx("success");
      showToast(state.shop?.language==="en"?"Invitation saved (PNG)":"Đã tải thiệp mời cá nhân hóa (PNG)!");
    }
  }

  // ------------------------------------------------------------------------
  // RSVP & WISHES
  // ------------------------------------------------------------------------
  function loadRsvps() {
    if (state.shop?.inviteKey) {
      window.addEventListener("message", event => {
        if (event.source !== parent || event.origin !== location.origin || event.data?.type !== "nep-wishes") return;
        if (!Array.isArray(event.data.wishes)) return;
        rsvps = event.data.wishes.map(wish => ({
          ...wish,
          time: new Date(wish.created_at.replace(" ", "T")+"Z").toLocaleDateString("vi-VN")
        }));
        renderWishes();
      }, {once:false});
      return;
    }
    try {
      const saved = localStorage.getItem(RSVP_KEY);
      rsvps = saved ? JSON.parse(saved) : [...(state.rsvp.initialWishes || [])];
    } catch {
      rsvps = [...(state.rsvp.initialWishes || [])];
    }
  }

  function renderWishes() {
    const list = $("#wishesList");
    const count = $("#wishesCount");
    if (count) count.textContent = `${rsvps.length} lời chúc`;
    if (!list) return;

    list.innerHTML = rsvps
      .map(
        (w) => `
        <article class="wish-item">
          <div class="wish-item-head">
            <span class="wish-author">${escapeHtml(w.name)}</span>
            <span class="wish-tag">${escapeHtml(w.side)}</span>
          </div>
          <p class="wish-text">${escapeHtml(w.wish || w.attendance)}</p>
          <p class="wish-meta">${state.shop?.inviteKey ? "" : escapeHtml(w.attendance)+" • "+(w.guests ?? 1)+" người • "}${escapeHtml(w.time || "")}</p>
        </article>
      `
      )
      .join("");
  }

  function initRsvpForm() {
    const form = $("#rsvpForm");
    const reply = $("#replyText");
    const copy = $("#copyReply");
    const selector = $("#rsvpGuests");
    form.addEventListener("change", () => {
      selector.disabled = form.elements.attendance.value !== "Sẽ đến chung vui";
    });
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(reply.value);
        showToast("Đã sao chép. Hãy gửi tin nhắn cho cô dâu hoặc chú rể nhé!");
      } catch {
        reply.select();
        showToast("Vui lòng sao chép nội dung đã chọn.");
      }
    });
    const live = Boolean(state.shop?.inviteKey);
    const submit = form.querySelector('[type="submit"]');
    const feedback = form.querySelector("small");
    if (live) {
      selector.options[4].textContent="5 người";
      for(let n=6;n<=20;n++) selector.add(new Option(n+" người",String(n)));
      submit.textContent = "Gửi xác nhận";
      feedback.setAttribute("role", "status");
      feedback.textContent = "Phản hồi sẽ được gửi cho cô dâu chú rể. Lời chúc hiển thị trong sổ lưu bút.";
    }
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = $("#rsvpName").value.trim();
      if (!name) return;

      const phone = $("#rsvpPhone").value.trim();
      const side = form.querySelector('input[name="side"]:checked')?.value || "Nhà Trai";
      const attendance = form.querySelector('input[name="attendance"]:checked')?.value || "Sẽ đến chung vui";
      const guests = selector.disabled ? 0 : Number(selector.value);
      const wish = $("#rsvpWish").value.trim();
      const now = new Date();
      const time = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;

      const message = [name + " (" + side + ")", phone, attendance,
        guests ? "Tổng số: " + selector.selectedOptions[0].textContent : "", wish].filter(Boolean).join("\n");
      if (!window.Atelier?.ready(form,wish) && form.querySelector(".wishPicture"))return;
      if (live) {
        if (submit.disabled) return;
        submit.disabled = true;
        feedback.textContent = "Đang gửi…";
        try {
          const response = await fetch(`shop/api/rsvp/${encodeURIComponent(state.shop.inviteKey)}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, side, attendance, guests, phone, wish, picture:form.wishPicture })
          });
          if (!response.ok){feedback.textContent=(await response.json()).error;return}
        } catch {
          feedback.textContent = "Chưa gửi được. Vui lòng kiểm tra kết nối và thử lại.";
          return;
        } finally {
          submit.disabled = false;
        }
        feedback.textContent = "Đã gửi xác nhận. Cảm ơn bạn!";
      }
      if (!live || wish) rsvps.unshift({ name, side, attendance, guests, wish, time });
      let saved = false;
      if (!live) {
        reply.hidden = copy.hidden = false;
        try {
          localStorage.setItem(RSVP_KEY, JSON.stringify(rsvps));
          saved = true;
        } catch {
          // The guest can still copy their reply in private browsing.
        }
      }
      renderWishes();
      form.reset();
      reply.value = message;
      selector.disabled = false;
      applyGuestPersonalization();
      if (!live) copy.focus();
      playSfx("success");
      weddingMotion.burst();
      if (live) return;
      showToast(saved ? "Đã lưu trên máy. Hãy sao chép để gửi cho hai đứa nhé!" : "Không lưu được trên máy. Bạn vẫn có thể sao chép phản hồi.");
    });
  }

  // ------------------------------------------------------------------------
  // COUNTDOWN, LIGHTBOX, COPY STK
  // ------------------------------------------------------------------------
  function startCountdown() {
    const dEl = $("#cdDays");
    const hEl = $("#cdHours");
    const mEl = $("#cdMinutes");
    const sEl = $("#cdSeconds");
    const units = [dEl,hEl,mEl,sEl];
    const update = () => {
      const previous = units.map(el => el.textContent);
      const target = new Date(state.hero.countdownTarget).getTime();
      const diff = Math.max(0, target - Date.now());
      dEl.textContent = String(Math.floor(diff / 86400000)).padStart(2, "0");
      hEl.textContent = String(Math.floor((diff / 3600000) % 24)).padStart(2, "0");
      mEl.textContent = String(Math.floor((diff / 60000) % 60)).padStart(2, "0");
      sEl.textContent = String(Math.floor((diff / 1000) % 60)).padStart(2, "0");
      if (weddingMotion.enabled && !document.body.classList.contains("envelope-locked") && scrollY < innerHeight) {
        units.forEach((el,i) => {
          if (previous[i] !== el.textContent) el.animate([
            {transform:"perspective(200px) rotateX(-70deg)",opacity:.25},
            {transform:"perspective(200px) rotateX(0)",opacity:1}
          ],{duration:420,easing:"ease-out"});
        });
      }
    };
    update();
    setInterval(update, 1000);
  }

  function openLightbox(index) {
    if (!galleryPhotos.length) return;
    currentLightboxIndex = (index + galleryPhotos.length) % galleryPhotos.length;
    const p = galleryPhotos[currentLightboxIndex];
    const image = $("#lightboxImg");
    image.src = window.Folio?.fullPhoto(p.src) || p.src;
    const modal=$("#lightboxModal");
    image.alt=p.caption || (document.documentElement.lang==="en"?"Wedding photo":"Ảnh cưới");
    modal.querySelector(".photoCount").textContent=(currentLightboxIndex+1)+" / "+galleryPhotos.length;
    for(const arrow of $$(".lightbox-nav",modal))arrow.hidden=galleryPhotos.length<2;
    if (weddingMotion.enabled) image.animate([
      {opacity:0,transform:"scale(.91) translateY(16px)"},
      {opacity:1,transform:"scale(1) translateY(0)"}
    ],{duration:500,easing:"ease-out"});
    $("#lightboxCaption").textContent = p.caption || "";
    if(!modal.open){
      modal.hidden=false;
      modal.showModal();
    }
  }

  function initLightbox() {
    const modal = $("#lightboxModal");
    const move=step=>openLightbox(currentLightboxIndex+step);
    $("#lightboxClose").onclick=()=>modal.close();
    $("#lightboxPrev").onclick=()=>move(-1);
    $("#lightboxNext").onclick=()=>move(1);
    Atelier.swipePhotos(modal.querySelector(".lightbox-figure"),move);
    modal.addEventListener("close",()=>{if(!modal.open)modal.hidden=true;});
    modal.addEventListener("click",event=>{
      if(event.target===modal)modal.close();
    });
    modal.addEventListener("keydown",event=>{
      if(event.key==="ArrowLeft"||event.key==="ArrowRight"){
        event.preventDefault();
        event.stopPropagation();
        move(event.key==="ArrowLeft"?-1:1);
      }
    });
  }

  function initCopyButtons() {
    $$(".copy-stk-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const el = document.getElementById(btn.dataset.copyTarget);
        if (!el) return;
        const text = el.textContent.replace(/\s+/g, "");
        try {
          await navigator.clipboard.writeText(text);
          playSfx("success");
          showToast(`Đã sao chép STK: ${text}`);
        } catch {
          showToast(`Số tài khoản: ${text}`);
        }
      });
    });
  }

  // ------------------------------------------------------------------------
  // SCROLL EFFECTS, PROGRESS BAR & NAV SPY
  // ------------------------------------------------------------------------
  let revealObserver = null;
  function observeReveals() {
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
    }
    $$(".reveal:not(.is-visible), .reveal-curtain:not(.is-visible)").forEach((el) => revealObserver.observe(el));
  }

  function initHeaderAndNav() {
    const header = $("#siteHeader");
    const menuBtn = $("#mobileMenuBtn");
    const nav = $("#mainNav");
    const progressBar = $("#scrollProgressBar");
    const heroBg = $("#heroBg");
    heroBg.style.backgroundImage = `url("${state.hero.backgroundImage}")`;
    const navLinks = $$("a", nav);
    const sections = navLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);

    const onScroll = () => {
      const y = window.scrollY;
      header.classList.toggle("scrolled", y > 50);
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (progressBar && docHeight > 0) progressBar.style.width = `${Math.min(100, (y / docHeight) * 100)}%`;
      if (heroBg && !state.shop && y < window.innerHeight * 1.2) heroBg.style.transform = `translateY(${y * 0.22}px) scale(1.06)`;
      let currentId = "";
      let nearest = -Infinity;
      for (const section of sections) {
        const rect=section.getBoundingClientRect();
        if(rect.height && rect.top<=150 && rect.top>nearest){
          nearest=rect.top;
          currentId=section.id;
        }
      }
      navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${currentId}`));
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    function setMenu(open) {
      nav.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", open);
      menuBtn.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
    }
    setMenu(false);
    menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
    navLinks.forEach((a) => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        setMenu(false);
        menuBtn.focus();
      }
    });
  }

  function initThemeAndMusicUI() {
    const pop = $("#themePopover");
    $("#toggleThemeBtn").addEventListener("click", (e) => {
      e.stopPropagation();
      pop.classList.toggle("is-open");
    });
    document.addEventListener("click", (e) => {
      if (!pop.contains(e.target) && e.target !== $("#toggleThemeBtn")) pop.classList.remove("is-open");
    });
    $$("[data-set-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTheme(btn.dataset.setTheme, true);
        pop.classList.remove("is-open");
      });
    });

    $("#toggleMusicBtn").addEventListener("click", () => {
      if (isMusicPlaying) stopMusic();
      else playMusic();
    });
  }

  // ------------------------------------------------------------------------
  // BOOTSTRAP
  // ------------------------------------------------------------------------
  async function init() {
    applyTheme(state.theme || "ivory", false);
    renderFields();
    renderTimeline();
    renderEvents();
    renderConcierge();
    loadRsvps();
    renderWishes();

    initEnvelope();
    initDownloadCard();
    startCountdown();
    initLightbox();
    initRsvpForm();
    initCopyButtons();

    initHeaderAndNav();
    initThemeAndMusicUI();
    observeReveals();

    // Tự động quét thư mục media/ của chủ web
    await Promise.all([
      detectAlbumPhotos(),
      detectCustomAudio(),
      detectQr(["media/5-ma-qr/qr-chu-re.png", "media/5-ma-qr/qr-chu-re.jpg"], "#groomQrImg", "#groomQrPlaceholder"),
      detectQr(["media/5-ma-qr/qr-co-dau.png", "media/5-ma-qr/qr-co-dau.jpg"], "#brideQrImg", "#brideQrPlaceholder"),
    ]);
    await initFilmShowcase();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
