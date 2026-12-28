// Shared playback for the three existing storefront previews.
window.weddingPlayer = (() => {
  let ctx, timer, playing = false, step = 0;
  const melodies = {
    piano: { tempo: 680, type: "triangle", notes: [523.25, 392, 440, 329.63, 349.23, 261.63, 349.23, 392] },
    box: { tempo: 520, type: "sine", notes: [659.25, 783.99, 880, 659.25, 587.33, 659.25, 783.99, 523.25] },
    acoustic: { tempo: 760, type: "triangle", notes: [293.66, 369.99, 440, 587.33, 329.63, 440, 493.88, 659.25] }
  };
  let channel;
  function fadeOut(){
    if(!channel) return;
    const old=channel;
    old.gain.cancelScheduledValues(ctx.currentTime);
    old.gain.setTargetAtTime(0,ctx.currentTime,.085);
    setTimeout(()=>old.disconnect(),650);
    channel=null;
  }
  function stop() {
    playing = false;
    clearInterval(timer);
    fadeOut();
    step = 0;
  }
  function start(track) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { return; }
    if (!ctx) ctx = new AC();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    fadeOut();
    channel=ctx.createGain();
    channel.gain.value=0;
    channel.gain.linearRampToValueAtTime(1,ctx.currentTime+.35);
    channel.connect(ctx.destination);
    playing = true;
    clearInterval(timer);


    const playNote = () => {
      if (!playing) return;
      const m = melodies[track] || melodies.piano;
      const freq = m.notes[step % m.notes.length];
      step++;
      document.dispatchEvent(new Event("albumbeat"));
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = m.type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (m.tempo / 1000) * 1.9);
      osc.connect(gain);
      gain.connect(channel);
      osc.start(now);
      osc.stop(now + (m.tempo / 1000) * 2.0);
    };
    playNote();
    timer = setInterval(playNote, (melodies[track] || melodies.piano).tempo);
  }
  return {start, stop};
})();
