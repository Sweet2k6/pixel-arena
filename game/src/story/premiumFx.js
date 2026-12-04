// =====================================================================================
//  HIỆU ỨNG CAO CẤP (chế độ Cốt Truyện) — bản 9.0
//
//  · LỬA ĐẦU NÒNG thật: chớp 2 khung hình, tia lửa hình sao ngẫu nhiên mỗi phát, chỉ SOI SÁNG MỘT VÙNG QUANH NÒNG
//    (đục bóng tối tại chỗ, không chớp cả màn hình), khói súng bay lên, tàn lửa văng
//  · Trúng người: sương máu tỏa ra · trúng đầu: tóe mạnh hơn
//  · BLOOM: chỗ nào thật sáng (đèn, lửa nòng, vệt đạn, cửa sổ lúc sét) tỏa quầng mềm — kiểu hi-bit
//  · Vệt sáng xiên từ cửa sổ (ánh trăng / chớp), bảng LỐI THOÁT xanh phát sáng, mưa ngoài trời có tia nước bắn
//  · Chỉnh màu điện ảnh: bóng tối ngả xanh lạnh, chỗ sáng ấm · nhiễu sọc khi bị dọa (jump scare)
//  >>> CHỈNH: PFX bên dưới. Tắt hẳn: PFX.on = false
// =====================================================================================

export const PFX = {
  on: true,
  muzzle: { light: 54, life: 0.06, glow: 0.4, color: "#ffb04a" },   // bán kính vùng sáng quanh nòng (px), thời gian chớp (giây)
  bloom: { strength: 0.5, pre: "brightness(0.5) contrast(2.9) brightness(1.8) saturate(1.3)" },   // chỉ chỗ sáng hơn ~65% mới tỏa quầng
  grade: { shadow: "rgba(18,40,64,0.10)", warm: "rgba(255,170,90,0.035)" },
  rays: 0.07,          // độ đậm vệt sáng xiên từ cửa sổ
  maxSmoke: 90,
};

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
const hexRgb = (h) => { const v = parseInt(h.slice(1, 7), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };

/** Vết tròn mềm (cache theo màu + bán kính) */
const SOFT = new Map();
function soft(color, r) {
  r = Math.max(2, Math.round(r));
  const k = color + r;
  let c = SOFT.get(k);
  if (c) return c;
  c = mk(r * 2, r * 2);
  const g = c.getContext("2d"), gr = g.createRadialGradient(r, r, 0, r, r, r), [a, b, d] = hexRgb(color);
  gr.addColorStop(0, `rgba(${a},${b},${d},1)`); gr.addColorStop(0.45, `rgba(${a},${b},${d},0.5)`); gr.addColorStop(1, `rgba(${a},${b},${d},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2);
  SOFT.set(k, c);
  return c;
}

export class PremiumFx {
  constructor(W, H) {
    this.W = W; this.H = H;
    this.flashes = []; this.smoke = []; this.sparks = []; this.mist = []; this.splash = []; this.debris = [];
    this.zoomK = 1; this.zoomTo = 1; this.zoomX = 0; this.zoomY = 0; this.zoomSp = 2.5; this.impactT = 0;
    this.small = mk(W / 4, H / 4); this.tiny = mk(W / 8, H / 8);
    this.tmp = mk(W, H);
    try { this.canFilter = typeof this.small.getContext("2d").filter === "string"; } catch { this.canFilter = false; }
    this.t = 0;
  }
  /** 9.2: đổi cỡ khung hình */
  resize(W, H) { this.W = W; this.H = H; this.small = mk(W / 4, H / 4); this.tiny = mk(W / 8, H / 8); this.tmp = mk(W, H); }
  clear() { this.flashes.length = 0; this.smoke.length = 0; this.sparks.length = 0; this.mist.length = 0; this.splash.length = 0; this.debris.length = 0; this.zoomK = this.zoomTo = 1; this.impactT = 0; }

  // ---------------------------------------------------------------- 9.1: CỬA VỠ TUNG
  /** Mảnh gỗ văng (rơi xuống sàn, nảy, nằm lại rồi mờ dần) + bụi gỗ cuộn lên. (x, y) = khung cửa, dir = hướng văng (rad) */
  burst(x, y, dir = Math.PI / 2, n = 26, col = ["#6a4a2a", "#8a6238", "#4a3018", "#a07848", "#2e2014"]) {
    for (let i = 0; i < n; i++) {
      const a = dir + rand(-0.9, 0.9), sp = rand(50, 190);
      this.debris.push({ x: x + rand(-6, 6), y: y + rand(-4, 4), z: rand(4, 16), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.75, vz: rand(30, 110),
        w: Math.random() < 0.35 ? 1 : 2, h: Math.random() < 0.5 ? 3 + ((Math.random() * 3) | 0) : 1, rot: Math.random() < 0.5, col: col[(Math.random() * col.length) | 0], t: 0, life: rand(7, 11) });
    }
    for (let i = 0; i < 9; i++) {
      const a = dir + rand(-1.2, 1.2), sp = rand(15, 55);
      this.smoke.push({ x: x + rand(-6, 6), y: y + rand(-4, 6), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - rand(2, 8), r: rand(3, 5), gr: rand(9, 16), t: 0, life: rand(0.9, 1.6), a: rand(0.22, 0.34) });
    }
    for (let i = 0; i < 6; i++) { const a = dir + rand(-0.8, 0.8), sp = rand(120, 220); this.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: rand(0.05, 0.12) }); }
  }
  /** ["zoom"]: đẩy máy quay vào 1 điểm thế giới (k > 1), về 1 là thả ra */
  zoom(k, wx, wy, speed = 2.5) { this.zoomTo = k; if (wx !== undefined) { this.zoomX = wx; this.zoomY = wy; } this.zoomSp = speed; }
  /** Khung hình va chạm kiểu anime: 2–3 khung đảo màu + nhuộm đỏ */
  impact(t = 0.09) { this.impactT = Math.max(this.impactT, t); }
  /** Hậu kỳ máy quay (sau bloom, trước HUD): phóng to + khung va chạm */
  camera(ctx, src, cam, dt) {
    this.zoomK += (this.zoomTo - this.zoomK) * Math.min(1, dt * this.zoomSp);
    if (this.zoomK > 1.004) {
      const k = this.zoomK, w = this.W / k, h = this.H / k;
      const fx = this.zoomX - cam.rx, fy = this.zoomY - cam.ry;
      const sx = Math.max(0, Math.min(this.W - w, fx - w / 2)), sy = Math.max(0, Math.min(this.H - h, fy - h / 2));
      const g = this.tmp.getContext("2d");
      g.globalCompositeOperation = "copy"; g.drawImage(src, 0, 0); g.globalCompositeOperation = "source-over";
      ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(this.tmp, sx, sy, w, h, 0, 0, this.W, this.H); ctx.restore();
    }
    if (this.impactT > 0) {
      this.impactT -= dt;
      ctx.save();
      ctx.globalCompositeOperation = "difference"; ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, this.W, this.H);
      ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = "#ff3030"; ctx.fillRect(0, 0, this.W, this.H);
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------- LỬA ĐẦU NÒNG
  /** k: cỡ (1 súng lục, 1.3 súng trường / hoa cải) · local: chỉ là lửa của bạn đồng hành (nhỏ hơn) */
  muzzle(x, y, a, k = 1, local = false) {
    if (!PFX.on) return;
    const seed = Math.random() * 1000;
    this.flashes.push({ x, y, a, k, t: 0, dur: PFX.muzzle.life * (local ? 0.8 : 1), seed, local,
      spikes: Array.from({ length: 3 + ((Math.random() * 3) | 0) }, () => ({ a: rand(-0.95, 0.95), l: rand(0.35, 0.75) })) });
    const ux = Math.cos(a), uy = Math.sin(a);
    for (let i = 0; i < (local ? 1 : 2 + (k > 1.1 ? 1 : 0)); i++) {
      if (this.smoke.length >= PFX.maxSmoke) this.smoke.shift();
      const sp = rand(10, 26) * k;
      this.smoke.push({ x: x + ux * rand(2, 6), y: y + uy * rand(2, 6), vx: ux * sp + rand(-4, 4), vy: uy * sp * 0.6 - rand(4, 9), r: rand(1.5, 2.5) * k, gr: rand(5, 9) * k, t: 0, life: rand(0.55, 1.05), a: rand(0.14, 0.22) });
    }
    if (!local) for (let i = 0; i < 2 + ((Math.random() * 3) | 0); i++) {
      const aa = a + rand(-0.45, 0.45), sp = rand(90, 190);
      this.sparks.push({ x: x + ux * 3, y: y + uy * 3, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp, t: 0, life: rand(0.06, 0.14) });
    }
  }
  /** Trúng thịt: sương máu (head = trúng đầu) */
  hit(x, y, a, head = false, color = "#8a0a14") {
    if (!PFX.on) return;
    const n = head ? 7 : 4;
    for (let i = 0; i < n; i++) {
      const aa = a + rand(-0.7, 0.7), sp = rand(14, head ? 70 : 40);
      this.mist.push({ x, y, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp * 0.7 - rand(0, 8), r: rand(1.5, 3), gr: rand(6, head ? 16 : 10), t: 0, life: rand(0.25, head ? 0.6 : 0.4), col: color, a: head ? 0.55 : 0.4 });
    }
    if (this.mist.length > 120) this.mist.splice(0, this.mist.length - 120);
  }

  update(dt) {
    this.t += dt;
    const step = (L) => {
      let j = 0;
      for (let i = 0; i < L.length; i++) { const q = L[i]; q.t += dt; if (q.t < (q.life ?? q.dur)) L[j++] = q; }
      L.length = j;
    };
    for (const s of this.smoke) { s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 1 - dt * 2.2; s.vy = s.vy * (1 - dt * 1.5) - 5 * dt; s.r += s.gr * dt; }
    for (const s of this.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 60 * dt; }
    for (const d of this.debris) {
      d.t += dt;
      if (d.z > 0 || d.vz > 0) {
        d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vz -= 320 * dt;
        if (d.z <= 0) { d.z = 0; if (Math.abs(d.vz) > 40) { d.vz = -d.vz * 0.3; d.vx *= 0.45; d.vy *= 0.45; } else { d.vz = 0; d.vx = d.vy = 0; } }
      }
    }
    if (this.debris.length) { this.debris = this.debris.filter((d) => d.t < d.life); if (this.debris.length > 140) this.debris.splice(0, this.debris.length - 140); }
    for (const m of this.mist) { m.x += m.vx * dt; m.y += m.vy * dt; m.vx *= 1 - dt * 5; m.vy = m.vy * (1 - dt * 4) + 10 * dt; m.r += m.gr * dt; }
    step(this.flashes); step(this.smoke); step(this.sparks); step(this.mist);
  }

  /** Nguồn sáng tạm thời: CHỈ vùng quanh nòng súng */
  lights(add) {
    const M = PFX.muzzle;
    for (const f of this.flashes) {
      const u = f.t / f.dur, k = (1 - u) * (1 - u);
      if (k <= 0.02) continue;
      const r = M.light * f.k * (f.local ? 0.7 : 1) * (0.9 + 0.1 * Math.sin(f.seed + this.t * 90));
      const ox = Math.cos(f.a) * 7, oy = Math.sin(f.a) * 7;
      add(f.x + ox, f.y + oy, r, M.color, Math.min(1, k * 1.15), M.glow);
    }
  }

  /** Lớp thế giới (ctx đã dịch theo camera): khói súng + sương máu — vẽ sau lớp sáng/tối */
  drawWorld(ctx) {
    for (const d of this.debris) {
      const a = d.t > d.life - 1.5 ? (d.life - d.t) / 1.5 : 1;
      ctx.globalAlpha = a;
      if (d.z > 0.5) { ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(Math.round(d.x), Math.round(d.y), d.rot ? d.h : d.w, 1); }
      ctx.fillStyle = d.col;
      ctx.fillRect(Math.round(d.x), Math.round(d.y - d.z), d.rot ? d.h : d.w, d.rot ? d.w : d.h);
    }
    ctx.globalAlpha = 1;
    if (!this.smoke.length && !this.mist.length) return;
    for (const s of this.smoke) {
      const u = s.t / s.life, a = s.a * (u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85);
      if (a <= 0.005) continue;
      const st = soft(s.col ?? "#8e8a98", s.r * 2);
      ctx.globalAlpha = a; ctx.drawImage(st, Math.round(s.x - st.width / 2), Math.round(s.y - st.height / 2));
    }
    for (const m of this.mist) {
      const u = m.t / m.life, a = m.a * (1 - u);
      if (a <= 0.01) continue;
      const st = soft(m.col, m.r * 2);
      ctx.globalAlpha = a; ctx.drawImage(st, Math.round(m.x - st.width / 2), Math.round(m.y - st.height / 2));
    }
    ctx.globalAlpha = 1;
  }

  /** Lớp phát sáng (ctx đã dịch theo camera): lửa đầu nòng hình sao + tàn lửa */
  drawEmissive(ctx) {
    if (!this.flashes.length && !this.sparks.length) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const f of this.flashes) {
      const u = f.t / f.dur;
      const big = u < 0.45, s = f.k * (f.local ? 0.7 : 1) * (big ? 1 : 0.6), k = big ? 1 : 1 - (u - 0.45) / 0.55;
      ctx.save();
      ctx.translate(Math.round(f.x), Math.round(f.y)); ctx.rotate(f.a);
      // quầng cam nhỏ (bloom lo phần tỏa sáng)
      const g = soft("#ff8a2a", 4.5 * s);
      ctx.globalAlpha = 0.38 * k; ctx.drawImage(g, -g.width / 2 + 3 * s, -g.height / 2);
      // các tia phụ ngẫu nhiên (mảnh, cam)
      ctx.globalAlpha = 0.9 * k;
      ctx.fillStyle = "#ff9a3a";
      for (const sp of f.spikes) {
        const L = (3 + 4 * sp.l) * s, a = sp.a * 1.1, w = 0.09;
        ctx.beginPath(); ctx.moveTo(1, 0);
        ctx.lineTo(1 + Math.cos(a - w) * L * 0.45, Math.sin(a - w) * L * 0.45);
        ctx.lineTo(1 + Math.cos(a) * L, Math.sin(a) * L);
        ctx.lineTo(1 + Math.cos(a + w) * L * 0.45, Math.sin(a + w) * L * 0.45);
        ctx.closePath(); ctx.fill();
      }
      // mũi lửa chính: lớp cam ngoài + lõi vàng trắng, thuôn nhọn về trước
      const Lm = (9 + (f.seed % 4)) * s;
      ctx.fillStyle = "#ffb347";
      ctx.beginPath(); ctx.moveTo(0, -1.5 * s); ctx.lineTo(Lm * 0.35, -1.1 * s); ctx.lineTo(Lm, 0); ctx.lineTo(Lm * 0.35, 1.1 * s); ctx.lineTo(0, 1.5 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fff4c8";
      ctx.beginPath(); ctx.moveTo(0, -0.8 * s); ctx.lineTo(Lm * 0.7, 0); ctx.lineTo(0, 0.8 * s); ctx.closePath(); ctx.fill();
      // lõi trắng
      ctx.fillStyle = "#ffffff";
      const cw = Math.max(2, Math.round(2 * s));
      ctx.fillRect(0, -cw / 2, cw, cw);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1;
    for (const s of this.sparks) {
      const k = 1 - s.t / s.life;
      ctx.strokeStyle = `rgba(255,${(190 + 50 * k) | 0},120,${k.toFixed(2)})`;
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.018, s.y - s.vy * 0.018); ctx.stroke();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- KHÔNG KHÍ
  /** Vệt sáng xiên từ cửa sổ (ctx theo camera). bolt 0..1 = đang có sét */
  drawRays(ctx, world, cam, bolt, day) {
    if (!world?.windows?.length) return;
    const T = 16, base = PFX.rays * (day ? 1.4 : 1) + bolt * 0.22;
    if (base <= 0.01) return;
    const col = day ? "255,240,210" : bolt > 0.3 ? "215,230,255" : "120,160,230";
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const wd of world.windows) {
      const x = wd.col * T, y = wd.row * T + T;
      if (!cam.inView(x + 20, y + 30, 80)) continue;
      if (!world.floorLike?.(world.at(wd.col, wd.row + 1)) && world.isWall?.(wd.col, wd.row + 1)) continue;   // cửa sổ không trông xuống sàn
      const len = 54 + (wd.col * 13 % 20), sk = 22;
      const gr = ctx.createLinearGradient(x, y, x + sk, y + len);
      gr.addColorStop(0, `rgba(${col},${base.toFixed(3)})`); gr.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(x + 2, y - 2); ctx.lineTo(x + T - 2, y - 2); ctx.lineTo(x + T - 2 + sk, y + len); ctx.lineTo(x + 2 + sk - 6, y + len); ctx.closePath(); ctx.fill();
      // bóng song cửa đổ trong vệt sáng
      ctx.fillStyle = `rgba(0,0,0,${(base * 0.9).toFixed(3)})`;
      ctx.globalCompositeOperation = "source-over";
      ctx.fillRect(Math.round(x + 7 + sk * 0.4), Math.round(y + len * 0.4), 1, 6);
      ctx.globalCompositeOperation = "lighter";
    }
    ctx.restore();
  }
  /** Bảng LỐI THOÁT phát sáng (ctx theo camera) — list: [{ x, y }] */
  drawSigns(ctx, list, t) {
    for (const s of list) {
      const x = Math.round(s.x) - 5, y = Math.round(s.y), fl = s.broken && Math.sin(t * 17 + s.x) > 0.6 ? 0.25 : 1;
      ctx.fillStyle = "#0b2a16"; ctx.fillRect(x - 1, y - 1, 12, 6);
      ctx.fillStyle = `rgba(70,255,140,${0.85 * fl})`; ctx.fillRect(x, y, 10, 4);
      ctx.fillStyle = `rgba(220,255,230,${fl})`;
      ctx.fillRect(x + 1, y + 1, 1, 2); ctx.fillRect(x + 2, y + 2, 2, 1); ctx.fillRect(x + 5, y + 1, 3, 1); ctx.fillRect(x + 7, y + 2, 1, 1); ctx.fillRect(x + 5, y + 2, 1, 1);   // người chạy + mũi tên
    }
  }
  /** Mưa ngoài trời: giọt bắn lên mặt đất quanh khung hình (ctx theo camera) */
  rainSplashes(ctx, cam, dt, k = 1) {
    const n = Math.round(18 * k);
    while (this.splash.length < n) this.splash.push({ x: cam.x + Math.random() * cam.w, y: cam.y + Math.random() * cam.h, t: 0, life: rand(0.18, 0.32) });
    ctx.fillStyle = "rgba(190,214,240,0.55)";
    for (const s of this.splash) {
      s.t += dt;
      if (s.t >= s.life) { s.x = cam.x + Math.random() * cam.w; s.y = cam.y + Math.random() * cam.h; s.t = 0; s.life = rand(0.18, 0.32); continue; }
      const u = s.t / s.life, x = Math.round(s.x), y = Math.round(s.y), r = 1 + Math.round(u * 2);
      ctx.globalAlpha = 0.6 * (1 - u);
      ctx.fillRect(x - r, y, 1, 1); ctx.fillRect(x + r, y, 1, 1);
      if (u < 0.4) ctx.fillRect(x, y - 1 - Math.round(u * 4), 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- HẬU KỲ (tọa độ màn hình)
  /** Bloom: lấy chỗ sáng của khung hình, thu nhỏ (tự mờ), phóng lại chồng lên bằng "lighter" */
  bloom(ctx, src, strength = PFX.bloom.strength) {
    if (!PFX.on || !this.canFilter || strength <= 0) return;
    const S = this.small, s = S.getContext("2d"), Ti = this.tiny, ti = Ti.getContext("2d");
    s.globalCompositeOperation = "copy"; s.filter = PFX.bloom.pre; s.imageSmoothingEnabled = true;
    s.drawImage(src, 0, 0, S.width, S.height);
    s.filter = "none"; s.globalCompositeOperation = "source-over";
    ti.globalCompositeOperation = "copy"; ti.imageSmoothingEnabled = true;
    ti.drawImage(S, 0, 0, Ti.width, Ti.height);
    ti.globalCompositeOperation = "source-over";
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = strength * 0.55; ctx.drawImage(S, 0, 0, this.W, this.H);
    ctx.globalAlpha = strength * 0.75; ctx.drawImage(Ti, 0, 0, this.W, this.H);
    ctx.restore();
    ctx.imageSmoothingEnabled = false;
  }
  /** Chỉnh màu: bóng tối ngả xanh lạnh, ánh sáng ấm nhẹ (rẻ: 2 lớp phủ) */
  grade(ctx) {
    if (!PFX.on) return;
    ctx.save();
    ctx.globalCompositeOperation = "screen"; ctx.fillStyle = PFX.grade.shadow; ctx.fillRect(0, 0, this.W, this.H);
    ctx.globalCompositeOperation = "overlay"; ctx.fillStyle = PFX.grade.warm; ctx.fillRect(0, 0, this.W, this.H);
    ctx.restore();
  }
  /** Nhiễu sọc ngang (jump scare / mất máu nặng): k 0..1 */
  glitch(ctx, src, k) {
    if (k <= 0.02) return;
    const g = this.tmp.getContext("2d");
    g.globalCompositeOperation = "copy"; g.drawImage(src, 0, 0); g.globalCompositeOperation = "source-over";
    const n = 2 + Math.round(k * 5);
    for (let i = 0; i < n; i++) {
      const y = (Math.random() * this.H) | 0, h = 2 + ((Math.random() * 10 * k) | 0), dx = Math.round(rand(-8, 8) * k);
      ctx.drawImage(this.tmp, 0, y, this.W, h, dx, y, this.W, h);
    }
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.18 * k;
    ctx.drawImage(this.tmp, 2, 0, this.W, this.H, 0, 0, this.W, this.H);   // bóng ma lệch kênh nhẹ
    ctx.restore();
  }
}
