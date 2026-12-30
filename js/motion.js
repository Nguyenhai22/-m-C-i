(() => {
  "use strict";
  const lightweight = navigator.connection?.saveData || navigator.deviceMemory<=2 ||
    navigator.hardwareConcurrency<=2 || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const button = document.getElementById("motionToggle");
  const canvas = document.getElementById("petalsCanvas");
  if (!canvas || !button) return;
  const ctx = canvas.getContext("2d");
  const gate = document.getElementById("guestGateScreen") || document.getElementById("paperGate");
  const particles = [];
  const items = [];
  const lights = [];
  let width, height, frame, last, lastTrail = 0;
  let enabled = false;
  const random = (min, max) => min + Math.random() * (max - min);

  // Distinct geometric motifs for the 10 effect families
  const star = new Path2D("M0 -1 Q.09 -.1 .76 0 Q.09 .1 0 1 Q-.09 .1 -.76 0 Q-.09 -.1 0 -1");
  const heart = new Path2D("M0 1 C-2 -.4 -.6 -1.4 0 -.55 C.6 -1.4 2 -.4 0 1");
  const petal = new Path2D("M-1 0 C-.65 -1.05 .75 -.82 1 -.24 Q.78 -.22 .88 .12 C.45 .93 -.52 .46 -1 0");
  const leaf = new Path2D("M0 -1 C.65 -.45 .65 .55 0 1 C-.65 .55 -.65 -.45 0 -1");
  const butterfly = new Path2D("M0 0 C-.9 -.9 -1.2 -.1 -.35 .2 C-1 .6 -.6 1.1 0 .4 C.6 1.1 1 .6 .35 .2 C1.2 -.1 .9 -.9 0 0 Z");
  const diamond = new Path2D("M0 -1 .72 0 0 1 -.72 0 Z");
  const blossom = new Path2D("M0 -1 C.35 -.9 .35 -.35 0 -.18 C.35 -.35 .85 -.25 .75 .1 C.65 .4 .2 .35 0 .12 C.2 .45 .3 .95 0 1 C-.3 .95 -.2 .45 0 .12 C-.2 .35 -.65 .4 -.75 .1 C-.85 -.25 -.35 -.35 0 -.18 C-.35 -.35 -.35 -.9 0 -1 Z");

  const design = window.DEFAULT_WEDDING_CONFIG?.shop || window.eventMotion;
  const eff = design ? (design.effectIndex ?? design.variant) % 10 : 0;
  const spring = window.DEFAULT_WEDDING_CONFIG?.shop?.id === 1 && eff === 0;

  // 10 distinct trajectories paired with the 10 effect families
  const paths = [
    (t, p) => [18 * Math.sin(t + p), 46],                               // 0: drifting petals
    (t, p) => [10 * Math.sin(t * .9 + p), -32],                         // 1: rising bubbles
    (t, p) => [44 * Math.cos(t * 1.1 + p), -18 + 26 * Math.sin(t * 2 + p)], // 2: fluttering butterflies
    (t, p) => [4 * Math.cos(t + p), 4 * Math.sin(t + p)],               // 3: twinkling stars
    (t, p) => [12 * Math.sin(t * 1.2 + p), -38],                        // 4: floating hearts
    (t, p) => [34 * Math.sin(t * .9 + p), 30],                          // 5: swaying spring leaves
    (t, p) => [62, 18 + 10 * Math.sin(t + p)],                          // 6: silk light ribbons
    (t, p) => [20 * Math.sin(t * 1.5 + p), 34 + 14 * Math.cos(t + p)],  // 7: diamond confetti
    (t, p) => [28 * Math.cos(t * .8 + p), 38 + 12 * Math.sin(t + p)],   // 8: spinning blossoms
    (t, p) => [8 * Math.cos(t * .6 + p), -10 * Math.sin(t * .6 + p)]    // 9: pulsing halos
  ];

  const primaryColor = spring ? "#de8b7e" : design?.ink || "#c68677";
  const accentColor = spring ? "#f6bc92" : design?.accent || "#f3cfa6";

  const glow = ctx?.createRadialGradient(0, 0, 0, 0, 0, 1);
  glow?.addColorStop(0, "#fffdf2");
  glow?.addColorStop(0.28, "rgba(255, 232, 178, 0.58)");
  glow?.addColorStop(1, "rgba(255, 232, 178, 0)");

  function resize() {
    width = innerWidth;
    height = innerHeight;
    const ratio = Math.min(devicePixelRatio, lightweight?1:1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
    items.length = lights.length = 0;
    const count = spring ? (lightweight || width < 700 ? 7 : 14) : lightweight ? 10 : width < 700 ? 15 : 26;
    for (let i = 0; i < count; i++) {
      items.push({
        x: random(0, width),
        y: random(-20, height),
        speed: random(28, 74),
        size: random(6, 15),
        phase: random(0, 7),
        spin: random(-2, 2)
      });
    }
    const sparkleCount = spring ? 2 : eff === 3 ? count * 1.6 : count * 0.9;
    for (let i = 0; i < sparkleCount; i++) {
      lights.push({
        x: random(0, width),
        y: random(0, height),
        size: random(2.5, 7.5),
        phase: random(0, 7)
      });
    }
  }

  function burst(x = width / 2, y = height / 2, count = 56) {
    if (!enabled || canvas.hidden || !ctx) return;
    if (spring) count = Math.min(count, 10);
    for (let i = 0; i < count; i++) {
      const angle = random(0, Math.PI * 2);
      const speed = count === 1 ? 22 : random(45, count > 20 ? 330 : 120);
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 48,
        age: 0,
        life: random(0.6, count > 20 ? 1.8 : 0.95),
        size: random(4.5, 11.5),
        kind: i % 3
      });
    }
    if (particles.length > 135) particles.splice(0, particles.length - 135);
  }

  function drawSparkle(size) {
    ctx.scale(size, size);
    ctx.fillStyle = glow;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.fillStyle = "#fff9dc";
    ctx.fill(star);
  }

  function drawItem(p, t, alpha) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = alpha;
    const color = p.phase > 3.5 ? accentColor : primaryColor;

    switch (eff) {
      case 1: { // Rising bubbles
        const r = p.size * 0.9;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.fillStyle = "rgba(255,253,248,0.28)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-r * 0.32, -r * 0.32, r * 0.22, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.fill();
        break;
      }
      case 2: { // Fluttering paper butterflies
        ctx.rotate(0.25 * Math.sin(t * 2 + p.phase));
        const flap = 0.45 + 0.55 * Math.abs(Math.sin(t * 5.2 + p.phase));
        ctx.scale(p.size * 0.95 * flap, p.size * 0.95);
        ctx.fillStyle = color;
        ctx.fill(butterfly);
        break;
      }
      case 3: { // Twinkling stars
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.4 + p.phase));
        ctx.globalAlpha = alpha * tw;
        drawSparkle(p.size * (0.7 + tw * 0.7));
        break;
      }
      case 4: { // Floating pastel hearts
        ctx.rotate(0.18 * Math.sin(t * 1.6 + p.phase));
        ctx.scale(p.size * 0.85, p.size * 0.85);
        ctx.fillStyle = color;
        ctx.fill(heart);
        break;
      }
      case 5: { // Swaying spring leaves
        ctx.rotate(t * p.spin * 0.6 + p.phase);
        ctx.scale(p.size * 0.85, p.size * 0.95);
        ctx.fillStyle = color;
        ctx.fill(leaf);
        break;
      }
      case 6: { // Soft diagonal silk ribbons
        ctx.rotate(-0.42);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(-p.size * 1.8, -1.6, p.size * 3.6, 3.2, 2);
        ctx.fill();
        break;
      }
      case 7: { // Diamond confetti
        ctx.rotate(t * p.spin + p.phase);
        ctx.scale(p.size * 0.8, p.size * 0.8 * (0.45 + 0.55 * Math.cos(t * 3 + p.phase)));
        ctx.fillStyle = color;
        ctx.fill(diamond);
        break;
      }
      case 8: { // Spinning 5-petal blossoms
        ctx.rotate(t * p.spin * 0.8 + p.phase);
        ctx.scale(p.size * 0.88, p.size * 0.88);
        ctx.fillStyle = color;
        ctx.fill(blossom);
        break;
      }
      case 9: { // Pulsing soft halos
        const pulse = 0.6 + 0.55 * Math.sin(t * 1.7 + p.phase);
        ctx.beginPath();
        ctx.arc(0, 0, p.size * pulse * 1.25, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = alpha * (1.1 - pulse * 0.45);
        ctx.stroke();
        break;
      }
      default: { // 0: Drifting petals
        ctx.rotate(t * p.spin + p.phase);
        ctx.scale(p.size, p.size * (0.62 + 0.36 * Math.sin(t * 2 + p.phase)));
        ctx.fillStyle = color;
        ctx.fill(petal);
      }
    }
    ctx.restore();
  }

  function drawAmbient(t) {
    if (eff === 6) { // sweeping silk light veil
      const gx = width * (0.5 + 0.35 * Math.sin(t * 0.45));
      const gy = height * (0.45 + 0.25 * Math.cos(t * 0.35));
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(width, height) * 0.38);
      g.addColorStop(0, "rgba(255, 250, 238, 0.22)");
      g.addColorStop(1, "rgba(255, 250, 238, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
    } else if (eff === 9) { // gentle breathing halo in corners
      const r = Math.min(width, height) * (0.34 + 0.05 * Math.sin(t * 0.8));
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(width * 0.15, height * 0.2, r * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(width * 0.85, height * 0.8, r * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  let windX=0, windY=0, point=null;
  document.addEventListener("touchstart",e=>{point=e.touches[0]},{passive:true});
  document.addEventListener("touchmove",e=>{
    const next=e.touches[0];
    if(enabled&&point&&next){
      const impulse=n=>Math.max(-245,Math.min(245,n*11));
      windX=impulse(next.clientX-point.clientX);
      windY=impulse(next.clientY-point.clientY);
    }
    point=next;
  },{passive:true});
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < (lightweight?32:16)) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    const t = now / 1000;
    last = now;
    ctx.clearRect(0, 0, width, height);
    drawAmbient(t);
    const drag=Math.exp(-dt*2.8);windX*=drag;windY*=drag;
    const locked = document.body.classList.contains("envelope-locked");
    const onCover = gate?.isConnected && !gate.hidden && !gate.classList.contains("is-hidden");
    const onPaper = p => onCover && (width > 760 ? p.x > width * 0.5 : p.y > height * 0.38);

    for (const p of items) {
      const [vx, vy] = paths[eff](t, p.phase);
      p.x += dt * (vx+windX) * p.speed / 52;
      p.y += dt * (vy+windY) * p.speed / 52;
      if (p.y < -26) { p.y = height + 16; p.x = random(0, width); }
      if (p.y > height + 26) { p.y = -20; p.x = random(0, width); }
      if (p.x < -30) p.x = width + 20;
      if (p.x > width + 30) p.x = -24;
      const baseAlpha = (onPaper(p) ? 0.32 : locked ? 0.72 : 0.46) * (p.size / 14);
      drawItem(p, t, baseAlpha);
    }

    for (const s of lights) {
      s.y -= dt * s.size;
      if (s.y < -12) s.y = height + 12;
      const f = (1 + Math.sin(t * 2.3 + s.phase)) / 2;
      ctx.save();
      ctx.translate(s.x + 8 * Math.sin(t + s.phase), s.y);
      ctx.globalAlpha = f * (onPaper(s) ? 0.36 : 0.78);
      drawSparkle(s.size * (0.4 + f));
      ctx.restore();
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      const a = p.age / p.life;
      if (a >= 1) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += dt * 135;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.vx * 0.003 + a * 0.5);
      ctx.globalAlpha = 1 - a * a;
      const size = p.size * (1 - 0.45 * a);
      if (p.kind === 0) {
        ctx.scale(size, size);
        ctx.fillStyle = primaryColor;
        ctx.fill(spring ? petal : eff === 4 ? heart : eff === 5 ? leaf : eff === 8 ? blossom : diamond);
      } else {
        drawSparkle(size * 1.25);
      }
      ctx.restore();
    }
  }

  function setEnabled(value) {
    enabled = value;
    document.documentElement.classList.toggle("motion-off", !enabled);
    button.setAttribute("aria-pressed", enabled);
    button.title = document.documentElement.lang === "en"
      ? (enabled ? "Disable effects" : "Enable effects")
      : (enabled ? "Tắt hiệu ứng" : "Bật hiệu ứng");
    button.setAttribute("aria-label", button.title);
    cancelAnimationFrame(frame);
    particles.length = 0;
    ctx?.clearRect(0, 0, width, height);
    window.eventMotion?.onChange(enabled);
    document.dispatchEvent(new CustomEvent("motionchange",{detail:enabled}));
    if (enabled && !canvas.hidden && ctx) {
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
  }

  resize();
  addEventListener("resize", resize);
  // Motion belongs to this view. A new invitation always starts playing.
  function playPreview(){if(!enabled)setEnabled(true)}
  button.addEventListener("click",()=>setEnabled(!enabled));
  document.addEventListener("pointermove", e => {
    if (enabled && e.pointerType === "mouse" && e.timeStamp - lastTrail > 56) {
      lastTrail = e.timeStamp;
      burst(e.clientX, e.clientY, 1);
    }
  }, { passive: true });
  document.addEventListener("click", e => {
    if (e.detail && !e.target.closest("#motionToggle, input, textarea, select, #openEnvelopeBtn")) {
      burst(e.clientX, e.clientY, 10);
    }
  });
  setEnabled(true);
  burst(width*.5,height*.38,lightweight?10:25);
  window.weddingMotion = { burst, playPreview, get enabled() { return enabled; } };
})();
