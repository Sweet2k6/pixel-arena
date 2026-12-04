// =====================================================================================
//  ÂM THANH KINH DỊ (chế độ Cốt Truyện) — tổng hợp hoàn toàn bằng Web Audio, không cần file
//
//    nền: MƯA rả rích (to / nhỏ theo phòng) · ù ù trầm rợn người (drone) · đèn tuýp rè rè
//    sự kiện: SẤM · TIM ĐẬP (zombie lại gần / sắp chết) · cửa KẼO KẸT · cửa KHÓA lạch cạch · JUMP SCARE (tiếng rít chói)
//             tiếng gõ chữ hội thoại · lật giấy · nhặt đồ · lưu game · cửa sắt kéo
//  StoryRun gọi update(sound, mix) mỗi khung hình. Ngừng gọi (rời chế độ cốt truyện) -> tự nhỏ dần rồi tắt.
//  9.0: VANG PHÒNG thật (convolver tự tạo) · TIẾNG SÚNG nhiều lớp (nổ đanh + thân + dội trầm + đuôi vang) thay tiếng 8-bit ·
//       vỏ đạn leng keng · nạp đạn lách cách · trúng thịt · bước chân theo mặt sàn · mưa 2 kênh trái/phải + nước nhỏ giọt
//       sfx(sound, tên, âm lượng): main.js chuyển các tiếng "pistol" / "rifle" / "shotgun" / "hit"... sang đây khi đang chơi cốt truyện
//  >>> CHỈNH ÂM LƯỢNG: STORY_VOLUME
// =====================================================================================

export const STORY_VOLUME = { master: 0.7, rain: 0.8, drone: 0.7, sfx: 1, guns: 0.9, steps: 0.5, verb: 0.55 };

const NOISE = new WeakMap();
function noiseBuf(ctx) {
  let b = NOISE.get(ctx);
  if (b) return b;
  const len = Math.floor(ctx.sampleRate * 3);
  b = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = b.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048; d[i] = (b0 + b1 + b2 + w * 0.18) * 0.9; }
  NOISE.set(ctx, b);
  return b;
}
const WHITE = new WeakMap();
function whiteBuf(ctx) {
  let b = WHITE.get(ctx);
  if (b) return b;
  const len = Math.floor(ctx.sampleRate * 1.5);
  b = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  WHITE.set(ctx, b);
  return b;
}
/** Tiếng vang phòng (impulse response tự tạo): tiếng dội sớm + đuôi tắt dần, 2 kênh hơi khác nhau */
function makeIR(ctx, secs = 1.6, decay = 2.8, early = true) {
  const sr = ctx.sampleRate, len = Math.floor(sr * secs), b = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    if (early) for (let k = 0; k < 6; k++) { const i = Math.floor(sr * (0.007 + k * 0.011 + Math.random() * 0.006 + ch * 0.003)); if (i < len) d[i] += (Math.random() < 0.5 ? -1 : 1) * (0.8 - k * 0.1); }
  }
  return b;
}
const rnd = (a, b) => a + Math.random() * (b - a);

export class StoryAudio {
  constructor() { this.n = null; this.beatT = 0; this.buzzT = 0; }

  live(sound) {
    const ctx = sound?.ctx;
    if (!ctx || ctx.state === "closed") return false;
    if (this.n && this.n.ctx !== ctx) this.stop();
    if (!this.n) this.build(ctx);
    return true;
  }
  ok(sound) { return this.live(sound) && !sound.muted; }

  build(ctx) {
    const out = ctx.createGain(); out.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();   // chống vỡ tiếng khi xả súng
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.18;
    out.connect(comp).connect(ctx.destination);
    // VANG PHÒNG: mọi tiếng hiệu ứng gửi 1 phần vào đây
    const verb = ctx.createConvolver(), vg = ctx.createGain(), sfx = ctx.createGain();
    verb.buffer = makeIR(ctx, 1.7, 2.6); vg.gain.value = STORY_VOLUME.verb;
    sfx.gain.value = 1; sfx.connect(out); sfx.connect(verb); verb.connect(vg).connect(out);
    const src = (loop = true) => { const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx); s.loop = loop; return s; };
    // MƯA: tiếng ồn lọc cao + lộp độp
    const rain = src(), rf = ctx.createBiquadFilter(), rg = ctx.createGain();
    rf.type = "bandpass"; rf.frequency.value = 2400; rf.Q.value = 0.5; rg.gain.value = 0;
    const panL = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (panL) { panL.pan.value = -0.55; rain.connect(rf).connect(rg).connect(panL).connect(out); } else rain.connect(rf).connect(rg).connect(out);
    rain.start();
    const rainR = src(), rfR = ctx.createBiquadFilter(), rgR = ctx.createGain();
    rfR.type = "bandpass"; rfR.frequency.value = 3100; rfR.Q.value = 0.6; rgR.gain.value = 0;
    const panR = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (panR) { panR.pan.value = 0.55; rainR.connect(rfR).connect(rgR).connect(panR).connect(out); } else rainR.connect(rfR).connect(rgR).connect(out);
    rainR.start(0, 0.7);
    const rain2 = src(), rf2 = ctx.createBiquadFilter(), rg2 = ctx.createGain();
    rf2.type = "lowpass"; rf2.frequency.value = 500; rg2.gain.value = 0;
    rain2.connect(rf2).connect(rg2).connect(out); rain2.start(0, 1.3);
    // DRONE: 2 sóng trầm lệch tần số + tiếng ồn rất trầm
    const dg = ctx.createGain(); dg.gain.value = 0; dg.connect(out);
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), df = ctx.createBiquadFilter();
    o1.type = "sawtooth"; o1.frequency.value = 43.6; o2.type = "sawtooth"; o2.frequency.value = 44.4;
    df.type = "lowpass"; df.frequency.value = 160; df.Q.value = 4;
    o1.connect(df); o2.connect(df); df.connect(dg); o1.start(); o2.start();
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 60; lfo.connect(lg).connect(df.frequency); lfo.start();
    // ĐÈN TUÝP RÈ RÈ (100 Hz + bội)
    const bz = ctx.createOscillator(), bf = ctx.createBiquadFilter(), bg = ctx.createGain();
    bz.type = "square"; bz.frequency.value = 100; bf.type = "bandpass"; bf.frequency.value = 1200; bf.Q.value = 3; bg.gain.value = 0;
    bz.connect(bf).connect(bg).connect(out); bz.start();
    this.n = { ctx, out, rg, rgR, rg2, dg, bg, df, sfx, verb, vg };
    this.dripT = 2; this.stepT = 0;
  }

  /** mix: { rain 0..1, drone 0..1, buzz 0..1, heart 0..1 (nhịp tim nhanh dần) } */
  update(sound, mix, dt) {
    if (!this.live(sound)) return;
    const n = this.n, t = n.ctx.currentTime, M = STORY_VOLUME;
    n.out.gain.setTargetAtTime(sound.muted ? 0 : M.master, t, 0.3);
    n.rg.gain.setTargetAtTime((mix.rain ?? 0) * 0.5 * M.rain, t, 0.5);
    n.rg2.gain.setTargetAtTime((mix.rain ?? 0) * 0.35 * M.rain, t, 0.5);
    n.rgR.gain.setTargetAtTime((mix.rain ?? 0) * 0.42 * M.rain, t, 0.6);
    // nước nhỏ giọt đâu đó trong phòng (lúc yên ắng)
    if ((mix.rain ?? 0) > 0.1 && !sound.muted && (this.dripT -= dt) <= 0) { this.dripT = rnd(1.2, 4.5); this.drip(); }
    n.dg.gain.setTargetAtTime((mix.drone ?? 0) * 0.16 * M.drone, t, 0.8);
    n.bg.gain.setTargetAtTime((mix.buzz ?? 0) * 0.012, t, 0.05);
    // tim đập: nhịp theo mức căng thẳng
    const h = mix.heart ?? 0;
    if (h > 0.05) {
      this.beatT -= dt;
      if (this.beatT <= 0) { this.beatT = 1.1 - h * 0.65; this.heartbeat(sound, 0.4 + h * 0.6); }
    } else this.beatT = 0;
  }

  // ---------------------------------------------------------------- hiệu ứng ngắn
  tone(freq, dur, type = "sine", vol = 0.2, delay = 0, slide = 0) {
    const n = this.n, ctx = n.ctx, t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * STORY_VOLUME.sfx, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(n.sfx ?? n.out); o.start(t); o.stop(t + dur + 0.05);
  }
  noise(dur, vol, filter = "lowpass", f0 = 800, f1 = 0, delay = 0, q = 0.7) {
    const n = this.n, ctx = n.ctx, t = ctx.currentTime + delay;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf(ctx); f.type = filter; f.frequency.setValueAtTime(f0, t); f.Q.value = q;
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * STORY_VOLUME.sfx, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(n.sfx ?? n.out); s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
  }
  /** Tiếng ồn trắng (sắc, cho tiếng nổ đanh) với đường bao attack/decay riêng, có thể lệch trái/phải */
  burst(dur, vol, filter, f0, f1 = 0, delay = 0, q = 0.7, attack = 0.002, pan = 0) {
    const n = this.n, ctx = n.ctx, t = ctx.currentTime + delay;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = whiteBuf(ctx); f.type = filter; f.frequency.setValueAtTime(f0, t); f.Q.value = q;
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * STORY_VOLUME.sfx), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = s.connect(f).connect(g);
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); node = node.connect(p); }
    node.connect(n.sfx ?? n.out); s.start(t, Math.random() * 1.2); s.stop(t + dur + 0.05);
  }
  thump(f0, f1, dur, vol, delay = 0) {
    const n = this.n, ctx = n.ctx, t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * STORY_VOLUME.sfx, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(n.sfx ?? n.out); o.start(t); o.stop(t + dur + 0.05);
  }

  // ---------------------------------------------------------------- 9.0: TIẾNG SÚNG / VA CHẠM THẬT
  /**
   * main.js (SoundManager.play) gọi vào đây khi đang chơi cốt truyện. Trả về true nếu đã tự phát (bỏ qua tiếng 8-bit).
   * vol theo quy ước cũ (0..1, thường 0.1–0.5).
   */
  sfx(sound, name, vol = 0.5) {
    if (!this.ok(sound)) return false;
    const v = Math.min(1.4, vol * 2.2);
    switch (name) {
      case "pistol": case "shoot": this.gun("pistol", v); return true;
      case "rifle": this.gun("rifle", v); return true;
      case "shotgun": this.gun("shotgun", v); return true;
      case "sniper": case "heavy": this.gun("heavy", v); return true;
      case "reload": this.reload(v); return true;
      case "gunEmpty": this.burst(0.03, 0.25 * v, "bandpass", 2600, 0, 0, 5); this.burst(0.02, 0.15 * v, "highpass", 4000, 0, 0.05); return true;
      case "hit": this.flesh(v, false); return true;
      case "crit": this.flesh(v, true); return true;
      case "enemyDie": this.bodyFall(v); return true;
      case "playerHurt": this.burst(0.12, 0.5 * v, "lowpass", 700, 120); this.thump(90, 40, 0.22, 0.5 * v); this.tone(rnd(180, 210), 0.25, "sawtooth", 0.03 * v, 0.02, 0.6); return true;
      case "sword": case "punch": case "hammer": this.burst(0.2, 0.22 * v, "bandpass", 500, 2200, 0, 1.4, 0.05); return true;   // vung gậy: vút
      case "swap": this.burst(0.04, 0.2 * v, "bandpass", 1500, 0, 0, 3); this.burst(0.05, 0.16 * v, "bandpass", 900, 0, 0.09, 3); return true;
      case "pickup": case "useItem": this.burst(0.08, 0.14 * v, "bandpass", 1800, 900, 0, 1.5); this.tone(880, 0.12, "triangle", 0.05 * v, 0.03); return true;
      case "uiSelect": this.tone(rnd(1200, 1300), 0.05, "sine", 0.05 * v); return true;
      case "explosion": this.burst(0.08, 1.2 * v, "lowpass", 5000, 800); this.burst(1.4, 0.9 * v, "lowpass", 900, 60, 0.02, 0.8, 0.01); this.thump(80, 28, 0.8, 0.9 * v); return true;
      case "zombieHowl": this.growl(sound, Math.min(1, v)); return true;
      default: return false;
    }
  }
  /** Phát súng: nổ đanh (crack) + thân tiếng (body) + dội trầm (thump) + đuôi vang; vỏ đạn rơi leng keng */
  gun(kind, v = 1) {
    const P = {
      pistol:  { crack: 0.9, body: 0.75, f: 3400, dur: 0.16, low: 0.6, lf: 150, tail: 0.32, shell: true },
      rifle:   { crack: 1.0, body: 0.85, f: 4600, dur: 0.19, low: 0.7, lf: 170, tail: 0.38, shell: true },
      shotgun: { crack: 0.8, body: 1.05, f: 2400, dur: 0.33, low: 1.0, lf: 120, tail: 0.5, shell: false },
      heavy:   { crack: 1.0, body: 1.0, f: 5200, dur: 0.36, low: 0.9, lf: 130, tail: 0.55, shell: true },
    }[kind] ?? null;
    if (!P) return;
    const G = STORY_VOLUME.guns * v, pr = rnd(0.92, 1.08);
    this.burst(0.018, 1.1 * P.crack * G, "highpass", 1800 * pr, 0, 0, 0.7, 0.0008);                 // nổ đanh
    this.burst(P.dur, 0.95 * P.body * G, "lowpass", P.f * pr, 380, 0.002, 0.9, 0.0015);           // thân tiếng
    this.thump(P.lf * pr, 42, 0.2, 0.85 * P.low * G, 0.001);                                       // dội trầm
    this.noise(P.tail * 2.2, 0.16 * G, "bandpass", 900 * pr, 300, 0.03, 0.8);                     // đuôi vang (đi vào reverb)
    if (kind === "pistol") this.burst(0.012, 0.2 * G, "bandpass", 2600, 0, 0.045, 6);              // khóa nòng lùi
    if (kind === "shotgun") { this.burst(0.06, 0.28 * G, "bandpass", 1100, 0, 0.42, 3); this.burst(0.07, 0.3 * G, "bandpass", 800, 0, 0.55, 3); }   // lên đạn rắc-rắc
    if (P.shell) { const d = rnd(0.32, 0.48); this.tone(rnd(4200, 5200), 0.05, "sine", 0.04 * G, d); this.tone(rnd(3600, 4400), 0.06, "sine", 0.03 * G, d + rnd(0.07, 0.12)); }   // vỏ đạn leng keng
  }
  reload(v = 1) {
    this.burst(0.05, 0.3 * v, "bandpass", 1700, 0, 0, 3);        // tháo băng
    this.burst(0.07, 0.35 * v, "lowpass", 900, 0, 0.32, 1.2);     // lắp băng (cộp)
    this.burst(0.02, 0.25 * v, "highpass", 3000, 0, 0.34);
    this.burst(0.12, 0.3 * v, "bandpass", 2400, 1400, 0.58, 2);   // kéo khóa nòng
    this.burst(0.03, 0.3 * v, "bandpass", 3200, 0, 0.71, 4);
  }
  flesh(v = 1, head = false) {
    this.burst(head ? 0.1 : 0.07, (head ? 0.55 : 0.38) * v, "lowpass", head ? 1400 : 900, 200, 0, 1);
    this.thump(head ? 110 : 85, 45, 0.12, (head ? 0.4 : 0.3) * v);
    if (head) this.burst(0.18, 0.16 * v, "bandpass", 1200, 500, 0.02, 1.5, 0.01);   // tóe
  }
  bodyFall(v = 1) {
    this.growlShort(0.35 * v);
    this.burst(0.18, 0.4 * v, "lowpass", 500, 90, 0.22, 0.8, 0.004);
    this.thump(70, 35, 0.25, 0.4 * v, 0.22);
  }
  growlShort(vol) {
    const n = this.n, ctx = n.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = "sawtooth"; o.frequency.setValueAtTime(rnd(85, 110), t); o.frequency.exponentialRampToValueAtTime(rnd(45, 55), t + 0.35);
    f.type = "bandpass"; f.frequency.value = 520; f.Q.value = 3;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12 * vol, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    o.connect(f).connect(g).connect(n.sfx); o.start(t); o.stop(t + 0.45);
  }
  /** Bước chân theo mặt sàn: tile/lab/wc gạch · wood/gym/court gỗ · concrete/asphalt xi măng · grass cỏ · wet: đường ướt */
  step(sound, floor = "tile", wet = false, v = 1) {
    if (!this.ok(sound)) return;
    const V = STORY_VOLUME.steps * v, pan = rnd(-0.08, 0.08);
    if (floor === "grass") { this.burst(0.09, 0.16 * V, "bandpass", 1300, 700, 0, 0.8, 0.01, pan); return; }
    if (wet) this.burst(0.08, 0.14 * V, "bandpass", 2600, 1200, 0.01, 1.2, 0.004, pan);
    if (floor === "wood" || floor === "gym" || floor === "court") { this.burst(0.06, 0.22 * V, "lowpass", 700, 200, 0, 1, 0.002, pan); this.thump(120, 70, 0.06, 0.12 * V); return; }
    if (floor === "concrete" || floor === "asphalt") { this.burst(0.07, 0.2 * V, "bandpass", 1600, 600, 0, 1.1, 0.002, pan); return; }
    if (floor === "carpet") { this.burst(0.06, 0.1 * V, "lowpass", 500, 0, 0, 0.8, 0.004, pan); return; }
    this.burst(0.045, 0.22 * V, "bandpass", 2200, 1100, 0, 1.6, 0.001, pan);   // gạch men: lộp cộp
  }
  drip() { const f = rnd(1400, 2600); this.tone(f, 0.08, "sine", 0.03, 0, 1.7); this.tone(f * 1.5, 0.05, "sine", 0.012, 0.02, 1.4); }
  heartbeat(sound, k = 0.6) { if (!this.ok(sound)) return; this.tone(52, 0.18, "sine", 0.5 * k, 0, 0.6); this.tone(48, 0.2, "sine", 0.38 * k, 0.17, 0.6); }
  thunder(sound, delay = 0.6) {
    if (!this.ok(sound)) return;
    this.noise(0.25, 0.5, "lowpass", 2400, 300, delay);
    this.noise(2.8, 0.75, "lowpass", 380, 60, delay + 0.08, 1.2);
    this.noise(1.6, 0.35, "lowpass", 220, 50, delay + 0.9);
  }
  door(sound) {   // cửa gỗ kẽo kẹt + đóng cạch
    if (!this.ok(sound)) return;
    const n = this.n, ctx = n.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = "sawtooth"; o.frequency.setValueAtTime(180, t);
    for (let i = 0; i < 6; i++) o.frequency.linearRampToValueAtTime(rnd(160, 330), t + 0.08 + i * 0.07);
    f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 6;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(f).connect(g).connect(n.sfx); o.start(t); o.stop(t + 0.55);
    this.noise(0.12, 0.5, "lowpass", 600, 120, 0.5);
  }
  locked(sound) { if (!this.ok(sound)) return; for (let i = 0; i < 3; i++) { this.noise(0.05, 0.35, "bandpass", 2200, 0, i * 0.09, 4); this.tone(320, 0.04, "square", 0.04, i * 0.09); } }
  gate(sound) { if (!this.ok(sound)) return; this.noise(0.9, 0.35, "bandpass", 1800, 600, 0, 3); for (let i = 0; i < 6; i++) this.noise(0.04, 0.25, "highpass", 3000, 0, i * 0.12); }
  scare(sound) {   // JUMP SCARE: tiếng rít chói + đập trầm
    if (!this.ok(sound)) return;
    this.noise(0.15, 1, "lowpass", 300, 80);
    this.tone(1180, 0.9, "sawtooth", 0.16, 0, 0.75); this.tone(1243, 0.9, "sawtooth", 0.14, 0, 0.78); this.tone(1660, 0.7, "square", 0.06, 0.02, 0.8);
    this.noise(0.8, 0.35, "highpass", 3000, 1200);
  }
  sting(sound) { if (!this.ok(sound)) return; this.tone(98, 1.8, "sawtooth", 0.12, 0, 0.5); this.tone(103.8, 1.8, "sawtooth", 0.1, 0, 0.5); this.noise(1.2, 0.25, "lowpass", 900, 100); }
  blip(sound) { if (!this.ok(sound)) return; this.tone(rnd(520, 600), 0.03, "square", 0.025); }
  page(sound) { if (!this.ok(sound)) return; this.noise(0.18, 0.25, "highpass", 2500, 5000); this.noise(0.12, 0.18, "highpass", 3000, 0, 0.12); }
  item(sound) { if (!this.ok(sound)) return; this.tone(660, 0.12, "triangle", 0.12); this.tone(990, 0.2, "triangle", 0.1, 0.09); }
  save(sound) { if (!this.ok(sound)) return; [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.5, "sine", 0.08, i * 0.12)); }
  growl(sound, vol = 0.5) {
    if (!this.ok(sound)) return;
    const n = this.n, ctx = n.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = "sawtooth"; o.frequency.setValueAtTime(rnd(70, 95), t); o.frequency.linearRampToValueAtTime(rnd(55, 70), t + 1);
    lfo.frequency.value = rnd(16, 24); lg.gain.value = 18; lfo.connect(lg).connect(o.frequency);
    f.type = "bandpass"; f.frequency.value = 420; f.Q.value = 2.5;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22 * vol, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    o.connect(f).connect(g).connect(n.sfx); o.start(t); lfo.start(t); o.stop(t + 1.2); lfo.stop(t + 1.2);
  }
  /** 9.1: cửa gỗ bị phá tung — rầm trầm + gỗ toác + mảnh vụn lách cách rơi */
  crash(sound, v = 1) {
    if (!this.ok(sound)) return;
    this.burst(0.05, 1.0 * v, "lowpass", 3000, 400, 0, 0.8, 0.002);
    this.thump(110, 32, 0.5, 0.9 * v);
    this.burst(0.5, 0.6 * v, "lowpass", 1400, 120, 0.01, 0.7, 0.004);
    for (let i = 0; i < 5; i++) this.burst(0.04, rnd(0.2, 0.35) * v, "bandpass", rnd(1600, 3200), 0, 0.02 + i * rnd(0.03, 0.06), 3);   // gỗ toác
    for (let i = 0; i < 7; i++) this.burst(0.03, rnd(0.08, 0.16) * v, "bandpass", rnd(2200, 4200), 0, 0.35 + i * rnd(0.05, 0.13), 4);   // mảnh vụn rơi
  }
  bang(sound) { if (!this.ok(sound)) return; this.noise(0.18, 0.9, "lowpass", 500, 90); this.tone(70, 0.25, "sine", 0.4, 0, 0.5); }
  /** Loa trường: "tinh — tong" */
  chime(sound) { if (!this.ok(sound)) return; this.tone(784, 0.9, "sine", 0.14); this.tone(1568, 0.5, "sine", 0.03); this.tone(622, 1.2, "sine", 0.14, 0.45); this.noise(1.8, 0.05, "bandpass", 1800, 0, 0, 2); }
  /** Tiếng hét xa, méo */
  scream(sound) {
    if (!this.ok(sound)) return;
    this.tone(rnd(620, 760), 0.9, "sawtooth", 0.05, 0, 0.55); this.tone(rnd(900, 1100), 0.7, "triangle", 0.035, 0.05, 0.6);
    this.noise(0.6, 0.12, "bandpass", 1500, 700, 0, 3);
  }
  /** Rè rè bộ đàm */
  /** còi báo động kho quân khí: hú lên xuống 3 lượt */
  alarm(sound, vol = 0.6) {
    if (!this.ok(sound)) return;
    for (let i = 0; i < 3; i++) { this.tone(620, 0.55, "square", 0.05 * vol / 0.6, i * 1.1, 1.5); this.tone(930, 0.5, "square", 0.045 * vol / 0.6, i * 1.1 + 0.55, 0.67); }
  }
  /** tiếng rít tần số cao của thiết bị Áo Trắng: mỏng như kim, rung nhẹ, kèm nhiễu */
  whine(sound) {
    if (!this.ok(sound)) return;
    this.tone(2600, 2.2, "sine", 0.07, 0, 0.2); this.tone(2660, 2.2, "sine", 0.05, 0, 0.2); this.tone(5200, 1.6, "sine", 0.02, 0.1);
    this.tone(180, 1.8, "sawtooth", 0.05, 0, 0.6); this.noise(1.6, 0.08, "bandpass", 3200, 0, 0, 6);
  }
  radio(sound) { if (!this.ok(sound)) return; this.noise(0.6, 0.18, "highpass", 2500, 4000); this.noise(0.3, 0.12, "bandpass", 900, 0, 0.35, 2); }
  /** Loạt súng xa (Đội Áo Trắng) */
  gunfire(sound) { if (!this.ok(sound)) return; for (let i = 0; i < 6; i++) { this.noise(0.12, 0.6, "lowpass", 1800, 200, i * 0.11); this.tone(90, 0.1, "square", 0.08, i * 0.11, 0.5); } }
  /** Vào ký ức: vài nốt nhạc nhẹ */
  memoryTone(sound) { if (!this.ok(sound)) return; [523, 659, 784, 659, 587].forEach((f, i) => this.tone(f, 1.3, "triangle", 0.06, i * 0.42)); }
  /** Ngâm nga không lời (bài hát của Xuân) */
  hum(sound) { if (!this.ok(sound)) return; [440, 494, 523, 494, 440, 392, 440].forEach((f, i) => this.tone(f, 0.7, "sine", 0.07, i * 0.55)); }

  // ---------------------------------------------------------------- 9.2: XE CỘ · MÁU THỊT · ĐIỆN
  /** Động cơ xe chạy liên tục: trả về { set(rpm 0..1, tải 0..1, ho khục 0..1), stop() } */
  engine(sound) {
    if (!this.ok(sound)) return null;
    const n = this.n, ctx = n.ctx;
    const g = ctx.createGain(); g.gain.value = 0; g.connect(n.sfx);
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 300; f.Q.value = 2; f.connect(g);
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), o3 = ctx.createOscillator();
    o1.type = "sawtooth"; o2.type = "square"; o3.type = "sawtooth";
    o1.frequency.value = 38; o2.frequency.value = 19; o3.frequency.value = 76.5;
    const g2 = ctx.createGain(); g2.gain.value = 0.35; o2.connect(g2).connect(f);
    const g3 = ctx.createGain(); g3.gain.value = 0.25; o3.connect(g3).connect(f);
    o1.connect(f);
    // rung lắc của máy nổ (tiếng "brừm brừm")
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.type = "square"; lfo.frequency.value = 11; lg.gain.value = 0.12; lfo.connect(lg).connect(g.gain);
    const nz = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
    nz.buffer = noiseBuf(ctx); nz.loop = true; nf.type = "bandpass"; nf.frequency.value = 900; nf.Q.value = 0.8; ng.gain.value = 0;
    nz.connect(nf).connect(ng).connect(n.sfx);
    for (const o of [o1, o2, o3, lfo]) o.start(); nz.start();
    let dead = false;
    return {
      set: (rpm, load = 0.5, cough = 0, on = true) => {
        if (dead) return;
        const t = ctx.currentTime, hz = 34 + rpm * 70 + (cough > 0 && Math.random() < cough * 0.3 ? -18 : 0);
        o1.frequency.setTargetAtTime(hz, t, 0.06); o2.frequency.setTargetAtTime(hz / 2, t, 0.06); o3.frequency.setTargetAtTime(hz * 2.01, t, 0.06);
        lfo.frequency.setTargetAtTime(7 + rpm * 26, t, 0.1);
        f.frequency.setTargetAtTime(260 + rpm * 1100 + load * 500, t, 0.08);
        g.gain.setTargetAtTime(on ? (0.05 + load * 0.07 + rpm * 0.05) * STORY_VOLUME.sfx * (cough > 0 && Math.random() < cough * 0.25 ? 0.2 : 1) : 0, t, 0.08);
        ng.gain.setTargetAtTime(on ? (0.02 + rpm * 0.05) * STORY_VOLUME.sfx : 0, t, 0.1);
        nf.frequency.setTargetAtTime(500 + rpm * 1600, t, 0.1);
      },
      stop: () => {
        if (dead) return; dead = true;
        const t = ctx.currentTime; g.gain.setTargetAtTime(0, t, 0.15); ng.gain.setTargetAtTime(0, t, 0.15);
        setTimeout(() => { try { for (const o of [o1, o2, o3, lfo, nz]) o.stop(); g.disconnect(); ng.disconnect(); } catch { /* đã tắt */ } }, 900);
      },
    };
  }
  /** Rồ ga / đề máy */
  ignition(sound) { if (!this.ok(sound)) return; for (let i = 0; i < 3; i++) { this.burst(0.08, 0.25, "lowpass", 600, 200, i * 0.13, 1); this.thump(60, 40, 0.1, 0.25, i * 0.13); } this.tone(55, 0.7, "sawtooth", 0.08, 0.42, 2.4); this.burst(0.6, 0.35, "lowpass", 800, 1800, 0.42, 1); }
  /** Lốp rít trên đường ướt */
  skid(sound, v = 1) { if (!this.ok(sound)) return; this.burst(0.35, 0.18 * v, "bandpass", 2600, 1800, 0, 6, 0.02); this.burst(0.3, 0.12 * v, "bandpass", 1900, 2400, 0.04, 5, 0.02); }
  /** Còi xe */
  horn(sound) { if (!this.ok(sound)) return; this.tone(415, 0.5, "square", 0.08); this.tone(523, 0.5, "square", 0.06); }
  /** Xe húc trúng người: thịch + xương gãy + bắn tóe */
  ram(sound, v = 1) {
    if (!this.ok(sound)) return;
    this.thump(95, 38, 0.22, 0.75 * v); this.burst(0.06, 0.6 * v, "lowpass", 1600, 300, 0, 1, 0.002);
    for (let i = 0; i < 3; i++) this.burst(0.02, rnd(0.25, 0.4) * v, "bandpass", rnd(2400, 3800), 0, 0.01 + i * rnd(0.012, 0.03), 5);   // rắc rắc
    this.burst(0.22, 0.3 * v, "bandpass", 900, 400, 0.03, 1.4, 0.01);   // tóe ướt
  }
  /** Kim loại va đập (đâm tường, đâm cổng) */
  metal(sound, v = 1) {
    if (!this.ok(sound)) return;
    this.thump(80, 30, 0.45, 0.9 * v); this.burst(0.08, 0.9 * v, "lowpass", 2600, 400, 0, 0.8, 0.001);
    for (let i = 0; i < 4; i++) this.tone(rnd(300, 900), rnd(0.3, 0.8), "triangle", 0.05 * v, i * 0.02, rnd(0.6, 0.9));   // tôn rung
    this.burst(0.6, 0.35 * v, "bandpass", 1300, 500, 0.02, 1, 0.005);
  }
  /** Kính vỡ */
  glass(sound, v = 1) { if (!this.ok(sound)) return; for (let i = 0; i < 9; i++) this.burst(0.05, rnd(0.12, 0.28) * v, "highpass", rnd(3500, 6500), 0, i * rnd(0.01, 0.05), 2); this.burst(0.3, 0.2 * v, "highpass", 5000, 0, 0.05, 1); }
  /** Lửa cháy lép bép */
  crackle(sound, v = 1) { if (!this.ok(sound)) return; for (let i = 0; i < 4; i++) this.burst(0.015, rnd(0.08, 0.2) * v, "bandpass", rnd(1500, 4000), 0, rnd(0, 0.3), 4); this.noise(0.4, 0.06 * v, "lowpass", 600, 200); }
  /** Nổ lớn (bình xăng) */
  boom(sound, v = 1) { if (!this.ok(sound)) return; this.burst(0.05, 1.2 * v, "lowpass", 4000, 300, 0, 0.7, 0.001); this.thump(70, 22, 0.9, 1.1 * v); this.burst(1.2, 0.6 * v, "lowpass", 900, 60, 0.02, 0.7, 0.01); for (let i = 0; i < 8; i++) this.burst(0.03, 0.15 * v, "bandpass", rnd(1500, 4000), 0, 0.3 + i * rnd(0.05, 0.15), 3); }
  /** Thịt nát / nội tạng rơi bẹp */
  splat(sound, v = 1) { if (!this.ok(sound)) return; this.burst(0.12, 0.35 * v, "lowpass", 700, 160, 0, 1.2, 0.004); this.burst(0.08, 0.2 * v, "bandpass", 1100, 500, 0.03, 2, 0.006); }
  /** Cắn xé: tiếng thịt bị giật đứt + nhai */
  tear(sound, v = 1) {
    if (!this.ok(sound)) return;
    this.burst(0.25, 0.45 * v, "bandpass", 1400, 600, 0, 1.6, 0.01); this.burst(0.15, 0.3 * v, "lowpass", 600, 200, 0.18, 1, 0.01);
    for (let i = 0; i < 4; i++) this.burst(0.06, 0.18 * v, "bandpass", rnd(700, 1200), 0, 0.35 + i * 0.16, 2, 0.01);   // nhóp nhép
  }
  /** Cầu dao đóng: cạch nặng + điện rít lên */
  breaker(sound, v = 1) { if (!this.ok(sound)) return; this.thump(140, 50, 0.18, 0.7 * v); this.burst(0.04, 0.6 * v, "bandpass", 1800, 0, 0, 3); this.tone(60, 1.4, "sawtooth", 0.05 * v, 0.05, 1); this.tone(120, 1.2, "square", 0.025 * v, 0.05, 1); }
  /** Đèn tuýp mồi sáng: tách tách + ù */
  tubeStart(sound, v = 1) { if (!this.ok(sound)) return; for (let i = 0; i < 3; i++) this.burst(0.01, 0.14 * v, "highpass", 3500, 0, i * rnd(0.05, 0.12), 2); this.tone(100, 0.35, "square", 0.012 * v, 0.2); }
  /** Còi hú quân đội (lên xuống) */
  siren(sound, secs = 3) { if (!this.ok(sound)) return; for (let i = 0; i < secs / 0.9; i++) { this.tone(700, 0.45, "sawtooth", 0.035, i * 0.9, 1.5); this.tone(1050, 0.45, "sawtooth", 0.03, i * 0.9 + 0.45, 0.67); } }
  /** Bình xịt khử trùng / súng phun */
  spray(sound, dur = 1.2) { if (!this.ok(sound)) return; this.noise(dur, 0.22, "highpass", 2200, 3000, 0, 0.6); }
  /** Ruồi vo ve */
  flies(sound, v = 0.4) { if (!this.ok(sound)) return; this.tone(rnd(180, 240), 0.9, "sawtooth", 0.012 * v, 0, rnd(0.9, 1.15)); this.tone(rnd(230, 300), 0.7, "sawtooth", 0.008 * v, 0.2, rnd(0.9, 1.1)); }

  stop() {
    const n = this.n;
    this.n = null;
    if (!n) return;
    try { n.out.gain.setTargetAtTime(0, n.ctx.currentTime, 0.2); setTimeout(() => { try { n.out.disconnect(); } catch { /* đã ngắt */ } }, 1500); } catch { /* bỏ qua */ }
  }
}
