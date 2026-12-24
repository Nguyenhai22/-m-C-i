(() => {
  "use strict";
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const button = document.getElementById("motionToggle");
  const canvas = document.getElementById("petalsCanvas");
  const ctx = canvas.getContext("2d");
  const gate = document.getElementById("guestGateScreen");
  const particles = [];
  const petals = [];
  const lights = [];
  let width, height, frame, last, lastTrail = 0;
  let enabled = false;
  const random = (min, max) => min + Math.random() * (max - min);
  const star = new Path2D("M0 -1 Q.09 -.1 .76 0 Q.09 .1 0 1 Q-.09 .1 -.76 0 Q-.09 -.1 0 -1");
  const heart = new Path2D("M0 1 C-2 -.4 -.6 -1.4 0 -.55 C.6 -1.4 2 -.4 0 1");
  const petal = new Path2D("M-1 0 C-.65 -1.05 .75 -.82 1 -.24 Q.78 -.22 .88 .12 C.45 .93 -.52 .46 -1 0");
  const tint = ctx.createLinearGradient(-1, -.55, .6, .6);
  tint.addColorStop(0, "#c68677");
  tint.addColorStop(.48, "#f7c9bb");
  tint.addColorStop(1, "#fffaeb");
  const glow = ctx.createRadialGradient(0,0,0,0,0,1);
  glow.addColorStop(0,"#fff8c2");
  glow.addColorStop(.24,"#ffe09488");
  glow.addColorStop(1,"#ffd78000");

  function resize() {
    width = innerWidth;
    height = innerHeight;
    const ratio = Math.min(devicePixelRatio, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    petals.length = lights.length = 0;
    const count = width < 700 ? 15 : 29;
    for (let i = 0; i < count; i++) {
      petals.push({x: random(0,width), y: random(-20,height), speed:random(28,78),
        size:random(5,13), phase: random(0,7), spin:random(-2,2)});
    }
    for (let i = 0; i < count * 1.5; i++) {
      lights.push({x:random(0,width), y:random(0,height), size:random(2.5,8.5), phase:random(0,7)});
    }
  }

  function burst(x = width / 2, y = height / 2, count = 64) {
    if (!enabled) return;
    for (let i = 0; i < count; i++) {
      const angle = random(0, Math.PI * 2);
      const speed = count === 1 ? 24 : random(50, count > 20 ? 370 : 130);
      particles.push({x,y, vx: Math.cos(angle)*speed, vy:Math.sin(angle)*speed-55,
        age:0, life:random(.6, count > 20 ? 1.9 : 1), size:random(4,12), heart:count > 1 && i%3 === 0});
    }
    if (particles.length > 145) particles.splice(0, particles.length - 145);
  }

  function sparkle(size) {
    ctx.scale(size, size);
    ctx.fillStyle = glow;
    ctx.fillRect(-1,-1,2,2);
    ctx.fillStyle = "#fff5c5";
    ctx.fill(star);
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < 16) return;
    const dt = Math.min((now - last)/1000,.05);
    const t = now/1000;
    last = now;
    ctx.clearRect(0,0,width,height);
    const locked = document.body.classList.contains("envelope-locked");
    const onCover = !gate.classList.contains("is-hidden");
    const paper = p => onCover && (width > 760 ? p.x > width*.52 : p.y > height*.36);
    for (const p of petals) {
      p.y += dt*p.speed;
      p.x += dt*(12 + 28*Math.sin(t*1.2 + p.phase));
      if (p.y > height+20) { p.y = -18; p.x = random(0,width); }
      if (p.x > width+25) p.x = -20;
      ctx.save();
      ctx.translate(p.x,p.y);
      ctx.rotate(t*p.spin + p.phase);
      ctx.scale(p.size, p.size*(.62 + .36*Math.sin(t*2+p.phase)));
      ctx.globalAlpha = (paper(p) ? .35 : locked ? .85 : .48) * p.size/13;
      ctx.fillStyle = tint;
      ctx.fill(petal);
      ctx.restore();
    }
    for (const s of lights) {
      s.y -= dt*s.size;
      if (s.y < -12) s.y = height+12;
      const f = (1 + Math.sin(t*2.4+s.phase))/2;
      ctx.save();
      ctx.translate(s.x + 9*Math.sin(t+s.phase),s.y);
      ctx.globalAlpha = f * (paper(s) ? .45 : .95);
      sparkle(s.size*(.4+f));
      ctx.restore();
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      const a = p.age/p.life;
      if (a >= 1) { particles.splice(i,1); continue; }
      p.x += p.vx*dt;
      p.y += p.vy*dt;
      p.vy += dt*150;
      ctx.save();
      ctx.translate(p.x,p.y);
      ctx.rotate(p.vx*.003 + a*.5);
      ctx.globalAlpha = 1-a*a;
      const size = p.size*(1-.45*a);
      if (p.heart) {
        ctx.scale(size,size);
        ctx.fillStyle = "#e49c91";
        ctx.fill(heart);
      } else sparkle(size*1.35);
      ctx.restore();
    }
  }

  function setEnabled(value) {
    enabled = value;
    document.documentElement.classList.toggle("motion-off", !enabled);
    button.setAttribute("aria-pressed", enabled);
    button.title = enabled ? "Tắt hiệu ứng" : "Bật hiệu ứng";
    button.setAttribute("aria-label", button.title);
    cancelAnimationFrame(frame);
    particles.length = 0;
    ctx.clearRect(0,0,width,height);
    if (enabled) {
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
  }
  resize();
  addEventListener("resize", resize);
  const defaultMode = window.DEFAULT_WEDDING_CONFIG.motion || "system";
  let mode = defaultMode;
  try { mode = localStorage.getItem("wedding-motion") || defaultMode; } catch {}
  button.addEventListener("click", () => {
    mode = enabled ? "off" : "on";
    setEnabled(mode === "on");
    try { localStorage.setItem("wedding-motion", mode); } catch {}
  });
  media.addEventListener("change", () => {
    if (mode === "system") setEnabled(!media.matches);
  });
  document.addEventListener("pointermove", e => {
    if (enabled && e.pointerType === "mouse" && e.timeStamp - lastTrail > 52) {
      lastTrail = e.timeStamp;
      burst(e.clientX,e.clientY,1);
    }
  }, {passive:true});
  document.addEventListener("click", e => {
    if (e.detail && !e.target.closest("#motionToggle, input, textarea, select, #openEnvelopeBtn")) {
      burst(e.clientX,e.clientY,10);
    }
  });
  setEnabled(mode === "system" ? !media.matches : mode === "on");
  window.weddingMotion = {burst, get enabled() { return enabled; }};
})();
