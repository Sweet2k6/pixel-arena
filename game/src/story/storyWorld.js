// =====================================================================================
//  BẢN ĐỒ CỐT TRUYỆN — mỗi căn phòng vẽ bằng CHỮ (ô 16 px), kiểu RPG Maker / Nobihaza
//
//  Ký tự ô (xem thêm story/chuong1.js):
//    #  tường (tự vẽ: hàng sát sàn = MẶT TƯỜNG, cao 2 ô; xa hơn = nóc tường)   (dấu cách) khoảng tối
//    .  sàn        ,  sàn thảm / bẩn       ~  vết máu trên sàn       /  bậc cầu thang
//    w  cửa sổ (đặt trên mặt tường)        =  bảng đen (mặt tường)    n  bảng tin (mặt tường)    m  gương (mặt tường)
//    d  bàn học    k  bàn giáo viên / quầy  h  ghế (đi xuyên được)    l  tủ sắt cá nhân   b  kệ sách
//    c  tủ hồ sơ   v  máy bán nước         s  bồn rửa tay             u  bồn tiểu         p  chậu cây
//    x  thùng carton đổ                     o  cột vuông               t  vách buồng vệ sinh
//    q  bàn máy tính   r  tủ máy chủ   y  bàn thí nghiệm   z  bồn đông lạnh   j  giường bệnh   * kệ sắt kho
//    e  khán đài   i  ô tô / xe van   ;  xe máy   f  hàng rào sắt   %  chướng ngại vật (bàn ghế chất đống)
//    g  cỏ   a  nhựa đường   -  vạch sơn sân bóng
//    Điểm đánh dấu không khai báo đối tượng: nằm giữa tường thì thành tường, còn lại thành sàn.
//    A-Z, 0-9      ĐIỂM ĐÁNH DẤU — cửa, vật phẩm, zombie, điểm xuất hiện... (khai báo trong `objects` của phòng)
//                  điểm đặt trên ô tường = cửa nằm trên tường; còn lại = ô sàn
// =====================================================================================
import { World, WORLD } from "../world.js";
import { circleRect } from "../util.js";
import { planOverlook, paintNear, updateOverlook, drawOverlook } from "./overlook.js";
import { paintDrag, paintPool, paintGuts, paintLimb, paintHand, paintWallSpray, paintScrawl } from "./gore.js";

export const TILE = 16;
const T = TILE;

/** Ô chặn đường */
const SOLID_TILES = new Set(["#", " ", "_", "^", "w", "=", "n", "m", "d", "k", "l", "b", "c", "v", "s", "u", "p", "x", "o", "t", "q", "r", "y", "z", "j", "*", "e", "i", ";", "f", "%", "!"]);
/** Ô thuộc khối tường (vẽ tĩnh) */
const WALL_TILES = new Set(["#", "w", "=", "n", "m"]);
/** Đồ đạc vẽ động, sắp theo chiều sâu (ai đứng thấp hơn che người phía trên) — gộp các ô liền nhau cùng loại */
const FURN = { d: "desk", k: "counter", h: "chair", l: "locker", b: "shelf", c: "cabinet", v: "vending", s: "sink", u: "urinal", p: "plant", x: "boxes", o: "pillar", t: "stall",
  q: "pc", r: "rack", y: "labtable", z: "tank", j: "bed", "*": "mshelf", e: "bench", i: "car", ";": "moto", f: "fence", "%": "barricade", "!": "gate" };
/** Đồ đạc THẤP: chặn người đi nhưng đạn bay qua được (nhìn từ trên xuống thấy rõ là bắn qua đầu bàn ghế) */
const LOW_FURN = new Set(["desk", "counter", "sink", "urinal", "plant", "boxes", "labtable", "bed", "bench", "pc", "moto", "fence", "barricade", "gate"]);
const MERGE = new Set(["d", "k", "l", "b", "c", "y", "*", "e", "i", "f", "%", "r", "!"]);
/** Ký tự sàn đặc biệt -> vật liệu */
const FLOOR_CH = { g: "grass", a: "asphalt", "-": "court" };
const isMarker = (ch) => /[A-Z0-9]/.test(ch);

/** Bảng màu sàn / tường theo vật liệu */
export const FLOORS = {
  wood:     { a: "#6a5136", b: "#614a31", c: "#735a3d", seam: "#3c2c1e", dot: "#4e3a26" },
  tile:     { a: "#7c847c", b: "#747c74", c: "#848c84", seam: "#4e544e", dot: "#5e665e" },
  wc:       { a: "#a8b0b4", b: "#a0a8ac", c: "#b0b8bc", seam: "#6e787c", dot: "#889094" },
  carpet:   { a: "#4c2c32", b: "#462930", c: "#542f37", seam: "#331c22", dot: "#3c2228" },
  concrete: { a: "#5e5e5c", b: "#585856", c: "#666664", seam: "#3e3e3c", dot: "#4a4a48" },
  lab:      { a: "#b8c2c6", b: "#b0babe", c: "#c4ced2", seam: "#7e8a90", dot: "#9aa6ac" },
  gym:      { a: "#8a6238", b: "#825c34", c: "#946a3e", seam: "#5a3e22", dot: "#6e4c2a" },
  court:    { a: "#8a6238", b: "#825c34", c: "#946a3e", seam: "#5a3e22", dot: "#e8e0c8" },
  grass:    { a: "#2e4426", b: "#2a3e22", c: "#34502c", seam: "#1e2e1a", dot: "#4a6a38" },
  asphalt:  { a: "#3a3a3e", b: "#36363a", c: "#424246", seam: "#2a2a2e", dot: "#56565a" },
};
export const WALLS = {
  plaster: { cap: "#26222c", capHi: "#3e3848", top: "#c8b88e", topHi: "#dccca2", low: "#46685a", lowHi: "#5a7e6e", trim: "#2e2a24", base: "#1e1c20", line: "#a89870" },
  wcTile:  { cap: "#24282c", capHi: "#3a4046", top: "#d4dade", topHi: "#eef2f4", low: "#8aa4b0", lowHi: "#a4bcc6", trim: "#5e6c74", base: "#3a444a", line: "#b0bcc2" },
  office:  { cap: "#2a2420", capHi: "#423a32", top: "#bca88a", topHi: "#d2c0a2", low: "#5a4030", lowHi: "#6e5240", trim: "#2a1e16", base: "#1a1410", line: "#9c8a6c" },
  hall:    { cap: "#22242a", capHi: "#383c44", top: "#b8b49c", topHi: "#d0ccb4", low: "#3c5a6a", lowHi: "#4e7080", trim: "#262a2e", base: "#18191c", line: "#9a9682" },
  lab:     { cap: "#1e2428", capHi: "#343c42", top: "#d8e0e4", topHi: "#f0f4f6", low: "#9aa8b0", lowHi: "#b4c0c6", trim: "#5a666e", base: "#3a444a", line: "#c0ccd2" },
  gym:     { cap: "#24201c", capHi: "#3c3630", top: "#c8b898", topHi: "#ddd0b4", low: "#7a2e2a", lowHi: "#94403a", trim: "#2a221c", base: "#1a1410", line: "#a89878" },
  brick:   { cap: "#201a1a", capHi: "#382e2c", top: "#8a4a3a", topHi: "#a05a48", low: "#6a3a2e", lowHi: "#7e4636", trim: "#2a1e1a", base: "#1a1210", line: "#5a2e24" },
  storage: { cap: "#201e22", capHi: "#36343a", top: "#8a8a80", topHi: "#a0a096", low: "#5a5a52", lowHi: "#6a6a62", trim: "#26262a", base: "#18181a", line: "#76766c" },
};

const rnd = (seed) => { let s = seed | 0 || 1; return () => ((s = (s * 1664525 + 1013904223) | 0) >>> 0) / 4294967296; };
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

/** Biome tối cho phòng cốt truyện (ánh sáng do StoryRun điều khiển) */
function storyBiome(def) {
  return {
    id: "story", name: def.name ?? "", desc: "", map: def,
    floor: { a: "#000", b: "#000", line: "#000", dots: ["#000"] },
    wall: { base: "#000", top: "#000", dark: "#000", face: "#000", pillarTop: "#000", pillarFace: "#000", pillarLine: "#000" },
    counts: {}, accel: 30, minimap: "#16141c",
    light: { color: def.ambient ?? "#03020a", alpha: def.dark ?? 0.9 },
    weather: def.weather ?? "dust", torch: "#ffb04a", spawnBias: {},
  };
}

export class StoryWorld extends World {
  /** def = 1 phòng trong chương (maps[id]) */
  constructor(def, images = {}) {
    const rows = def.tiles, cols = Math.max(...rows.map((r) => r.length));
    Object.assign(WORLD, { w: cols * T, h: rows.length * T, wall: 0, wallTop: 0 });
    super(storyBiome(def), images);
  }

  // ---------------------------------------------------------------- DỰNG PHÒNG TỪ CHỮ
  generate() {
    const def = this.biome.map;
    this.def = def;
    this.cols = Math.max(...def.tiles.map((r) => r.length));
    this.rows = def.tiles.length;
    this.grid2 = def.tiles.map((r) => r.padEnd(this.cols, " ").split(""));
    this.markers = {};                 // "A" -> { col, row, wall }
    this.furniture = [];               // đồ đạc vẽ động
    this.lamps = [];                   // đèn trần (StoryRun cho chập chờn / tắt)
    this.windows = [];                 // ô cửa sổ (lóe sáng khi có sét)
    this.doorTiles = [];
    // điểm đánh dấu: thay bằng ô tường (nếu đặt trên tường) hoặc sàn
    const raw = this.grid2.map((r) => r.slice());
    const wallish = (r, c) => { const x = raw[r]?.[c]; return x === undefined || WALL_TILES.has(x) || x === " "; };
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      const ch = this.grid2[r][c];
      if (!isMarker(ch)) continue;
      const o = def.objects?.[ch];
      if (!o && ((wallish(r, c - 1) && wallish(r, c + 1)) || (wallish(r - 1, c) && wallish(r + 1, c)))) { this.grid2[r][c] = "#"; continue; }   // điểm thừa nằm giữa tường
      const onWall = !!o && (o.type === "door" || o.wall) && !o.floor;   // cửa nằm trên ô tường
      this.markers[ch] = { col: c, row: r, wall: onWall };
      this.grid2[r][c] = onWall ? "#" : o?.under ?? ".";   // under: ký tự ô bên dưới điểm đánh dấu (vd "/" bậc thang)
      if (onWall) this.doorTiles.push({ col: c, row: r, id: ch });
    }
    // va chạm: gộp các ô chặn theo hàng ngang thành hình chữ nhật (ít hộp hơn -> nhanh)
    for (let r = 0; r < this.rows; r++) {
      let c = 0;
      while (c < this.cols) {
        const ch = this.grid2[r][c];
        if (!SOLID_TILES.has(ch) || FURN[ch]) { c++; continue; }
        let e = c;
        // 9.3: lan can "_" và khoảng trống nhìn xuống sân "^" chặn người nhưng đạn bay qua (low)
        const low = ch === "_" || ch === "^", lowOf = (x) => x === "_" || x === "^";
        while (e + 1 < this.cols && SOLID_TILES.has(this.grid2[r][e + 1]) && !FURN[this.grid2[r][e + 1]] && lowOf(this.grid2[r][e + 1]) === low) e++;
        this.solids.push({ x: c * T, y: r * T, w: (e - c + 1) * T, h: T, wall: true, low });
        c = e + 1;
      }
    }
    // đồ đạc
    const used = new Set();
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      const ch = this.grid2[r][c], kind = FURN[ch];
      if (!kind || used.has(r * 999 + c)) continue;
      let e = c;
      if (MERGE.has(ch)) while (e + 1 < this.cols && this.grid2[r][e + 1] === ch) e++;
      for (let k = c; k <= e; k++) used.add(r * 999 + k);
      const f = { kind, x: c * T, y: r * T, w: (e - c + 1) * T, h: T, seed: (r * 131 + c * 17) | 0, against: this.at(c, r - 1) === "#" };
      f.sortY = f.y + f.h - (kind === "chair" ? 6 : 1);
      this.furniture.push(f);
      const box = furnBox(f);
      if (box) this.solids.push({ ...box, wall: true, furn: f, low: LOW_FURN.has(kind) });
    }
    // điểm xuất hiện mặc định
    const st = this.markers[def.start ?? "1"] ?? Object.values(this.markers)[0];
    this.spawn = st ? this.spotOf(st) : { x: WORLD.w / 2, y: WORLD.h / 2 };
    // đèn trần
    for (const L of def.lights ?? []) {
      const [c, r, o = {}] = L;
      this.lamps.push({ x: c * T + T / 2, y: r * T + T / 2, r: o.r ?? 70, color: o.color ?? "#ffe9b0", mode: o.mode ?? "on", seed: (c * 7 + r * 13) % 97, a: o.a ?? 0.85, on: true });
    }
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) if (this.grid2[r][c] === "w") this.windows.push({ col: c, row: r });
    this.planYard();
  }

  /** 9.3: HÀNH LANG NGOÀI — các ô "^" là khoảng không nhìn xuống dưới (xem src/story/overlook.js) */
  planYard() { this.yard = planOverlook(this); this._ovT = 0; }
  /** Lớp xa (sân / sảnh hầm bên dưới, trôi chậm hơn máy quay) vẽ trước, nền tĩnh (trong suốt ở vùng "^") vẽ đè lên */
  drawFloor(ctx, cam, viewW, viewH) {
    if (this.yard) {
      const now = performance.now(), dt = this._ovT ? Math.min(0.05, (now - this._ovT) / 1000) : 0; this._ovT = now;
      updateOverlook(this.yard, dt);
      drawOverlook(ctx, this.yard, cam, viewW, viewH);
    }
    super.drawFloor(ctx, cam, viewW, viewH);
  }

  at(c, r) { return r < 0 || r >= this.rows || c < 0 || c >= this.cols ? " " : this.grid2[r][c]; }
  /** Đạn chạm gì? Bỏ qua đồ đạc thấp (bàn, giường, thùng...) */
  bulletHit(x, y, r) {
    const boxes = this.boxesIn(x - r, y - r, x + r, y + r, false, this.qBoxes2);
    for (let i = 0; i < boxes.length; i++) { const b = boxes[i]; if (!b.low && circleRect(x, y, r, b)) return { kind: "solid", obj: b }; }
    const other = super.bulletHit(x, y, r);   // thùng nổ / vật phá được (nếu có)
    return other?.kind === "solid" ? null : other;
  }
  solidAt(x, y, r = 1) {
    const boxes = this.boxesIn(x - r, y - r, x + r, y + r, false, this.qBoxes2);
    for (let i = 0; i < boxes.length; i++) { const b = boxes[i]; if (!b.low && circleRect(x, y, r, b)) return true; }
    return false;
  }
  floorLike(ch) { return ch && !SOLID_TILES.has(ch) || FURN[ch] !== undefined; }
  isWall(c, r) { return WALL_TILES.has(this.at(c, r)) || this.at(c, r) === " "; }
  /** Tọa độ chân (px) để đứng ở 1 điểm đánh dấu: điểm trên tường -> ô sàn ngay trước cửa */
  spotOf(m) {
    let c = m.col, r = m.row;
    if (m.wall) {
      if (this.floorLike(this.at(c, r + 1)) && !this.isWall(c, r + 1)) r += 1;
      else if (!this.isWall(c, r - 1)) r -= 1;
      else if (!this.isWall(c + 1, r)) c += 1;
      else c -= 1;
    }
    return { x: c * T + T / 2, y: r * T + T - 3 };
  }
  /** Hướng của cửa trên tường: "up" (cửa ở mặt tường phía trên), "down" (tường dưới), "left", "right" */
  doorSide(m) {
    const c = m.col, r = m.row;
    if (!this.isWall(c, r + 1)) return "up";
    if (!this.isWall(c, r - 1)) return "down";
    if (!this.isWall(c + 1, r)) return "left";
    return "right";
  }
  /** Số ô tường liên tiếp bên dưới (0 = sát sàn) — để biết ô là mặt tường hay nóc */
  depthAbove(c, r) {
    let d = 0;
    while (r + d + 1 < this.rows && this.isWall(c, r + d + 1)) d++;
    return r + d + 1 >= this.rows ? 99 : d;
  }

  // ---------------------------------------------------------------- VẼ NỀN TĨNH
  paintFloor(g) {
    const def = this.def, F = FLOORS[def.floor ?? "tile"] ?? FLOORS.tile, rg = rnd(this.cols * 31 + this.rows);
    R(g, "#020104", 0, 0, WORLD.w, WORLD.h);
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      const ch = this.grid2[r][c];
      if (WALL_TILES.has(ch) || ch === " ") continue;
      const x = c * T, y = r * T;
      const mat = ch === "," ? (def.floor2 ?? "carpet") : FLOOR_CH[ch] ?? (def.floor ?? "tile");
      if (ch === "^") continue;                 // khoảng không nhìn xuống sân: vẽ riêng (paintYard)
      paintFloorTile(g, FLOORS[mat] ?? F, mat, x, y, c, r, rg);
      if (ch === "/") paintStairs(g, x, y, c);
      if (ch === "_") paintRail(g, x, y, c, this.at(c - 1, r) !== "_", this.at(c + 1, r) !== "_", def.overlook === "pit");
    }
    if (this.yard) paintNear(g, this.yard, WALLS[def.wall ?? "plaster"]);
    // bóng đổ của tường lên sàn (mép dưới tường) + bóng góc
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      if (this.isWall(c, r) || this.at(c, r) === " " || this.at(c, r) === "^" || this.at(c, r) === "_") continue;
      const x = c * T, y = r * T;
      if (this.isWall(c, r - 1)) { g.fillStyle = "rgba(0,0,0,0.38)"; g.fillRect(x, y, T, 3); g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(x, y + 3, T, 3); }
      if (this.isWall(c - 1, r)) { g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x, y, 3, T); }
      if (this.isWall(c + 1, r)) { g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(x + T - 2, y, 2, T); }
    }
    // 9.2: vạch kẻ đường (def.lanes: các hàng có vạch đứt khúc)
    for (const lr of def.lanes ?? []) for (let c = 0; c < this.cols; c++) { if (this.isWall(c, Math.floor(lr)) || c % 3 === 2) continue; R(g, "rgba(200,176,64,0.55)", c * T + 2, Math.round(lr * T + T / 2) - 1, 12, 2); }
    // vết máu vẽ sẵn
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) if (this.grid2[r][c] === "~") paintBlood(g, c * T + 8, r * T + 8, rg);
    // đồ trang trí rải rác: giấy, rác, mảnh kính
    for (let i = 0; i < (this.cols * this.rows) / 18; i++) {
      const c = (rg() * this.cols) | 0, r = (rg() * this.rows) | 0;
      if (this.isWall(c, r) || SOLID_TILES.has(this.at(c, r))) continue;
      const x = c * T + rg() * 12 + 2, y = r * T + rg() * 12 + 2, k = rg();
      if (k < 0.45) { R(g, "#d8d4c4", x, y, 4, 3); R(g, "#a8a494", x + 1, y + 1, 2, 1); }          // tờ giấy
      else if (k < 0.65) { R(g, "rgba(0,0,0,0.3)", x - 2, y, 6, 2); }                              // vết bẩn
      else if (k < 0.8) { for (let j = 0; j < 4; j++) R(g, ["#c8f4f0", "#8adcd8", "#ffffff"][j % 3], x + rg() * 8 - 4, y + rg() * 4 - 2, 1, 1); }   // mảnh kính
      else { R(g, "#3a3430", x, y, 3, 2); R(g, "#5a524a", x, y, 2, 1); }                           // đá vụn
    }
  }

  paintWalls(g) {
    const W = WALLS[this.def.wall ?? "plaster"] ?? WALLS.plaster;
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      const ch = this.at(c, r);
      if (!WALL_TILES.has(ch)) continue;
      const x = c * T, y = r * T, d = this.depthAbove(c, r);
      if (d === 0 || d === 1) paintFace(g, W, x, y, d, ch, c, r, this);   // MẶT TƯỜNG: d=1 nửa trên, d=0 nửa dưới (sát sàn)
      else paintCap(g, W, x, y, c, r, this);
    }
    // khung cửa trên tường
    for (const dt of this.doorTiles) {
      const side = this.doorSide({ col: dt.col, row: dt.row });
      const x = dt.col * T, y = dt.row * T;
      if (side === "up") paintDoorFace(g, x, y, this.def.doorColor);
      else paintDoorFlat(g, x, y, side, this.def.doorColor);
    }
    if (this.def.plain !== true) this.paintScenery(g);
    this.paintGore(g);
  }

  // ---------------------------------------------------------------- BỐI CẢNH: đồ trang trí tự động theo loại phòng
  /** Treo đồ lên mặt tường (bảng tin, đồng hồ, bình chữa cháy...) và rải đồ xuống sàn (cặp sách, sách vở, vũng nước...) */
  paintScenery(g) {
    this.puddles = [];
    const def = this.def, wall = def.wall ?? "plaster", floor = def.floor ?? "tile";
    const rg = rnd(this.cols * 131 + this.rows * 17 + (def.name?.length ?? 0) * 7);
    const theme = def.outdoor ? "out" : wall === "lab" ? "lab" : wall === "storage" ? "base" : wall === "wcTile" ? "wc" : wall === "gym" ? "gym" : wall === "brick" ? "shed" : "school";
    const door = new Set(this.doorTiles.map((d) => `${d.col},${d.row}`));
    const plainWall = (c, r) => this.at(c, r) === "#" && this.depthAbove(c, r) === 1 && !door.has(`${c},${r}`) && !door.has(`${c},${r - 1}`) && !door.has(`${c},${r + 1}`);
    // --- mặt tường ---
    const WALL_SET = {
      school: ["notice", "poster", "clock", "ext", "switch", "poster", "notice", "cctv", "stain", "timetable"],
      lab: ["biohaz", "monitor", "pipes", "ext", "notice", "cctv", "vent", "biohaz"],
      base: ["pipes", "breaker", "vent", "stripes", "ext", "pipes", "stain", "cctv"],
      wc: ["dryer", "stain", "notice"],
      gym: ["banner", "clock", "ext", "banner", "notice"],
      shed: ["graffiti", "poster", "lamp", "stain"],
      out: ["graffiti", "lamp", "poster"],
    }[theme];
    let gap = 1;
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      if (!plainWall(c, r)) { continue; }
      if (gap-- > 0) continue;
      if (rg() > 0.42) continue;
      // cần 1 ô tường trơn hai bên để đồ không đè lên cửa / cửa sổ
      if (!plainWall(c - 1, r) || !plainWall(c + 1, r)) continue;
      paintWallDeco(g, WALL_SET[(rg() * WALL_SET.length) | 0], c * T, r * T, rg);
      gap = 2 + ((rg() * 3) | 0);
    }
    // biển THOÁT HIỂM xanh cạnh cửa (trong nhà)
    if (theme !== "out") for (const d of this.doorTiles) {
      if (this.doorSide(d) !== "up") continue;
      for (const dc of [1, -1]) if (plainWall(d.col + dc, d.row)) { paintWallDeco(g, "exit", (d.col + dc) * T, d.row * T, rg); break; }
    }
    // --- sàn ---
    const FLOOR_SET = {
      school: ["bag", "books", "paper", "paper", "shoe", "phone", "chairDown", "puddle", "smear", "pen", "bottle", "steps"],
      lab: ["vials", "chem", "paper", "glove", "tape", "paper", "smear"],
      base: ["puddle", "oil", "cable", "paper", "puddle", "smear", "steps"],
      wc: ["puddle", "paper", "smear"],
      gym: ["ball", "cone", "towel", "bottle", "bag", "steps"],
      shed: ["oil", "puddle", "leaf", "cone", "bottle"],
      out: ["leaf", "leaf", "puddle", "puddle", "bag", "shoe", "cone", "drain", "leaf"],
    }[theme];
    const n = Math.round((this.cols * this.rows) / (theme === "out" ? 9 : 14));
    const free = (x, y, rad) => this.walkable(x, y + 3, rad);
    for (let i = 0; i < n; i++) {
      const c = (rg() * this.cols) | 0, r = (rg() * this.rows) | 0, ch = this.at(c, r);
      if (this.isWall(c, r) || SOLID_TILES.has(ch) || ch === "/" || isMarker(ch)) continue;
      const x = c * T + 3 + rg() * 10, y = r * T + 3 + rg() * 10;
      if (!free(x, y, 5)) continue;
      let k = FLOOR_SET[(rg() * FLOOR_SET.length) | 0];
      if (k === "puddle" && !(def.indoorRain > 0 || def.outdoor || theme === "base" || theme === "wc")) k = "paper";
      paintFloorDeco(g, k, Math.round(x), Math.round(y), rg, floor);
      if (k === "puddle") (this.puddles ??= []).push({ x: Math.round(x) + 4, y: Math.round(y) + 3, ph: rg() * 3 });
    }
  }

  /**
   * 9.2: MÁU ME CỦA PHÒNG (def.gore 0..3 — chương càng về sau càng nhiều): vệt kéo lê, vũng máu, ruột, tay chân rời,
   * dấu tay máu + máu phun trên tường, chữ viết bằng máu. Vẽ thẳng vào nền tĩnh nên không tốn gì lúc chơi.
   */
  paintGore(g) {
    const lv = this.def.gore ?? 0;
    if (lv <= 0) return;
    const rg = rnd(this.cols * 977 + this.rows * 61 + 13);
    const floorOk = (c, r) => !this.isWall(c, r) && !SOLID_TILES.has(this.at(c, r)) && this.at(c, r) !== "/";
    const area = this.cols * this.rows, n = Math.round(area / (70 - lv * 14));
    for (let i = 0; i < n; i++) {
      const c = (rg() * this.cols) | 0, r = (rg() * this.rows) | 0;
      if (!floorOk(c, r)) continue;
      const x = c * T + 2 + rg() * 12, y = r * T + 2 + rg() * 12, k = rg();
      if (k < 0.32) { const a = rg() * Math.PI * 2, len = 18 + rg() * 40; const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len * 0.7; if (this.walkable(ex, ey + 3, 3)) paintDrag(g, x, y, a, len, rg); }
      else if (k < 0.6) paintPool(g, x, y, 5 + rg() * 7, rg);
      else if (k < 0.75 && lv >= 2) paintGuts(g, x, y, rg);
      else if (k < 0.87 && lv >= 2) paintLimb(g, x, y, rg);
      else { for (let j = 0; j < 4 + lv * 2; j++) { g.fillStyle = "rgba(70,8,14,0.85)"; g.fillRect(Math.round(x + rg() * 14 - 7), Math.round(y + rg() * 6 - 3), 1 + (rg() < 0.3 ? 1 : 0), 1); } }
    }
    // mặt tường: dấu tay, máu phun, chữ máu
    const door = new Set(this.doorTiles.map((d) => `${d.col},${d.row}`));
    let gap = 2;
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      if (!WALL_TILES.has(this.at(c, r)) || this.depthAbove(c, r) !== 0 || door.has(`${c},${r}`) || this.at(c, r) === "w") continue;
      if (gap-- > 0 || rg() > 0.16 + lv * 0.06) continue;
      gap = 3 + ((rg() * 4) | 0);
      const x = c * T + 2 + rg() * 8, y = r * T + 1 + rg() * 6, k = rg();
      if (k < 0.45) { paintHand(g, x, y, rg); if (rg() < 0.5) paintHand(g, x + 5 + rg() * 4, y + 2 + rg() * 3, rg); }
      else if (k < 0.85) paintWallSpray(g, x, y + 4, rg);
      else if (lv >= 2) paintScrawl(g, x - 2, y - 2, rg);
    }
  }

  /**
   * 9.2: PHÁ TƯỜNG / VẬT CẢN trong vùng (x0,y0)-(x1,y1) px: bỏ khối va chạm (tách khối gộp), vẽ gạch vụn + lỗ thủng lên nền.
   * dir: hướng lực phá (để gạch vụn văng về phía đó)
   */
  breach(x0, y0, x1, y1, mat = null) {
    const keep = [];
    for (const s of this.solids) {
      if (s.x >= x1 || s.x + s.w <= x0 || s.y >= y1 || s.y + s.h <= y0) { keep.push(s); continue; }
      if (s.furn || s.car || s.gate) continue;
      if (s.x < x0) keep.push({ ...s, w: x0 - s.x });
      if (s.x + s.w > x1) keep.push({ ...s, x: x1, w: s.x + s.w - x1 });
      const ix0 = Math.max(s.x, x0), ix1 = Math.min(s.x + s.w, x1);
      if (s.y < y0) keep.push({ ...s, x: ix0, w: ix1 - ix0, h: y0 - s.y });
      if (s.y + s.h > y1) keep.push({ ...s, x: ix0, w: ix1 - ix0, y: y1, h: s.y + s.h - y1 });
    }
    this.solids = keep;
    this.furniture = this.furniture.filter((f) => f.x >= x1 || f.x + f.w <= x0 || f.y >= y1 || f.y + f.h <= y0);   // đồ đạc nằm trong vùng phá: mất luôn
    this.buildGrid();
    if (this.def.noRubble) return;
    // vẽ: sàn lộ ra + gạch vụn + mép tường nham nhở
    const g = this.floor?.getContext("2d");
    if (!g) return;
    const rg = rnd((x0 * 31 + y0 * 17) | 0), F = FLOORS[mat ?? this.def.floor ?? "concrete"] ?? FLOORS.concrete;
    for (let y = Math.floor(y0 / T) * T; y < y1; y += T) for (let x = Math.floor(x0 / T) * T; x < x1; x += T) paintFloorTile(g, F, mat ?? this.def.floor ?? "concrete", x, y, x / T, y / T, rg);
    for (let i = 0; i < (x1 - x0) * (y1 - y0) / 6; i++) {
      const x = x0 + rg() * (x1 - x0), y = y0 + rg() * (y1 - y0), k = rg();
      g.fillStyle = k < 0.3 ? "#2a2a2c" : k < 0.6 ? "#5a5650" : k < 0.85 ? "#7a7268" : "#a89878";
      g.fillRect(Math.round(x), Math.round(y), 1 + (rg() * 3 | 0), 1 + (rg() * 2 | 0));
    }
    g.fillStyle = "rgba(0,0,0,0.45)";
    for (let y = y0; y < y1; y += 2) { g.fillRect(Math.round(x0 - rg() * 3), y, 2, 2); g.fillRect(Math.round(x1 + rg() * 2 - 1), y, 2, 2); }
    for (let i = 0; i < 6; i++) { g.fillStyle = "#4a3a2a"; g.fillRect(Math.round(x0 + rg() * (x1 - x0)), Math.round(y0 + rg() * (y1 - y0)), 1, 3 + (rg() * 5 | 0)); }   // thép lòi ra
  }

  /** Không dùng cột / hố / axit của bản đồ đấu trường */
  renderMinimap(mw, mh) {
    const cv = document.createElement("canvas");
    cv.width = mw; cv.height = mh;
    const g = cv.getContext("2d"), sx = mw / WORLD.w, sy = mh / WORLD.h;
    g.fillStyle = "#0e0c14"; g.fillRect(0, 0, mw, mh);
    g.fillStyle = "#4a4458";
    for (const s of this.solids) g.fillRect(s.x * sx, s.y * sy, Math.max(1, s.w * sx), Math.max(1, s.h * sy));
    return cv;
  }

  /** Sét đánh: cửa sổ trắng xóa (gọi từ StoryRun) */
  drawWindowsFlash(ctx, cam, k) {
    if (k <= 0) return;
    for (const wd of this.windows) {
      const x = wd.col * T, y = wd.row * T;
      if (!cam.inView(x + 8, y + 8, 20)) continue;
      ctx.fillStyle = `rgba(220,235,255,${0.8 * k})`; ctx.fillRect(x + 3, y + 3, T - 6, T - 5);
    }
  }
}

// =====================================================================================
//  HỘP VA CHẠM của đồ đạc (theo chân: phần đáy)
// =====================================================================================
function furnBox(f) {
  const { x, y, w } = f;
  switch (f.kind) {
    case "chair": return null;                                  // ghế: đi xuyên qua
    case "desk": return { x: x + 1, y: y + 4, w: w - 2, h: 11 };
    case "counter": return { x, y: y + 2, w, h: 14 };
    case "sink": case "urinal": return { x: x + 2, y: y + 2, w: w - 4, h: 10 };
    case "plant": return { x: x + 4, y: y + 6, w: 8, h: 8 };
    case "boxes": return { x: x + 1, y: y + 4, w: w - 2, h: 11 };
    case "pillar": return { x: x + 1, y: y + 2, w: w - 2, h: 14 };
    case "stall": return { x: x + 6, y, w: 4, h: T };
    case "pc": return { x: x + 1, y: y + 3, w: w - 2, h: 12 };
    case "labtable": return { x, y: y + 3, w, h: 12 };
    case "bed": return { x: x + 1, y: y + 2, w: w - 2, h: 13 };
    case "moto": return { x: x + 2, y: y + 6, w: w - 4, h: 8 };
    case "fence": return { x, y: y + 10, w, h: 5 };
    case "gate": return { x, y: y + 9, w, h: 6 };
    default: return { x, y: y + 1, w, h: 15 };                  // tủ, kệ, máy bán nước: chiếm cả ô
  }
}

// =====================================================================================
//  VẼ SÀN / TƯỜNG / CỬA
// =====================================================================================
function paintFloorTile(g, F, mat, x, y, c, r, rg) {
  if (mat === "wood") {         // ván gỗ chạy ngang, mỗi tấm cao 4 px, mối nối so le
    for (let k = 0; k < 4; k++) {
      const yy = y + k * 4, shade = [F.a, F.b, F.c][(c * 3 + r * 5 + k) % 3];
      R(g, shade, x, yy, T, 4); R(g, F.seam, x, yy + 3, T, 1);
      const off = ((r * 4 + k) * 7) % 16;
      R(g, F.seam, x + off, yy, 1, 3);
      if (rg() < 0.4) R(g, F.dot, x + ((off + 5) % 15), yy + 1, 2, 1);
    }
  } else if (mat === "wc") {    // gạch nhỏ 8 px
    for (let k = 0; k < 4; k++) { const xx = x + (k % 2) * 8, yy = y + ((k / 2) | 0) * 8; R(g, (k + c + r) % 2 ? F.a : F.b, xx, yy, 8, 8); R(g, F.seam, xx, yy + 7, 8, 1); R(g, F.seam, xx + 7, yy, 1, 8); }
    if (rg() < 0.2) R(g, "rgba(60,80,70,0.3)", x + rg() * 10, y + rg() * 10, 4, 3);
  } else if (mat === "carpet") {
    R(g, F.a, x, y, T, T);
    for (let i = 0; i < 10; i++) R(g, rg() < 0.5 ? F.b : F.c, x + rg() * 15, y + rg() * 15, 1, 1);
    if ((c + r) % 4 === 0) R(g, F.seam, x, y + 15, T, 1);
  } else if (mat === "concrete") {
    R(g, (c + r) % 3 ? F.a : F.b, x, y, T, T);
    for (let i = 0; i < 6; i++) R(g, F.dot, x + rg() * 15, y + rg() * 15, 1, 1);
    if (rg() < 0.12) { let cx = x + rg() * 14, cy = y + rg() * 6; for (let k = 0; k < 8; k++) { R(g, F.seam, cx, cy, 1, 1); cx += rg() * 2 - 0.6; cy += 1; } }
  } else if (mat === "lab") {   // gạch trắng lạnh 8 px
    for (let k = 0; k < 4; k++) { const xx = x + (k % 2) * 8, yy = y + ((k / 2) | 0) * 8; R(g, (k + c + r) % 3 ? F.a : F.c, xx, yy, 8, 8); R(g, F.seam, xx, yy + 7, 8, 1); R(g, F.seam, xx + 7, yy, 1, 8); }
  } else if (mat === "gym" || mat === "court") {   // sàn gỗ dọc
    for (let k = 0; k < 4; k++) { const xx = x + k * 4, shade = [F.a, F.b, F.c][(c * 5 + k + r) % 3]; R(g, shade, xx, y, 4, T); R(g, F.seam, xx + 3, y, 1, T); R(g, F.seam, xx, y + ((c * 7 + k * 5 + r * 3) % 16), 3, 1); }
    if (mat === "court") R(g, "#e8e0c8", x, y + 7, T, 2);
  } else if (mat === "grass") {
    R(g, (c + r) % 2 ? F.a : F.b, x, y, T, T);
    for (let i = 0; i < 9; i++) { const gx = x + rg() * 15, gy = y + rg() * 14; R(g, rg() < 0.5 ? F.c : F.dot, gx, gy, 1, 2); }
  } else if (mat === "asphalt") {
    R(g, (c + r) % 3 ? F.a : F.b, x, y, T, T);
    for (let i = 0; i < 7; i++) R(g, rg() < 0.6 ? F.dot : F.seam, x + rg() * 15, y + rg() * 15, 1, 1);
    if (rg() < 0.1) R(g, "rgba(120,150,180,0.18)", x + rg() * 8, y + rg() * 8, 7, 3);   // vũng nước
  } else {                      // gạch men hành lang 16 px: ô sáng tối xen kẽ + vạch ron
    R(g, (c + r) % 2 ? F.a : F.b, x, y, T, T);
    R(g, F.seam, x, y + 15, T, 1); R(g, F.seam, x + 15, y, 1, T);
    R(g, F.c, x + 1, y + 1, 6, 1);
    if (rg() < 0.25) R(g, F.dot, x + rg() * 12 + 2, y + rg() * 12 + 2, 2, 1);
  }
}
/** 9.3: lan can hành lang ngoài — tay vịn trắng ngà + con tiện, khe hở thấy khoảng tối bên dưới */
function paintRail(g, x, y, c, endL, endR, metal = false) {
  R(g, "rgba(0,0,0,0.35)", x, y + 1, T, 5);                           // bóng lan can đổ ngược lên sàn
  R(g, "#0a0b10", x, y + 7, T, 9);                                    // khe giữa các con tiện: tối om phía sau
  if (metal) {
    // lan can thép ống (hầm): 2 thanh ngang + trụ đứng, sơn vàng cảnh báo bong tróc
    for (let i = 0; i < 2; i++) { const bx = x + 3 + i * 8; R(g, "#5a5e62", bx, y + 6, 2, 9); R(g, "#7a7e82", bx, y + 6, 1, 9); }
    R(g, "#c8a020", x, y + 4, T, 2); R(g, "#ecc848", x, y + 4, T, 1); R(g, "#6a5410", x, y + 6, T, 1);
    if ((c * 7) % 5 === 0) R(g, "#5a5e62", x + 5, y + 4, 3, 2);                         // chỗ sơn bong
    R(g, "#5a5e62", x, y + 10, T, 1); R(g, "#3a3e42", x, y + 14, T, 2);
    if (endL || endR || c % 5 === 0) { const px = endL ? x : endR ? x + T - 3 : x + 7; R(g, "#8a8e92", px, y + 2, 3, 14); R(g, "#b0b4b8", px, y + 2, 1, 14); }
    return;
  }
  for (let i = 0; i < 4; i++) {                                       // con tiện (dáng bình, sáng trái tối phải)
    const bx = x + 1 + i * 4;
    R(g, "#8e887c", bx, y + 7, 3, 7); R(g, "#a8a294", bx, y + 9, 3, 2); R(g, "#c4beb0", bx, y + 8, 1, 5); R(g, "#625d54", bx + 2, y + 7, 1, 7);
  }
  R(g, "#d6d0c2", x, y + 3, T, 4); R(g, "#f2ecde", x, y + 3, T, 1); R(g, "#b0aa9c", x, y + 5, T, 1); R(g, "#6a645a", x, y + 7, T, 1);   // tay vịn trên (dày, có gờ)
  if ((c * 13) % 7 === 0) R(g, "rgba(60,50,40,0.35)", x + 4, y + 4, 5, 2);                        // vết bẩn trên tay vịn
  R(g, "#a29c90", x, y + 14, T, 2); R(g, "#5a554c", x, y + 15, T, 1);                             // gờ dưới
  if (endL || endR || c % 6 === 0) { const px = endL ? x : endR ? x + T - 4 : x + 6; R(g, "#cfc9bb", px, y + 1, 4, 15); R(g, "#ece6d8", px, y + 1, 4, 1); R(g, "#ded8ca", px, y + 2, 1, 13); R(g, "#8a847a", px + 3, y + 2, 1, 14); }   // trụ lan can
}

function paintStairs(g, x, y, c) {
  for (let k = 0; k < 4; k++) { R(g, k % 2 ? "#4a4a50" : "#5a5a60", x, y + k * 4, T, 4); R(g, "#2a2a30", x, y + k * 4 + 3, T, 1); R(g, "#6a6a72", x, y + k * 4, T, 1); }
  if (c % 3 === 0) R(g, "#8a6a3a", x, y, 2, T);   // tay vịn
}
function paintBlood(g, x, y, rg) {
  g.fillStyle = "rgba(70,6,10,0.85)"; g.beginPath(); g.ellipse(x, y, 7 + rg() * 4, 4 + rg() * 2, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(120,14,18,0.8)"; g.beginPath(); g.ellipse(x - 1, y - 1, 5, 2.5, 0, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 7; i++) R(g, "rgba(110,12,16,0.85)", x + rg() * 26 - 13, y + rg() * 14 - 7, 1 + (rg() * 2 | 0), 1);
  R(g, "rgba(200,60,60,0.5)", x - 3, y - 2, 2, 1);
}
function paintCap(g, W, x, y, c, r, w) {
  R(g, W.cap, x, y, T, T);
  if (!w.isWall(c, r - 1)) R(g, W.capHi, x, y, T, 2);
  if (!w.isWall(c - 1, r) && w.at(c - 1, r) !== " ") R(g, W.capHi, x, y, 2, T);
  if (!w.isWall(c + 1, r) && w.at(c + 1, r) !== " ") R(g, W.capHi, x + T - 2, y, 2, T);
  if (!w.isWall(c, r + 1) && r + 1 < w.rows) R(g, "#0c0a10", x, y + T - 2, T, 2);
}
/** Mặt tường cao 2 ô: d=1 nửa trên (tường sơn + cửa sổ / bảng), d=0 nửa dưới (ốp chân tường + len chân) */
function paintFace(g, W, x, y, d, ch, c, r, w) {
  if (d === 1) {
    R(g, W.top, x, y, T, T);
    R(g, W.trim, x, y, T, 2);                         // gờ trần
    R(g, W.topHi, x, y + 2, T, 1);
    if ((c * 5 + r) % 7 === 0) { R(g, "rgba(0,0,0,0.12)", x + 3, y + 5, 3, 8); }   // vệt ố
    if (ch === "w") paintWindow(g, x, y, c);
    if (ch === "m") { R(g, "#5e6c74", x + 2, y + 3, 12, 12); R(g, "#9ab4c4", x + 3, y + 4, 10, 10); R(g, "#d8ecf4", x + 4, y + 5, 2, 6); R(g, "#c8dce6", x + 7, y + 5, 1, 3); }
  } else {
    R(g, W.low, x, y, T, T);
    R(g, W.trim, x, y, T, 1); R(g, W.lowHi, x, y + 1, T, 1);
    for (let k = 4; k < 14; k += 5) R(g, "rgba(0,0,0,0.12)", x, y + k, T, 1);
    R(g, W.base, x, y + 13, T, 3);                   // len chân tường
    if (ch === "=") { R(g, "#3a2a1c", x, y - 9, T, 21); R(g, "#1e3a2c", x, y - 8, T, 19); R(g, "#2c4c3a", x, y - 8, T, 1); R(g, "#b0b8a4", x + ((c * 7) % 11) + 1, y - 4, 4, 1); R(g, "#c04040", x + ((c * 5) % 9) + 2, y + 2, 5, 1); R(g, "#8a6a48", x, y + 10, T, 2); }
    if (ch === "n") { R(g, "#6a4a2a", x + 1, y - 6, 14, 14); R(g, "#a8845a", x + 2, y - 5, 12, 12); for (let k = 0; k < 3; k++) R(g, ["#e8e4d4", "#f0d080", "#d8e8f0"][k], x + 3 + k * 4, y - 4 + (k % 2) * 3, 3, 4); R(g, "#c03030", x + 4, y - 4, 1, 1); }
  }
}
function paintWindow(g, x, y, c) {
  R(g, "#24242c", x + 1, y + 3, 14, 13);
  R(g, "#0e1626", x + 2, y + 4, 12, 11);
  for (let k = 0; k < 4; k++) R(g, "#24344e", x + 3 + ((k * 5 + c) % 10), y + 5 + k * 2, 1, 3);   // giọt mưa trên kính
  R(g, "#3a3a46", x + 7, y + 4, 2, 11); R(g, "#3a3a46", x + 2, y + 9, 12, 1);                       // song cửa
  R(g, "#4a4a56", x + 1, y + 15, 14, 1);
}
function paintDoorFace(g, x, y, col = "#6a4a2e") {
  const top = y - 10;
  R(g, "#1c140e", x + 1, top - 1, 14, 27);
  R(g, col, x + 2, top, 12, 26);
  R(g, "rgba(255,255,255,0.08)", x + 3, top + 1, 1, 24);
  R(g, "rgba(0,0,0,0.25)", x + 3, top + 4, 10, 6); R(g, "rgba(0,0,0,0.25)", x + 3, top + 13, 10, 9);
  R(g, "#9ab0c0", x + 5, top + 5, 6, 4);              // ô kính nhỏ
  R(g, "#d8c070", x + 11, top + 13, 2, 2);            // tay nắm
  R(g, "#0a0806", x + 1, y + 15, 14, 1);
}
function paintDoorFlat(g, x, y, side, col = "#6a4a2e") {
  R(g, "#1c140e", x, y, T, T);
  if (side === "down" || side === "up") { R(g, col, x + 1, y + 4, 14, 8); R(g, "#d8c070", x + 11, y + 7, 2, 2); R(g, "rgba(0,0,0,0.3)", x + 1, y + 10, 14, 2); }
  else { R(g, col, x + 4, y + 1, 8, 14); R(g, "#d8c070", x + 7, y + 10, 2, 2); }
}

// =====================================================================================
//  ĐỒ TRANG TRÍ TƯỜNG / SÀN (vẽ 1 lần vào nền tĩnh, không va chạm)
// =====================================================================================
const POSTER_COLS = [["#c84a3a", "#f0d8a0"], ["#3a6aa8", "#e8eef4"], ["#4a8a4a", "#f4f0d8"], ["#d8a030", "#3a2a1a"], ["#8a4aa0", "#f0e0f4"]];
function paintWallDeco(g, k, x, y, rg) {
  switch (k) {
    case "notice": {   // bảng tin bần + giấy ghim
      R(g, "#3a2a1a", x - 6, y + 3, 28, 12); R(g, "#a8845a", x - 5, y + 4, 26, 10);
      for (let i = 0; i < 4; i++) { const px = x - 4 + i * 6 + ((rg() * 2) | 0), py = y + 5 + ((rg() * 3) | 0); R(g, ["#f0ecdc", "#f4e4a0", "#dce8f0", "#f4d4d4"][i], px, py, 5, 6); R(g, "#c03030", px + 2, py, 1, 1); R(g, "rgba(0,0,0,0.25)", px + 1, py + 2, 3, 1); R(g, "rgba(0,0,0,0.2)", px + 1, py + 4, 2, 1); }
      break;
    }
    case "timetable": {   // thời khóa biểu
      R(g, "#2a2a2a", x, y + 3, 16, 12); R(g, "#f0ecdc", x + 1, y + 4, 14, 10);
      for (let i = 0; i < 3; i++) R(g, "#8a8a8a", x + 1, y + 6 + i * 3, 14, 1);
      for (let i = 0; i < 3; i++) R(g, "#8a8a8a", x + 4 + i * 4, y + 4, 1, 10);
      R(g, "#c84a3a", x + 1, y + 4, 14, 2);
      break;
    }
    case "poster": {
      const [a, b] = POSTER_COLS[(rg() * POSTER_COLS.length) | 0];
      R(g, "rgba(0,0,0,0.25)", x + 4, y + 4, 10, 12); R(g, a, x + 3, y + 3, 10, 12); R(g, b, x + 4, y + 5, 8, 4);
      R(g, b, x + 4, y + 11, 6, 1); R(g, b, x + 4, y + 13, 4, 1);
      if (rg() < 0.5) R(g, "rgba(255,255,255,0.15)", x + 10, y + 3, 3, 3);   // góc bong tróc
      break;
    }
    case "clock": {
      R(g, "#1a1a1a", x + 4, y + 3, 9, 9); R(g, "#f4f0e4", x + 5, y + 4, 7, 7);
      R(g, "#1a1a1a", x + 8, y + 5, 1, 3); R(g, "#1a1a1a", x + 8, y + 7, 3, 1);   // 11:40 — gần nửa đêm
      R(g, "#c03030", x + 8, y + 7, 1, 1);
      break;
    }
    case "ext": {   // bình chữa cháy treo thấp
      R(g, "#2a2a2a", x + 6, y + 9, 1, 2);
      R(g, "#a81818", x + 5, y + 11, 5, 10); R(g, "#d83030", x + 5, y + 11, 2, 9); R(g, "#1a1a1a", x + 6, y + 10, 4, 2); R(g, "#f0e0a0", x + 6, y + 15, 3, 2);
      break;
    }
    case "switch": R(g, "#d8d4c4", x + 9, y + 9, 3, 5); R(g, "#8a8678", x + 10, y + 10, 1, 2); break;
    case "cctv": {
      R(g, "#2a2a30", x + 2, y + 3, 2, 3); R(g, "#d8d8dc", x + 2, y + 5, 7, 4); R(g, "#1a1a20", x + 8, y + 6, 2, 2);
      R(g, "#ff2020", x + 3, y + 6, 1, 1);
      break;
    }
    case "stain": {   // vệt nước thấm / mốc
      g.fillStyle = "rgba(40,30,20,0.18)";
      for (let i = 0; i < 6; i++) g.fillRect(x + 3 + rg() * 8, y + 3 + i * 2, 2 + rg() * 3, 3);
      R(g, "rgba(30,40,30,0.22)", x + 4, y + 3, 6, 2);
      break;
    }
    case "exit": {   // biển thoát hiểm xanh
      R(g, "#0a2a14", x + 2, y + 4, 12, 6); R(g, "#2ac860", x + 3, y + 5, 10, 4); R(g, "#e8fff0", x + 4, y + 6, 2, 2); R(g, "#e8fff0", x + 7, y + 7, 5, 1); R(g, "#e8fff0", x + 10, y + 6, 1, 3);
      break;
    }
    case "biohaz": {   // biển nguy hiểm sinh học
      R(g, "#1a1a1a", x + 4, y + 4, 9, 9); R(g, "#f0c818", x + 5, y + 5, 7, 7);
      R(g, "#1a1a1a", x + 8, y + 6, 1, 1); R(g, "#1a1a1a", x + 6, y + 9, 1, 1); R(g, "#1a1a1a", x + 10, y + 9, 1, 1); R(g, "#1a1a1a", x + 8, y + 8, 1, 1);
      break;
    }
    case "monitor": R(g, "#1a1e22", x + 1, y + 3, 14, 9); R(g, "#0e3a3a", x + 2, y + 4, 12, 7); R(g, "#4af0c0", x + 3, y + 7, 3, 1); R(g, "#4af0c0", x + 6, y + 6, 2, 1); R(g, "#4af0c0", x + 8, y + 8, 4, 1); break;
    case "pipes": {   // ống chạy ngang dọc theo tường
      R(g, "#4a5258", x - 16, y + 5, 48, 3); R(g, "#6a747a", x - 16, y + 5, 48, 1); R(g, "#30383c", x - 16, y + 8, 48, 1);
      for (let i = -12; i < 32; i += 14) R(g, "#2a3034", x + i, y + 4, 2, 5);
      if (rg() < 0.5) R(g, "rgba(90,120,140,0.35)", x + 4, y + 9, 1, 6);   // nước rỉ
      break;
    }
    case "breaker": R(g, "#3a4046", x + 3, y + 3, 10, 12); R(g, "#5a6268", x + 4, y + 4, 8, 10); R(g, "#f0c818", x + 6, y + 6, 4, 3); R(g, "#1a1a1a", x + 7, y + 7, 2, 1); R(g, "#8a929a", x + 11, y + 9, 1, 2); break;
    case "vent": R(g, "#2a2e32", x + 3, y + 5, 10, 7); for (let i = 0; i < 3; i++) R(g, "#6a7278", x + 4, y + 6 + i * 2, 8, 1); break;
    case "stripes": for (let i = 0; i < 16; i += 4) { R(g, "#d8b018", x + i, y + 13, 2, 3); R(g, "#1a1a1a", x + i + 2, y + 13, 2, 3); } break;
    case "dryer": R(g, "#c8ccd0", x + 4, y + 7, 8, 6); R(g, "#8a9094", x + 5, y + 12, 6, 1); R(g, "#2a2a2a", x + 7, y + 13, 2, 1); break;
    case "banner": {
      const [a, b] = POSTER_COLS[(rg() * 3) | 0];
      R(g, a, x - 4, y + 3, 24, 7); R(g, b, x - 2, y + 5, 3, 3); R(g, b, x + 3, y + 5, 3, 3); R(g, b, x + 8, y + 5, 3, 3); R(g, b, x + 13, y + 5, 3, 3);
      R(g, "#2a2a2a", x - 4, y + 3, 24, 1);
      break;
    }
    case "graffiti": {
      g.fillStyle = ["#e04a8a", "#4ac8e0", "#e0c84a"][(rg() * 3) | 0];
      for (let i = 0; i < 9; i++) g.fillRect(x + 1 + i * 1.6, y + 6 + Math.round(Math.sin(i * 1.3 + rg()) * 3), 2, 2);
      break;
    }
    case "lamp": R(g, "#2a2a2a", x + 7, y + 3, 2, 3); R(g, "#3a3a3a", x + 5, y + 6, 6, 2); R(g, "#f0e0a0", x + 6, y + 8, 4, 1); break;
  }
}
function paintFloorDeco(g, k, x, y, rg, floor) {
  switch (k) {
    case "bag": {   // cặp sách bỏ lại
      const c = ["#2a3a6a", "#6a2a2a", "#2a2a2a", "#3a5a3a", "#6a4a8a"][(rg() * 5) | 0];
      R(g, "rgba(0,0,0,0.3)", x - 1, y + 5, 9, 2); R(g, c, x, y, 7, 6); R(g, "rgba(255,255,255,0.15)", x, y, 7, 1); R(g, "rgba(0,0,0,0.3)", x + 1, y + 3, 5, 1); R(g, c, x + 6, y + 1, 3, 1);
      break;
    }
    case "books": {
      for (let i = 0; i < 2 + ((rg() * 2) | 0); i++) { const bx = x + rg() * 8, by = y + rg() * 5; R(g, ["#c84a3a", "#3a6aa8", "#e8d8a0", "#4a8a4a"][(rg() * 4) | 0], bx, by, 5, 4); R(g, "#f0ecdc", bx + 1, by + 1, 3, 2); }
      break;
    }
    case "paper": for (let i = 0; i < 2; i++) { const px = x + rg() * 8, py = y + rg() * 6; R(g, "#dcd8c8", px, py, 4, 3); R(g, "#a8a494", px + 1, py + 1, 2, 1); } break;
    case "shoe": R(g, "rgba(0,0,0,0.3)", x, y + 3, 6, 1); R(g, rg() < 0.5 ? "#e8e8e8" : "#2a2a2a", x, y, 6, 3); R(g, "#8a8a8a", x + 4, y + 2, 2, 1); break;
    case "phone": R(g, "#1a1a1a", x, y, 4, 6); R(g, "#2a4a6a", x + 1, y + 1, 2, 4); R(g, "#ffffff", x + 1, y + 2, 1, 1); R(g, "#8ab0d0", x + 2, y + 3, 1, 1); break;
    case "chairDown": {   // ghế đổ nằm dưới sàn (chỉ là hình, đi qua được)
      R(g, "rgba(0,0,0,0.3)", x - 1, y + 4, 12, 2); R(g, "#6a4a2e", x, y, 9, 4); R(g, "#2a2420", x + 9, y - 1, 2, 7); R(g, "#2a2420", x + 1, y + 4, 1, 2); R(g, "#2a2420", x + 7, y + 4, 1, 2);
      break;
    }
    case "puddle": {
      g.fillStyle = "rgba(110,140,170,0.22)"; g.beginPath(); g.ellipse(x + 4, y + 3, 6 + rg() * 4, 2.5 + rg() * 1.5, 0, 0, Math.PI * 2); g.fill();
      R(g, "rgba(200,220,240,0.3)", x + 1, y + 2, 3, 1);
      break;
    }
    case "smear": {   // vệt máu kéo lê
      const len = 10 + rg() * 16, dir = rg() < 0.5 ? 1 : -1;
      for (let i = 0; i < len; i++) R(g, `rgba(${90 + rg() * 30 | 0},10,14,${0.35 + rg() * 0.25})`, x + i * dir, y + Math.sin(i * 0.4) * 1.5, 2, 2);
      break;
    }
    case "steps": {   // dấu giày lấm bùn
      for (let i = 0; i < 4; i++) R(g, floor === "lab" ? "rgba(90,20,20,0.35)" : "rgba(30,24,16,0.35)", x + i * 5, y + (i % 2) * 3, 2, 3);
      break;
    }
    case "pen": R(g, "#3a6aa8", x, y, 5, 1); R(g, "#e8e8e8", x + 5, y, 1, 1); break;
    case "bottle": R(g, "rgba(0,0,0,0.3)", x, y + 3, 7, 1); R(g, "#8ad0e8", x, y + 1, 6, 2); R(g, "#2a6ac8", x + 6, y + 1, 1, 2); break;
    case "leaf": for (let i = 0; i < 3; i++) R(g, ["#6a5a2a", "#8a6a2a", "#4a5a2a"][(rg() * 3) | 0], x + rg() * 10, y + rg() * 8, 2, 1); break;
    case "drain": R(g, "#1e1e22", x, y, 10, 6); for (let i = 1; i < 10; i += 2) R(g, "#3a3a40", x + i, y + 1, 1, 4); break;
    case "cone": R(g, "rgba(0,0,0,0.3)", x - 1, y + 6, 8, 2); R(g, "#e86a1a", x + 1, y, 4, 7); R(g, "#f0f0f0", x + 1, y + 3, 4, 1); R(g, "#e86a1a", x - 1, y + 6, 8, 1); break;
    case "ball": R(g, "rgba(0,0,0,0.3)", x, y + 5, 6, 1); R(g, "#d86a1a", x, y, 6, 5); R(g, "#3a1a0a", x + 3, y, 1, 5); R(g, "#f09a4a", x + 1, y + 1, 1, 1); break;
    case "towel": R(g, "#e8e8f0", x, y, 7, 4); R(g, "#c0c0cc", x, y + 3, 7, 1); break;
    case "vials": for (let i = 0; i < 4; i++) { R(g, "#c8f4f0", x + rg() * 9, y + rg() * 6, 1, 1); } R(g, "#a8e8f0", x + 2, y + 2, 4, 1); R(g, "rgba(80,220,140,0.35)", x + 1, y + 3, 6, 2); break;
    case "chem": g.fillStyle = "rgba(90,230,150,0.25)"; g.beginPath(); g.ellipse(x + 4, y + 3, 7, 3, 0, 0, Math.PI * 2); g.fill(); break;
    case "glove": R(g, "#e8eef4", x, y, 5, 3); R(g, "#e8eef4", x + 5, y, 1, 1); R(g, "#e8eef4", x + 5, y + 2, 1, 1); break;
    case "tape": for (let i = 0; i < 14; i += 4) { R(g, "#d8b018", x + i, y, 2, 2); R(g, "#1a1a1a", x + i + 2, y, 2, 2); } break;
    case "oil": g.fillStyle = "rgba(10,10,14,0.4)"; g.beginPath(); g.ellipse(x + 4, y + 3, 6, 3, 0.3, 0, Math.PI * 2); g.fill(); R(g, "rgba(140,90,200,0.18)", x + 2, y + 2, 3, 1); break;
    case "cable": for (let i = 0; i < 16; i++) R(g, "#1a1a1e", x + i, y + Math.round(Math.sin(i * 0.5) * 2), 1, 1); break;
  }
}

// =====================================================================================
//  ĐỒ ĐẠC (vẽ động, có chiều cao — sắp xếp theo chân)
// =====================================================================================
export function drawFurniture(ctx, f, t, flash = 0) {
  const { x, y, w } = f, X = Math.round(x), Y = Math.round(y);
  const r = rnd(f.seed);
  switch (f.kind) {
    case "desk": {
      for (let i = 0; i < w; i += 16) {   // mỗi ô 1 bàn học: mặt gỗ + chân sắt
        R(ctx, "rgba(0,0,0,0.3)", X + i + 1, Y + 13, 15, 3);
        R(ctx, "#2a2420", X + i + 2, Y + 8, 2, 7); R(ctx, "#2a2420", X + i + 12, Y + 8, 2, 7);
        R(ctx, "#1a1410", X + i, Y - 1, 16, 11);
        R(ctx, "#9a7650", X + i + 1, Y, 14, 7); R(ctx, "#b48c62", X + i + 1, Y, 14, 1);
        R(ctx, "#6e5236", X + i + 1, Y + 7, 14, 2);
        if (r() < 0.35) R(ctx, "#e8e4d4", X + i + 3 + r() * 6, Y + 2, 5, 3);     // sách / giấy
        if (r() < 0.15) R(ctx, "#3a5a8a", X + i + 9, Y + 1, 4, 4);
      }
      break;
    }
    case "counter": {
      R(ctx, "rgba(0,0,0,0.3)", X + 1, Y + 14, w, 3);
      R(ctx, "#1a120c", X - 1, Y - 6, w + 2, 22);
      R(ctx, "#7a5434", X, Y - 5, w, 6); R(ctx, "#94683e", X, Y - 5, w, 1);
      R(ctx, "#5a3c26", X, Y + 1, w, 14);
      for (let i = 4; i < w; i += 12) R(ctx, "#4a301e", X + i, Y + 3, 8, 10);
      if (w >= 32) { R(ctx, "#e8e4d4", X + 6, Y - 4, 6, 3); R(ctx, "#2a2a30", X + w - 14, Y - 9, 9, 6); R(ctx, "#4a7aa8", X + w - 13, Y - 8, 7, 4); }   // giấy tờ + máy tính
      break;
    }
    case "chair": {
      R(ctx, "#1a1410", X + 3, Y + 1, 10, 12);
      R(ctx, "#4a5a6a", X + 4, Y + 2, 8, 3);          // tựa lưng
      R(ctx, "#5a6c7c", X + 4, Y + 6, 8, 4);          // mặt ghế
      R(ctx, "#2a2a30", X + 4, Y + 10, 1, 3); R(ctx, "#2a2a30", X + 11, Y + 10, 1, 3);
      break;
    }
    case "locker": {
      for (let i = 0; i < w; i += 16) {
        R(ctx, "#101418", X + i, Y - 14, 16, 30);
        R(ctx, i % 32 ? "#4e6272" : "#4a5e6e", X + i + 1, Y - 13, 14, 28);
        R(ctx, "#6a8090", X + i + 1, Y - 13, 14, 1);
        for (let k = 0; k < 3; k++) R(ctx, "#2a3640", X + i + 4, Y - 10 + k * 2, 8, 1);   // khe thông gió
        R(ctx, "#b8c4cc", X + i + 11, Y - 1, 2, 3);
        if (r() < 0.3) R(ctx, "#2a3640", X + i + 3, Y + 3, 3, 2);      // vết móp
        if (r() < 0.15) { R(ctx, "#3a4a56", X + i + 1, Y - 13, 2, 28); }   // cửa hé
      }
      break;
    }
    case "shelf": {
      R(ctx, "#140e0a", X, Y - 18, w, 34);
      R(ctx, "#5a3c26", X + 1, Y - 17, w - 2, 32);
      for (let k = 0; k < 3; k++) {
        const yy = Y - 15 + k * 10;
        R(ctx, "#2a1a10", X + 2, yy, w - 4, 8);
        for (let i = X + 3; i < X + w - 4; i += 2 + (r() * 2 | 0)) { const hgt = 5 + (r() * 3 | 0); R(ctx, ["#8a2a2a", "#2a5a8a", "#c8a050", "#3a6a3a", "#6a3a6a", "#d8d0c0"][(r() * 6) | 0], i, yy + 8 - hgt, 2, hgt); }
        R(ctx, "#6e4c30", X + 1, yy + 8, w - 2, 2);
      }
      break;
    }
    case "cabinet": {
      for (let i = 0; i < w; i += 16) {
        R(ctx, "#121416", X + i, Y - 10, 16, 26);
        R(ctx, "#6a6e74", X + i + 1, Y - 9, 14, 24); R(ctx, "#8a8e94", X + i + 1, Y - 9, 14, 1);
        for (let k = 0; k < 3; k++) { R(ctx, "#4a4e54", X + i + 2, Y - 7 + k * 8, 12, 7); R(ctx, "#c8ccd0", X + i + 6, Y - 4 + k * 8, 4, 1); }
      }
      break;
    }
    case "vending": {
      R(ctx, "#0a0606", X, Y - 18, 16, 34);
      R(ctx, "#a82a2a", X + 1, Y - 17, 14, 32); R(ctx, "#c84040", X + 1, Y - 17, 14, 1);
      const on = Math.sin(t * 37 + f.seed) > -0.7 || flash > 0;
      R(ctx, on ? "#c8e8ff" : "#4a5a6a", X + 3, Y - 14, 7, 14);
      for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) R(ctx, ["#e84a4a", "#4ae84a", "#e8c84a"][(k + j) % 3], X + 4 + j * 3, Y - 12 + k * 4, 2, 3);
      R(ctx, "#2a2a30", X + 11, Y - 12, 3, 6); R(ctx, "#1a1010", X + 3, Y + 3, 10, 4);
      break;
    }
    case "sink": {
      R(ctx, "#2a3034", X + 7, Y + 6, 2, 8);
      R(ctx, "#1a2024", X + 1, Y, 14, 8);
      R(ctx, "#dce4e8", X + 2, Y + 1, 12, 6); R(ctx, "#a8b8c0", X + 4, Y + 2, 8, 3);
      R(ctx, "#b8c4cc", X + 7, Y - 3, 2, 4);
      break;
    }
    case "urinal": {
      R(ctx, "#1a2024", X + 3, Y - 6, 10, 16);
      R(ctx, "#e4ecf0", X + 4, Y - 5, 8, 14); R(ctx, "#a8b8c0", X + 6, Y + 1, 4, 6);
      break;
    }
    case "plant": {
      R(ctx, "rgba(0,0,0,0.3)", X + 3, Y + 13, 11, 3);
      R(ctx, "#5a3020", X + 4, Y + 6, 8, 8); R(ctx, "#7a4a30", X + 4, Y + 6, 8, 2);
      for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.45, L = 6 + (k % 3) * 2; for (let s = 0; s < L; s++) R(ctx, k % 2 ? "#4a5a2a" : "#3a4a22", X + 8 + Math.cos(a) * s, Y + 6 + Math.sin(a) * s * 1.2, 1, 1); }
      R(ctx, "#6a5a2a", X + 6, Y - 2, 2, 2);         // lá úa
      break;
    }
    case "boxes": {
      R(ctx, "rgba(0,0,0,0.3)", X + 1, Y + 13, 15, 3);
      R(ctx, "#1a120a", X + 1, Y + 1, 14, 14); R(ctx, "#a07a48", X + 2, Y + 2, 12, 12); R(ctx, "#c09a64", X + 2, Y + 2, 12, 1); R(ctx, "#7a5a30", X + 7, Y + 2, 2, 12);
      R(ctx, "#1a120a", X + 4, Y - 7, 10, 9); R(ctx, "#b08a54", X + 5, Y - 6, 8, 7); R(ctx, "#8a6a3a", X + 8, Y - 6, 1, 7);
      break;
    }
    case "pillar": {
      R(ctx, "rgba(0,0,0,0.35)", X + 2, Y + 13, 15, 4);
      R(ctx, "#121216", X, Y - 30, 16, 46);
      R(ctx, "#8a8a84", X + 1, Y - 29, 14, 44); R(ctx, "#a8a8a0", X + 1, Y - 29, 3, 44); R(ctx, "#6a6a66", X + 12, Y - 29, 3, 44);
      R(ctx, "#3c5a6a", X + 1, Y + 2, 14, 12);        // ốp chân cột
      break;
    }
    case "stall": {   // vách buồng vệ sinh nhìn từ trên + cánh cửa
      R(ctx, "#1a2024", X + 6, Y - 14, 4, 30);
      R(ctx, "#8aa0ac", X + 7, Y - 13, 2, 28);
      break;
    }
    case "pc": {   // bàn máy tính: màn hình sáng xanh lờ mờ
      R(ctx, "rgba(0,0,0,0.3)", X + 1, Y + 13, 15, 3);
      R(ctx, "#1a1612", X, Y + 1, 16, 12); R(ctx, "#5a4a3a", X + 1, Y + 2, 14, 5); R(ctx, "#3a2e24", X + 1, Y + 7, 14, 5);
      R(ctx, "#0a0a0e", X + 3, Y - 9, 10, 9); R(ctx, "#2a3a4a", X + 4, Y - 8, 8, 6);
      const on = Math.sin(t * 2 + f.seed) > -0.6 || flash > 0;
      if (on) { R(ctx, "#6ab0d8", X + 4, Y - 8, 8, 6); R(ctx, "#a8dcf4", X + 5, Y - 7, 3, 1); R(ctx, "#a8dcf4", X + 5, Y - 5, 5, 1); }
      R(ctx, "#2a2a30", X + 7, Y - 3, 2, 3); R(ctx, "#c8c8c0", X + 4, Y + 3, 7, 2);
      break;
    }
    case "rack": {   // tủ máy chủ: đèn nhấp nháy
      for (let i = 0; i < w; i += 16) {
        R(ctx, "#08080a", X + i, Y - 18, 16, 34); R(ctx, "#1e2228", X + i + 1, Y - 17, 14, 32);
        for (let k = 0; k < 6; k++) { R(ctx, "#2e343c", X + i + 2, Y - 15 + k * 5, 12, 4); R(ctx, Math.sin(t * (3 + k) + f.seed + i) > 0.2 ? "#4aff6a" : "#1a4a2a", X + i + 3, Y - 14 + k * 5, 1, 1); R(ctx, Math.sin(t * (5 + k) + i) > 0.6 ? "#ffb040" : "#4a3a1a", X + i + 5, Y - 14 + k * 5, 1, 1); }
      }
      break;
    }
    case "labtable": {
      R(ctx, "rgba(0,0,0,0.3)", X + 1, Y + 13, w, 3);
      R(ctx, "#2a3036", X, Y - 2, w, 16); R(ctx, "#d8e2e6", X + 1, Y - 1, w - 2, 6); R(ctx, "#f0f6f8", X + 1, Y - 1, w - 2, 1); R(ctx, "#8a969c", X + 1, Y + 5, w - 2, 8);
      for (let i = 6; i < w - 4; i += 12) { R(ctx, "#a8e0f0", X + i, Y - 5, 3, 5); R(ctx, "#5ac8a0", X + i, Y - 3, 3, 3); R(ctx, "#e8e8e8", X + i + 4, Y - 4, 2, 4); }
      break;
    }
    case "tank": {   // bồn đông lạnh hình trụ, cao 2 ô
      R(ctx, "rgba(0,0,0,0.35)", X + 1, Y + 13, 15, 3);
      R(ctx, "#101418", X + 1, Y - 22, 14, 37); R(ctx, "#4a5a66", X + 2, Y - 21, 12, 35);
      R(ctx, "#1a3a48", X + 3, Y - 18, 10, 26);
      const bub = (t * 8 + f.seed) % 22;
      R(ctx, "rgba(140,240,255,0.55)", X + 4, Y - 17, 8, 24); R(ctx, "#d8faff", X + 5 + (f.seed % 4), Y + 5 - bub, 1, 1); R(ctx, "#c8f4ff", X + 4, Y - 17, 1, 24);
      R(ctx, "#6a7a86", X + 2, Y - 21, 12, 2); R(ctx, "#6a7a86", X + 2, Y + 9, 12, 5);
      if (f.seed % 3 === 0) { R(ctx, "rgba(20,40,50,0.8)", X + 6, Y - 12, 4, 10); R(ctx, "rgba(20,40,50,0.8)", X + 5, Y - 14, 6, 3); }   // bóng người bên trong
      break;
    }
    case "bed": {   // giường / cáng bệnh viện
      R(ctx, "rgba(0,0,0,0.3)", X + 1, Y + 13, w, 3);
      R(ctx, "#2a2e32", X + 1, Y + 1, w - 2, 12); R(ctx, "#e8ecee", X + 2, Y + 2, w - 4, 6); R(ctx, "#c8d0d4", X + 2, Y + 8, w - 4, 3); R(ctx, "#f4f6f8", X + 2, Y + 2, 5, 4);
      R(ctx, "#5a6064", X + 2, Y + 11, 1, 3); R(ctx, "#5a6064", X + w - 3, Y + 11, 1, 3);
      if (f.seed % 2) R(ctx, "#8a2a2a", X + 8, Y + 5, 3, 2);
      break;
    }
    case "mshelf": {   // kệ sắt kho, đồ chất lỉnh kỉnh
      R(ctx, "#0c0c0e", X, Y - 18, w, 34);
      for (let k = 0; k < 3; k++) {
        const yy = Y - 15 + k * 10;
        R(ctx, "#5a5e62", X + 1, yy + 8, w - 2, 2);
        for (let i = X + 2; i < X + w - 6; i += 5 + (r() * 4 | 0)) { const hh = 4 + (r() * 4 | 0); R(ctx, ["#8a6a3a", "#a07a48", "#4a5a6a", "#6a6a60", "#c8c0a8"][(r() * 5) | 0], i, yy + 8 - hh, 4 + (r() * 3 | 0), hh); }
      }
      R(ctx, "#3a3e42", X, Y - 18, 2, 34); R(ctx, "#3a3e42", X + w - 2, Y - 18, 2, 34);
      break;
    }
    case "bench": {   // khán đài 3 bậc
      R(ctx, "#0e0c0a", X, Y - 10, w, 26);
      for (let k = 0; k < 3; k++) { R(ctx, k % 2 ? "#5a3e2a" : "#6a4a32", X, Y - 9 + k * 8, w, 6); R(ctx, "#2a1e14", X, Y - 3 + k * 8, w, 2); }
      break;
    }
    case "car": {   // xe van nhìn nghiêng (gộp nhiều ô)
      R(ctx, "rgba(0,0,0,0.35)", X + 2, Y + 12, w - 2, 4);
      R(ctx, "#0a0a0c", X, Y - 12, w, 26); R(ctx, f.seed % 2 ? "#c8ccd0" : "#e8e4d8", X + 1, Y - 11, w - 2, 20);
      R(ctx, "#2a3a4a", X + 3, Y - 9, Math.min(14, w - 6), 7); R(ctx, "#2a3a4a", X + 20, Y - 9, Math.max(0, w - 26), 7); R(ctx, "#6a8aa8", X + 4, Y - 8, 3, 2);
      R(ctx, "#8a8e94", X + 1, Y + 1, w - 2, 2); R(ctx, "#1a1a1c", X + 4, Y + 7, 8, 7); R(ctx, "#1a1a1c", X + w - 12, Y + 7, 8, 7); R(ctx, "#5a5a60", X + 6, Y + 9, 4, 3); R(ctx, "#5a5a60", X + w - 10, Y + 9, 4, 3);
      R(ctx, "#ffd890", X + w - 3, Y - 2, 2, 3);
      break;
    }
    case "moto": {
      R(ctx, "rgba(0,0,0,0.3)", X + 2, Y + 12, 12, 3);
      R(ctx, "#1a1a1c", X + 2, Y + 7, 5, 6); R(ctx, "#1a1a1c", X + 10, Y + 7, 5, 6);
      R(ctx, ["#a82a2a", "#2a4a8a", "#3a3a3e", "#d8d8d0"][f.seed % 4], X + 4, Y + 2, 9, 6); R(ctx, "#2a2a2e", X + 6, Y, 5, 2); R(ctx, "#8a8e94", X + 12, Y - 2, 2, 5);
      break;
    }
    case "gate": {   // 9.2: cổng chính song sắt 2 cánh, xích + ổ khóa
      R(ctx, "rgba(0,0,0,0.35)", X, Y + 13, w, 3);
      R(ctx, "#1a1a1e", X - 3, Y - 22, 4, 37); R(ctx, "#1a1a1e", X + w - 1, Y - 22, 4, 37); R(ctx, "#5a5a62", X - 3, Y - 24, 4, 3); R(ctx, "#5a5a62", X + w - 1, Y - 24, 4, 3);   // trụ cổng
      for (let i = 2; i < w - 1; i += 4) { R(ctx, "#0e0e10", X + i, Y - 16, 2, 30); R(ctx, "#4a4a52", X + i, Y - 16, 1, 29); R(ctx, "#6a6a74", X + i, Y - 18, 2, 2); }
      R(ctx, "#2a2a30", X, Y - 12, w, 3); R(ctx, "#2a2a30", X, Y + 6, w, 3); R(ctx, "#5a5a62", X, Y - 12, w, 1);
      R(ctx, "#14141a", X + w / 2 - 1, Y - 16, 2, 31);
      R(ctx, "#8a8a90", X + w / 2 - 6, Y - 3, 12, 2); R(ctx, "#c8a040", X + w / 2 - 2, Y - 2, 4, 4);
      break;
    }
    case "fence": {   // hàng rào sắt cao
      for (let i = 0; i < w; i += 4) { R(ctx, "#0e0e10", X + i, Y - 14, 2, 30); R(ctx, "#3a3a40", X + i, Y - 14, 1, 29); R(ctx, "#5a5a62", X + i, Y - 16, 2, 2); }
      R(ctx, "#2a2a2e", X, Y - 10, w, 2); R(ctx, "#2a2a2e", X, Y + 8, w, 2);
      break;
    }
    case "barricade": {   // bàn ghế chất chặn cửa
      R(ctx, "rgba(0,0,0,0.35)", X, Y + 12, w, 4);
      for (let i = 0; i < w; i += 16) {
        R(ctx, "#1a1410", X + i, Y - 6, 16, 20); R(ctx, "#8a6a48", X + i + 1, Y - 5, 14, 5); R(ctx, "#6a5034", X + i + 1, Y, 14, 4);
        R(ctx, "#4a5a6a", X + i + 3 + (r() * 4 | 0), Y - 12, 8, 6); R(ctx, "#2a2a30", X + i + 2, Y + 4, 2, 9); R(ctx, "#2a2a30", X + i + 12, Y + 4, 2, 9);
      }
      break;
    }
  }
}
