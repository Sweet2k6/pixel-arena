// =====================================================================================
//  XE CỘ (chế độ Cốt Truyện) — bản 9.2
//
//  · Hình xe dựng kiểu "SPRITE STACKING": xếp chồng 14 lát cắt pixel, xoay theo 64 hướng -> nhìn ra khối 3D
//    (bán tải, xe van trắng, xe tải quân đội, xe cứu thương có đèn hú, xe chỉ huy)
//  · Người chơi LÁI: WASD / cần cảm ứng = hướng muốn đi (xe tự bẻ lái về hướng đó), SPACE = phanh tay (drift)
//  · Húc zombie: chạy đủ nhanh thì cán nát (máu, thịt văng, xác văng xa), chậm thì chúng bám vào xe cào cấu
//  · Hỏng dần: kính nứt -> móp méo, 1 đèn pha tắt -> nắp capo bẹp, kính vỡ, khói trắng -> khói đen -> bốc cháy -> chết máy
//  · Kịch bản (AI): chạy theo đường định sẵn, phá tường / húc cổng (xem lệnh "car*" trong storyRun.js)
//  >>> CHỈNH: CAR_CFG
// =====================================================================================
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

export const CAR_CFG = {
  accel: 250,        // tăng tốc (px/s²)
  maxV: 230,         // tốc độ tối đa (px/s)
  revV: 90,          // tốc độ lùi tối đa
  brake: 420,        // phanh
  drag: 0.5,         // cản không khí (tỉ lệ / giây)
  roll: 36,          // ma sát lăn (px/s²)
  turn: 2.9,         // tốc độ bẻ lái tối đa (rad/s)
  grip: 7.5,         // bám đường (trượt ngang mất dần nhanh cỡ nào)
  drift: 1.4,        // bám đường khi kéo phanh tay
  ramKill: 52,       // húc nhanh hơn thế này (px/s) thì zombie nát
  ramDmg: 0.55,      // máu xe mất mỗi con bị húc chết
  wallDmg: 0.075,    // máu xe mất theo tốc độ lúc đâm tường (× px/s, chỉ khi > 50)
  clingDmg: 1.6,     // mỗi con bám vào xe cào cấu: máu / giây
  smoke: [0.62, 0.38, 0.16],   // mốc máu: khói trắng / khói đen / bốc cháy
};

/** Kiểu xe: dài L × ngang W (px), chiều cao lát H, màu, phần cabin (tọa độ dọc thân, từ đuôi -L/2 tới đầu +L/2) */
export const KINDS = {
  pickup:    { L: 44, W: 21, H: 13, body: "#a82a26", dark: "#6a1614", hi: "#d44a40", cab: [-1, 13], bed: true, name: "Bán tải" },
  van:       { L: 50, W: 23, H: 15, body: "#c4c6c0", dark: "#7e807c", hi: "#d8dad4", cab: [-22, 17], stripe: "#3a6ab0", name: "Xe van" },
  truck:     { L: 62, W: 26, H: 17, body: "#56603e", dark: "#2e3622", hi: "#748054", cab: [18, 29], canvas: "#4a5236", name: "Xe tải quân đội" },
  ambulance: { L: 52, W: 24, H: 16, body: "#cfcdc6", dark: "#8a8882", hi: "#e2e0da", cab: [-22, 18], stripe: "#c8282c", bar: true, cross: true, name: "Xe cứu thương" },
  jeep:      { L: 40, W: 21, H: 13, body: "#c8c8c8", dark: "#808080", hi: "#dcdcdc", cab: [-14, 9], bar: true, name: "Xe chỉ huy" },
  sedan:     { L: 40, W: 20, H: 11, body: "#3a4458", dark: "#20263a", hi: "#5a6680", cab: [-9, 8], name: "Ô tô" },
};

// ---------------------------------------------------------------- DỰNG LÁT CẮT
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const SLICES = new Map();   // kind+color+dmg+blood -> [canvas lát z]
function slicesOf(K, key, dmg, blood, seed) {
  const k = `${key}|${dmg}|${blood}`;
  let L = SLICES.get(k);
  if (L) return L;
  L = [];
  const Lx = K.L, Wy = K.W;
  let s = seed | 0 || 7;
  const r = () => ((s = (s * 1664525 + 1013904223) | 0) >>> 0) / 4294967296;
  for (let z = 0; z < K.H; z++) {
    const cv = mk(Lx, Wy), g = cv.getContext("2d");
    const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    // tọa độ lát: x 0 = đuôi, Lx = đầu xe · y 0 = bên trái (nhìn theo hướng xe chạy)
    const X = (u) => Math.round(u + Lx / 2);   // u: dọc thân (-L/2..L/2)
    const wheel = (u) => { R("#101012", X(u) - 4, 0, 8, 3); R("#101012", X(u) - 4, Wy - 3, 8, 3); if (z === 1) { R("#5a5a62", X(u) - 1, 0, 2, 1); R("#5a5a62", X(u) - 1, Wy - 1, 2, 1); } };
    const cab0 = K.cab[0], cab1 = K.cab[1];
    if (z <= 2) {   // bánh xe + gầm
      R("#18181c", 2, 3, Lx - 4, Wy - 6);
      wheel(-Lx / 2 + 9); wheel(Lx / 2 - 10);
      if (K.L > 56) wheel(-Lx / 2 + 19);
    } else if (z <= 6) {   // thân xe
      R(K.body, 1, 1, Lx - 2, Wy - 2); R(K.body, 0, 2, Lx, Wy - 4);
      R(K.dark, 1, Wy - 2, Lx - 2, 1); R(K.hi, 1, 1, Lx - 2, 1);   // gờ hai bên
      if (z === 4 && K.stripe) { R(K.stripe, 2, 1, Lx - 4, 1); R(K.stripe, 2, Wy - 2, Lx - 4, 1); }
      R("#26262a", Lx - 2, 2, 2, Wy - 4); R("#26262a", 0, 2, 1, Wy - 4);   // cản trước / sau
      if (z === 4 || z === 5) {
        const hl = dmg >= 2 ? "#3a3a30" : "#fff4c8";
        R("#fff4c8", Lx - 2, 2, 2, 3); R(hl, Lx - 2, Wy - 5, 2, 3);   // đèn pha (bên phải hỏng khi móp)
        R("#c81c1c", 0, 2, 1, 3); R("#c81c1c", 0, Wy - 5, 1, 3);       // đèn hậu
      }
      if (K.bed && X(cab0) > 2) R("#2a2622", 3, 3, X(cab0) - 4, Wy - 6);   // thùng bán tải (lòng thùng)
    } else if (z === 7) {   // gờ ngang thân
      if (K.bed) { R(K.dark, 1, 1, X(cab0), 2); R(K.dark, 1, Wy - 3, X(cab0), 2); R(K.dark, 1, 1, 2, Wy - 2); R(K.body, X(cab0), 1, Lx - X(cab0) - 1, Wy - 2); }
      else R(K.dark, 1, 1, Lx - 2, Wy - 2);
      R(K.body, X(cab1), 2, Lx - X(cab1) - 2, Wy - 4);   // nắp capo
      if (K.canvas) R(K.canvas, 1, 1, X(cab0) - 2, Wy - 2);
    } else if (z <= K.H - 3) {   // cabin: kính + trụ
      if (K.canvas && z <= K.H - 1) { R(K.canvas, 1, 1, X(cab0) - 2, Wy - 2); R("#3a4028", 1, 1, X(cab0) - 2, 1); }
      R(K.body, X(cab0), 1, X(cab1) - X(cab0), Wy - 2);
      R("#24384c", X(cab0) + 1, 1, X(cab1) - X(cab0) - 2, 1); R("#24384c", X(cab0) + 1, Wy - 2, X(cab1) - X(cab0) - 2, 1);   // kính hông
      R("#2e4a66", X(cab1) - 2, 2, 2, Wy - 4);   // kính chắn gió
      if (z === 9) R("#8ab4d8", X(cab1) - 2, 3, 1, 3);
      for (const u of [cab0, (cab0 + cab1) / 2, cab1 - 2]) { R(K.dark, X(u), 1, 1, 1); R(K.dark, X(u), Wy - 2, 1, 1); }   // trụ
    } else {   // nóc
      if (K.canvas) R(K.canvas, 1, 2, X(cab0) - 2, Wy - 4);
      R(K.hi, X(cab0) + 1, 2, X(cab1) - X(cab0) - 3, Wy - 4);
      R(K.body, X(cab0) + 1, Wy - 3, X(cab1) - X(cab0) - 3, 1);
      if (K.cross && z === K.H - 1) { const cx = X((cab0 + cab1) / 2 - 3); R("#c8282c", cx - 1, Wy / 2 - 3, 2, 6); R("#c8282c", cx - 3, Wy / 2 - 1, 6, 2); }
      if (K.bar && z === K.H - 1) { R("#202024", X(cab1) - 6, 3, 3, Wy - 6); R("#ff3030", X(cab1) - 6, 3, 3, (Wy - 6) / 2 | 0); R("#3060ff", X(cab1) - 6, 3 + ((Wy - 6) / 2 | 0), 3, (Wy - 6) - ((Wy - 6) / 2 | 0)); }
    }
    // ---- HƯ HỎNG ----
    if (dmg >= 1 && z >= 8 && z <= K.H - 3) { R("#c8d8e8", X(cab1) - 2, 3 + (r() * (Wy - 8) | 0), 1, 1); R("#c8d8e8", X(cab1) - 1, 4 + (r() * (Wy - 9) | 0), 1, 2); }   // kính nứt
    if (dmg >= 2 && z >= 3 && z <= 7) for (let i = 0; i < 5; i++) R("rgba(0,0,0,0.35)", (r() * (Lx - 6) | 0) + 2, r() < 0.5 ? 1 : Wy - 3, 3 + (r() * 4 | 0), 2);   // móp
    if (dmg >= 3) {
      if (z >= 3 && z <= 7) { R("#1a1a1c", Lx - 5, 2 + (r() * 4 | 0), 4, 3); R("#3a3a3e", Lx - 8, 4, 6, Wy - 8); R(K.dark, Lx - 6, 1, 3, 2); }   // capo bẹp, cản rơi
      if (z >= 8 && z <= K.H - 3) { R("#0a0e14", X(cab1) - 2, 3, 2, Wy - 6); R("#0a0e14", X(cab0) + 2, 1, 4, 1); }   // kính vỡ toang
    }
    // ---- MÁU ----
    if (blood > 0 && z >= 3 && z <= 9) for (let i = 0; i < blood * 5; i++) {
      const front = r() < 0.75, x = front ? Lx - 1 - (r() * (z >= 8 ? 4 : 10) | 0) : (r() * Lx | 0), y = (r() * Wy) | 0;
      R(r() < 0.5 ? "#5a0810" : "#8a1820", x, y, r() < 0.3 ? 2 : 1, 1);
    }
    L.push(cv);
  }
  SLICES.set(k, L);
  return L;
}
const DIRS = 64;
const FRAMES = new Map();
function frameOf(K, key, dmg, blood, seed, ang, sc = 1) {
  const di = ((Math.round((ang / TAU) * DIRS) % DIRS) + DIRS) % DIRS;
  const k = `${key}|${dmg}|${blood}|${di}|${sc}`;
  let f = FRAMES.get(k);
  if (f) return f;
  const sl = slicesOf(K, key, dmg, blood, seed), a = (di / DIRS) * TAU;
  const S = Math.ceil(Math.hypot(K.L, K.W) * sc) + 4, HH = K.H * sc, cv = mk(S, S + HH), g = cv.getContext("2d");
  g.imageSmoothingEnabled = false;
  for (let z = 0; z < sl.length; z++) for (let q = 0; q < sc; q++) {   // phóng to: mỗi lát dày sc điểm ảnh
    g.save(); g.translate(S / 2, S / 2 + HH - z * sc - q); g.rotate(a); g.scale(sc, sc); g.drawImage(sl[z], -K.L / 2, -K.W / 2); g.restore();
  }
  f = { cv, S, H: HH };
  FRAMES.set(k, f);
  return f;
}

// ---------------------------------------------------------------- XE
export class Vehicle {
  /** run: StoryRun · kind: KINDS · (x, y): tâm xe trên mặt đất · ang: hướng đầu xe (rad) */
  constructor(run, key, kind, x, y, ang = 0, o = {}) {
    this.run = run; this.key = key;
    this.K = { ...KINDS[kind] ?? KINDS.van, ...(o.color ? { body: o.color, hi: o.hi ?? o.color, dark: o.dark ?? o.color } : {}) };
    this.kind = kind; this.skin = `${kind}:${o.color ?? ""}`;
    this.sc = o.scale ?? 1;       // 9.2: phóng to (xe van của Duy: x2)
    this.rail = null;             // 9.2: chế độ "đường ray": xe tự lao về 1 hướng, người chơi chỉ bẻ lên / xuống
    this.x = x; this.y = y; this.ang = ang; this.vx = 0; this.vy = 0; this.av = 0;
    this.maxHp = o.hp ?? 100; this.hp = this.maxHp;
    this.driver = null;        // "player" | "ai" | null
    this.input = { dx: 0, dy: 0, brake: false };
    this.path = null; this.onPath = null;
    this.lights = o.lights ?? false; this.siren = !!o.siren; this.flood = o.flood ?? null;
    this.ghost = !!o.ghost;    // kịch bản: đi xuyên tường (tường được phá bằng lệnh breach)
    this.dead = false; this.engineOn = false; this.blood = 0; this.fire = 0;
    this.kills = 0; this.cling = []; this.seed = (Math.random() * 1e6) | 0;
    this.smokeT = 0; this.hitT = 0; this.skidT = 0; this.sputter = 0; this.t = 0; this.brakeLight = 0;
    this.solid = !!o.solid;    // xe đỗ: chặn đường như vật cản
    if (this.solid) this.addSolid();
  }
  get L() { return this.K.L * this.sc; }
  get W() { return this.K.W * this.sc; }
  get Hh() { return this.K.H * this.sc; }
  get speed() { return Math.hypot(this.vx, this.vy); }
  get fwd() { return this.vx * Math.cos(this.ang) + this.vy * Math.sin(this.ang); }
  get dmg() { const k = this.hp / this.maxHp; return k > 0.75 ? 0 : k > 0.5 ? 1 : k > 0.25 ? 2 : 3; }
  get game() { return this.run.game; }

  /** Xe đỗ yên = vật cản (hộp bao quanh) */
  addSolid() {
    const w = this.run.world; if (!w) return;
    const c = Math.abs(Math.cos(this.ang)), s = Math.abs(Math.sin(this.ang)), hw = (this.L * c + this.W * s) / 2, hh = (this.L * s + this.W * c) / 2;
    this.box = { x: this.x - hw + 2, y: this.y - hh + 2, w: hw * 2 - 4, h: hh * 2 - 4, wall: true, low: true, car: this };
    w.solids.push(this.box); w.buildGrid?.(); this.run.nav = null;
  }
  removeSolid() {
    const w = this.run.world; if (!w || !this.box) return;
    w.solids = w.solids.filter((b) => b !== this.box); this.box = null; w.buildGrid?.(); this.run.nav = null;
  }

  /** Điểm trên thân (u dọc, v ngang) -> tọa độ thế giới */
  pt(u, v) { const c = Math.cos(this.ang), s = Math.sin(this.ang); return [this.x + c * u - s * v, this.y + s * u + c * v]; }
  /** Có đâm vào tường / vật cản không (cả đồ thấp) */
  blocked() {
    if (this.ghost) return null;
    const w = this.run.world, hl = this.L / 2 - 1, hw = this.W / 2 - 1;
    for (const [u, v] of [[hl, -hw], [hl, hw], [hl, 0], [-hl, -hw], [-hl, hw], [-hl, 0], [0, -hw], [0, hw]]) {
      const [x, y] = this.pt(u, v);
      const boxes = w.boxesIn(x - 1, y - 1, x + 1, y + 1, true, w.qBoxes2);
      for (const b of boxes) if (b !== this.box && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return { x, y, u, v, b };
      if (x < 2 || y < 2 || x > w.cols * 16 - 2 || y > w.rows * 16 - 2) return { x, y, u, v, b: null };
    }
    return null;
  }

  // ---------------------------------------------------------------- CẬP NHẬT
  update(dt) {
    this.t += dt;
    const C = CAR_CFG, g = this.game;
    this.hitT = Math.max(0, this.hitT - dt);
    // điều khiển -> ga, phanh, bẻ lái
    let thr = 0, steer = 0, brake = false, hand = false;
    if (!this.dead && this.engineOn) {
      if (this.driver === "player") ({ thr, steer, brake, hand } = this.playerControl());
      else if (this.driver === "ai" && this.path) ({ thr, steer, brake } = this.aiControl(dt));
    } else brake = !this.ghost && this.driver !== "ai";
    if (this.dead) brake = true;
    // mất máu -> yếu máy, khục khặc
    const k = this.hp / this.maxHp;
    const power = this.dead ? 0 : 0.55 + 0.45 * Math.min(1, k * 1.3);
    if (k < 0.3 && !this.dead && (this.sputter -= dt) <= 0) { this.sputter = rand(0.4, 1.6); if (Math.random() < 0.5) { thr *= 0.1; this.coughT = 0.25; } }
    this.coughT = Math.max(0, (this.coughT ?? 0) - dt);
    if (this.coughT > 0) thr *= 0.15;
    // vận tốc dọc / ngang thân
    const c = Math.cos(this.ang), s = Math.sin(this.ang);
    let vf = this.vx * c + this.vy * s, vl = -this.vx * s + this.vy * c;
    const maxV = (this.maxV ?? C.maxV) * power;
    if (brake) vf -= Math.sign(vf) * Math.min(Math.abs(vf), C.brake * dt);
    else if (thr > 0) vf += (vf < 0 ? C.brake : C.accel * power) * thr * dt * (vf > maxV ? 0 : 1);
    else if (thr < 0) vf += (vf > 0 ? -C.brake : -C.accel * 0.6) * -thr * dt * (vf < -C.revV ? 0 : 1) * (vf > 0 ? 1 : 1);
    vf -= Math.sign(vf) * Math.min(Math.abs(vf), (C.roll + Math.abs(vf) * C.drag) * dt * (thr ? 0.25 : 1));
    vl *= Math.exp(-(hand ? C.drift : C.grip) * dt);
    if (this.rail && this.driver === "player" && !this.dead) {
      // ĐƯỜNG RAY: xe lao liên tục theo hướng dir, cần gạt lên / xuống = bẻ lái sang làn trên / dưới
      const Rl = this.rail, want = Rl.v * power * (this.coughT > 0 ? 0.6 : 1), dir = Rl.dir ?? 1;
      const along = this.vx * dir;
      const nv = along + Math.max(-C.brake * dt, Math.min(C.accel * 0.7 * dt, want - along));
      const iy = this.engineOn ? Math.max(-1, Math.min(1, this.input.dy)) : 0;
      const ty = iy * Rl.lat;
      this.vy += (ty - this.vy) * Math.min(1, dt * 5.5);
      this.vx = nv * dir;
      if (this.y < Rl.y0 && this.vy < 0) this.vy *= 0.5;
      if (this.y > Rl.y1 && this.vy > 0) this.vy *= 0.5;
      this.y = Math.max(Rl.y0 - 4, Math.min(Rl.y1 + 4, this.y));
      const ta = Math.atan2(this.vy, Math.abs(this.vx) + 1) * 0.8 * dir + (dir < 0 ? Math.PI : 0);
      this.av = 0; this.ang += angDiff(ta, this.ang) * Math.min(1, dt * 8);
    } else {
    // bẻ lái: cần có tốc độ
    const turnK = Math.min(1, Math.abs(vf) / 55) * Math.sign(vf || 1);
    this.av += (steer * C.turn * turnK * (hand ? 1.35 : 1) - this.av) * Math.min(1, dt * 10);
    this.ang += this.av * dt;
    const c2 = Math.cos(this.ang), s2 = Math.sin(this.ang);
    this.vx = c2 * vf - s2 * vl; this.vy = s2 * vf + c2 * vl;
    }
    this.brakeLight = brake || (thr < 0 && vf > 5) ? 1 : Math.max(0, this.brakeLight - dt * 4);
    // phanh tay / cua gấp: lốp rít + vệt bánh
    if ((Math.abs(vl) > 45 || (hand && Math.abs(vf) > 60)) && (this.skidT -= dt) <= 0) { this.skidT = 0.4; this.run.audio.skid?.(g.sound, Math.min(1, Math.abs(vl) / 120 + 0.3)); }
    if (Math.abs(vl) > 35 || (brake && Math.abs(vf) > 80)) this.skidMark();
    // di chuyển + va chạm tường
    const ox = this.x, oy = this.y, oa = this.ang;
    this.x += this.vx * dt; this.y += this.vy * dt;
    const hit = this.blocked();
    if (hit) {
      this.x = ox; this.y = oy; this.ang = oa - this.av * dt * 0.5;
      const sp = this.speed;
      const nx = hit.u > 0 ? -1 : hit.u < 0 ? 1 : 0;
      if (this.rail && this.driver === "player") {
        // 9.3: đường ray: cạ vào cột / xe thì trượt dọc theo, chỉ mất ít tốc độ + bật ngang ra (không còn kẹt cứng)
        this.x = ox + this.vx * dt * 0.85; this.ang = oa;
        if (this.blocked()) this.x = ox;
        this.vx *= 0.72; this.vy = -this.vy * 0.6 + (hit.v > 0 ? -120 : 120);
        this.av = 0;
      }
      else { this.vx *= -0.28; this.vy *= -0.28; this.av *= -0.4; }
      if (hit.u !== 0) { const c3 = Math.cos(this.ang), s3 = Math.sin(this.ang); this.vx += c3 * nx * 12; this.vy += s3 * nx * 12; }
      if (sp > 50 && this.hitT <= 0) this.crash(hit.x, hit.y, sp);
    }
    if (!this.dead && this.driver) this.ram(dt);
    if (this.decay && this.driver === "player" && !this.dead) this.hp -= this.decay * dt * (this.armor ?? 1);   // máy nóng dần, rỉ dầu
    // khói / lửa theo mức hỏng
    this.smoke(dt, k);
    // âm thanh máy
    if (this.engineOn && !this.dead) {
      this.eng ??= this.run.audio.engine?.(g.sound) ?? null;
      this.eng?.set(Math.min(1, Math.abs(this.fwd) / C.maxV), Math.abs(thr), k < 0.3 ? 1 - k / 0.3 : 0, true);
    } else if (this.eng) { this.eng.stop(); this.eng = null; }
    if (this.hp <= 0 && !this.dead) this.die();
  }
  /** Người chơi: hướng cần gạt = hướng muốn đi */
  playerControl() {
    const I = this.input, len = Math.hypot(I.dx, I.dy);
    if (this.rail) return { thr: 1, steer: 0, brake: false, hand: false, rail: true };
    if (I.brake) return { thr: 0, steer: 0, brake: false, hand: true };
    if (len < 0.2) return { thr: 0, steer: 0, brake: false, hand: false };
    const ta = Math.atan2(I.dy, I.dx), d = angDiff(ta, this.ang), vf = this.fwd;
    if (Math.abs(d) > 2.3 && vf < 45) {   // muốn đi ngược: lùi (đuôi xe quay về phía đó)
      const back = angDiff(ta + Math.PI, this.ang);
      return { thr: -Math.min(1, len) * 0.8, steer: Math.max(-1, Math.min(1, -back * 2)), brake: false, hand: false };
    }
    if (Math.abs(d) > 2.3) return { thr: 0, steer: Math.sign(d), brake: true, hand: false };
    return { thr: Math.min(1, len) * (Math.abs(d) < 1.2 ? 1 : 0.55), steer: Math.max(-1, Math.min(1, d * 2.2)), brake: false, hand: false };
  }
  /** Kịch bản: chạy qua từng điểm */
  aiControl(dt) {
    const P = this.path;
    let wp = P[0];
    while (wp && (wp.x - this.x) ** 2 + (wp.y - this.y) ** 2 < (wp.r ?? 14) ** 2) {
      P.shift(); wp.fn?.(this);
      wp = P[0];
    }
    if (!wp) { this.path = null; const f = this.onPath; this.onPath = null; f?.(this); return { thr: 0, steer: 0, brake: true }; }
    const ta = Math.atan2(wp.y - this.y, wp.x - this.x), d = angDiff(ta, this.ang), vf = this.fwd;
    const want = wp.v ?? 160;
    return { thr: vf < want ? 1 : 0, steer: Math.max(-1, Math.min(1, d * 2.5)), brake: vf > want + 40 };
  }
  /** Đâm tường / vật cản */
  crash(x, y, sp) {
    const g = this.game;
    this.hitT = 0.35;
    this.hp -= Math.max(0, sp - 50) * CAR_CFG.wallDmg * (this.armor ?? 1);
    g.shake(0.25 + Math.min(0.4, sp / 500), 2 + Math.min(6, sp / 40));
    g.pfx?.burst(x, y, this.ang + Math.PI, Math.round(6 + sp / 25), ["#4a4a50", "#8a8a90", "#2a2a2e", "#c8c8c0"]);
    this.run.audio.metal?.(g.sound, Math.min(1.2, 0.4 + sp / 200));
    if (sp > 120) { this.run.audio.glass?.(g.sound, 0.6); g.pfx?.impact(0.06); }
    this.run.react?.(x, y, { r: 260, hop: 2, emote: false, look: true, some: 0.6 });
  }
  /** Húc zombie / gạt người sang bên */
  ram(dt) {
    const g = this.game, hl = this.L / 2, hw = this.W / 2, c = Math.cos(this.ang), s = Math.sin(this.ang), vf = this.fwd, sp = this.speed;
    this.cling.length = 0;
    for (const e of g.enemies) {
      if (e.dead || !e.story || e.spawnTime > 0.2) continue;
      const dx = e.x - this.x, dy = e.y - this.y;
      if (dx * dx + dy * dy > (hl + 14) ** 2) continue;
      const u = dx * c + dy * s, v = -dx * s + dy * c, rr = (e.radius ?? 6) + 2;
      if (Math.abs(u) > hl + rr || Math.abs(v) > hw + rr) continue;
      const front = u > hl - 6 && vf > 0, back = u < -hl + 6 && vf < 0;
      const hitV = front || back ? Math.abs(vf) : Math.abs(vf) * 0.35 + Math.abs(-this.vx * s + this.vy * c);
      if (hitV > CAR_CFG.ramKill && !e.story.immortal && !e.boss) {
        const a = Math.atan2(this.vy, this.vx) + (v > 0 ? 0.5 : -0.5) * Math.min(1, Math.abs(v) / hw);
        this.run.gore?.ramKill(e, a, hitV);
        e.hitAng = a;
        g.killEnemy(e);
        this.kills++; this.blood = Math.min(3, this.blood + 0.25);
        this.hp -= CAR_CFG.ramDmg * (this.armor ?? 1);
        const slow = front || back ? 0.93 : 0.97;
        this.vx *= slow; this.vy *= slow;
        g.shake(0.1, 1.6 + Math.min(2, hitV / 100));
        this.run.audio.ram?.(g.sound, Math.min(1.2, 0.5 + hitV / 220));
        if (hitV > 150 && Math.random() < 0.35) g.freeze = Math.max(g.freeze, 0.025);
        this.run.onRam?.(this, e);
        continue;
      }
      // chậm: đẩy ra ngoài thân xe, zombie bám vào cào cấu
      const pu = Math.abs(u) - (hl + rr), pv = Math.abs(v) - (hw + rr);
      if (pv > pu) { const k = (hw + rr - Math.abs(v)) * Math.sign(v || 1); e.x += -s * k; e.y += c * k; }
      else { const k = (hl + rr - Math.abs(u)) * Math.sign(u || 1); e.x += c * k; e.y += s * k; }
      if (!e.passive && !e.story.hold) { this.cling.push(e); this.hp -= CAR_CFG.clingDmg * dt * (this.armor ?? 1); e.clawT = (e.clawT ?? 0) - dt; if (e.clawT <= 0) { e.clawT = rand(0.5, 0.9); this.run.audio.bang?.(g.sound); g.shake(0.06, 1); } }
    }
    // người (bạn bè): gạt sang bên, không cán
    for (const n of this.run.npcs) {
      if (n.dead || n.gone || n.alpha < 0.5) continue;
      const dx = n.x - this.x, dy = n.y - this.y, u = dx * c + dy * s, v = -dx * s + dy * c;
      if (Math.abs(u) > hl + 5 || Math.abs(v) > hw + 5) continue;
      const k = (hw + 6 - Math.abs(v)) * Math.sign(v || 1);
      this.run.world.moveBody(n, -s * k, c * k, 4);
    }
    // người chơi đứng ngoài xe (xe kịch bản)
    const p = this.run.player;
    if (p && !p.inCar && this.driver === "ai" && sp > 30) {
      const dx = p.x - this.x, dy = p.y - this.y, u = dx * c + dy * s, v = -dx * s + dy * c;
      if (Math.abs(u) < hl + 5 && Math.abs(v) < hw + 5) { const k = (hw + 7 - Math.abs(v)) * Math.sign(v || 1); this.run.world.moveBody(p, -s * k, c * k, 5); }
    }
  }
  /** Vệt lốp trên sàn (vẽ thẳng vào nền tĩnh) */
  skidMark() {
    const fl = this.run.world?.floor; if (!fl) return;
    const g = fl.getContext("2d");
    g.fillStyle = "rgba(10,10,12,0.22)";
    for (const [u, v] of [[-this.L / 2 + 9, -this.W / 2 + 2], [-this.L / 2 + 9, this.W / 2 - 2]]) { const [x, y] = this.pt(u, v); g.fillRect(Math.round(x), Math.round(y), 2, 2); }
  }
  smoke(dt, k) {
    const pf = this.game.pfx; if (!pf) return;
    const S = CAR_CFG.smoke;
    if (k > S[0] && !this.dead) return;
    if ((this.smokeT -= dt) > 0) return;
    const heavy = k < S[1] || this.dead;
    this.smokeT = heavy ? 0.05 : 0.13;
    const [x, y] = this.pt(this.L / 2 - 8, rand(-4, 4));
    pf.smoke.push({ x, y: y - this.Hh + 2, vx: -this.vx * 0.2 + rand(-6, 6), vy: -this.vy * 0.2 - rand(10, 22), r: rand(2, 3.5), gr: rand(8, 15), t: 0, life: rand(1.2, 2.4), a: heavy ? rand(0.4, 0.55) : rand(0.18, 0.28), col: heavy ? "#1a1a1e" : "#9a9aa4" });
    if (pf.smoke.length > 160) pf.smoke.splice(0, pf.smoke.length - 160);
    this.fire = k < S[2] || this.dead ? Math.min(1, this.fire + dt * 4) : 0;
    if (this.fire > 0 && Math.random() < 0.15) this.run.audio.crackle?.(this.game.sound, 0.5);
  }
  /** Chết máy: khói đen, lửa, xe trôi dần rồi đứng */
  die() {
    this.dead = true; this.hp = 0; this.engineOn = false;
    this.eng?.stop(); this.eng = null;
    const g = this.game, [x, y] = this.pt(this.L / 2 - 6, 0);
    g.pfx?.burst(x, y - 6, this.ang, 18, ["#2a2a2e", "#4a4a50", "#ff8a2a", "#1a1a1c"]);
    this.run.audio.boom?.(g.sound, 0.55);
    g.shake(0.4, 4);
    this.run.onCarDead?.(this);
  }
  /** Nổ tung (lệnh carBoom) */
  explode() {
    const g = this.game;
    this.hp = 0; if (!this.dead) this.die();
    this.fire = 1; this.burnt = true;
    for (let i = 0; i < 3; i++) g.pfx?.burst(this.x + rand(-10, 10), this.y + rand(-6, 6), rand(0, TAU), 20, ["#1a1a1c", "#3a3a3e", "#ff8a2a", "#ffd060", "#5a5a60"]);
    this.run.audio.boom?.(g.sound, 1.1);
    g.shake(0.8, 8); g.pfx?.impact(0.1);
    this.run.flashCol = "#ffb060"; this.run.flashA = 0.7;
    // ai đứng gần thì văng
    for (const e of g.enemies) if (!e.dead && e.story && (e.x - this.x) ** 2 + (e.y - this.y) ** 2 < 60 * 60) { const a = Math.atan2(e.y - this.y, e.x - this.x); this.run.gore?.ramKill(e, a, 220); e.hitAng = a; g.killEnemy(e); }
  }

  // ---------------------------------------------------------------- VẼ
  /** Là 1 "diễn viên" để sắp chiều sâu cùng người / zombie */
  actor() { return { x: this.x, y: this.roofer ? this.y - this.W : this.y + 3, draw: (c) => this.draw(c) }; }
  draw(c) {
    const K = this.K, f = frameOf(K, this.skin, this.burnt ? 3 : this.dmg, Math.round(this.blood), this.seed, this.ang, this.sc);
    // bóng đổ
    c.save(); c.translate(Math.round(this.x) + 2 * this.sc, Math.round(this.y) + 3 * this.sc); c.rotate(this.ang);
    c.fillStyle = "rgba(0,0,0,0.45)"; c.fillRect(-this.L / 2, -this.W / 2, this.L, this.W);
    c.restore();
    const shake = this.engineOn && !this.dead ? (Math.sin(this.t * 60) > 0.6 ? 1 : 0) : 0;
    if (this.burnt) c.filter = "brightness(0.35) saturate(0.3)";
    c.drawImage(f.cv, Math.round(this.x - f.S / 2), Math.round(this.y - f.S / 2 - f.H) - shake);
    if (this.burnt) c.filter = "none";
  }
  /** Lớp phát sáng: lửa liếm trên capo (hạt lửa bốc lên, đổi màu trắng -> vàng -> cam -> đỏ sẫm) */
  drawFx(c) {
    const F = (this.flames ??= []), dt = Math.min(0.05, this.run.dtNow ?? 0.016);
    if (this.fire > 0) {
      const n = Math.round((this.burnt ? 5 : 3) * this.fire * (dt / 0.016));
      for (let i = 0; i < n; i++) {
        const [x, y] = this.pt(this.L / 2 - rand(4, this.burnt ? this.L - 6 : 16), rand(-this.W / 2 + 4, this.W / 2 - 4));
        F.push({ x, y: y - this.Hh + 2, vx: rand(-8, 8) - this.vx * 0.3, vy: rand(-46, -26), t: 0, life: rand(0.35, 0.7), s: rand(2, 4) });
      }
    }
    if (!F.length) return;
    c.save(); c.globalCompositeOperation = "lighter";
    let j = 0;
    for (const f of F) {
      f.t += dt; if (f.t >= f.life) continue;
      f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.96;
      const u = f.t / f.life, s = Math.max(1, Math.round(f.s * (1 - u * 0.7)));
      c.fillStyle = u < 0.15 ? "rgba(255,250,210,0.95)" : u < 0.4 ? "rgba(255,200,80,0.85)" : u < 0.7 ? "rgba(255,110,30,0.7)" : "rgba(150,30,10,0.5)";
      c.fillRect(Math.round(f.x - s / 2), Math.round(f.y - s / 2), s, s);
      F[j++] = f;
    }
    F.length = j;
    c.restore();
  }
  /** Nguồn sáng: đèn pha, đèn hậu, đèn hú, đèn rọi, lửa */
  lightsInto(add) {
    const t = this.run.lifeT ?? this.t;
    if (this.lights && !this.dead) {
      const flick = this.dmg >= 3 && Math.sin(t * 23) > 0.7 ? 0.3 : 1;
      for (const side of [-1, 1]) {
        if (side === 1 && this.dmg >= 2) continue;   // đèn bên phải vỡ
        const [x, y] = this.pt(this.L / 2, side * this.W / 3.2);
        add(x, y - 4 * this.sc, 175 * (this.sc > 1 ? 1.4 : 1), "#fff3cc", 0.95 * flick, 0.12, { ang: this.ang, spread: 0.36 });
        add(x, y - 4, 16, "#fff3cc", 0.8 * flick, 0.4);
      }
      for (const side of [-1, 1]) { const [x, y] = this.pt(-this.L / 2, side * this.W / 3); add(x, y - 4, 18 + this.brakeLight * 14, "#ff2020", 0.5 + this.brakeLight * 0.4, 0.35); }
    }
    if (this.siren && !this.burnt) {
      const on = Math.floor(t * 5) % 2;
      add(this.x, this.y - this.Hh - 2, 80, on ? "#ff2a2a" : "#2a5aff", 0.75, 0.35);
    }
    if (this.flood != null) add(this.x, this.y - this.Hh, 260, "#f4f8ff", 0.95, 0.1, { ang: this.flood, spread: 0.3 });
    if (this.fire > 0) { const [x, y] = this.pt(this.L / 2 - 9, 0); add(x, y - 10, 70 + Math.sin(t * 19) * 8, "#ff9a3a", 0.85 * this.fire, 0.35); }
  }
  stop() { this.eng?.stop(); this.eng = null; }
}

// ---------------------------------------------------------------- CỬA CHỐNG CHÁY (cửa cuốn thép chắn ngang hành lang)
export class Shutter {
  /** col: cột · r0..r1: các hàng hành lang bị chắn · open: 0 = đóng kín, 1 = kéo lên hết */
  constructor(run, key, col, r0, r1, open = 0) {
    this.run = run; this.key = key; this.col = col; this.r0 = r0; this.r1 = r1; this.open = open; this.to = open; this.sp = 2; this.box = null;
    this.x = col * 16 + 5; this.solid(open < 0.45);
  }
  solid(on) {
    const w = this.run.world;
    if (on && !this.box) { this.box = { x: this.x - 1, y: this.r0 * 16, w: 8, h: (this.r1 - this.r0 + 1) * 16, wall: true, shutter: this }; w.solids.push(this.box); w.buildGrid?.(); this.run.nav = null; }
    if (!on && this.box) { w.solids = w.solids.filter((b) => b !== this.box); this.box = null; w.buildGrid?.(); this.run.nav = null; }
  }
  update(dt) {
    if (this.open === this.to) return;
    const was = this.open;
    this.open = this.to > this.open ? Math.min(this.to, this.open + dt * this.sp) : Math.max(this.to, this.open - dt * this.sp);
    if (this.open < 0.45) this.solid(true); else this.solid(false);
    if (this.open === 0 && was > 0) {   // đóng sập: rầm + bụi
      const g = this.run.game;
      this.run.audio.metal?.(g.sound, 1.1); g.shake(0.45, 5);
      g.pfx?.burst(this.x + 3, (this.r1 + 1) * 16, Math.PI / 2, 10, ["#4a4a50", "#8a8a90", "#2a2a2e"]);
    }
  }
  actor() { return { x: this.x, y: (this.r1 + 1) * 16 - 1, draw: (c) => this.draw(c) }; }
  draw(c) {
    const R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const top = this.r0 * 16 - 26, bot = (this.r1 + 1) * 16, gap = this.open * ((bot - top) - 8), X = this.x;
    R("rgba(0,0,0,0.35)", X + 6, top + 8, 3, bot - top - 8);
    R("#1a1c20", X - 2, top - 4, 10, 6);   // hộp cuốn
    for (let y = top; y < bot - gap - 2; y += 3) { R("#3c4048", X, y, 6, 2); R("#5a606a", X, y, 6, 1); }
    const by = bot - gap - 4;
    for (let i = 0; i < 6; i++) R(i % 2 ? "#14141a" : "#e0b020", X + i, by, 1, 3);   // vạch vàng đen ở mép dưới
    R("#2a2a30", X - 1, by + 3, 8, 1);
  }
}

// ---------------------------------------------------------------- CỔNG SẮT (húc được)
export class Gate {
  /** (x, y): góc trái-dưới · w: bề ngang (px) · ngang theo trục x */
  constructor(run, x, y, w) {
    this.run = run; this.x = x; this.y = y; this.w = w; this.broken = false; this.leaves = null;
    this.box = { x, y: y - 6, w, h: 8, wall: true, low: true, gate: this };
    run.world.solids.push(this.box); run.world.buildGrid?.(); run.nav = null;
  }
  /** Bị húc tung: 2 cánh văng theo hướng a */
  smash(a, sp = 200) {
    if (this.broken) return;
    this.broken = true;
    const w = this.run.world, g = this.run.game;
    w.solids = w.solids.filter((b) => b !== this.box); w.buildGrid?.(); this.run.nav = null;
    this.leaves = [0, 1].map((i) => ({ x: this.x + (i + 0.5) * this.w / 2, y: this.y, vx: Math.cos(a) * sp * 0.6 + (i ? 40 : -40), vy: Math.sin(a) * sp * 0.6, rot: 0, vr: (i ? 1 : -1) * rand(2, 5), z: 0, vz: rand(60, 120), t: 0 }));
    for (let i = 0; i < 3; i++) g.pfx?.burst(this.x + this.w * (0.25 + i * 0.25), this.y - 4, a, 14, ["#3a3a40", "#6a6a72", "#8a8a96", "#1a1a1e", "#c8c0a0"]);
    this.run.audio.metal?.(g.sound, 1.3); this.run.audio.crash?.(g.sound, 0.8);
  }
  update(dt) {
    if (!this.leaves) return;
    for (const L of this.leaves) {
      L.t += dt;
      if (L.z > 0 || L.vz > 0) { L.x += L.vx * dt; L.y += L.vy * dt; L.z += L.vz * dt; L.vz -= 400 * dt; L.rot += L.vr * dt; if (L.z <= 0) { L.z = 0; L.vz = 0; L.vx *= 0.2; L.vy *= 0.2; L.vr = 0; this.run.audio.metal?.(this.run.game.sound, 0.4); } }
      else { const k = Math.pow(0.05, dt); L.x += L.vx * dt; L.y += L.vy * dt; L.vx *= k; L.vy *= k; }
    }
  }
  actor() { return { x: this.x + this.w / 2, y: this.y + 1, draw: (c) => this.draw(c) }; }
  draw(c) {
    const R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    if (!this.broken) {   // 2 cánh cổng song sắt + ổ khóa xích
      R("rgba(0,0,0,0.35)", this.x, this.y + 1, this.w, 3);
      for (let i = 0; i < this.w; i += 4) { R("#0e0e10", this.x + i, this.y - 26, 2, 27); R("#4a4a52", this.x + i, this.y - 26, 1, 26); R("#6a6a74", this.x + i, this.y - 28, 2, 2); }
      R("#2a2a30", this.x, this.y - 22, this.w, 3); R("#2a2a30", this.x, this.y - 6, this.w, 3); R("#5a5a62", this.x, this.y - 22, this.w, 1);
      R("#14141a", this.x + this.w / 2 - 1, this.y - 26, 2, 27);
      R("#8a8a90", this.x + this.w / 2 - 4, this.y - 15, 8, 2); R("#c8a040", this.x + this.w / 2 - 2, this.y - 14, 4, 4);   // xích + ổ khóa
      return;
    }
    for (const L of this.leaves) {   // cánh cổng nằm vặn vẹo trên đường
      c.save(); c.translate(Math.round(L.x), Math.round(L.y - L.z)); c.rotate(L.rot);
      R("rgba(0,0,0,0.35)", -this.w / 4, 2, this.w / 2, 3);
      for (let i = 0; i < this.w / 2; i += 4) { R("#0e0e10", -this.w / 4 + i, -12, 2, 14); R("#4a4a52", -this.w / 4 + i, -12, 1, 13); }
      R("#2a2a30", -this.w / 4, -9, this.w / 2, 2); R("#2a2a30", -this.w / 4, -2, this.w / 2, 2);
      c.restore();
    }
  }
}
