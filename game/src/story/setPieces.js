// =====================================================================================
//  9.3 — ĐẠO CỤ DỰNG CẢNH (vẽ theo tọa độ thế giới, sắp theo trục Y cùng người / zombie)
//  · SteelDoor    : cửa cuốn thép gắn trên tường (đèn xoay cảnh báo, rít lên từng nấc, tóe lửa, thanh tiến độ)
//  · BreakerPanel : tủ cầu dao tổng gắn tường (cần gạt to, đèn báo đỏ / xanh, tóe lửa khi bật ngược)
// =====================================================================================
const T = 16;
const SPARK = ["#fff4c8", "#ffd27a", "#ff9a2a"];
const R = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };

function hazard(c, x, y, w, h, t = 0) {
  for (let i = 0; i < w; i++) {
    const on = (((i + Math.floor(t)) >> 1) & 1) === 0;
    R(c, on ? "#e8b81c" : "#18160e", x + i, y, 1, h);
  }
}

export class SteelDoor {
  constructor(run, m) {
    this.run = run; this.col = m.col; this.row = m.row;
    this.x = m.col * T; this.base = m.row * T + T;   // chân tường
    this.k = 0; this.to = 0; this.sp = 0; this.t = 0;
    this.alarm = false; this.sparkT = 0; this.grindT = 0; this.jerk = 0; this.openFx = 0;
    this.lamp = { x: this.x + 8, y: this.base + 2, r: 96, color: "#ff7a14", a: 0, on: true, mode: "on", seed: 5 };
    this.glow = { x: this.x + 8, y: this.base + 6, r: 56, color: "#ffe0a0", a: 0, on: true, mode: "on", seed: 9 };
    run.world.lamps.push(this.lamp, this.glow);
  }
  /** bật đèn xoay + giật nhẹ 1 cái (máy bắt đầu chạy) */
  startAlarm() { this.alarm = true; this.jerk = 0.4; this.burst(10); }
  open(sec) { this.alarm = true; this.to = 1; this.sp = 1 / Math.max(0.5, sec); }
  get opening() { return this.to > this.k + 1e-4; }
  burst(n) {
    const g = this.run.game, y = this.base - 26 + 26 * (1 - this.k) - 1;
    g.pfx?.burst(this.x - 6, y, -Math.PI * 0.75, n, SPARK);
    g.pfx?.burst(this.x + 22, y, -Math.PI * 0.25, n, SPARK);
  }
  update(dt) {
    this.t += dt;
    if (this.jerk > 0) this.jerk -= dt;
    if (this.openFx > 0) this.openFx -= dt;
    if (this.opening) {
      // rít lên từng nấc: nhích - khựng - nhích
      this.k = Math.min(this.to, this.k + this.sp * dt);   // đúng giờ: khớp với đồng hồ đếm ngược
      if ((this.sparkT -= dt) <= 0) { this.sparkT = 0.1 + Math.random() * 0.22; this.burst(2 + ((Math.random() * 3) | 0)); }
      if ((this.grindT -= dt) <= 0) { this.grindT = 2.2 + Math.random() * 0.8; this.run.playSfx("gate", 0.3); this.run.game.shake(0.18, 1.4); this.jerk = 0.25; }
      if (this.k >= 1) {   // MỞ HẲN: đập lên khung, bụi + lửa tung, ánh sáng bên kia tràn ra
        this.k = 1; this.alarm = false; this.openFx = 1.2;
        const g = this.run.game;
        this.burst(14);
        g.pfx?.burst(this.x + 8, this.base, Math.PI / 2, 24, ["#8a8070", "#6a6050", "#b0a890"]);
        g.shake(0.5, 5); g.pfx?.impact?.(0.12);
        this.run.playSfx("gate", 0.8); this.run.playSfx("bang", 0.7);
        this.run.flashCol = "#fff0c8"; this.run.flashA = 0.45;
      }
    }
    const blink = this.alarm ? 0.3 + 0.6 * Math.max(0, Math.sin(this.t * 8)) : 0;
    this.lamp.a = blink;
    this.glow.a = this.k * 0.55 + (this.openFx > 0 ? this.openFx * 0.4 : 0);
  }
  actor() { return { x: this.x + 8, y: this.base + 1, draw: (c) => this.draw(c) }; }
  draw(c) {
    // cửa cuốn bãi xe: rộng gần 2 ô, khung thép dày, vạch vàng đen, 2 đèn xoay trên 2 cột
    const W = 28, x = this.x + 8 - W / 2, b = this.base, top = b - 26, j = this.jerk > 0 ? Math.round(Math.sin(this.t * 60)) : 0;
    R(c, "#0b0d10", x - 4, top - 4, W + 8, 30);
    R(c, "#3c424a", x - 3, top - 3, 3, 29); R(c, "#3c424a", x + W, top - 3, 3, 29);
    R(c, "#5a626c", x - 3, top - 3, 1, 29); R(c, "#5a626c", x + W, top - 3, 1, 29);
    hazard(c, x - 3, top - 3, W + 6, 2, this.opening ? this.t * 6 : 0);
    hazard(c, x - 3, b - 2, 3, 2); hazard(c, x + W, b - 2, 3, 2);
    // bên trong: tối om, sáng dần khi mở (đèn bãi xe bên kia)
    R(c, "#040506", x, top, W, 26);
    if (this.k > 0) {
      const a = Math.min(1, this.k * 1.3);
      R(c, `rgba(255,224,160,${0.12 * a})`, x, top + 6, W, 20);
      R(c, `rgba(255,224,160,${0.28 * a})`, x, top + 17, W, 9);
      R(c, `rgba(255,236,190,${0.5 * a})`, x, b - 3, W, 3);
    }
    // các lá thép cuộn dần lên
    const hs = Math.round(26 * (1 - this.k));
    for (let yy = 0; yy < hs; yy += 3) {
      const y = top + yy + j;
      R(c, "#7c848d", x, y, W, 2); R(c, "#3c4249", x, y + 2, W, 1);
      R(c, "rgba(255,255,255,0.14)", x, y, W, 1);
    }
    if (hs > 0) {
      R(c, "#1e2226", x, top + hs - 1 + j, W, 2);
      R(c, "#c8a83c", x + W / 2 - 3, top + hs - 3 + j, 6, 1);
      if (this.opening) for (const sx of [x, x + W - 1]) R(c, Math.random() < 0.5 ? "#fff0b0" : "#ffb040", sx, top + hs + j, 1, 1);
    }
    R(c, "#262a30", x - 1, top - 1, W + 2, 2);   // hộp cuộn
    // 2 đèn xoay cam trên 2 cột (nhấp nháy lệch nhau)
    for (let i = 0; i < 2; i++) {
      const bl = this.alarm ? Math.max(0, Math.sin(this.t * 8 + i * Math.PI)) : 0, px = i ? x + W : x - 3;
      R(c, "#141414", px, top + 2, 3, 4);
      R(c, bl > 0.15 ? `rgb(255,${(120 + 90 * bl) | 0},30)` : "#4a2410", px, top + 3, 3, 2);
      if (bl > 0.4) { c.fillStyle = `rgba(255,150,40,${0.35 * bl})`; c.fillRect(px - 3, top, 9, 8); }
    }
    // thanh tiến độ ngay trên khung
    if (this.alarm || (this.k > 0 && this.k < 1)) {
      R(c, "#000", x - 1, top - 7, W + 2, 3);
      R(c, "#3a2a10", x, top - 6, W, 1);
      R(c, "#ffb02a", x, top - 6, Math.round(W * this.k), 1);
    }
  }
}

export class BreakerPanel {
  constructor(run, m, on = false) {
    this.run = run; this.cx = m.col * T + 8; this.base = m.row * T;   // gắn trên mặt tường phía trên ô đánh dấu
    this.on = on; this.lv = on ? 1 : 0; this.t = 0; this.zap = 0; this.held = on;
    this.lamp = { x: this.cx, y: this.base - 10, r: 46, color: on ? "#50ff80" : "#ff3020", a: 0.55, on: true, mode: "on", seed: 7 };
    run.world.lamps.push(this.lamp);
  }
  set(state) {
    const g = this.run.game;
    if (state === "spark") {   // lò xo gãy: cần gạt bật ngược lên, tóe lửa xanh
      this.on = false; this.lv = 0.15; this.zap = 1.1;
      g.pfx?.burst(this.cx + 5, this.base - 14, -Math.PI / 2, 26, ["#d8f4ff", "#7ad0ff", "#ffffff"]);
      g.pfx?.burst(this.cx + 5, this.base - 14, Math.PI, 10, SPARK);
    } else {
      this.on = state === "on"; this.held = this.on;
      if (this.on) g.pfx?.burst(this.cx + 5, this.base - 6, -Math.PI / 2, 8, SPARK);
    }
  }
  update(dt) {
    this.t += dt;
    if (this.zap > 0) this.zap -= dt;
    const to = this.on ? 1 : 0;
    this.lv += (to - this.lv) * Math.min(1, dt * (this.on ? 14 : 22));
    // đang có người ghì: thỉnh thoảng tóe lửa nhỏ ở chân cần gạt, run run
    if (this.on && this.held && Math.random() < dt * 0.8) this.run.game.pfx?.burst(this.cx + 5, this.base - 6, -Math.PI / 2, 2, SPARK);
    const fl = this.zap > 0 ? (Math.random() < 0.5 ? 1 : 0.1) : 1;
    this.lamp.color = this.zap > 0 ? "#9ad8ff" : this.on ? "#50ff80" : "#ff3020";
    this.lamp.a = (this.on ? 0.6 : 0.35 + 0.25 * Math.max(0, Math.sin(this.t * 5))) * fl + (this.zap > 0 ? 0.4 : 0);
    this.lamp.r = this.zap > 0 ? 80 : 46;
  }
  actor() { return { x: this.cx, y: this.base + 1, draw: (c) => this.draw(c) }; }
  draw(c) {
    const L = this.cx - 12, b = this.base, top = b - 29, t = this.t;
    // bóng đổ + thân tủ
    R(c, "rgba(0,0,0,0.35)", L + 2, top + 2, 24, 28);
    R(c, "#16191d", L - 1, top - 1, 26, 30);
    R(c, "#5f6870", L, top, 24, 28);
    R(c, "#7d8792", L, top, 24, 1); R(c, "#7d8792", L, top, 1, 28);
    R(c, "#434a52", L + 23, top, 1, 28); R(c, "#434a52", L, top + 27, 24, 1);
    hazard(c, L + 1, top + 1, 22, 2);
    // biển cảnh báo điện (tam giác vàng + tia sét)
    R(c, "#e8c020", L + 3, top + 6, 7, 1); R(c, "#e8c020", L + 4, top + 5, 5, 1); R(c, "#e8c020", L + 5, top + 4, 3, 1); R(c, "#e8c020", L + 6, top + 3 + 1, 1, 1);
    R(c, "#e8c020", L + 3, top + 6, 7, 1);
    R(c, "#111", L + 6, top + 5, 1, 1);
    // tấm nhãn trắng "CẦU DAO TỔNG"
    R(c, "#d8dcd0", L + 3, top + 9, 9, 3); R(c, "#4a4a4a", L + 4, top + 10, 7, 1);
    // dãy đèn báo
    for (let i = 0; i < 4; i++) {
      const blink = this.on ? (Math.sin(t * 3 + i * 1.3) > -0.6) : (Math.sin(t * 6 + i) > 0);
      const col = this.zap > 0 ? (Math.random() < 0.5 ? "#bfe8ff" : "#203040") : this.on ? (blink ? "#5cff7a" : "#1d5a2a") : (blink ? "#ff3b2f" : "#5a1410");
      R(c, "#0c0c0c", L + 3 + i * 3, top + 15, 2, 2); R(c, col, L + 3 + i * 3, top + 15, 2, 2);
    }
    // khe vents
    for (let i = 0; i < 3; i++) R(c, "#3a4148", L + 3, top + 20 + i * 2, 10, 1);
    // ray cần gạt + nhãn ON / OFF (vạch xanh dưới, đỏ trên)
    const sx = L + 16;
    R(c, "#22262a", sx, top + 6, 4, 19);
    R(c, "#c03020", sx + 5, top + 7, 2, 2); R(c, "#30b050", sx + 5, top + 21, 2, 2);
    // cần gạt (nặng, đỏ, có tay cầm to)
    const ky = Math.round(top + 7 + this.lv * 14) + (this.zap > 0 ? Math.round(Math.sin(t * 70)) : 0);
    R(c, "#9aa2aa", sx + 1, Math.min(ky, top + 15), 2, Math.abs(ky - (top + 15)) + 1);
    R(c, "#1a0806", sx - 2, ky - 1, 8, 4);
    R(c, "#d8382a", sx - 1, ky - 1, 6, 3);
    R(c, "#ff8a70", sx - 1, ky - 1, 6, 1);
    // chưa bật: viền vàng nhấp nháy để người chơi thấy chỗ cần tương tác
    if (!this.on && this.zap <= 0 && !this.run.test?.("co_dien")) {
      const a = 0.25 + 0.35 * Math.max(0, Math.sin(t * 4));
      c.strokeStyle = `rgba(255,214,90,${a})`; c.lineWidth = 1;
      c.strokeRect(L - 2.5, top - 2.5, 29, 32);
    }
    // điện phóng hồ quang lúc bật ngược
    if (this.zap > 0) {
      c.strokeStyle = `rgba(190,235,255,${0.5 + 0.5 * Math.random()})`; c.lineWidth = 1; c.beginPath();
      let px = sx + 2, py = ky;
      c.moveTo(px, py);
      for (let i = 0; i < 5; i++) { px += (Math.random() - 0.5) * 10; py -= 3 + Math.random() * 3; c.lineTo(px, py); }
      c.stroke();
    }
  }
}
