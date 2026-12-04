// =====================================================================================
//  MÁU ME (chế độ Cốt Truyện) — bản 9.2
//
//  · MẢNH THỊT văng: thịt vụn, ruột, xương, sọ, não, răng, mắt, cả tay chân — bay vòng cung, nảy, trượt, để lại
//    vệt máu trên sàn rồi NẰM LẠI luôn (không biến mất) cho tới khi đổi phòng
//  · Bắn trúng đầu: đầu nổ tung (xác KHÔNG ĐẦU, cổ phun máu từng nhịp)
//  · Xe húc: người văng xa hoặc nát bét thành từng mảnh
//  · Bị cắn: máu bắn lên MÀN HÌNH rồi chảy dọc xuống · ruồi bu quanh xác lâu
//  >>> CHỈNH: GORE bên dưới (GORE.on = false: tắt hết)
// =====================================================================================
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];

export const GORE = {
  on: true,
  maxGibs: 420,        // số mảnh thịt nằm trên sàn tối đa (quá thì mảnh cũ nhất biến mất)
  headshot: 1,         // 1 = đầu nổ tung khi bị bắn trúng đầu mà chết
  screen: 1,           // máu bắn lên màn hình khi bị cắn (0 = tắt)
  flies: 1,            // ruồi quanh xác
  skin: ["#6e7a5e", "#5e6a50", "#7e866a", "#8a7a64"],   // da xác sống (xám xanh, tím tái)
};

/** Bảng màu từng loại mảnh: [tối, giữa, sáng] */
const COL = {
  meat:  ["#2a0408", "#5e0c14", "#8e1a22"],
  gut:   ["#3a0c18", "#a0404e", "#d07888"],
  bone:  ["#5a5248", "#c8c0aa", "#ece4d0"],
  skull: ["#4a4238", "#d8d0bc", "#f4ecd8"],
  brain: ["#5a2a34", "#b8808a", "#e0b0b6"],
  eye:   ["#1a1010", "#e8e4dc", "#ffffff"],
  tooth: ["#8a8070", "#e8e0cc", "#ffffff"],
  skin:  ["#3a4232", "#6e7a5e", "#8e9a7c"],
  cloth: ["#14141a", "#2e3040", "#4a4c5e"],
};

export class Gore {
  constructor(run) {
    this.run = run;
    this.gibs = [];         // mảnh thịt (bay / nằm)
    this.spurts = [];       // vết cổ / vết thương phun máu theo nhịp
    this.screen = [];       // vệt máu trên màn hình
    this.flyT = 6;
  }
  get game() { return this.run.game; }
  get decals() { return this.run.game.decals; }
  clear() { this.gibs.length = 0; this.spurts.length = 0; }

  // ---------------------------------------------------------------- TẠO MẢNH
  /** 1 mảnh: kind trong COL hoặc "limb" (tay/chân) · (x,y) chân · z độ cao · a hướng văng · sp tốc độ */
  gib(kind, x, y, z, a, sp, o = {}) {
    if (!GORE.on) return null;
    if (this.gibs.length >= GORE.maxGibs) { const i = this.gibs.findIndex((g) => g.rest); this.gibs.splice(i >= 0 ? i : 0, 1); }
    const g = {
      kind, x, y, z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7, vz: rand(40, 150) * (o.pop ?? 1),
      rot: Math.random() * TAU, vr: rand(-14, 14), rest: false, t: 0, dropT: 0, slide: 0,
      s: o.s ?? (kind === "limb" ? 1 : kind === "gut" ? rand(3, 6) | 0 : Math.random() < 0.4 ? 2 : 1),
      skin: o.skin ?? pick(GORE.skin), cloth: o.cloth ?? pick(["#2e3040", "#4a3a2a", "#3a4a5a", "#5a2a2a", "#e0dcd0"]), wet: 1,
    };
    this.gibs.push(g);
    return g;
  }
  /** Nổ một mớ thịt tại chỗ (dùng chung) */
  burst(x, y, z, a, n = 10, power = 1, spread = 1.6, mix = null) {
    const kinds = mix ?? ["meat", "meat", "meat", "gut", "bone", "meat", "skin"];
    for (let i = 0; i < n; i++) this.gib(pick(kinds), x + rand(-3, 3), y + rand(-2, 2), z + rand(-4, 4), a + rand(-spread, spread) / 2, rand(30, 150) * power);
    this.game.blood?.spray("red", x, y, z, a, Math.round(n * 1.6), 1.2 * power);
    this.game.pfx?.hit(x, y - z, a, true, "#7a0a12");
  }
  /** ĐẦU NỔ TUNG (bị bắn trúng đầu mà chết): sọ vỡ, não, răng, mắt + cổ phun máu */
  headshot(e, a) {
    if (!GORE.on || !GORE.headshot) return;
    const h = Math.max(14, e.y - e.cy) * 1.55, x = e.cx, y = e.y;
    const mix = ["skull", "skull", "brain", "brain", "meat", "meat", "tooth", "eye", "skull"];
    for (let i = 0; i < 13; i++) this.gib(pick(mix), x + rand(-2, 2), y, h + rand(-3, 3), a + rand(-1.1, 1.1), rand(50, 190), { pop: 1.2 });
    this.game.blood?.spray("red", x, y, h, a, 26, 1.6);
    this.game.blood?.spray("red", x, y, h, a + Math.PI + rand(-0.6, 0.6), 8, 0.7);
    for (let i = 0; i < 5; i++) this.game.pfx?.hit(x, y - h, a + rand(-0.8, 0.8), true, "#8a0a14");
    this.decals?.add("red", x + Math.cos(a) * 14, y + Math.sin(a) * 6, a, 1.3);
    this.spurt(e, a, 1.6);
    this.run.audio.splat?.(this.game.sound, 0.8);
  }
  /** Cổ / vết thương phun máu theo nhịp tim (bám theo xác vừa ngã) */
  spurt(e, a, secs = 1.4) { this.spurts.push({ e, a, t: 0, life: secs, beat: 0 }); }
  /** XE HÚC: nát bét (full) hoặc văng xa còn nguyên xác */
  ramKill(e, a, speed) {
    const full = speed > 150 ? Math.random() < 0.55 : Math.random() < 0.22;
    const x = e.cx, y = e.y, h = Math.max(10, e.y - e.cy);
    const power = Math.min(1.8, 0.6 + speed / 160);
    if (full) {
      e.noCorpse = true;
      this.gib("limb", x, y, h, a + rand(-0.5, 0.5), rand(90, 200) * power, { pop: 1.3 });
      this.gib("limb", x, y, h * 0.6, a + rand(-0.9, 0.9), rand(60, 160) * power, { pop: 1.1 });
      if (Math.random() < 0.6) this.gib("limb", x, y, h * 0.3, a + rand(-1.2, 1.2), rand(40, 140) * power, { pop: 0.9 });
      this.burst(x, y, h, a, 18, power, 2.2, ["meat", "meat", "gut", "gut", "bone", "skin", "cloth", "meat", "skull", "brain"]);
      this.decals?.addPool("red", x + Math.cos(a) * 10, y + Math.sin(a) * 5, 1.5, 2);
      for (let i = 0; i < 3; i++) this.decals?.add("red", x + Math.cos(a) * (8 + i * 12), y + Math.sin(a) * (4 + i * 6), a, 1.2);
    } else {
      e.corpseKnock = 2.6 + speed / 70;
      this.burst(x, y, h * 0.7, a, 7, power * 0.8, 1.8);
      this.decals?.add("red", x + Math.cos(a) * 8, y + Math.sin(a) * 4, a, 1.4);
    }
  }
  /** Người bị cắn chết (NPC): xé thịt, máu loang lớn */
  maul(x, y, a = -Math.PI / 2) {
    this.burst(x, y, 8, a, 9, 0.7, 3, ["meat", "meat", "gut", "skin", "cloth", "meat"]);
    this.decals?.addPool("red", x + 6, y + 1, 1.6, 3);
    this.decals?.add("red", x - 6, y + 2, a + Math.PI, 1.2);
  }
  /** Máu bắn lên màn hình (k: 0..1 độ nặng) */
  screenHit(k = 1) {
    if (!GORE.screen) return;
    const now = this.run.lifeT ?? 0;
    if (now - (this.lastScreen ?? -9) < 0.6) return;
    this.lastScreen = now;
    const n = Math.round(1 + k * 2);
    for (let i = 0; i < n; i++) {
      const edge = Math.random() < 0.7;
      const x = edge ? (Math.random() < 0.5 ? rand(0, 0.22) : rand(0.78, 1)) : rand(0.25, 0.75), y = rand(0.05, 0.7);
      this.screen.push({ x, y, r: rand(0.012, 0.03) * (0.7 + k * 0.5), t: 0, life: rand(3.5, 6), drips: Array.from({ length: 1 + ((Math.random() * 3) | 0) }, () => ({ dx: rand(-0.7, 0.7), len: 0, v: rand(0.012, 0.05), w: Math.random() < 0.5 ? 1 : 2 })), seed: Math.random() * 99 });
    }
    if (this.screen.length > 9) this.screen.splice(0, this.screen.length - 9);
  }

  // ---------------------------------------------------------------- CẬP NHẬT
  update(dt) {
    const W = this.game.world, D = this.decals;
    for (const g of this.gibs) {
      if (g.rest) continue;
      g.t += dt;
      const nx = g.x + g.vx * dt, ny = g.y + g.vy * dt;
      if (W?.solidAt?.(nx, ny, 1)) { g.vx *= -0.3; g.vy *= -0.3; }   // đập tường dội lại
      else { g.x = nx; g.y = ny; }
      g.z += g.vz * dt; g.vz -= 520 * dt; g.rot += g.vr * dt;
      if (g.z > 2 && (g.dropT -= dt) <= 0) { g.dropT = 0.05; if (Math.random() < 0.6) D?.addDrop("red", g.x, g.y + 1, Math.atan2(g.vy, g.vx), 1); }   // nhỏ máu dọc đường bay
      if (g.z <= 0) {
        g.z = 0;
        if (g.vz < -70) {   // chạm sàn: bẹp + nảy
          if (g.kind !== "tooth" && g.kind !== "eye" && Math.random() < 0.7) D?.add("red", g.x, g.y, Math.atan2(g.vy, g.vx), g.kind === "limb" ? 0.8 : 0.45);
          g.vz = -g.vz * (g.kind === "bone" || g.kind === "skull" || g.kind === "tooth" ? 0.42 : 0.18);
          g.vx *= 0.55; g.vy *= 0.55; g.vr *= 0.5;
        } else {   // trượt trên sàn ướt
          g.vz = 0;
          const sp = Math.hypot(g.vx, g.vy), k = Math.pow(0.02, dt);
          g.vx *= k; g.vy *= k; g.vr *= k;
          if (sp > 14 && (g.slide += sp * dt) > 6 && g.kind !== "tooth") { g.slide = 0; D?.addSmear("red", g.x, g.y, Math.atan2(g.vy, g.vx)); }
          if (sp < 4) { g.rest = true; g.vx = g.vy = 0; if (g.kind === "limb" || g.kind === "gut") D?.addPool("red", g.x, g.y + 1, 0.55, 4); }
        }
      }
    }
    // cổ phun máu theo nhịp
    for (const s of this.spurts) {
      s.t += dt;
      if ((s.beat -= dt) > 0) continue;
      s.beat = 0.22 + s.t * 0.08;
      const e = s.e, k = Math.max(0, 1 - s.t / s.life);
      const c = this.game.corpses.find((q) => q.src === e);
      const x = c ? c.x + Math.sin(c.rot) * 14 : e.x, y = c ? c.y - 2 : e.y;
      this.game.blood?.spray("red", x, y, 3, s.a + rand(-0.4, 0.4) + (c ? (Math.sin(c.rot) > 0 ? 0 : Math.PI) : 0), Math.round(3 + 6 * k), 0.5 + 0.6 * k);
    }
    this.spurts = this.spurts.filter((s) => s.t < s.life);
    // máu trên màn hình: chảy dọc xuống rồi khô mờ
    for (const b of this.screen) { b.t += dt; for (const d of b.drips) d.len = Math.min(0.35, d.len + d.v * dt * Math.max(0, 1 - b.t / b.life * 1.4)); }
    this.screen = this.screen.filter((b) => b.t < b.life);
    // ruồi vo ve khi đứng gần xác
    if (GORE.flies && (this.flyT -= dt) <= 0) {
      this.flyT = rand(4, 9);
      const p = this.run.player;
      if (p && this.game.corpses.some((c) => c.t > 6 && (c.x - p.x) ** 2 + (c.y - p.y) ** 2 < 90 * 90)) this.run.audio.flies?.(this.game.sound, 0.5);
    }
  }

  // ---------------------------------------------------------------- VẼ
  drawOne(c, g) {
    const X = Math.round(g.x), Y = Math.round(g.y - g.z), C = COL[g.kind] ?? COL.meat;
    const R = (col, a, b, w, h) => { c.fillStyle = col; c.fillRect(X + a, Y + b, w, h); };
    const horiz = Math.abs(Math.cos(g.rot)) > 0.5;
    switch (g.kind) {
      case "limb": {   // tay / chân: ống tay áo + da + bàn tay (xoay theo 4 hướng)
        const d = horiz ? [Math.cos(g.rot) > 0 ? 1 : -1, 0] : [0, Math.sin(g.rot) > 0 ? 1 : -1];
        for (let i = 0; i < 9; i++) {
          const col = i < 4 ? g.cloth : i < 8 ? g.skin : "#2a0408";
          const px = d[0] * (i - 4), py = d[1] * (i - 4) * 0.6;
          R(col, Math.round(px), Math.round(py), horiz ? 1 : 2, horiz ? 2 : 1);
        }
        R("#8e1a22", -d[0] * 5, Math.round(-d[1] * 3), 2, 2); R("#e8e0cc", -d[0] * 5, Math.round(-d[1] * 3), 1, 1);   // đầu xương trắng ở chỗ đứt
        break;
      }
      case "gut": {   // ruột: dây hồng ngoằn ngoèo
        for (let i = 0; i < g.s + 2; i++) R(i % 2 ? C[1] : C[2], Math.round(Math.cos(g.rot + i * 0.9) * i * 0.8), Math.round(Math.sin(g.rot * 1.3 + i * 1.1) * 1.5), 1, 1);
        R(C[0], 0, 1, 2, 1);
        break;
      }
      case "skull": R(C[1], 0, 0, 3, 2); R(C[2], 0, 0, 2, 1); R(C[0], 1, 1, 1, 1); break;
      case "brain": R(C[1], 0, 0, 3, 2); R(C[2], 1, 0, 1, 1); R(C[0], 0, 1, 1, 1); break;
      case "eye": R(C[1], 0, 0, 2, 1); R(C[0], Math.cos(g.rot) > 0 ? 1 : 0, 0, 1, 1); R("#8e1a22", 0, 1, 1, 1); break;
      case "tooth": R(C[2], 0, 0, 1, 1); break;
      case "bone": if (horiz) { R(C[1], -1, 0, 4, 1); R(C[2], -1, 0, 1, 1); R(C[0], 2, 0, 1, 1); } else { R(C[1], 0, -1, 1, 3); R(C[2], 0, -1, 1, 1); } break;
      case "skin": R(g.skin, 0, 0, g.s + 1, 1); R(C[0], 0, 1, g.s, 1); break;
      case "cloth": R(g.cloth, 0, 0, g.s + 1, g.s); R("#5e0c14", g.s, g.s - 1, 1, 1); break;
      default: {   // thịt vụn: cục đỏ thẫm có ánh ướt
        const s = g.s;
        R(C[0], 0, 0, s + 1, s); R(C[1], 0, 0, s, s); if (s > 1) R(C[2], 0, 0, 1, 1);
        if (g.wet && Math.random() < 0.02) R("#f09090", s - 1, 0, 1, 1);
      }
    }
  }
  /** Mảnh nằm trên sàn (dưới chân người) */
  drawGround(c, cam) { for (const g of this.gibs) if (g.z <= 0.5 && cam.inView(g.x, g.y, 12)) this.drawOne(c, g); }
  /** Mảnh đang bay + ruồi (trên người) */
  drawAir(c, cam) {
    for (const g of this.gibs) {
      if (g.z <= 0.5 || !cam.inView(g.x, g.y, 30)) continue;
      c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(Math.round(g.x), Math.round(g.y), 2, 1);
      this.drawOne(c, g);
    }
    if (!GORE.flies) return;
    const t = this.run.lifeT, list = this.game.corpses;
    c.fillStyle = "#0a0a0c";
    let n = 0;
    for (const k of list) {
      if (k.t < 5 || !cam.inView(k.x, k.y, 20) || n++ > 30) continue;
      const seed = k.x * 0.37 + k.y * 0.11;
      for (let i = 0; i < 3; i++) {
        const s = seed + i * 2.1, fx = k.x + Math.sin(t * 6.3 + s) * 7 + Math.sin(t * 13.1 + s * 2) * 3, fy = k.y - 5 + Math.cos(t * 8.7 + s) * 3 - Math.abs(Math.sin(t * 4.9 + s)) * 5;
        c.fillRect(Math.round(fx), Math.round(fy), 1, 1);
      }
    }
  }
  /** Máu trên màn hình (tọa độ màn hình) */
  drawScreen(c, W, H) {
    for (const b of this.screen) {
      const u = b.t / b.life, a = u < 0.05 ? u / 0.05 : Math.max(0, 1 - Math.max(0, u - 0.45) / 0.55);
      if (a <= 0.01) continue;
      const X = b.x * W, Y = b.y * H, r = b.r * H;
      c.globalAlpha = a * 0.62;
      c.fillStyle = u > 0.4 ? "#3a0408" : "#5a0810";
      for (let i = 0; i < 12; i++) {   // vệt bắn tóe: 1 giọt chính + các tia văng nhỏ (vuông pixel)
        const aa = i * 2.4 + b.seed, rr = i === 0 ? r : Math.max(1, r * (0.12 + ((i * 37 + b.seed * 7) % 10) / 40)), d = i === 0 ? 0 : r * (1 + ((i * 13) % 7) / 3);
        const px = Math.round(X + Math.cos(aa) * d), py = Math.round(Y + Math.sin(aa) * d * 0.8), s2 = Math.round(rr * 2);
        if (i === 0) { c.beginPath(); c.arc(px, py, rr, 0, TAU); c.fill(); } else c.fillRect(px, py, s2, s2);
      }
      for (const d of b.drips) { const dx = X + d.dx * r; c.fillRect(Math.round(dx), Math.round(Y), d.w, Math.round(d.len * H)); c.fillRect(Math.round(dx) - (d.w > 1 ? 0 : 0), Math.round(Y + d.len * H), d.w + 1, 2); }
      c.globalAlpha = a * 0.5; c.fillStyle = "#c03040"; c.beginPath(); c.arc(X - r * 0.3, Y - r * 0.3, Math.max(1, r * 0.2), 0, TAU); c.fill();   // ánh ướt
    }
    c.globalAlpha = 1;
  }
}

// =====================================================================================
//  TRANG TRÍ MÁU ME CHO PHÒNG (vẽ thẳng vào nền tĩnh lúc dựng phòng — xem StoryWorld.paintScenery)
// =====================================================================================
const RR = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
/** Vết máu kéo lê: ai đó bị lôi đi (x,y) -> theo hướng a, dài len */
export function paintDrag(g, x, y, a, len, rg) {
  const ux = Math.cos(a), uy = Math.sin(a) * 0.7;
  for (let i = 0; i < len; i += 1) {
    const w = 3 + Math.sin(i * 0.3) * 1.5 + rg() * 1.5, px = x + ux * i, py = y + uy * i;
    RR(g, i % 7 < 5 ? "rgba(74,8,16,0.85)" : "rgba(104,16,22,0.8)", px - uy * w / 2, py - w / 2, 2, w);
    if (rg() < 0.12) RR(g, "rgba(40,4,8,0.9)", px + rg() * 4 - 2, py + rg() * 6 - 3, 1, 1);
  }
  for (let k = 0; k < 2; k++) { const i = rg() * len; RR(g, "rgba(30,4,8,0.9)", x + ux * i - 2, y + uy * i - 3, 4, 3); }   // dấu tay cào
}
export function paintPool(g, x, y, r, rg) {
  for (let i = 0; i < 26; i++) { const a = rg() * Math.PI * 2, d = rg() * r; RR(g, i % 3 ? "rgba(70,8,14,0.9)" : "rgba(40,4,8,0.9)", x + Math.cos(a) * d - 2, y + Math.sin(a) * d * 0.5 - 1, 4, 2); }
  RR(g, "rgba(110,18,26,0.7)", x - r * 0.3, y - 1, r * 0.5, 1);
}
export function paintGuts(g, x, y, rg) {
  paintPool(g, x, y, 7, rg);
  for (let i = 0; i < 9; i++) { const a = rg() * 6.3; RR(g, i % 2 ? "#a0404e" : "#d07888", x + Math.cos(a) * rg() * 6, y + Math.sin(a) * rg() * 3, 1 + (rg() * 2 | 0), 1); }
  RR(g, "#5e0c14", x - 1, y - 1, 3, 2); RR(g, "#e8e0cc", x + 3, y, 2, 1);
}
export function paintLimb(g, x, y, rg) {
  const skin = GORE.skin[(rg() * GORE.skin.length) | 0], h = rg() < 0.5;
  paintPool(g, x, y + 1, 5, rg);
  for (let i = 0; i < 9; i++) RR(g, i < 4 ? "#2e3040" : i < 8 ? skin : "#2a0408", x + (h ? i : 0), y + (h ? 0 : i * 0.6), h ? 1 : 2, h ? 2 : 1);
  RR(g, "#e8e0cc", x - 1, y, 1, 1);
}
/** Dấu tay máu trên mặt tường */
export function paintHand(g, x, y, rg, smear = true) {
  const c = rg() < 0.5 ? "rgba(90,10,16,0.9)" : "rgba(64,6,12,0.9)";
  RR(g, c, x, y + 2, 3, 3);
  for (let i = 0; i < 4; i++) RR(g, c, x - 1 + i, y - (i === 0 || i === 3 ? 0 : 1), 1, 2);
  RR(g, c, x + 3, y + 3, 1, 1);
  if (smear) for (let i = 0; i < 4 + rg() * 8; i++) RR(g, "rgba(70,8,14,0.6)", x + rg() * 3, y + 5 + i, 1, 1);
}
/** Máu phun lên tường (động mạch) */
export function paintWallSpray(g, x, y, rg) {
  for (let i = 0; i < 40; i++) { const a = -0.6 + rg() * 1.4, d = rg() * 14; RR(g, i % 4 ? "rgba(84,10,16,0.85)" : "rgba(120,20,28,0.8)", x + Math.cos(a) * d, y - Math.sin(a) * d * 0.5, 1, 1 + (rg() < 0.2 ? 1 : 0)); }
  for (let i = 0; i < 5; i++) { const dx = rg() * 12; RR(g, "rgba(70,8,14,0.75)", x + dx, y, 1, 3 + rg() * 8); }   // chảy dài xuống
}
/** Chữ viết bằng máu trên tường (mấy nét nguệch ngoạc) */
export function paintScrawl(g, x, y, rg) {
  const word = ["CỨU", "CHẠY", "ĐỪNG", "33"][(rg() * 4) | 0];
  g.save(); g.font = "bold 7px monospace"; g.fillStyle = "rgba(96,10,16,0.9)"; g.fillText(word, x, y + 7); g.restore();
  for (let i = 0; i < 6; i++) RR(g, "rgba(80,8,14,0.7)", x + rg() * word.length * 5, y + 7, 1, 2 + rg() * 5);
}
