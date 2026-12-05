// =====================================================================================
//  9.3 — HÀNH LANG NGOÀI NHÌN XUỐNG DƯỚI (ô "^" trong bản vẽ phòng, lan can là ô "_")
//
//  Để người chơi thấy rõ là mình đang ĐỨNG TRÊN CAO chứ không phải sát mặt đất:
//    · LỚP GẦN (vẽ thẳng vào nền tĩnh): mép sàn bê tông dày + MẶT TIỀN các tầng bên dưới (cửa sổ, lan can tầng dưới)
//      tối dần rồi mờ hẳn — giống nhìn qua lan can thấy tường tòa nhà rơi thẳng xuống.
//    · LỚP XA (canvas riêng, vẽ sau mỗi khung hình): mặt sân / sảnh hầm phía dưới, mọi thứ THU NHỎ còn ~1/2,
//      phủ sương, và TRÔI CHẬM HƠN máy quay (parallax) — đi ngang là thấy rõ chiều sâu.
//    · Sự sống bên dưới: xác sống bé tí lê bước, mưa rơi xuống khoảng không, đèn đường / thùng lửa chập chờn.
//  def.overlook = "yard" (sân trường, mặc định) | "pit" (sảnh hầm xe sâu bên dưới — hành lang B3)
// =====================================================================================
import { WORLD } from "../world.js";

const T = 16;
const PARALLAX = 0.78;          // lớp xa trôi bằng 78% tốc độ máy quay
const NEAR = 40;                // bề cao lớp gần (mép sàn + mặt tiền tầng dưới) tính từ hàng "^" đầu tiên
const rnd = (seed) => { let s = seed | 0 || 1; return () => ((s = (s * 1664525 + 1013904223) | 0) >>> 0) / 4294967296; };
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; return c; };

/** Lập kế hoạch: vùng "^", canvas lớp xa, đèn bên dưới (đưa vào world.lamps để hệ thống ánh sáng chiếu) */
export function planOverlook(w) {
  let r0 = -1;
  for (let r = 0; r < w.rows && r0 < 0; r++) if (w.grid2[r].includes("^")) r0 = r;
  if (r0 < 0) return null;
  const theme = w.def.overlook ?? "yard";
  const Wp = w.cols * T, y0 = r0 * T, y1 = w.rows * T;
  const MX = Math.ceil(Wp * 0.5 * (1 - PARALLAX)) + 24, MY = 48;
  const O = { theme, below: w.def.floorsBelow ?? 2, y0, y1, Wp, MX, MY, ox: -MX, oy: y0, lamps: [], fires: [], walkers: [], rain: [], t: 0, seed: w.cols * 31 + w.rows * 7 + theme.length };
  O.cw = Wp + MX * 2; O.ch = y1 - y0 + MY;
  const rg = rnd(O.seed);
  // đèn bên dưới (tọa độ "gốc" bx,by — mỗi khung hình dời theo parallax)
  const lampY = y0 + NEAR + 10 + rg() * 8;
  for (let x = 30 + rg() * 50; x < Wp - 10; x += 70 + rg() * 70) {
    const broken = rg() < 0.25, by = lampY + (rg() - 0.5) * 18;
    const L = { x, y: by, bx: x, by, r: theme === "pit" ? 62 : 54 + rg() * 14, color: theme === "pit" ? "#ffc078" : rg() < 0.7 ? "#ffd8a0" : "#c8e0ff", mode: broken ? "flicker" : "on", seed: (x * 7) % 97, a: 0.95, on: true, far: true };
    O.lamps.push(L); w.lamps.push(L);
  }
  if (theme === "pit") for (let i = 0; i < Math.max(2, Wp / 220); i++) {   // thùng phuy cháy dưới hầm
    const x = 40 + rg() * (Wp - 80), y = y0 + NEAR + 20 + rg() * (y1 - y0 - NEAR - 26);
    const L = { x, y, bx: x, by: y, r: 48, color: "#ff7a2a", mode: "flicker", seed: (x * 3) % 97, a: 0.9, on: true, far: true };
    O.fires.push({ x, y }); O.lamps.push(L); w.lamps.push(L);
  }
  // ánh trăng / ánh đèn trần mờ phủ khắp phía dưới để vẫn nhìn ra cảnh
  for (let x = 50; x < Wp; x += 100) { const L = { x, y: (y0 + y1) / 2 + 10, bx: x, by: (y0 + y1) / 2 + 10, r: 120, color: theme === "pit" ? "#b0b8c8" : "#9ab0e0", mode: "on", seed: 3, a: 0.7, on: true, far: true }; O.lamps.push(L); w.lamps.push(L); }
  // xác sống bé tí bên dưới
  const nW = Math.round(Wp / (theme === "pit" ? 45 : 70));
  for (let i = 0; i < nW; i++) O.walkers.push({ x: rg() * Wp, y: y0 + NEAR + 6 + rg() * (y1 - y0 - NEAR - 4), v: (2 + rg() * 4) * (rg() < 0.5 ? -1 : 1), ph: rg() * 6, turn: 2 + rg() * 6, c: rg() < 0.15 ? "#3a3e44" : "#141216" });
  for (let i = 0; i < Wp / 9; i++) O.rain.push({ x: rg() * O.cw, y: rg() * O.ch, v: 90 + rg() * 60, l: 3 + rg() * 3 });
  O.far = paintFar(O, w);
  return O;
}

// ------------------------------------------------------------------ LỚP GẦN: mép sàn + mặt tiền tầng dưới
/** Vẽ vào nền tĩnh. Nền tĩnh phải TRONG SUỐT ở phần còn lại của vùng "^" (lớp xa hiện qua đó) */
export function paintNear(g, O, wallPal) {
  const { y0, y1, Wp, theme } = O;
  const rg = rnd(O.seed + 99);
  g.clearRect(0, y0, Wp, y1 - y0);
  // mép sàn bê tông (dày, có gờ) — sàn mình đang đứng
  R(g, "#5c5a54", 0, y0, Wp, 2); R(g, "#76746c", 0, y0, Wp, 1);
  R(g, "#3e3c38", 0, y0 + 2, Wp, 3); R(g, "#1c1b19", 0, y0 + 5, Wp, 1);
  for (let x = 0; x < Wp; x += 3 + ((rg() * 9) | 0)) if (rg() < 0.4) R(g, "rgba(0,0,0,0.25)", x, y0 + 2, 1, 2 + (rg() * 2 | 0));   // vết rỗ / ố
  // MẶT TIỀN tầng ngay bên dưới: tường + cửa sổ, nhìn từ trên nên bị "ép" thấp
  const fTop = y0 + 6, fH = NEAR - 6;
  const wall = theme === "pit" ? "#3a3c3e" : wallPal?.top ?? "#b8b49c", wallDk = theme === "pit" ? "#26282a" : wallPal?.low ?? "#3c5a6a";
  R(g, wall, 0, fTop, Wp, fH);
  for (let x = 0; x < Wp; x += 2) if (rg() < 0.3) R(g, "rgba(0,0,0,0.12)", x, fTop + rg() * fH, 1, 2 + rg() * 5);   // vệt nước mưa chảy dọc tường
  if (theme === "pit") {
    // tường hầm: ống nước, vạch cảnh báo vàng đen, lỗ thông gió
    R(g, "#55585c", 0, fTop + 3, Wp, 2); R(g, "#2a2c2e", 0, fTop + 5, Wp, 1);
    for (let x = 4; x < Wp; x += 8) { R(g, (x / 8) % 2 ? "#c8a020" : "#141414", x, fTop + fH - 7, 4, 3); }
    R(g, "#45484c", 0, fTop + 17, Wp, 2); R(g, "#1e2022", 0, fTop + 19, Wp, 1);                      // đường ống tầng dưới (nhỏ hơn)
    for (let x = 10 + rg() * 20; x < Wp; x += 30 + rg() * 40) { R(g, "#8a2a20", x, fTop + 15, 2, 6); }   // van đỏ
    for (let x = 6; x < Wp; x += 5) R(g, (x / 5) % 2 ? "#8a7018" : "#101010", x, fTop + 25, 3, 2);       // vạch cảnh báo tầng dưới nữa
    for (let x = 20 + rg() * 30; x < Wp - 10; x += 60 + rg() * 60) { R(g, "#141618", x, fTop + 8, 9, 5); for (let i = 0; i < 2; i++) R(g, "#4a4e52", x + 1, fTop + 9 + i * 2, 7, 1); }
  } else {
    // CÁC TẦNG BÊN DƯỚI, càng xuống càng nhỏ & tối (phối cảnh nhìn từ trên cao xuống)
    const floors = [{ y: fTop + 2, wh: 7, gap: 13, rail: 4 }, { y: fTop + 16, wh: 5, gap: 10, rail: 3 }, { y: fTop + 27, wh: 3, gap: 7, rail: 2 }];
    const nF = Math.max(1, Math.min(3, O.below ?? 2));
    floors.length = nF;
    floors.forEach((F, fi) => {
      for (let x = 4 + rg() * 8; x < Wp - 8; x += F.gap + ((rg() * 4) | 0)) {
        const k = rg(), wx = Math.round(x), wy = F.y;
        R(g, "#26242a", wx - 1, wy - 1, F.wh + 2, F.wh + 2);
        R(g, k < 0.1 ? "#b8944a" : k < 0.16 ? "#4a1a1a" : "#121820", wx, wy, F.wh, F.wh);
        if (k < 0.1) R(g, "#e8c878", wx + 1, wy + 1, Math.max(1, F.wh >> 2), Math.max(1, F.wh >> 1));
        else if (k > 0.86 && F.wh > 4) { R(g, "#5a6a78", wx + 1, wy + 2, 2, 1); R(g, "#5a6a78", wx + 3, wy + 4, 2, 1); }   // kính vỡ
        if (F.wh > 4) R(g, "#26242a", wx + (F.wh >> 1), wy, 1, F.wh);
        if (fi === 0 && rg() < 0.25) R(g, "rgba(120,60,60,0.5)", wx, wy, 2, F.wh);   // rèm
      }
      // lan can + mép sàn của tầng đó (nhỏ dần)
      const ly = F.y + F.wh + 1;
      R(g, "#2e2c28", 0, ly + F.rail, Wp, 2);
      for (let x = fi; x < Wp; x += 2 + fi) R(g, fi ? "#6a665c" : "#8a8478", x, ly, 1, F.rail);
      R(g, fi ? "#7a766a" : "#a8a294", 0, ly, Wp, 1);
      if (rg() < 0.6) { const bx = rg() * Wp; R(g, "rgba(90,10,14,0.7)", bx, ly + F.rail, 2, 3 + fi * 2); }   // máu nhỏ giọt từ lan can tầng dưới
    });
    // tầng trệt: hàng cột lớn kiểu giảng đường (nhìn từ trên xuống thấy đầu cột + thân cột thu nhỏ)
    const last = floors[floors.length - 1], cy0 = last.y + last.wh + last.rail + 3, ch = fTop + fH - cy0;
    if (ch > 3) {
      R(g, "#141218", 0, cy0, Wp, ch);
      for (let x = 6 + rg() * 10; x < Wp - 4; x += 22 + ((rg() * 6) | 0)) { R(g, "#9a958a", x, cy0, 4, ch); R(g, "#c8c2b4", x, cy0, 1, ch); R(g, "#5a564e", x + 3, cy0, 1, ch); R(g, "#d8d2c4", x - 1, cy0, 6, 1); }
    }
  }
  R(g, wallDk, 0, fTop, Wp, 1);
  // tối dần xuống dưới (càng sâu càng khuất trong bóng) rồi mờ hẳn để lộ lớp xa
  for (let i = 0; i < fH; i++) R(g, `rgba(4,4,8,${0.05 + (i / fH) * 0.5})`, 0, fTop + i, Wp, 1);
  const fade = g.createLinearGradient(0, y0 + NEAR - 2, 0, y0 + NEAR + 12);
  fade.addColorStop(0, "rgba(4,4,8,0.85)"); fade.addColorStop(1, "rgba(4,4,8,0)");
  g.fillStyle = fade; g.fillRect(0, y0 + NEAR - 2, Wp, 14);
}

// ------------------------------------------------------------------ LỚP XA: mặt đất phía dưới (thu nhỏ)
function paintFar(O, w) {
  const c = mk(O.cw, O.ch), g = c.getContext("2d"), rg = rnd(O.seed + 7);
  const W = O.cw, H = O.ch, top = NEAR - 6;   // phía trên `top` bị lớp gần che
  if (O.theme === "pit") paintPit(g, W, H, top, rg, O);
  else paintYardFar(g, W, H, top, rg, O);
  // sương / khoảng cách: phủ xanh xám mờ, đậm dần về phía chân tường (bóng tòa nhà)
  R(g, O.theme === "pit" ? "rgba(14,14,18,0.12)" : "rgba(16,22,36,0.14)", 0, 0, W, H);
  for (let i = 0; i < 26; i++) R(g, `rgba(0,0,0,${0.55 * (1 - i / 26)})`, 0, top + i, W, 1);
  return c;
}

function tree(g, x, y, r, rg, dead) {
  g.fillStyle = "rgba(0,0,0,0.45)"; g.beginPath(); g.ellipse(x + 3, y + 3, r, r * 0.85, 0, 0, Math.PI * 2); g.fill();
  if (dead) { g.strokeStyle = "#1e1814"; g.lineWidth = 1; for (let i = 0; i < 5; i++) { const a = i * 1.25 + rg() * 0.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8); g.stroke(); } R(g, "#2a2018", x - 1, y - 1, 2, 2); return; }
  const pal = rg() < 0.5 ? ["#0e1a10", "#17301b", "#234428", "#33583a"] : ["#141a0e", "#203014", "#2e4420", "#40582c"];
  const blob = (cx, cy, rr, col) => { g.fillStyle = col; g.beginPath(); g.arc(Math.round(cx), Math.round(cy), Math.max(1, Math.round(rr)), 0, Math.PI * 2); g.fill(); };
  blob(x, y, r, pal[0]);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + rg(); blob(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45, r * 0.5, pal[1]); }
  blob(x - r * 0.2, y - r * 0.25, r * 0.5, pal[2]);
  blob(x - r * 0.35, y - r * 0.4, Math.max(1, r * 0.2), pal[3]);
}

function paintYardFar(g, W, H, top, rg, O) {
  // cỏ
  R(g, "#34502e", 0, 0, W, H);
  for (let i = 0; i < W * H / 14; i++) R(g, rg() < 0.5 ? "#426236" : "#2a3e26", rg() * W, rg() * H, 1 + rg() * 2, 1);
  // sân lát gạch lớn trước tòa nhà + lối đi (ô gạch 3px — thu nhỏ vì ở xa)
  const plazaH = 14 + rg() * 6;
  R(g, "#8a857a", 0, top, W, plazaH);
  for (let y = top; y < top + plazaH; y += 3) for (let x = (y / 3) % 2 ? 0 : 1; x < W; x += 3) R(g, "#76716a", x, y, 1, 1);
  R(g, "#24221f", 0, top + plazaH, W, 1); R(g, "#55524a", 0, top + plazaH + 1, W, 1);   // bó vỉa
  const paths = [];
  for (let x = 30 + rg() * 40; x < W - 20; x += 80 + rg() * 90) {
    const pw = 6 + ((rg() * 4) | 0), px = Math.round(x);
    paths.push([px, pw]);
    R(g, "#7e786e", px, top + plazaH, pw, H); for (let y = top + plazaH + 2; y < H; y += 3) R(g, "#6a655c", px, y, pw, 1);
  }
  const mid = top + plazaH + 18 + rg() * 8;
  R(g, "#7e786e", 0, mid, W, 7); for (let x = 0; x < W; x += 3) R(g, "#6a655c", x, mid + 3, 1, 1);
  const onPath = (x, y, m) => (y > top - m && y < top + plazaH + m) || (y > mid - m && y < mid + 7 + m) || paths.some(([px, pw]) => x > px - m && x < px + pw + m);
  // bồn hoa viền gạch
  for (let i = 0; i < W / 120; i++) { const x = rg() * W, y = top + plazaH + 4 + rg() * 10; if (onPath(x, y + 3, 1)) continue; R(g, "#4a3a30", x, y, 16, 6); R(g, "#2a3a20", x + 1, y + 1, 14, 4); for (let k = 0; k < 6; k++) R(g, ["#6a2a3a", "#7a6a2a", "#3a5a8a"][k % 3], x + 2 + rg() * 12, y + 1 + rg() * 3, 1, 1); }
  // bãi xe máy dọc lối giữa + ô tô bỏ lại
  for (let x = 10 + rg() * 30; x < W - 40; x += 140 + rg() * 120) {
    for (let k = 0; k < 6 + rg() * 6; k++) { const bx = x + k * 3; if (rg() < 0.15) continue; R(g, "#0c0c10", bx, mid - 6, 2, 5); R(g, rg() < 0.4 ? "#7a2a2a" : rg() < 0.5 ? "#2a3a6a" : "#3a3a3a", bx, mid - 5, 2, 2); }
  }
  for (let i = 0; i < W / 160; i++) {
    const x = rg() * (W - 20), y = mid + 12 + rg() * (H - mid - 20), a = rg() < 0.5;
    if (y > H - 8) continue;
    R(g, "rgba(0,0,0,0.5)", x + 1, y + 1, a ? 13 : 7, a ? 7 : 13);
    const col = ["#3c4250", "#5a2a2a", "#8a8a84", "#2a3a2a"][(rg() * 4) | 0];
    if (a) { R(g, col, x, y, 12, 6); R(g, "#141820", x + 3, y + 1, 5, 4); R(g, "#7a9ab8", x + 3, y + 1, 1, 4); if (rg() < 0.4) R(g, "#ffe8a0", x + 11, y + 1, 1, 1); }
    else { R(g, col, x, y, 6, 12); R(g, "#141820", x + 1, y + 3, 4, 5); R(g, "#7a9ab8", x + 1, y + 3, 4, 1); }
  }
  // ghế đá, thùng rác, vũng nước, xác người, giấy tờ bay
  for (let i = 0; i < W / 22; i++) {
    const x = rg() * W, y = top + 4 + rg() * (H - top - 6), k = rg();
    if (k < 0.2) { if (onPath(x, y, 2)) continue; R(g, "#6a665c", x, y, 6, 2); R(g, "#2a2824", x, y + 2, 6, 1); }
    else if (k < 0.3) { R(g, "#2e4a30", x, y, 2, 2); }
    else if (k < 0.5) { R(g, "rgba(130,150,180,0.22)", x, y, 6 + rg() * 6, 2); R(g, "rgba(210,220,240,0.18)", x + 2, y, 2, 1); }
    else if (k < 0.68) { R(g, "rgba(90,10,14,0.8)", x - 2, y, 5 + rg() * 4, 2); R(g, "#2a2226", x, y - 1, 3, 2); }
    else if (k < 0.85) { R(g, "#c8c4b4", x, y, 1, 1); }
    else { R(g, "rgba(70,8,12,0.6)", x, y, 1 + rg() * 8, 1); }
  }
  // cột đèn (thân + chụp đèn; đèn sáng chiếu bằng hệ ánh sáng)
  for (const L of O.lamps) { if (L.r > 80) continue; const x = L.bx - O.ox, y = L.by - O.oy; R(g, "rgba(0,0,0,0.5)", x, y + 1, 4, 1); R(g, "#141418", x, y - 7, 1, 8); R(g, "#2a2a30", x - 1, y - 8, 3, 2); R(g, L.mode === "flicker" ? "#5a5038" : "#ffe0a0", x - 1, y - 7, 3, 1); }
  // cây (tán nhìn từ trên), tránh lối đi
  const trees = [];
  for (let i = 0; i < W / 26; i++) {
    const x = rg() * W, y = top + plazaH + 6 + rg() * (H - top - plazaH - 6), r = 5 + rg() * 6;
    if (onPath(x, y, r * 0.5) || trees.some((t) => Math.hypot(t[0] - x, t[1] - y) < t[2] + r - 2)) continue;
    trees.push([x, y, r]); tree(g, x, y, r, rg, rg() < 0.15);
  }
  // hàng rào cổng trường ở xa
  const fy = H - 14;
  R(g, "#0a0a0c", 0, fy, W, 1); for (let x = 0; x < W; x += 3) R(g, "#0a0a0c", x, fy - 3, 1, 4);
}

function paintPit(g, W, H, top, rg, O) {
  // sàn bê tông hầm xe: ô 8px, vạch sơn chỗ đậu, vết dầu
  R(g, "#76767a", 0, 0, W, H);
  for (let i = 0; i < W * H / 10; i++) R(g, rg() < 0.5 ? "#828286" : "#68686c", rg() * W, rg() * H, 1 + rg() * 2, 1);
  for (let y = 0; y < H; y += 8) R(g, "#5e5e62", 0, y, W, 1);
  const lane = top + 22 + rg() * 8;
  for (let x = 0; x < W; x += 6) R(g, "#e8cc50", x, lane, 3, 1);               // vạch giữa làn xe
  for (const row of [lane - 14, lane + 6]) for (let x = 4; x < W; x += 12) R(g, "#d8d8d0", x, row, 1, 9);   // ô đậu xe
  for (let i = 0; i < W / 40; i++) { const x = rg() * W, y = top + rg() * (H - top); g.fillStyle = "rgba(8,8,10,0.5)"; g.beginPath(); g.ellipse(x, y, 3 + rg() * 5, 1.5 + rg() * 2, 0, 0, Math.PI * 2); g.fill(); }   // vết dầu
  // cột vuông chịu lực (bóng đổ dài)
  for (let x = 24 + rg() * 20; x < W; x += 64 + rg() * 20) for (const y of [lane - 18, lane + 20]) { if (y > H - 8) continue; R(g, "rgba(0,0,0,0.55)", x + 2, y + 2, 7, 9); R(g, "#5a5a58", x, y, 6, 6); R(g, "#6e6e6a", x, y, 6, 1); R(g, "#c8a020", x, y + 4, 6, 1); }
  // xe tải / xe van bỏ lại, pallet, thùng phuy, băng cảnh báo
  for (let x = 8 + rg() * 30; x < W - 20; x += 46 + rg() * 60) {
    const y = rg() < 0.5 ? lane - 13 : lane + 7, col = ["#6a6a66", "#2a3a4a", "#5a2a24", "#3a3a2a"][(rg() * 4) | 0];
    if (rg() < 0.35) continue;
    R(g, "rgba(0,0,0,0.5)", x + 1, y + 1, 11, 8); R(g, col, x, y, 10, 7); R(g, "#141820", x + 1, y + 1, 3, 5); R(g, "#7a9ab8", x + 1, y + 1, 1, 5);
    if (rg() < 0.3) R(g, "#ff4030", x + 9, y + 1, 1, 1);
  }
  for (let i = 0; i < W / 30; i++) {
    const x = rg() * W, y = top + 6 + rg() * (H - top - 10), k = rg();
    if (k < 0.3) { R(g, "#5a4428", x, y, 5, 4); R(g, "#3a2c18", x, y + 1, 5, 1); R(g, "#3a2c18", x, y + 3, 5, 1); }        // pallet
    else if (k < 0.5) { R(g, "#2a3a5a", x, y, 3, 3); R(g, "#3a4e70", x, y, 3, 1); }                                         // thùng phuy
    else if (k < 0.7) { R(g, "rgba(90,10,14,0.8)", x - 2, y, 6 + rg() * 4, 2); R(g, "#2a2226", x, y - 1, 3, 2); }          // xác người
    else if (k < 0.8) { for (let j = 0; j < 10; j++) R(g, j % 2 ? "#c8a020" : "#141414", x + j * 2, y, 2, 1); }            // băng cảnh báo
    else { R(g, "rgba(120,140,160,0.2)", x, y, 6 + rg() * 8, 2); }                                                              // nước đọng
  }
  for (const f of O.fires) { const x = f.x - O.ox, y = f.y - O.oy; R(g, "#2a2a2a", x - 2, y - 2, 4, 4); R(g, "#1a1a1a", x - 2, y - 2, 4, 1); }
  for (const L of O.lamps) { if (L.r > 80 || L.color === "#ff7a2a") continue; const x = L.bx - O.ox, y = L.by - O.oy; R(g, "#ffd8a0", x - 2, y, 5, 1); R(g, "rgba(255,216,160,0.25)", x - 4, y - 1, 9, 3); }   // đèn ống trên trần tầng dưới
}

// ------------------------------------------------------------------ MỖI KHUNG HÌNH
export function updateOverlook(O, dt) {
  O.t += dt;
  const yMin = O.y0 + NEAR + 4, yMax = O.y1 + O.MY - 6;
  for (const z of O.walkers) {
    z.x += z.v * dt; z.turn -= dt;
    if (z.turn <= 0) { z.turn = 2 + Math.random() * 6; if (Math.random() < 0.4) z.v = -z.v; z.y = Math.max(yMin, Math.min(yMax, z.y + (Math.random() - 0.5) * 6)); }
    if (z.x < -O.MX) z.x = O.Wp + O.MX; if (z.x > O.Wp + O.MX) z.x = -O.MX;
  }
  for (const d of O.rain) { d.y += d.v * dt; d.x -= d.v * 0.15 * dt; if (d.y > O.ch) { d.y = -6; d.x = Math.random() * O.cw; } if (d.x < 0) d.x += O.cw; }
}

/** Vẽ lớp xa (ctx CHƯA dịch theo camera). Gọi TRƯỚC khi vẽ nền tĩnh. */
export function drawOverlook(ctx, O, cam, viewW, viewH) {
  const sx = cam.rx, sy = cam.ry;
  const refX = (WORLD.w - viewW) / 2, refY = Math.max(0, WORLD.h - viewH);
  const offX = Math.round((sx - refX) * (1 - PARALLAX)), offY = Math.round((sy - refY) * (1 - PARALLAX));
  for (const L of O.lamps) { L.x = L.bx + offX; L.y = L.by + offY; }   // ánh đèn bên dưới trôi cùng lớp xa
  const top = O.y0 - sy;
  if (top > viewH) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, Math.max(0, top), viewW, viewH); ctx.clip();
  const X = O.ox + offX - sx, Y = O.oy + offY - sy;
  ctx.drawImage(O.far, Math.round(X), Math.round(Y));
  // xác sống bé tí lê bước (cao ~5px — nhỏ hơn hẳn người trên hành lang)
  for (const z of O.walkers) {
    const x = Math.round(z.x - O.ox + X), y = Math.round(z.y - O.oy + Y);
    if (x < -4 || x > viewW + 4 || y < top + NEAR - 4) continue;
    const step = Math.sin(O.t * 4 + z.ph) > 0 ? 1 : 0;
    ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.fillRect(x - 1, y + 1, 3, 1);
    ctx.fillStyle = z.c; ctx.fillRect(x - 1, y - 3, 2, 3); ctx.fillRect(x - 1 + step, y, 1, 1); ctx.fillRect(x - step, y, 1, 1);
    ctx.fillStyle = "#3a2c2a"; ctx.fillRect(x - 1, y - 5, 2, 2);
    ctx.fillStyle = z.c; ctx.fillRect(x + (z.v > 0 ? 1 : -2), y - 3, 2, 1);   // tay giơ ra trước
  }
  // lửa thùng phuy (hầm)
  for (const f of O.fires) {
    const x = Math.round(f.x - O.ox + X), y = Math.round(f.y - O.oy + Y), k = Math.sin(O.t * 17 + f.x) > 0;
    ctx.fillStyle = "#ff8a2a"; ctx.fillRect(x - 1, y - 4 - (k ? 1 : 0), 3, 3); ctx.fillStyle = "#ffe080"; ctx.fillRect(x, y - 3, 1, 2);
  }
  // mưa rơi xuống khoảng không (ngoài trời)
  if (O.theme !== "pit") {
    ctx.strokeStyle = "rgba(170,185,220,0.28)"; ctx.lineWidth = 1; ctx.beginPath();
    for (const d of O.rain) { const x = Math.round(d.x + X), y = Math.round(d.y + Y); if (y < top) continue; ctx.moveTo(x + 0.5, y); ctx.lineTo(x + 0.5 + d.l * 0.15, y - d.l); }
    ctx.stroke();
  }
  ctx.restore();
}
