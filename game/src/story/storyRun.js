// =====================================================================================
//  CHẾ ĐỘ CỐT TRUYỆN — vòng đời 1 chương (kinh dị kiểu Nobihaza)
//
//  StoryRun điều khiển: phòng hiện tại (StoryWorld), đồ vật / cửa / zombie / bạn bè trong phòng, KỊCH BẢN SỰ KIỆN,
//  túi đồ, sổ ghi chép, lưu game, đèn pin + đèn trần chập chờn + sét, âm thanh, HUD riêng, bạn đi cùng, kẻ đuổi theo.
//  main.js gọi các "móc" (hook): update / lights / drawGround / collectActors / drawOverlay / drawHUD / drawScreen /
//  findInteract / interact / onKill / noise.
//
//  Tiến trình xuyên chương (tên, giới tính, cờ, niềm tin, ký ức...) nằm trong src/story/campaign.js.
//  >>> VIẾT CHƯƠNG: xem story/ch1.js và danh sách lệnh (OPS) cuối file này.
// =====================================================================================
import { StoryWorld, TILE, drawFurniture } from "./storyWorld.js";
import { StoryAudio } from "./storyAudio.js";
import { WEAPONS, makeWeapon } from "../weapons.js";
import { Enemy } from "../enemies.js";
import { AMMO, AMMO_TYPES, newAmmoPool, ammoTypeOf, addAmmo, drawAmmoBox } from "../ammo.js";
import { CHARACTERS } from "../../characters.js";
import * as HUD from "../hud.js";
import { drawShadow, drawPosed } from "../juice.js";
import { makeVignette } from "../ambient.js";
import { HERO_IDS, clone, newG, writeSave, loadSave, clearSave, saveProfile } from "./campaign.js";
import { realGun } from "./realGun.js";
import { FACE_LINES } from "../../story/faces.js";
import { preloadFaces } from "./storyUI.js";
import { ALLY, allyThink, allyHurt, drawAllyGear, drawAllyShots, readyAlly } from "./allies.js";
import { RECAPS } from "../../story/chapters.js";
import { Vehicle, Gate, Shutter, CAR_CFG } from "./vehicle.js";
import { Gore, GORE } from "./gore.js";
import { SteelDoor, BreakerPanel } from "./setPieces.js";
import { CORPSE_CFG, DECAL_CFG, BLOOD_FX } from "../juice.js";

/** 9.2: mức máu me của phòng theo chương (0 = sạch · 3 = kinh hoàng) — phòng tự ghi `gore` thì theo phòng */
const GORE_BY_CH = { ch1: 1, ch2: 0, ch3: 2, ch4: 2, ch5: 2, ch6: 2, ch7: 3, ch7b: 3, ch8: 3 };
/** 9.2: cốt truyện giữ xác + vết máu rất lâu (thế giới ngày càng ngập máu) — trả lại khi rời chế độ */
const STORY_GORE_CFG = { corpse: { max: 90, lie: 900 }, decal: { max: 320, maxDrops: 420, life: 1200, dropLife: 900 }, blood: { kill: 18 } };

/** >>> CHỈNH CẢM GIÁC CHƠI CỐT TRUYỆN */
export const STORY_CFG = {
  flashlight: { range: 150, spread: 0.42, ring: 38 },   // đèn pin: tầm xa (px), nửa góc mở (rad), quầng sáng quanh người
  sight: 125,          // zombie thấy bạn trong tầm này (px, cần nhìn thẳng)
  touch: 46,           // đứng sát thế này thì zombie phát hiện dù không thấy
  interactR: 22,       // khoảng cách bấm E
  boltEvery: [9, 20],  // sét đánh mỗi 9–20 giây (phòng có cửa sổ)
  chaserDelay: 3.2,    // kẻ đuổi theo xuất hiện ở cửa sau bấy nhiêu giây khi bạn đổi phòng
  followSpeed: 96,     // tốc độ bạn đi cùng
};

/** Vật phẩm dùng chung (chương có thể khai báo thêm trong `items`) */
export const BASE_ITEMS = {
  bandage: { name: "Băng gạc", desc: "Hồi 2 máu.", heal: 2, draw: "bandage" },
  medkit: { name: "Hộp sơ cứu", desc: "Hồi đầy máu.", heal: 99, draw: "medkit" },
  coffee: { name: "Lon cà phê", desc: "Hồi 1 máu.", heal: 1, draw: "can" },
};

const rand = (a, b) => a + Math.random() * (b - a);
// Câu nói bâng quơ khi đi cùng nhau (không nhắc chuyện riêng của ai — hợp với mọi chương)
const BARKS = {
  idle: ["...Lạnh quá.", "Đi sát vào nhau.", "Nghe gì không?", "Chỗ này tối thật.", "Đừng tách ra nha.", "Đèn pin còn pin không đó?", "Mấy giờ rồi ta...", "Im quá. Tui không thích.", "Coi chừng dưới chân.", "Sắp sáng chưa vậy?", "Tui thấy có bóng gì đó.", "Thở thôi cũng nghe rõ."],
  danger: ["Coi chừng!", "Nó tới kìa!", "Lùi lại!", "Bên kia!", "Đừng để nó lại gần!"],
  hurt: ["Có sao không?!", "Trời ơi, máu kìa!", "Cố lên!"],
  fight: ["Đẩy nó ra!", "Đánh vô đầu!", "Đứng sau tui!", "Bên trái kìa!", "Đừng để nó cắn!", "Dồn lại, đừng tách ra!", "Nó tới kìa!"],
  reload: ["Hết đạn! Che tui!", "Nạp đạn!", "Đạn! Ai còn đạn?"],
  bitten: ["Á!!", "Nó cắn tui!", "Cứu với!", "Kéo nó ra!!"],
  // 9.0: phản ứng theo tình huống
  kill: ["Hạ rồi!", "Xong một con.", "Được rồi...", "Nó nằm im rồi.", "Còn nữa không?"],
  head: ["Ngay đầu!", "Chuẩn!", "Bắn đẹp!", "Một phát luôn..."],
  cover: ["Tui che cho!", "Nạp lẹ đi!", "Để tui!"],
  lowhp: ["Máu kìa! Băng lại đi!", "{Ong} chảy máu nhiều quá...", "Đừng gục ở đây nha!"],
  enter: ["Chỗ này... im quá.", "Soi đèn kỹ vào.", "Có ai không...?", "Nghe mùi gì không?", "Đi chậm thôi.", "Coi chừng mấy góc tối."],
  enterWc: ["Mùi gì kinh vậy...", "Nước nhỏ giọt đâu đó..."],
  enterRain: ["Mưa lạnh thấu xương.", "Ướt hết rồi...", "Đừng đứng giữa sân lâu."],
  enterDark: ["Tối quá. Đừng tắt đèn pin nha.", "Không thấy gì hết..."],
};
const WORLD_W = (run) => run.world.cols * TILE;
/**
 * 9.0: XÁC NGƯỜI nằm dưới sàn (đồ vật có `corpse`) — "guard": bác bảo vệ (áo đồng phục xanh xám, mũ rơi, đèn pin văng cạnh tay)
 * Nằm ngửa theo chiều ngang, đầu bên trái; vũng máu loang dưới cổ. (x, y) = chỗ đứng xem.
 */
function drawCorpse(c, kind, x, y) {
  y -= 2;
  const R = (col, a, b, w, h) => { c.fillStyle = col; c.fillRect(x + a, y + b, w, h); };
  R("#3a0408", -16, -2, 14, 5); R("#4a060c", -14, -3, 9, 7); R("#5c0a10", -12, -2, 6, 4); R("#3a0408", -4, 1, 6, 2); R("#2a0306", -19, 0, 4, 2);
  R("#7a1018", -11, -1, 2, 1);
  if (kind === "guard") {
    const sh = "#4e5e72", shD = "#36424f", shL = "#6a7c92", pa = "#22252c", sk = "#c8a080", skD = "#9c7458";
    R(pa, 7, -3, 10, 3); R(pa, 7, 0, 9, 2); R("#111114", 17, -4, 3, 3); R("#111114", 16, 0, 3, 3);              // quần + giày
    R(sh, -4, -4, 12, 6); R(shD, -4, 0, 12, 2); R(shL, -3, -4, 9, 1); R("#2a2420", 6, -4, 2, 6); R("#d8c060", 6, -2, 2, 1);   // áo, thắt lưng
    R("#e8e0c8", 1, -3, 2, 1); R(shD, -1, -4, 1, 5);                                                              // bảng tên, nẹp áo
    R(sh, -1, -7, 3, 3); R(sk, -1, -9, 3, 2); R(skD, 0, -9, 1, 1);                                               // tay dang ra
    R(shD, 2, 1, 3, 3); R(sk, 4, 3, 2, 2);                                                                        // tay gập
    R(sk, -9, -4, 5, 5); R(skD, -9, 0, 5, 1); R("#3a2a24", -9, -4, 1, 4); R("#5a0a10", -5, -1, 2, 2);            // đầu, vết cắn ở cổ
    R("#2c3848", -13, -6, 4, 3); R("#1e2834", -14, -4, 5, 1); R("#c8a840", -12, -5, 1, 1);                        // mũ bảo vệ rơi
    R("#2a2a2e", 0, 5, 4, 2); R("#fff2c0", 4, 5, 1, 2);                                                           // đèn pin văng ra
  } else {
    R("#5a5a66", -4, -4, 12, 6); R("#22252c", 8, -3, 9, 5); R("#c8a080", -9, -4, 5, 5);
  }
}

/** Con chuột chạy dọc chân tường */
function drawRat(c, r) {
  const x = Math.round(r.x), y = Math.round(r.y), f = r.dir;
  c.fillStyle = "#2a2226"; c.fillRect(x - 3, y - 2, 6, 3); c.fillRect(x + f * 3, y - 2, 2, 2);
  c.fillStyle = "#4a3e44"; c.fillRect(x - 2, y - 3, 4, 1);
  c.fillStyle = "#6a5a5e"; c.fillRect(x - f * 4, y - 1, 2, 1); c.fillRect(x - f * 6, y, 2, 1);   // đuôi
  c.fillStyle = "#ff4040"; c.fillRect(x + f * 4, y - 2, 1, 1);
}

const T = TILE;
const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const STOP = Symbol("stop");

/** Người trong phòng: bạn bè (bấm E nói chuyện), người đi cùng, người đã chết nằm dưới sàn */
// Bong bóng cảm xúc trên đầu: "!" giật mình · "?" thắc mắc · "..." lặng im · "sweat" toát mồ hôi
const EMOTE_GLYPH = {
  "!": { col: "#c8102a", rows: ["x", "x", "x", ".", "x"] },
  "?": { col: "#23408c", rows: [".xx.", "x..x", "..x.", "....", "..x."] },
};
/** Đoán biểu cảm theo câu nói (chỉ dùng cho câu chưa được chọn sẵn) */
export function guessFace(t) {
  const s = t.toLowerCase();
  if (/hê hê|hehe|haha|hihi|vui ghê|tuyệt/.test(s)) return "vui";
  if (/cứu|chạy đi|chạy lẹ|sợ|không\.\.\. không|trời ơi|á!|né ra/.test(s)) return "so";
  if (/mày|đồ |khốn|im đi|câm/.test(s) && /!/.test(s)) return "gian";
  if (/xin lỗi|không còn|chết rồi|tiếc|nhớ/.test(s)) return "buon";
  if (/!!|[A-ZĐ]{4,}/.test(t)) return "so";
  if (/^\.\.\.|tính|nghĩ|hợp lý|có thể/.test(s)) return "nghi";
  if (/\?!|\?\?|hả\?|gì\?/.test(s)) return "ngac";
  if (/để tui|tui làm|đi thôi|đi!|được\./.test(s)) return "tutin";
  return "thuong";
}

function drawEmote(c, x, y, em) {
  const k = em.t;
  if (k < 0) return;
  if (em.dur - k < 0.18 && Math.floor(k * 24) % 2) return;   // nhấp nháy trước khi tắt
  const pop = k < 0.1 ? 2 : 0;
  x = Math.round(x); y = Math.round(y + pop);
  if (em.kind === "sweat") {
    c.fillStyle = "#9ad8ff"; const dy = Math.min(4, k * 6);
    c.fillRect(x + 7, y + 4 + dy, 1, 1); c.fillRect(x + 6, y + 5 + dy, 3, 2); c.fillRect(x + 7, y + 7 + dy, 1, 1);
    return;
  }
  const w = 11, h = 9, bx = x - 5, by = y - h;
  c.fillStyle = "#1a1420";
  c.fillRect(bx + 1, by - 1, w - 2, 1); c.fillRect(bx + 1, by + h, w - 2, 1); c.fillRect(bx - 1 + 1, by, 1, h); c.fillRect(bx + w - 1, by, 1, h);
  c.fillRect(x - 1, by + h + 1, 3, 1); c.fillRect(x, by + h + 2, 1, 1);
  c.fillStyle = "#f4ecdc"; c.fillRect(bx + 1, by, w - 2, h); c.fillRect(x - 1, by + h, 3, 1);
  if (em.kind === "...") {
    c.fillStyle = "#3a3440";
    const n = Math.min(3, 1 + Math.floor(k * 3.5));
    for (let i = 0; i < n; i++) c.fillRect(bx + 2 + i * 3, by + 5, 1, 1);
    return;
  }
  const G = EMOTE_GLYPH[em.kind];
  if (!G) return;
  c.fillStyle = G.col;
  const gw = G.rows[0].length, ox = bx + Math.floor((w - gw) / 2), oy = by + 2;
  G.rows.forEach((r, j) => [...r].forEach((ch, q) => { if (ch === "x") c.fillRect(ox + q, oy + j, 1, 1); }));
}

/** Phần "sống" dùng chung cho NPC và người chơi: nhảy giật mình, bong bóng cảm xúc */
function newLife() {
  return { hop: 0, hopV: 0, hopDelay: 0, hopH: 0, emote: null, look: null, lookT: 0, glance: 0, next: 2 + Math.random() * 6, shift: 0, shiftTo: 0, shiftT: 5 + Math.random() * 9, talk: false };
}
function lifeStep(L, dt) {
  if (L.hopDelay > 0 && (L.hopDelay -= dt) <= 0) { L.hopV = -Math.sqrt(2 * 520 * L.hopH); }
  if (L.hopV || L.hop) { L.hopV += 520 * dt; L.hop += L.hopV * dt; if (L.hop >= 0) { L.hop = 0; L.hopV = 0; } }
  if (L.emote && (L.emote.t += dt) > L.emote.dur) L.emote = null;
  if (L.look && L.lookT > 0 && (L.lookT -= dt) <= 0) L.look = null;
}
function lifeHop(L, h = 3, delay = 0) { if (L.hop < 0) return; L.hopH = h; if (delay > 0) L.hopDelay = delay; else L.hopV = -Math.sqrt(2 * 520 * h); }
function lifeEmote(L, kind, dur = 1.1, delay = 0) { L.emote = { kind, t: -delay, dur }; }

class StoryNPC {
  constructor(o, x, y, sprite) {
    this.o = o; this.x = x; this.y = y; this.sprite = sprite; this.anim = sprite?.controller() ?? null;
    this.anim?.randomize?.();
    this.faceLeft = o.def.face === "left";
    this.char = CHARACTERS.find((c) => c.id === o.def.char);
    this.goal = null; this.dead = false; this.deadT = 0; this.speed = STORY_CFG.followSpeed;
    this.pose = o.def.pose ?? null; this.poseK = this.pose ? 1 : 0; this.poseTo = this.poseK;
    this.moving = false; this.alpha = 1; this.fadeV = 0; this.leaving = false; this.gone = false;
    this.fpath = null; this.stuckT = 0;
    this.hx = x; this.hy = y; this.mingle = !!o.def.mingle; this.mingleT = 1 + Math.random() * 5;   // đi loanh quanh chỗ của mình (giờ giải lao...)
    this.life = newLife();
    this.animRate = 0.85 + Math.random() * 0.3;   // mỗi người thở một nhịp, không đồng loạt
  }
  get follow() { return !!this.o.def.follow; }
  // zombie nhắm cả vào các bạn (Enemy.update dùng cx / cy của mục tiêu)
  get cx() { return this.x; }
  get cy() { return this.y - 14; }
  update(dt, p, world, run) {
    if (this.shoveT > 0) this.shoveT -= dt;
    if (this.shield && !this.dead) { this.moving = false; this.goal = null; return; }   // 9.3: đang chặn khe: đứng chết trân tại chỗ, không né / không đi đâu
    // có zombie hung hãn trong tầm: chiến đấu / tránh né thay vì đứng đờ (src/story/allies.js)
    if (run && !run.paused && !this.dead && run.canFight(this) && allyThink(run, this, dt, run.ch.no ?? 9)) return;
    let mx = 0, my = 0;
    if (!this.dead) {
      let tx = null, ty = null, near = 4;
      if (this.mingle && !this.goal && !this.follow && !this.pose && run && !run.paused && (this.mingleT -= dt) <= 0) {
        this.mingleT = 3 + Math.random() * 6;
        const away = (this.x - this.hx) ** 2 + (this.y - this.hy) ** 2 > 36;
        const tx = away ? this.hx : this.hx + (Math.random() - 0.5) * 40, ty = away ? this.hy : this.hy + (Math.random() - 0.5) * 16;
        if (world.walkable(tx, ty, 4) && run.clearLine(this.x, this.y, tx, ty)) this.goal = { x: tx, y: ty, speed: 30 + Math.random() * 15, path: [], auto: true, mingle: true };
      }
      const G = this.goal;
      if ((G && !G.done || this.follow) && this.pose && this.poseTo) this.poseTo = 0;   // phải đứng dậy rồi mới đi
      if (this.poseK > 0.05 && (G || this.follow)) { this.moving = false; return; }
      if (G && !G.done) {
        // đi theo đường đã tìm (vòng qua bàn ghế), điểm cuối là đích
        while (G.path?.length && (G.path[0].x - this.x) ** 2 + (G.path[0].y - this.y) ** 2 < 9) G.path.shift();
        const wp = G.path?.length ? G.path[0] : G;
        tx = wp.x; ty = wp.y; if (G.path?.length) near = 2;
      } else if (this.follow && p && !G) {
        // đội hình rẻ quạt phía sau lưng người chơi: mỗi hàng 3 người, so le hai bên
        const sl = this.o.slot ?? 0, a = run?.heading ?? (p.facingLeft ? Math.PI : 0), back = 22 + Math.floor(sl / 3) * 16, lat = [0, -16, 16][sl % 3] + (Math.floor(sl / 3) % 2 ? 8 : 0);
        tx = p.x - Math.cos(a) * back - Math.sin(a) * lat; ty = p.y - Math.sin(a) * back * 0.7 + Math.cos(a) * lat * 0.6 + 4;
        // có quãng nghỉ: lệch xa mới đi, tới gần thì đứng hẳn (không nhúc nhích liên tục)
        const off2 = (tx - this.x) ** 2 + (ty - this.y) ** 2;
        if (off2 > 30 * 30) this.chasing = true; else if (off2 < 10 * 10) this.chasing = false;
        near = this.chasing ? 6 : 1e9;
        if (this.fpath?.length) {
          while (this.fpath.length && (this.fpath[0].x - this.x) ** 2 + (this.fpath[0].y - this.y) ** 2 < 9) this.fpath.shift();
          if (this.fpath.length && (tx - this.x) ** 2 + (ty - this.y) ** 2 > near * near) { tx = this.fpath[0].x; ty = this.fpath[0].y; near = 2; }
        }
      }
      if (tx !== null) {
        const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy);
        if (this.follow && !G && d > 300) { const ok = world.walkable(p.x - 10, p.y + 4, 4); this.x = ok ? p.x - 10 : p.x; this.y = ok ? p.y + 4 : p.y; this.fpath = null; }   // 9.3: không rơi qua lan can   // lạc quá xa: theo kịp
        else if (d > near) {
          const far = this.follow && !G ? Math.hypot(p.x - this.x, p.y - this.y) : d;
          const sp0 = (G?.speed ?? this.speed) * (this.follow && far > 70 ? 1.35 : 1);
          this.curSp = (this.curSp ?? 0) + (sp0 - (this.curSp ?? 0)) * Math.min(1, dt * 7);   // 9.0: tăng tốc / giảm tốc mềm, không giật cục
          const sp = Math.max(sp0 * 0.25, Math.min(this.curSp, sp0 * (d < 10 ? 0.6 + d * 0.04 : 1)));
          const ox = this.x, oy = this.y, step = Math.min(d, sp * dt);
          world.moveBody(this, (dx / d) * step, (dy / d) * step, 4);
          mx = this.x - ox; my = this.y - oy;
          if (Math.abs(mx) > 0.05) this.faceLeft = mx < 0;
          const slow = Math.abs(mx) + Math.abs(my) < step * 0.25;
          if (G) {
            if (!G.path?.length && d < near + 1) G.done = true;
            else if (slow && (G.stuck = (G.stuck ?? 0) + dt) > 0.6) {
              // kẹt: tìm đường lại một lần, vẫn kẹt thì thôi
              if (run && !G.repath) { G.repath = true; G.stuck = 0; G.path = run.findPath(this.x, this.y, G.x, G.y) ?? []; }
              else G.done = true;
            }
          } else if (this.follow && run) {
            if (slow) { if ((this.stuckT += dt) > 0.3) { this.stuckT = 0; this.fpath = run.findPath(this.x, this.y, p.x, p.y); } }
            else this.stuckT = 0;
          }
        } else if (G) { if (G.path?.length) G.path.shift(); else G.done = true; }
      }
      // không đứng chồng lên người khác
      if (this.follow && run && !this.goal) {
        for (const m of run.npcs) {
          if (m === this || m.dead || !m.follow) continue;
          const dx = this.x - m.x, dy = this.y - m.y, d2 = dx * dx + dy * dy;
          if (d2 < 15 * 15 && d2 > 0.01) { const d = Math.sqrt(d2), push = Math.min(1.5, (15 - d) * 0.3); world.moveBody(this, (dx / d) * push, (dy / d) * push, 4); }
        }
        if (p) { const dx = this.x - p.x, dy = this.y - p.y, d2 = dx * dx + dy * dy; if (d2 < 16 * 16 && d2 > 0.01) { const d = Math.sqrt(d2), k = Math.min(1.5, (16 - d) * 0.3); world.moveBody(this, (dx / d) * k, (dy / d) * k, 4); } }
      }
      if (G?.done && G.auto) this.goal = null;
      // đứng yên: người đi cùng / người được dặn nhìn mình thì luôn nhìn; người khác chỉ quay sang khi mình tới gần
      if (!mx && !my && !this.goal && p && !this.shield && Math.abs(p.x - this.x) > 3) {
        const f = this.o.def.face, near = (p.x - this.x) ** 2 + (p.y - this.y) ** 2 < 85 * 85;
        if (f === "player" || this.follow || (f === undefined && near)) this.faceLeft = p.x < this.x;
      }
    }
    this.moving = Math.abs(mx) + Math.abs(my) > 0.02;
    if (!this.moving) this.curSp = 0;
  }
  /** Mỗi khung hình, kể cả lúc đang hội thoại: thở, liếc nhìn, nhún khi nói, giật mình */
  live(dt, talking) {
    if (this.fadeV) { this.alpha = Math.max(0, Math.min(1, this.alpha + this.fadeV * dt)); if (this.alpha >= 1 && this.fadeV > 0) this.fadeV = 0; if (this.alpha <= 0 && this.fadeV < 0) this.gone = true; }
    if (this.leaving && !this.waitFlee && !this.fadeV && (!this.goal || this.goal.done)) { this.fadeV = -4; if (this.goal?.exitDoor) this.onExit?.(); }
    if (this.dead) { this.deadT += dt; return; }
    if (this.poseK !== this.poseTo) { this.poseK = this.poseTo > this.poseK ? Math.min(this.poseTo, this.poseK + dt / 0.4) : Math.max(this.poseTo, this.poseK - dt / 0.45); if (this.poseK === 0) this.pose = null; }
    const L = this.life;
    lifeStep(L, dt);
    if (this.anim) {
      if (this.anim.anims.run) this.anim.set(this.moving ? "run" : "idle");
      this.anim.update(dt * (this.moving ? 1 : this.animRate));
    }
    L.talk = talking;
    if (this.moving) { L.glance = 0; L.shiftTo = 0; return; }
    // thỉnh thoảng liếc sang bên kia rồi quay lại
    if (!L.look && !talking) {
      if (L.glance > 0) L.glance -= dt;
      else if ((L.next -= dt) <= 0) { L.glance = 0.5 + Math.random() * 0.9; L.next = 3 + Math.random() * 7; }
    } else L.glance = 0;
    // dồn trọng tâm, nhích nhẹ một chút cho khỏi đứng như tượng
    if ((L.shiftT -= dt) <= 0) { L.shiftT = 6 + Math.random() * 10; L.shiftTo = this.follow ? 0 : Math.round((Math.random() - 0.5) * 3); }
    L.shift += (L.shiftTo - L.shift) * Math.min(1, dt * 3);
  }
  get flip() {
    const L = this.life;
    if (this.moving || this.dead || this.shield) return this.faceLeft;   // 9.3: đang chặn: luôn quay mặt về phía zombie
    if (L.look) { const lx = typeof L.look.x === "number" ? L.look.x : this.x; if (Math.abs(lx - this.x) > 4) return lx < this.x; }
    return L.glance > 0 ? !this.faceLeft : this.faceLeft;
  }
  headY() { const S = this.sprite?.sheet; return this.y - (S ? S.anchorY + S.offsetY - 8 : 34); }
  draw(c, g) {
    if (!this.sprite) return;
    const t = g?.story?.lifeT ?? 0;
    const S = this.sprite.sheet;
    if (this.dead) {   // gục xuống rồi nằm dưới sàn
      const k = Math.min(1, this.deadT / 0.38), e = k * k;
      c.save();
      c.translate(Math.round(this.x) + (this.convulse ? Math.round((Math.random() - 0.5) * 3) : 0), Math.round(this.y) - (this.convulse && Math.random() < 0.3 ? 1 : 0));
      c.rotate((this.faceLeft ? 1 : -1) * (Math.PI / 2) * e);
      S.draw(c, this.anim?.col ?? 0, this.anim?.row ?? 0, 0, k < 1 ? 0 : 8 * e, this.faceLeft);
      c.restore();
      return;
    }
    const L = this.life;
    const bob = L.talk && Math.floor(t * 9) % 2 ? -1 : 0;
    const jit = this.convulse ? Math.round((Math.random() - 0.5) * 3) : 0;
    const ox = Math.round(L.shift) + jit, oy = Math.round(L.hop) + bob + (this.convulse ? (Math.random() < 0.3 ? 1 : 0) : 0);
    if (this.alpha <= 0) return;
    if (this.alpha < 1) c.globalAlpha = this.alpha;
    drawShadow(c, this.x + ox, this.y, L.hop < -2 ? 13 : 16, 0.32 * this.alpha);
    const brace = this.shield ? (this.faceLeft ? -1 : 1) : 0;   // 9.3: đang chặn đường: chồm người về phía trước
    drawPosed(c, S, this.anim.col, this.anim.row, this.x + ox + brace, this.y + oy, this.flip, this.pose, this.poseK);
    if (brace) {
      // hai tay dang ra chống lên đám xác sống (vai -> khuỷu -> bàn tay), giật lên khi xô
      const x = Math.round(this.x + ox + brace), y = Math.round(this.y + oy), push = (this.shoveT ?? 0) > 0 ? 2 : 0;
      for (const [dy, len] of [[-21, 9 + push], [-15, 8 + push]]) {
        const x0 = brace > 0 ? x + 2 : x - 2 - len;
        c.fillStyle = "#1c1c24"; c.fillRect(x0, y + dy, len, 3);
        c.fillStyle = "#3a3a48"; c.fillRect(x0, y + dy, len, 1);
        c.fillStyle = "#d8a888"; c.fillRect(brace > 0 ? x0 + len : x0 - 2, y + dy - 1, 2, 4);
      }
      c.fillStyle = "rgba(0,0,0,0.35)"; c.fillRect(x - brace * 7 - 2, y - 1, 4, 1);   // vệt giày bị đẩy lê trên sàn
    }
    if (this.combat) drawAllyGear(c, this, this.x + ox, this.y + oy);
    if (this.alpha < 1) c.globalAlpha = 1;
  }
}

export class StoryRun {
  /**
   * chapter: dữ liệu chương (story/chX.js)
   * o: { save (lần lưu giữa chương), profile (hồ sơ người chơi), G (trạng thái xuyên chương khi bắt đầu chương) }
   */
  constructor(game, chapter, o = {}) {
    this.game = game;
    this.ch = chapter;
    this.ui = game.storyUI;
    this.P = o.profile ?? { name: "Bạn", gender: "m", G: newG(), Gat: {}, done: {}, endings: {}, clears: 0 };
    const save = o.save ?? null;
    this.G = clone(save?.G ?? o.G ?? this.P.Gat?.[chapter.id] ?? this.P.G ?? newG());
    this.G.f ??= {}; this.G.mem ??= {}; this.G.clues ??= []; this.G.names ??= {}; this.G.trust ??= 50; this.G.dead ??= {};
    this.audio = new StoryAudio();
    this.items = { ...BASE_ITEMS, ...(chapter.items ?? {}) };
    this.S = save ? clone(save.S) : {
      chapter: chapter.id, map: chapter.start.map, at: chapter.start.at, pos: null,
      flags: {}, inv: {}, notes: [], killed: {}, taken: {}, time: 0, saves: 0, kills: 0,
      hp: null, weapons: null, ammo: null, objective: chapter.objective ?? "", party: [], hero: null, chaser: null,
    };
    this.S.party ??= [];
    this.fromSave = !!save;
    this.paused = false;      // hội thoại / ghi chú / túi đồ: cả thế giới đứng yên
    this.lockInput = false;   // đang diễn cảnh: người chơi không điều khiển được (thế giới vẫn chạy)
    this.autoWalk = null;     // diễn cảnh: tự đi tới { x, y }
    this.faceAng = null;
    this.busy = 0;            // số sự kiện đang chạy
    this.timers = [];
    this.objs = []; this.npcs = []; this.furn = []; this.later = [];
    this.plife = newLife(); this.lifeT = 0; this.talker = null;
    this.fade = 1; this.fadeTo = 0; this.fadeSpeed = 1.6;
    this.bolt = 0; this.nextBolt = rand(4, 9);
    this.flashA = 0; this.flashCol = "#ffffff";
    this.aborted = false;
    this.ended = false;
    this.mapId = this.S.map;
    this.vignette = makeVignette(480, 270, 0.78);
    this.grain = Array.from({ length: 4 }, () => makeGrain(480, 270));
    this.heart = 0;
    this.memory = null;       // đang trong 1 mảnh ký ức (màu ấm, không zombie)
    this.chaserT = -1;
    this.surviveT = 0; this.surviveLabel = "";
    this.raids = []; this.safe = false; this.retargetT = 0; this.line = null; this.camFocus = null; this.cine = 0; this.cineTo = 0; this.slowT = 0; this.meCap = 2; this.dread = 0; this.lineMove = null;
    this.gore = new Gore(this); this.cars = []; this.gates = []; this.tracers = []; this.walls = []; this.shutters = []; this.props = [];
  }

  get def() { return this.ch.maps[this.mapId]; }
  get world() { return this.game.world; }
  get player() { return this.game.player; }
  get male() { return this.P.gender !== "f"; }
  /** Nhân vật của người chơi (tên tự đặt, giới tính đã chọn) */
  heroChar() {
    const base = CHARACTERS.find((c) => c.id === HERO_IDS[this.P.gender] ) ?? CHARACTERS[0];
    return { ...base, name: this.P.name };
  }
  has(id, n = 1) { return (this.S.inv[id] ?? 0) >= n; }
  give(id, n = 1) { this.S.inv[id] = (this.S.inv[id] ?? 0) + n; }
  take(id, n = 1) { this.S.inv[id] = Math.max(0, (this.S.inv[id] ?? 0) - n); if (!this.S.inv[id]) delete this.S.inv[id]; }
  flag(name) {
    if (name.startsWith("g:")) return !!this.G.f[name.slice(2)];
    if (name.startsWith("alive:")) return !this.G.dead?.[name.slice(6)];
    return !!this.S.flags[name];
  }
  /** Điều kiện: "cờ" · "!cờ" · "g:cờ chiến dịch" · { if, unless, ifItem, unlessItem } · hàm (s) => bool */
  test(c) {
    if (!c) return true;
    if (typeof c === "string") return c.startsWith("!") ? !this.flag(c.slice(1)) : this.flag(c);
    if (typeof c === "function") return !!c(this);
    if (c.if && !this.test(c.if)) return false;
    if (c.unless && this.test(c.unless)) return false;
    if (c.ifItem && !this.has(c.ifItem)) return false;
    if (c.unlessItem && this.has(c.unlessItem)) return false;
    return true;
  }

  /** Thay chữ trong lời thoại: {ten} tên người chơi · {ong}/{Ong} ông-bà · {m:chữ nam|chữ nữ} · {v0}..{v3} tên 4 người chết ở chương 2 · {pov} người đã chọn */
  fmt(s) {
    if (typeof s !== "string") return s ?? "";
    const m = this.male, nm = (id) => this.G.names[id] ?? CHARACTERS.find((c) => c.id === id)?.name ?? "";
    return s.replace(/\{ten\}/g, this.P.name).replace(/\{TEN\}/g, this.P.name.toUpperCase()).replace(/\{ong\}/g, m ? "ông" : "bà").replace(/\{Ong\}/g, m ? "Ông" : "Bà")
      .replace(/\{m:([^|}]*)\|([^}]*)\}/g, (_, a, b) => (m ? a : b))
      .replace(/\{v([0-3])\}/g, (_, i) => nm(victimsOf(this.G)[+i]))
      .replace(/\{pov\}/g, () => nm(this.G.pov ?? ""))
      .replace(/\{siso\}/g, () => String(this.aliveCount()));
  }

  // ---------------------------------------------------------------- DỰNG PHÒNG
  makeWorld(mapId = this.S.map) {
    this.mapId = mapId;
    this.S.map = mapId;
    const def = this.ch.maps[mapId];
    return new StoryWorld({ ...def, gore: def.gore ?? (def.day || this.memory ? 0 : GORE_BY_CH[this.ch.id] ?? 1) }, this.game.assets.images);
  }
  /** Gọi sau khi game.reset dựng xong người chơi: trang bị, vị trí, đồ vật, mở màn */
  begin() {
    const g = this.game, p = this.player, S = this.S;
    this.ui.show();
    preloadFaces();
    // 9.2: xác + máu nằm lại lâu
    this.goreBackup = { c: { max: CORPSE_CFG.max, lie: CORPSE_CFG.lie }, d: { max: DECAL_CFG.max, maxDrops: DECAL_CFG.maxDrops, life: DECAL_CFG.life, dropLife: DECAL_CFG.dropLife }, b: { kill: BLOOD_FX.kill } };
    if (GORE.on) { Object.assign(CORPSE_CFG, STORY_GORE_CFG.corpse); Object.assign(DECAL_CFG, STORY_GORE_CFG.decal); Object.assign(BLOOD_FX, STORY_GORE_CFG.blood); }   // khuôn mặt anime của cả lớp
    this.soundHook = (name, vol) => this.audio.sfx(g.sound, name, vol);
    g.sound.hook = this.soundHook;
    this.ui.onBag = () => { if (!this.paused && !this.ended && !g.paused && !this.lockInput && !this.ui.busy) this.call([(s) => s.openInventory()], { free: true }); };
    if (S.hero && S.hero !== "me") this.become(S.hero, true);
    // trang bị: từ bản lưu, hoặc theo chương
    const lo = this.ch.loadout ?? {};
    this.equip(S.weapons ?? (lo.weapons ?? []).map((w) => ({ id: w.id ?? w, name: w.name, ammo: w.ammo })));
    AMMO.pool = newAmmoPool();
    for (const [t, n] of Object.entries(S.ammo ?? lo.ammo ?? {})) if (AMMO.pool[t] !== undefined) AMMO.pool[t] = n;
    if (!this.fromSave) for (const [id, n] of Object.entries(lo.items ?? {})) this.give(id, n);
    if (S.hp !== null && S.hp !== undefined) p.hp = Math.max(1, Math.min(p.maxHp, S.hp));
    p.armor = 0; p.maxArmor = 0;   // cốt truyện: không có giáp tự hồi, chỉ có máu
    g.time = S.time ?? 0;
    this.enterMap(S.pos ?? null, S.at);
    this.fade = 1; this.fadeTo = 0;
    if (this.fromSave) { g.banner("Đã tải lần lưu cuối", "#a8e0ff", false, 2.2); this.callIf(this.def.onLoad); }
    else {
      // 9.0: "TRƯỚC ĐÓ..." — tóm tắt chuyện đã qua trước khi vào chương (cất vào túi đồ để đọc lại)
      const rc = RECAPS[this.ch.id];
      if (rc) {
        const text = this.fmt(rc);
        if (!this.S.notes.some((n) => n.title === "Chuyện đến giờ")) this.S.notes.unshift({ title: "Chuyện đến giờ", text, style: "paper" });
        this.call([async (s) => { s.paused = true; await s.ui.showRecap(s.ch.short ?? "", s.fmt(s.ch.title ?? ""), text); s.paused = false; }, ["call", this.ch.intro]]);
      } else this.call(this.ch.intro);
    }
  }
  equip(list) {
    const p = this.player;
    if (!list?.length) return;
    p.weapons = [null, null];
    list.slice(0, 2).forEach((d, i) => { p.weapons[i] = this.makeW(d); });
    if (!p.weapons[0]) p.weapons[0] = this.makeW({ id: "gBaton", name: "Cán chổi" });
    p.slot = 0;
  }
  makeW(d) {
    const def = d && WEAPONS[d.id];
    if (!def) return null;
    const w = makeWeapon(def, 1);
    realGun(w);
    if (d.name) { w.name = d.name; w.label = d.name; }
    if (w.mag && d.ammo !== undefined) w.ammo = Math.min(w.mag, d.ammo);
    return w;
  }

  /** Đặt người chơi + dựng đồ vật / zombie / bạn bè của phòng hiện tại */
  enterMap(pos = null, at = null) {
    const g = this.game, w = this.world, p = this.player, def = this.def;
    const m = at && w.markers[at];
    const spot = pos ?? (m ? w.spotOf(m) : w.spawn);
    p.x = spot.x; p.y = spot.y; p.vx = p.vy = 0; p.kx = p.ky = 0;
    p.pose = null; p.poseK = p.poseTo = 0; p.lift = 0;   // sang phòng mới: đứng thẳng
    if (m?.wall) { const side = w.doorSide(m); p.aim = side === "up" ? Math.PI / 2 : side === "down" ? -Math.PI / 2 : side === "left" ? 0 : Math.PI; }
    g.camera.snap(p.x, p.cy);
    this.furn = w.furniture.map((f) => ({ x: f.x + f.w / 2, y: f.sortY, f, draw: (c, gm) => drawFurniture(c, f, gm.time) }));
    this.objs = []; this.npcs = []; this.later = [];
    this.enterT = this.lifeT ?? 0; this.nav = null;
    this.motes = []; this.critters = []; this.critT = 4 + Math.random() * 8;
    this.barks = []; this.barkT = 14 + Math.random() * 12; this.doorsOpen = [];
    this.raids = []; this.safe = false; this.retargetT = 0; this.line = null; this.camFocus = null; this.cine = 0; this.cineTo = 0; this.slowT = 0; this.meCap = 2; this.dread = 0; this.lineMove = null;
    for (const c of this.cars ?? []) c.stop();
    this.cars = []; this.gates = []; this.tracers = []; this.walls = []; this.shutters = []; this.props = []; this.gore?.clear(); p.inCar = null; p.onRoof = null;
    const killed = new Set(this.S.killed[this.mapId] ?? []);
    for (const [key, od] of Object.entries(def.objects ?? {})) {
      const mk = w.markers[key];
      if (!mk) continue;
      const id = `${this.mapId}:${key}`;
      const o = { id, key, def: od, mk, spot: w.spotOf(mk), cx: mk.col * T + T / 2, cy: mk.row * T + T / 2, t: Math.random() * 6 };
      if (od.type === "zombie") {
        if (killed.has(id) || !this.test(od) || this.memory) continue;
        this.spawnZombie(od.kind ?? "zWalker", o.spot.x, o.spot.y, { id, aggro: od.aggro, hp: od.hp, wander: od.wander, tag: od.tag, onDie: od.onDie });
        continue;
      }
      if (["item", "ammo", "weapon", "note"].includes(od.type) && this.S.taken[id]) continue;
      if (!this.test(od) && od.type !== "door" && od.type !== "exit") {
        if (od.type !== "npc") this.later.push(o);   // đồ vật chờ điều kiện: điều kiện đúng lúc đang ở trong phòng thì hiện ra ngay
        continue;
      }
      if (od.type === "npc") {
        if (this.S.party.includes(od.char)) continue;   // đang đi cùng mình thì không đứng ở đây nữa
        const n = new StoryNPC(o, o.spot.x, o.spot.y, g.actorSprites.get(od.char)); o.npc = n; this.npcs.push(n);
        if (od.dead) { n.dead = true; n.deadT = 9; }
      }
      this.objs.push(o);
    }
    // vừa bước sang phòng mà đang đứng trên lối ra (cầu thang 2 chiều): phải bước ra khỏi vùng đó rồi mới tính lại
    for (const o of this.objs) {
      if (o.def.type !== "exit") continue;
      const ww = (o.def.w ?? 1) * T, hh = (o.def.h ?? 1) * T, x0 = o.mk.col * T - (ww - T) / 2, y0 = o.mk.row * T - (hh - T) / 2;
      if (!(p.x < x0 || p.x > x0 + ww || p.y < y0 || p.y > y0 + hh + 3)) o.cool = true;
    }
    // bạn đi cùng: xuất hiện ngay sau lưng
    if (!def.noParty) this.S.party.forEach((id, i) => { const [fx, fy] = this.formationSpot(i); this.addFollower(id, i, fx, fy); });
    this.boltWindows = (w.windows.length > 0 || (def.outdoor && def.weather === "rain")) && def.rain !== false && !def.day;
    // 9.0: bảng LỐI THOÁT xanh phát sáng phía trên lối cầu thang / lối ra (trong nhà)
    this.signs = [];
    if (!def.outdoor && !def.day && !this.memory) for (const o of this.objs) {
      if (o.def.type !== "exit" || o.def.hidden) continue;
      const hh = (o.def.h ?? 1) * T, top = o.mk.row * T - (hh - T) / 2;
      let sy = top - 7;
      for (let r = Math.floor(top / T) - 1; r >= 0; r--) if (w.isWall(o.mk.col, r)) { sy = r * T + T - 9; break; }
      if (this.signs.some((s) => Math.abs(s.x - o.cx) < 20 && Math.abs(s.y - sy) < 20)) continue;
      this.signs.push({ x: o.cx, y: sy, broken: (o.mk.col * 7 + o.mk.row * 3) % 5 === 0 });
    }
    this.S.at = null;
    this.S.pos = null;
    // kẻ đuổi theo: lát sau xuất hiện ở cửa bạn vừa vào
    this.chaserT = this.S.chaser && !def.safe && !this.memory ? STORY_CFG.chaserDelay : -1;
    this.chaserSpot = { x: spot.x, y: spot.y };
    if (def.onEnter && !this.fromSaveEnter) this.callIf(def.onEnter);
    this.fromSaveEnter = false;
    // 9.0: vào phòng mới (không có cảnh diễn) -> 1 người đi cùng buột miệng nói một câu hợp chỗ
    if (!def.onEnter && this.S.party.length && !this.memory && Math.random() < 0.55) {
      const kind = def.outdoor && def.weather === "rain" ? "enterRain" : def.wall === "wcTile" ? "enterWc" : (def.dark ?? 0.9) >= 0.93 ? "enterDark" : "enter";
      this.enterBark = { t: 1.1 + Math.random() * 0.8, kind };
    } else this.enterBark = null;
  }
  /** Chỗ đứng của người đi cùng thứ i (rẻ quạt sau lưng, hướng theo lối đi) */
  formationSpot(sl) {
    const p = this.player, a = this.heading ?? (p.facingLeft ? Math.PI : 0);
    const back = 22 + Math.floor(sl / 3) * 16, lat = [0, -16, 16][sl % 3] + (Math.floor(sl / 3) % 2 ? 8 : 0);
    let x = p.x - Math.cos(a) * back - Math.sin(a) * lat, y = p.y - Math.sin(a) * back * 0.7 + Math.cos(a) * lat * 0.6 + 4;
    if (!this.world.walkable(x, y, 4)) { x = p.x - Math.cos(a) * 16; y = p.y + 4; }
    if (!this.world.walkable(x, y, 4)) { x = p.x; y = p.y; }
    return [x, y];
  }
  addFollower(id, slot, x, y) {
    if (this.npcs.some((n) => n.o.def.char === id && !n.dead)) return;
    const w = this.world;
    if (!w.walkable(x, y, 4)) { x = this.player.x; y = this.player.y; }
    const talk = this.ch.partyTalk?.[id];
    const o = { id: `${this.mapId}:party:${id}`, key: `party:${id}`, def: { type: "npc", char: id, follow: true, event: talk }, mk: { col: 0, row: 0 }, spot: { x, y }, cx: x, cy: y, t: 0, slot };
    o.npc = new StoryNPC(o, x, y, this.game.actorSprites.get(id));
    this.npcs.push(o.npc); this.objs.push(o);
  }
  callIf(ev) { if (ev) this.call(ev); }
  playSfx(name, vol = 0.6) { OPS.sfx.call(this, name, vol); }
  prop(key) { return this.props.find((q) => q.key === key) ?? null; }

  /** Chuyển phòng: tối màn hình -> dựng phòng mới -> sáng dần */
  async goto(mapId, at, pos = null) {
    if (!this.ch.maps[mapId]) { console.warn("Không có phòng", mapId); return; }
    const lock = this.lockInput;
    this.lockInput = true;
    await this.fadeOut(0.28);
    this.game.storySwitchMap(mapId);
    this.enterMap(pos, at);
    this.fadeTo = 0; this.fadeSpeed = 2.4;
    if (!this.memory) this.game.banner(this.def.name ?? "", "#c8c0d8", false, 1.8);
    this.lockInput = lock;
  }
  fadeOut(t = 0.4) { this.fadeTo = 1; this.fadeSpeed = 1 / Math.max(0.05, t); return this.wait(t + 0.05); }

  // ---------------------------------------------------------------- ZOMBIE
  spawnZombie(kind, x, y, o = {}) {
    const g = this.game;
    const e = Enemy.obtain(kind, x, y, { hpMul: (this.ch.zombieHp ?? 2.2) * (o.hp ?? 1), speedMul: (this.ch.zombieSpeed ?? 1) * (o.speed ?? 1), dmgBonus: 0 }, g.actorSprites);
    e.story = { id: o.id ?? null, hx: x, hy: y, wander: o.wander !== false, t: rand(0.5, 2.5), seen: false, tag: o.tag ?? null, immortal: !!o.immortal, chaser: !!o.chaser, onDie: o.onDie ?? null, hold: !!o.hold };
    e.passive = !o.aggro;
    e.noCorpse = false; e.corpseKnock = null; e.lastHead = false; e.clawT = 0;   // (đối tượng dùng lại từ pool)
    if (o.boss) e.boss = true;   // hiện thanh máu trùm
    e.goalX = x; e.goalY = y;
    if (!o.rise) e.spawnTime = 0;
    g.enemies.push(e);
    if (o.aggro) this.aggro(e, true);
    return e;
  }
  aggro(e, quiet = false) {
    if (!e.passive && e.story?.seen) return;
    e.passive = false;
    if (e.story) e.story.seen = true;
    e.alertT = 0.8;
    if (!quiet) { this.audio.growl(this.game.sound, 0.7); if (e.story) e.story.bang = 1; }
  }
  /** Tiếng súng: zombie trong tầm nghe lao tới */
  noise(x, y, r) {
    const rr = (r * 0.55) ** 2;
    for (const e of this.game.enemies) if (e.story && e.passive && (e.x - x) ** 2 + (e.y - y) ** 2 < rr) this.aggro(e);
    // tiếng súng: người xung quanh giật nảy (không quá dày)
    if (r >= 120 && this.lifeT - (this.lastBang ?? -9) > 1.2) {
      this.lastBang = this.lifeT;
      for (const n of this.npcs) if (!n.dead && (n.x - x) ** 2 + (n.y - y) ** 2 < 200 * 200 && Math.random() < 0.6) { lifeHop(n.life, 1.5, Math.random() * 0.1); n.life.look = { x, y }; n.life.lookT = 0.8; }
    }
  }
  onKill(e) {
    if (!e.byAlly) this.S.kills++;
    // 9.0: bạn đi cùng phản ứng khi mình hạ zombie (thưa thôi, không lải nhải)
    if (!e.byAlly && this.lifeT - (this.killBarkT ?? -99) > 7 && Math.random() < 0.45) {
      const fs = this.npcs.filter((n) => n.follow && !n.dead && !n.leaving && !n.combat?.down);
      if (fs.length) { this.killBarkT = this.lifeT; this.bark(fs[(Math.random() * fs.length) | 0], e.lastHead ? "head" : "kill"); }
    }
    if (e.story?.id) (this.S.killed[this.mapId] ??= []).push(e.story.id);
    if (e.story?.onDie) this.call(e.story.onDie);
  }
  liveTagged(tag) { return this.game.enemies.filter((e) => !e.dead && e.story && (tag ? e.story.tag === tag : !e.story.immortal)); }

  /** Nhân vật chính đang quấn băng trên đầu? (từ lúc tỉnh dậy trong nhà kho; chương 2 là hồi tưởng trước đó; trong ký ức thì chưa) */
  headBandage(p) {
    if (this.ch.no === 2 || this.G.f.bang_thao) return false;
    if (this.memory && !this.S.flags.bang_mem) return false;
    return !!p?.char?.id?.startsWith("hero");
  }

  // ---------------------------------------------------------------- CÙNG NHAU CHIẾN ĐẤU
  /** Người này có đang "có mặt" để chiến đấu / bị zombie nhắm tới không */
  canFight(n) { return !this.memory && !n.dead && !n.leaving && !n.gone && n.alpha > 0.5 && (n.follow || this.test(n.o.def)); }
  /**
   * Zombie chọn mục tiêu gần nhất giữa người chơi và các bạn (ưu tiên người chơi một chút, giữ mục tiêu cũ cho đỡ đổi qua đổi lại),
   * cắn trúng thì các bạn bị thương / ngã khuỵu. Các bạn đang đánh nhau thì không đứng chồng lên nhau.
   */
  fightTick(dt) {
    const g = this.game, p = this.player;
    const fs = this.fighters ??= [];
    fs.length = 0;
    for (const n of this.npcs) if (this.canFight(n) && !n.pose && !ALLY.noTarget.has(n.o.def.char)) fs.push(n);
    const re = (this.retargetT -= dt) <= 0;
    if (re) this.retargetT = 0.35;
    let busy = false, onMe = 0;
    for (const e of g.enemies) {
      if (e.dead || !e.story || e.passive || e.cfg.ai !== "chase") continue;
      const Z = e.story;
      if (Z.chaser || Z.immortal || Z.hold || this.memory) { e.tgt = null; continue; }
      busy = true;
      // bị xô lọt vào trong tường / đồ đạc: đặt lại ra ô trống gần nhất
      if (!this.world.walkable(e.x, e.y, 3)) {
        if ((e.wallT = (e.wallT ?? 0) + dt) > 0.6) {
          e.wallT = 0;
          outer: for (let r = 1; r <= 4; r++) for (let k = 0; k < 8 * r; k++) {
            const a = (k / (8 * r)) * Math.PI * 2, x = e.x + Math.cos(a) * r * T * 0.75, y = e.y + Math.sin(a) * r * T * 0.75;
            if (this.world.walkable(x, y, 5)) { e.x = x; e.y = y; e.kx = e.ky = 0; break outer; }
          }
        }
      } else e.wallT = 0;
      if (re) {
        // người chơi chỉ bị tối đa 2 con xúm vào cùng lúc (còn lại tản ra nhắm các bạn đứng gần)
        const pd = p ? (p.x - e.x) ** 2 + (p.y - e.y) ** 2 : 1e12;
        let best = null, bd = this.safe || !p ? 1e12 : onMe >= (this.meCap ?? 2) && fs.length ? 1e12 : pd * 1.6;
        for (const n of fs) { const d = (n.x - e.x) ** 2 + (n.y - e.y) ** 2; if (d < bd && d < 260 * 260) { bd = d; best = n; } }
        const o = e.tgt;
        if (o && o !== best && fs.includes(o) && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 < bd * 1.4) best = o;
        e.tgt = best;
      }
      if (!e.tgt) onMe++;
      // dẫn đường vòng qua bàn ghế / kệ sách (không đứng dí vào tường)
      const goal = Z.force && !Z.force.dead ? Z.force : e.tgt ?? p;
      if (Z.force && !Z.force.dead) e.tgt = Z.force;
      if (goal && ((e.navT = (e.navT ?? Math.random() * 0.5) - dt) <= 0)) {
        e.navT = 0.45 + Math.random() * 0.2;
        const gy = goal === p ? p.y : goal.y, path = this.findPath(e.x, e.y, goal.x, gy);
        if (path && path.length > 1) { const w = path[0]; e.nav = { x: w.x, y: w.y, cx: w.x, cy: w.y - 10 }; } else e.nav = null;
      }
      if (e.nav && (e.nav.x - e.x) ** 2 + (e.nav.y - e.y) ** 2 < 10 * 10) e.nav = null;
      const t = e.tgt;
      if (!t) continue;
      if (t.dead || t.pose || !fs.includes(t)) { e.tgt = null; continue; }
      e.biteCD = (e.biteCD ?? 0) - dt;
      const rr = e.radius + 7;
      if (e.biteCD <= 0 && e.canHurt && !t.shield && (t.x - e.x) ** 2 + (t.y - e.y) ** 2 < rr * rr) { e.biteCD = ALLY.biteCD; allyHurt(this, t, e); }
    }
    if (!busy) return;
    // đang đánh nhau: tách nhẹ những người đứng quá sát nhau
    for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) {
      const a = fs[i], b = fs[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
      if (d2 > 12 * 12 || d2 < 0.01 || !a.combat?.alert || !b.combat?.alert) continue;
      const d = Math.sqrt(d2), k = Math.min(1, (12 - d) * 0.25);
      this.world.moveBody(a, (dx / d) * k, (dy / d) * k, 4); this.world.moveBody(b, (-dx / d) * k, (-dy / d) * k, 4);
    }
  }
  /** Quay chậm trong `t` giây (thời gian thật), tốc độ còn `k` */
  slowmo(t, k = 0.35) { this.slowT = Math.max(this.slowT, t); this.slowK = k; }
  /** Lập phòng tuyến ở cột `col`: người cầm gậy đứng hàng đầu, người cầm súng đứng sau, người tay không ra cuối phòng */
  formLine(col, dir = 1, list = null) {
    const w = this.world, cols = w.cols, rows = w.rows;
    this.line = { x: col * T + T / 2, dir, reach: 3 * T };
    const used = new Set();
    const spot = (c0, row) => {
      for (let dc = 0; dc < 4; dc++) for (const dr of [0, 1, -1, 2, -2]) {
        const c = c0 + dc * dir, r = row + dr;
        if (c < 1 || c >= cols - 1 || r < 1 || r >= rows - 1 || used.has(r * cols + c)) continue;
        const x = c * T + T / 2, y = r * T + T - 3;
        if (!w.walkable(x, y, 5)) continue;
        used.add(r * cols + c); return { x, y };
      }
      return null;
    };
    const groups = { melee: [], gun: [], none: [] };
    for (const n of this.npcs) {
      if (n.follow || !this.canFight(n) || ALLY.noTarget.has(n.o.def.char) || (list && !list.includes(n.o.def.char))) continue;
      groups[n.arm === "melee" ? "melee" : n.arm === "gun" ? "gun" : "none"].push(n);
    }
    const lay = (arr, c0) => {
      arr.sort((a, b) => a.y - b.y);
      const r0 = 4, r1 = rows - 3;
      arr.forEach((n, i) => {
        const row = Math.round(r0 + ((i + 0.5) / arr.length) * (r1 - r0));
        const h = spot(c0, row);
        if (!h) return;
        n.home = h;
        const path = this.findPath(n.x, n.y, h.x, h.y);
        if (path) n.goal = { x: h.x, y: h.y, speed: 105 + Math.random() * 30, path, auto: true, rally: true };
      });
    };
    lay(groups.melee, col + dir);
    lay(groups.gun, col + 4 * dir);
    lay(groups.none, dir > 0 ? cols - 3 : 2);
  }
  /** Zombie tràn vào từng đợt qua 1 cửa (lệnh raid) */
  tickRaids(dt) {
    if (!this.raids.length) return;
    for (const R of this.raids) {
      R.t += dt;
      for (const D of R.deaths) if (!D.done && R.t >= D.t) {
        D.done = true;
        const v = this.findNpc(D.who);
        // chưa có con nào sát bên người đó thì chờ thêm chút (không chết giữa chốn không có zombie)
        if (v && !v.dead && (D.tries = (D.tries ?? 0) + 1) < 15 && !this.game.enemies.some((e) => !e.dead && e.story && !e.passive && (e.x - v.x) ** 2 + (e.y - v.y) ** 2 < 70 * 70)) { D.done = false; D.t += 0.7; continue; }
        if (v && !v.dead) { OPS.die.call(this, D.who, "bite"); this.slowmo(0.55, 0.35); this.camFocus = { x: v.x, y: v.y - 14, k: 0.6, t: 1.1 }; }
      }
      if (R.left <= 0 || (R.next -= dt) > 0) continue;
      const live = this.liveTagged(R.tag).length;
      if (live >= R.max) { R.next = 0.3; continue; }
      R.next = rand(R.every[0], R.every[1]);
      const n = Math.min(R.left, R.max - live, R.first > 0 ? R.first : Math.round(rand(R.burst[0], R.burst[1])));
      R.first = 0;
      for (let i = 0; i < n; i++) {
        const sp = R.spread, f = rand(4, 14 + sp * 0.6);
        let x = R.x + R.in.x * f + R.in.y * rand(-14 - sp, 14 + sp), y = R.y + R.in.y * f + R.in.x * rand(-12 - sp, 12 + sp);
        if (!this.world.walkable(x, y, 5)) { x = R.x; y = R.y; }
        const kind = Math.random() < R.run ? "zRunner" : "zWalker";
        const e = this.spawnZombie(kind, x, y, { aggro: true, rise: false, tag: R.tag, hp: R.hp });
        e.kx = R.in.x * rand(40, 90); e.ky = R.in.y * rand(40, 90) + rand(-20, 20);   // bị chen lấn, lảo đảo vào phòng
        e.spawnTime = 0.15;
      }
      R.left -= n;
      if (Math.random() < 0.5) this.audio.growl(this.game.sound, 0.5);
    }
    this.raids = this.raids.filter((R) => R.left > 0 || R.deaths.some((D) => !D.done));
  }

  // ---------------------------------------------------------------- KỊCH BẢN SỰ KIỆN
  /** Chạy 1 sự kiện (tên trong chapter.events hoặc mảng lệnh). Trong lúc chạy người chơi bị khóa điều khiển. */
  async call(ev, opts = {}) {
    const steps = typeof ev === "string" ? this.ch.events?.[ev] : ev;
    if (!steps) { if (ev) console.warn("Không có sự kiện", ev); return; }
    this.busy++;
    if (!opts.free) this.lockInput = true;
    try { await this.exec(steps); } catch (err) { console.error("Lỗi kịch bản", ev, err); }
    finally {
      if (--this.busy <= 0) { this.busy = 0; this.lockInput = false; this.autoWalk = null; this.faceAng = null; this.paused = false; }
    }
  }
  async exec(steps) {
    for (const st of steps) {
      if (this.aborted || this.ended) return;
      if (typeof st === "function") { await st(this); continue; }
      if (!Array.isArray(st)) continue;
      const [op, ...a] = st;
      const fn = OPS[op];
      if (!fn) { console.warn("Lệnh kịch bản lạ:", op); continue; }
      const r = fn.apply(this, a);
      if (r && typeof r.then === "function") { if ((await r) === STOP) return; }
      if (r === STOP) return;
    }
  }
  wait(s) { return new Promise((res) => this.timers.push({ t: s, res })); }

  /** Người nói: id nhân vật ("phong"), "me" = người chơi, "" = lời dẫn, hoặc { name, char } */
  speaker(who) {
    if (!who) return { name: "", charId: null };
    if (who === "me") { const p = this.player; return { name: this.S.hero && this.S.hero !== "me" ? p?.char?.name ?? this.P.name : this.P.name, charId: this.S.hero && this.S.hero !== "me" ? this.S.hero : HERO_IDS[this.P.gender], color: "#f4e8c8" }; }
    if (typeof who === "object") { const c = CHARACTERS.find((x) => x.id === who.char); return { name: this.fmt(who.name ?? this.G.names[who.char] ?? c?.name ?? ""), charId: who.char ?? null, color: who.color }; }
    const c = CHARACTERS.find((x) => x.id === who);
    if (!c) return { name: this.fmt(who), charId: null };
    return { name: this.G.names[c.id] ?? c.name, charId: c.id };
  }
  async say(who, text, extra = {}) {
    this.paused = true;
    this.ui.onBlip = () => this.audio.blip(this.game.sound);
    const line = this.fmt(text);
    this.beginLine(who, line, extra);
    const sp = this.speaker(who);
    await this.ui.say({ ...sp, text: line, ...extra, face: extra.face ?? this.faceFor(sp.charId, text, line) });
    this.endLine();
    this.paused = false;
  }

  /** Biểu cảm khuôn mặt anime cho 1 câu: đã chọn sẵn theo kịch bản (story/faces.js), không có thì đoán theo câu */
  faceFor(id, raw, text = raw) {
    if (!id) return "thuong";
    const set = FACE_LINES[`${id}|${raw}`];
    if (set) return set;
    return guessFace(String(text ?? ""));
  }

  // ---------------------------------------------------------------- NHÂN VẬT "SỐNG"
  /** Ai đang nói: người nói nhìn về phía người chơi, người xung quanh quay sang nhìn người nói */
  beginLine(who, line, extra = {}) {
    const p = this.player;
    let sp = null;
    if (who === "me") sp = "me";
    else if (who) { const id = typeof who === "object" ? who.char : who; sp = id ? this.findNpc(id) : null; if (sp && !(sp.follow || this.test(sp.o.def))) sp = null; }
    this.talker = sp;
    if (sp && sp !== "me" && sp.goal?.mingle) sp.goal = null;   // đang đi loanh quanh thì đứng lại nói chuyện
    if (!who && p) this.narrate(line);
    if (!sp || !p) return;
    const src = sp === "me" ? p : sp;
    for (const n of this.npcs) {
      if (n === sp || n.dead) continue;
      if ((n.x - src.x) ** 2 + (n.y - src.y) ** 2 < 170 * 170) { n.life.look = src; n.life.lookT = 0; }
    }
    if (sp !== "me") { sp.life.look = p; sp.life.lookT = 0; }
    // nói dài: thỉnh thoảng nhích một bước, đi qua đi lại cho tự nhiên
    this.streak = this.lastTalker === sp ? (this.streak ?? 0) + 1 : 0;
    this.lastTalker = sp;
    if (sp !== "me" && !sp.follow && !sp.pose && !sp.goal && this.streak >= 1 && Math.random() < 0.4 && this.liveScene()) {
      for (let k = 0; k < 4; k++) {
        const tx = sp.x + (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 10), ty = sp.y + (Math.random() - 0.5) * 10;
        if (this.world.walkable(tx, ty, 4) && this.clearLine(sp.x, sp.y, tx, ty) && (tx - p.x) ** 2 + (ty - p.y) ** 2 > 16 * 16) { sp.goal = { x: tx, y: ty, speed: 34, path: [], auto: true }; break; }
      }
    }
    // cảm xúc theo câu thoại
    const L = sp === "me" ? this.plife : sp.life;
    const plain = line.replace(/<[^>]+>|\*/g, "").replace(/["“”]/g, "").trim();
    if (extra.italic) { if (/^(…|\.\.\.)/.test(plain)) lifeEmote(L, "...", 1.4); return; }
    if (/^(…|\.\.\.)\s*$/.test(plain) || /^(…|\.\.\.)/.test(plain) && plain.length < 30) lifeEmote(L, "...", 1.6);
    else if (/!\s*$/.test(plain)) { lifeEmote(L, "!", 0.9); if (/!!|^[^!]{0,24}!\s*$/.test(plain)) lifeHop(L, 2.5); }
    else if (/\?\s*$/.test(plain) && plain.length <= 48) lifeEmote(L, "?", 1.1);
  }
  /** Lời dẫn chuyện điều khiển nhân vật: "cả lớp nhìn bạn" thì mọi người quay sang nhìn, "Xuân quay mặt đi" thì Xuân nhìn chỗ khác... */
  narrate(line) {
    const p = this.player, t = line.replace(/<[^>]+>|\*/g, "").trim();
    // cả nhóm nhìn mình ("cả thư viện quay sang nhìn bạn", "mọi ánh mắt đổ dồn")
    if (/đổ dồn|(cả |mọi |tất cả|ai cũng|từng người).{0,24}(nhìn|quay sang)/i.test(t)) {
      for (const n of this.npcs) if (!n.dead && (n.x - p.x) ** 2 + (n.y - p.y) ** 2 < 280 * 280) { n.life.look = p; n.life.lookT = 2.5 + Math.random(); }
    }
    // từng vế câu: người được nhắc tên sớm nhất trong vế đó làm động tác tương ứng
    for (const part of t.split(/(?<=[.;!?…])\s+/)) this.narrateClause(part, p);
  }
  narrateClause(t, p) {
    let who = null, wi = 31;
    for (const n of this.npcs) {
      if (n.dead || n.leaving || !n.char) continue;
      const full = this.G.names[n.char.id] ?? n.char.name, short = full.split(" ").pop();
      for (const nm of [full, short]) { const i = t.indexOf(nm); if (i >= 0 && i < wi && /^($|[\s,.!?…])/.test(t.slice(i + nm.length))) { wi = i; who = n; } }
    }
    if (!who) return;
    const L = who.life;
    // hành động cần chạm vào người chơi: bước lại gần trước đã
    if (/đầu bạn|vai bạn|tay bạn|cổ bạn|mặt bạn|kéo bạn|đỡ bạn|ôm bạn|ôm lấy bạn|cạnh bạn|bên bạn|đưa cho bạn|đưa bạn|dúi vào tay|chìa .*cho bạn|trao cho bạn|lại gần|bước tới|tiến lại|chạy tới|chạy lại|đi tới chỗ bạn|ngồi xuống cạnh|nhét vào túi bạn|đẩy bạn|nắm tay bạn|buông tay bạn/i.test(t)) this.approach(who);
    if (/quay lưng|quay mặt đi|quay đi|ngoảnh mặt|nhìn ra cửa sổ|nhìn chỗ khác|không nhìn bạn|nhìn xuống/i.test(t)) { L.look = { x: who.x + (p.x < who.x ? 60 : -60), y: who.y }; L.lookT = 3; }
    else if (/gật đầu/i.test(t)) lifeHop(L, 1);
    else if (/lắc đầu/i.test(t)) { L.glance = 0.25; L.next = 0.5; }
    else if (/cười|làm trò|nhảy cẫng|reo/i.test(t)) { lifeHop(L, 1.5); lifeHop(L, 1.5, 0.3); }
    else if (/giật mình|hét|thét/i.test(t)) { lifeHop(L, 3); lifeEmote(L, "!", 0.9); }
    else if (/bật khóc|khóc|cúi đầu|im lặng|lặng thinh/i.test(t)) lifeEmote(L, "...", 1.8);
    else if (/(^|\s)run(\s|$|[ ,.])|toát mồ hôi|tái mặt|(^|\s)sợ/i.test(t)) lifeEmote(L, "sweat", 1.5);
    else if (/nhìn bạn|quay lại|quay sang/i.test(t)) { L.look = p; L.lookT = 2.5; }
  }
  endLine() {
    this.talker = null;
    for (const n of this.npcs) if (n.life.look && !n.life.lookT) n.life.lookT = 0.35 + Math.random() * 0.9;   // nhìn thêm một chút rồi mới quay đi
  }
  /** Người này bước lại sát bên người chơi (đứng phía mình đang ở) */
  approach(n) {
    const p = this.player;
    if (!p || n.dead || n.follow) return;
    const dx = n.x - p.x, dy = n.y - p.y;
    if (dx * dx + dy * dy < 30 * 30) return;
    const side = dx < 0 ? -1 : 1;
    let tx = p.x + side * 18, ty = p.y + 2;
    if (!this.world.walkable(tx, ty, 4)) { tx = p.x - side * 18; if (!this.world.walkable(tx, ty, 4)) { tx = p.x; ty = p.y + 14; } }
    const path = this.findPath(n.x, n.y, tx, ty);
    if (!path) return;
    n.goal = { x: tx, y: ty, speed: 75, path, auto: true };
    if (n.pose) n.poseTo = 0;
    n.life.look = p; n.life.lookT = 0;
  }
  onPlayerHurt() {
    this.gore?.screenHit(0.6 + Math.random() * 0.4);
    this.audio.tear?.(this.game.sound, 0.7);
    if (this.lifeT - (this.hurtBarkT ?? -99) < 8) return;
    const fs = this.npcs.filter((n) => n.follow && !n.dead && !n.leaving);
    if (!fs.length) return;
    this.hurtBarkT = this.lifeT;
    this.bark(fs[(Math.random() * fs.length) | 0], "hurt");
  }
  /** Câu nói ngắn hiện trên đầu một người (không dừng game) */
  bark(n, kind, text = null) {
    if (!n || this.barks.some((b) => b.n === n)) return;
    const pool = BARKS[kind] ?? BARKS.idle;
    let line = text;
    if (!line) { const last = this.lastBark; for (let i = 0; i < 4 && (!line || line === last); i++) line = pool[(Math.random() * pool.length) | 0]; }
    this.lastBark = line;
    line = this.fmt(line);
    const quick = kind !== "idle" && !String(kind).startsWith("enter");
    if (quick && this.barks.length >= 3) return;   // giữa trận: không quá nhiều câu cùng lúc
    this.barks.push({ n, text: line, t: 0, dur: quick ? 1.6 : 2.8 });
    if (kind === "danger") { lifeHop(n.life, 2); }
  }
  /** Mọi người xung quanh giật mình quay về phía (x, y) */
  react(x, y, o = {}) {
    const r = o.r ?? 240;
    for (const n of this.npcs) {
      if (n.dead || (n.x - x) ** 2 + (n.y - y) ** 2 > r * r) continue;
      if (o.some && Math.random() > o.some) continue;
      if (o.emote !== false) { n.mingle = false; if (n.pose === "sit") n.poseTo = 0; }   // chuyện thật sự: thôi đi loanh quanh, đứng bật dậy
      const d = Math.random() * 0.25, near = (n.x - x) ** 2 + (n.y - y) ** 2 < 90 * 90, r2 = Math.random();
      if (near || r2 < 0.7) lifeHop(n.life, (o.hop ?? 3) * (near ? 1 : 0.6), d);
      if (o.emote !== false) {
        const kind = o.emote ?? "!";
        if (near || kind !== "!") lifeEmote(n.life, kind, 1, d);
        else if (r2 < 0.45) lifeEmote(n.life, "!", 0.9, d);
        else if (r2 < 0.65) lifeEmote(n.life, "sweat", 1.3, d + 0.2);
      }
      if (o.look !== false) { n.life.look = { x, y }; n.life.lookT = 1.4 + Math.random(); }
    }
    if (o.me) { lifeHop(this.plife, 2); if (o.emote !== false) lifeEmote(this.plife, o.emote ?? "!", 0.9); }
  }
  tickLife(dt) {
    const p = this.player;
    this.lifeT += dt;
    const typing = !!this.ui.typing;
    // đang hội thoại: ai đang đi thì vẫn đi tiếp (không đứng khựng giữa chừng)
    if (this.paused && p) for (const n of this.npcs) if (n.goal && !n.goal.done && !n.goal.mingle) n.update(dt, p, this.world, this);
    for (const n of this.npcs) n.live(dt, typing && this.talker === n);
    // bạn đi cùng: có zombie lăm le lại gần thì quay sang canh, toát mồ hôi
    if (!this.paused && (this.watchT = (this.watchT ?? 0) - dt) <= 0) {
      this.watchT = 0.4;
      for (const n of this.npcs) {
        if (n.dead || !n.follow || n.moving) continue;
        let best = null, bd = 150 * 150;
        for (const e of this.game.enemies) { if (e.dead || !e.story) continue; const d = (e.x - n.x) ** 2 + (e.y - n.y) ** 2; if (d < bd) { bd = d; best = e; } }
        if (best) {
          n.life.look = best; n.life.lookT = 0.6;
          if (!n.life.emote && Math.random() < 0.08) lifeEmote(n.life, "sweat", 1.4);
          if (!best.passive && !n.warned) { n.warned = true; this.bark(n, "danger"); }
        } else n.warned = false;
      }
    }
    // 9.0: câu nói khi vào phòng · khi mình máu thấp · khi mình nạp đạn giữa trận
    if (!this.paused && !this.lockInput && this.busy === 0) {
      const fs = this.npcs.filter((n) => n.follow && !n.dead && !n.leaving);
      const pick = () => fs[(Math.random() * fs.length) | 0];
      if (this.enterBark && (this.enterBark.t -= dt) <= 0) { if (fs.length) this.bark(pick(), this.enterBark.kind); this.enterBark = null; }
      if (p && fs.length && p.hp <= Math.max(1, p.maxHp * 0.34) && this.lifeT - (this.lowBarkT ?? -99) > 25) { this.lowBarkT = this.lifeT; this.bark(pick(), "lowhp"); }
      const rl = (p?.weapon?.reloadT ?? 0) > 0;
      if (rl && !this.wasReload && fs.length && this.game.enemies.some((e) => !e.dead && e.story && !e.passive && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 160 * 160) && Math.random() < 0.6) this.bark(pick(), "cover");
      this.wasReload = rl;
    }
    // 9.0: cả phòng xôn xao — từng cặp nói chuyện qua lại, có người cười
    if (this.chat && !this.paused && (this.chat.t -= dt) <= 0) {
      const C = this.chat, cam = this.game.camera;
      C.t = 1.1 + Math.random() * 1.4;
      for (let tries = 0; tries < 6; tries++) {
        const i = (Math.random() * C.pairs.length) | 0;
        if (i === C.last && C.pairs.length > 1) continue;
        const [a, la, b, lb] = C.pairs[i], A = this.findNpc(a), B = b ? this.findNpc(b) : null;
        if (!A || A.leaving || this.barks.some((x) => x.n === A || (B && x.n === B)) || !cam.inView(A.x, A.y, 10)) continue;
        C.last = i;
        if (B) { A.life.look = B; A.life.lookT = 3; B.life.look = A; B.life.lookT = 3.5; }
        this.barks.push({ n: A, text: this.fmt(la), t: 0, dur: 2.5 });
        if (/ha ha|hê|hì|hehe/i.test(la)) lifeHop(A.life, 1.5);
        if (B && lb) this.timers.push({ t: 1.5 + Math.random() * 0.4, res: () => {
          if (B.leaving || B.dead || !this.chat) return;
          this.barks = this.barks.filter((x) => x.n !== B);
          this.barks.push({ n: B, text: this.fmt(lb), t: 0, dur: 2.5 });
          if (/ha ha|hê|hì|hehe|haha/i.test(lb)) { lifeHop(B.life, 1.5); lifeHop(A.life, 1.2, 0.25); }
        } });
        break;
      }
    }
    // câu nói bâng quơ khi yên ổn
    if (!this.paused && !this.lockInput && (this.barkT -= dt) <= 0) {
      this.barkT = 22 + Math.random() * 20;
      const fs = this.npcs.filter((n) => n.follow && !n.dead && !n.leaving);
      const calm = !this.game.enemies.some((e) => !e.dead && e.story && !e.passive);
      if (fs.length && calm) this.bark(fs[(Math.random() * fs.length) | 0], "idle");
    }
    for (const b of this.barks) b.t += dt;
    if (this.barks.length) this.barks = this.barks.filter((b) => b.t < b.dur && !b.n.dead && !b.n.gone);
    if (this.npcs.some((n) => n.gone)) this.npcs = this.npcs.filter((n) => !n.gone);
    if (!p) return;
    this.tickAmbient(dt, p);
    lifeStep(this.plife, dt);
    // hướng đi của người chơi (đội hình bạn đi cùng bám theo hướng đi, không theo hướng chuột)
    if (this.lastPX !== undefined) {
      const mx = p.x - this.lastPX, my = p.y - this.lastPY, mv2 = mx * mx + my * my;
      if (mv2 > 0.25) { const h = Math.atan2(my, mx); this.heading = this.heading === undefined ? h : this.heading + Math.atan2(Math.sin(h - this.heading), Math.cos(h - this.heading)) * Math.min(1, dt * 6); }
      // 9.0: tiếng bước chân theo mặt sàn (ướt nếu ngoài trời mưa)
      if (mv2 < 400 && !this.paused) {
        this.stepDist = (this.stepDist ?? 0) + Math.sqrt(mv2);
        if (this.stepDist > 14) { this.stepDist = 0; const d = this.def; this.audio.step(this.game.sound, d?.floor ?? "tile", !!(d?.outdoor && d.weather === "rain" && d.rain !== false), this.memory ? 0.6 : 1); }
      }
    }
    this.lastPX = p.x; this.lastPY = p.y;
    if (p.pose && p.poseK !== p.poseTo) { p.poseK = p.poseTo > p.poseK ? Math.min(p.poseTo, p.poseK + dt / 0.4) : Math.max(p.poseTo, p.poseK - dt / 0.55); if (p.poseK === 0) { p.pose = null; lifeHop(this.plife, 1.5); } }
    p.lift = Math.round(this.plife.hop) + (typing && this.talker === "me" && Math.floor(this.lifeT * 9) % 2 ? -1 : 0);
    if (!this.paused) return;
    // thế giới đang dừng vì hội thoại: vẫn thở, vẫn quay sang nhìn người đang nói
    if (p.anim) { if (p.anim.anims.idle) p.anim.set("idle"); p.anim.update(dt); }
    for (const e of this.game.enemies) if (!e.dead && e.anim && e.spawnTime <= 0) e.anim.update(dt * 0.6);
    const sp = this.talker;
    // máy quay nhích về phía người đang nói (giữa hai người)
    if (this.paused && this.camFocus) this.game.camera.follow(this.camFocus.x, this.camFocus.y, dt * this.camFocus.k);   // máy quay đang lia (lệnh cam)
    else if (sp && sp !== "me" && !sp.dead) {
      const d2 = (sp.x - p.x) ** 2 + (sp.y - p.y) ** 2;
      if (d2 > 50 * 50 && d2 < 420 * 420) this.game.camera.follow((p.x + sp.x) / 2, (p.cy + sp.y - 14) / 2, dt * 0.45);
    }
    if (sp && sp !== "me" && this.faceAng === null) {
      const want = Math.atan2(sp.y - 14 - p.cy, sp.x - p.x);
      let d = want - p.aim; d = Math.atan2(Math.sin(d), Math.cos(d));
      p.aim += d * Math.min(1, dt * 6);
    }
  }
  // ---------------------------------------------------------------- KHÔNG GIAN SỐNG: bụi trong đèn pin, chuột, thiêu thân
  tickAmbient(dt, p) {
    const def = this.def;
    if (!def || this.memory) return;
    // bụi lơ lửng quanh người (chỉ thấy khi lọt vào luồng đèn)
    if (!def.outdoor && !def.noTorch) {
      while (this.motes.length < 26) this.motes.push({ x: p.x + (Math.random() - 0.5) * 300, y: p.cy + (Math.random() - 0.5) * 200, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 3, ph: Math.random() * 6 });
      for (const m of this.motes) {
        m.ph += dt; m.x += (m.vx + Math.sin(m.ph * 0.7) * 2) * dt; m.y += (m.vy + Math.cos(m.ph * 0.5) * 1.5) * dt;
        if (Math.abs(m.x - p.x) > 170 || Math.abs(m.y - p.cy) > 110) { m.x = p.x + (Math.random() - 0.5) * 300; m.y = p.cy + (Math.random() - 0.5) * 200; }
      }
    }
    // chuột chạy dọc chân tường (kho, tầng hầm, nhà vệ sinh)
    const ratty = ["storage", "wcTile", "brick"].includes(def.wall) || (def.floor === "concrete" && !def.outdoor);
    if (ratty && !this.paused && (this.critT -= dt) <= 0) {
      this.critT = 9 + Math.random() * 14;
      const w = this.world, y0 = (2 + ((Math.random() * (w.rows - 4)) | 0)) * T + T - 4;
      const dir = Math.random() < 0.5 ? 1 : -1, x0 = dir > 0 ? T : (w.cols - 1) * T;
      if (w.walkable(x0 + dir * T, y0, 2)) this.critters.push({ x: x0, y: y0, dir, sp: 70 + Math.random() * 40, t: 0, stop: 0.4 + Math.random() * 1.2 });
    }
    for (const r of this.critters) {
      r.t += dt;
      if (r.t > r.stop && r.t < r.stop + 0.35) continue;   // khựng lại đánh hơi một chút
      const nx = r.x + r.dir * r.sp * dt;
      if (!this.world.walkable(nx, r.y, 2) || (nx - p.x) ** 2 + (r.y - p.y) ** 2 < 14 * 14) { r.dir = -r.dir; r.sp *= 1.3; }
      else r.x = nx;
      if (r.x < -20 || r.x > WORLD_W(this) + 20 || r.t > 12) r.dead = true;
    }
    if (this.critters.length) this.critters = this.critters.filter((r) => !r.dead);
  }
  drawAmbient(c) {
    const p = this.player, F = STORY_CFG.flashlight;
    if (!p || this.memory) return;
    // bụi: sáng trong nón đèn pin
    if (this.motes?.length && !this.def.noTorch) {
      for (const m of this.motes) {
        const dx = m.x - p.x, dy = m.y - p.cy, d = Math.hypot(dx, dy);
        if (d < 12 || d > F.range) continue;
        let da = Math.atan2(dy, dx) - p.aim; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) > F.spread) continue;
        const a = (1 - d / F.range) * (1 - Math.abs(da) / F.spread) * (0.5 + 0.5 * Math.sin(m.ph * 2));
        c.fillStyle = `rgba(255,244,214,${(a * 0.7).toFixed(2)})`; c.fillRect(Math.round(m.x), Math.round(m.y), 1, 1);
      }
    }
    // mưa: gợn tròn trên vũng nước ngoài trời · giọt nước chảy trên kính cửa sổ
    const raining = this.def.weather === "rain" || (this.def.outdoor && this.def.rain !== false);
    if (raining) for (const q of this.world.puddles ?? []) {
      for (let i = 0; i < 2; i++) {
        const k = ((this.lifeT * 0.9 + q.ph + i * 0.5) % 1);
        c.strokeStyle = `rgba(190,210,235,${(0.35 * (1 - k)).toFixed(2)})`; c.lineWidth = 1;
        c.beginPath(); c.ellipse(q.x + (i ? 3 : -2), q.y, 1 + k * 4, 0.5 + k * 1.6, 0, 0, Math.PI * 2); c.stroke();
      }
    }
    if (this.def.rain !== false && !this.def.outdoor) for (const w of this.world.windows) {
      const x0 = w.col * T, y0 = w.row * T;
      for (let i = 0; i < 3; i++) {
        const sp = 0.35 + ((w.col * 7 + i * 13) % 5) * 0.08, k = (this.lifeT * sp + i * 0.37 + w.col * 0.21) % 1;
        c.fillStyle = "rgba(170,200,235,0.35)";
        c.fillRect(x0 + 3 + ((i * 5 + w.col * 3) % 10), y0 + 2 + Math.round(k * 10), 1, 2);
      }
    }
    // 9.1: cửa bị phá tung: lỗ tối, khung cửa lởm chởm, cánh cửa đổ rạp xuống sàn
    for (const d of this.S.broken?.[this.mapId] ?? []) {
      const x = d.col * T, y = d.row * T - 10, ft = Math.min(1, (this.lifeT - (d.t0 ?? -9)) / 0.28);
      c.fillStyle = "#050306"; c.fillRect(x + 2, y, 12, 26);
      c.fillStyle = "#3a2614"; for (const [a, b, w, h] of [[2, 2, 2, 3], [2, 9, 1, 4], [12, 4, 2, 2], [13, 13, 1, 5], [2, 18, 2, 2], [11, 21, 3, 2]]) c.fillRect(x + a, y + b, w, h);   // dằm gỗ còn bám khung
      c.fillStyle = "#c8b8a0"; c.fillRect(x + 6, y + 1, 1, 1);
      // cánh cửa: đổ từ thẳng đứng xuống nằm sàn
      const H = Math.round(26 * (1 - ft) + 7 * ft), y0 = y + 26 - Math.round(26 * (1 - ft)) + Math.round(ft * 3);
      c.fillStyle = "#5a3c20"; c.fillRect(x + 1, y0, 14, H);
      c.fillStyle = "#7a5430"; c.fillRect(x + 2, y0 + 1, 12, Math.max(1, H - 3));
      c.fillStyle = "#3a2410"; c.fillRect(x + 5, y0 + 1, 1, Math.max(1, H - 2)); c.fillRect(x + 10, y0 + 2, 1, Math.max(1, H - 4));
      c.fillStyle = "#c0a050"; c.fillRect(x + 12, y0 + Math.round(H / 2), 1, 1);   // tay nắm
      c.fillStyle = "#1a0e06"; c.fillRect(x + 8, y0, 2, 2); c.fillRect(x + 3, y0 + H - 2, 3, 1);   // vết nứt, mẻ góc
    }
    // cửa vừa có người đi qua: lộ khoảng tối phía sau rồi khép lại
    if (this.doorsOpen?.length) {
      for (const d of this.doorsOpen) d.t = this.lifeT - d.t0;
      this.doorsOpen = this.doorsOpen.filter((d) => d.t < 1.2);
      for (const d of this.doorsOpen) {
        const w = this.world, side = w.doorSide?.(d) ?? "up";
        if (side !== "up" || this.S.broken?.[this.mapId]?.some((b) => b.col === d.col && b.row === d.row)) continue;
        const k = d.t < 0.15 ? d.t / 0.15 : d.t > 0.9 ? (1.2 - d.t) / 0.3 : 1, x = d.col * T, y = d.row * T - 10;
        c.fillStyle = `rgba(6,4,8,${(0.92 * k).toFixed(2)})`; c.fillRect(x + 2, y, Math.round(12 * k), 26);
        c.fillStyle = `rgba(30,22,16,${(0.9 * k).toFixed(2)})`; c.fillRect(x + 2 + Math.round(12 * k) - 2, y, 2, 26);
      }
    }
    // thiêu thân quanh bóng đèn đang sáng
    const t = this.lifeT;
    for (const L of this.world.lamps) {
      if (!L.on || L.mode === "off" || L.far) continue;   // 9.3: đèn tít bên dưới không có thiêu thân
      for (let i = 0; i < 2; i++) {
        const k = t * (2.2 + i * 0.7) + (L.seed ?? 0) * 3 + i * 2;
        c.fillStyle = "rgba(255,248,220,0.8)";
        c.fillRect(Math.round(L.x + Math.cos(k) * 7 + Math.sin(k * 2.3) * 3), Math.round(L.y - 4 + Math.sin(k * 1.3) * 5), 1, 1);
      }
    }
  }
  drawLife(c) {
    // tư thế nằm: đầu nằm ngang sát sàn · ngồi: đầu thấp xuống
    const poseOff = (who, flip) => !who.pose || !who.poseK ? [0, 0] : who.pose === "lie" ? [(flip ? 1 : -1) * 20 * who.poseK, 24 * who.poseK] : [0, 10 * who.poseK];
    for (const n of this.npcs) if (!n.dead && n.life.emote && (n.follow || this.test(n.o.def))) { const [ox, oy] = poseOff(n, n.flip); drawEmote(c, n.x + Math.round(n.life.shift) + ox, n.headY() + n.life.hop + oy, n.life.emote); }
    // dấu ▼ nhỏ trên đầu người đang nói (cảnh đông người dễ biết ai nói)
    const sp = this.talker;
    if (sp && sp !== "me" && !sp.dead && !sp.life.emote && this.npcs.filter((n) => !n.dead).length > 1) {
      const [ox, oy] = poseOff(sp, sp.flip), x = Math.round(sp.x + sp.life.shift + ox), y = Math.round(sp.headY() + sp.life.hop + oy - 3 + Math.sin(this.lifeT * 6) * 1.2);
      c.fillStyle = "#1a1420"; c.fillRect(x - 3, y - 4, 7, 1); c.fillRect(x - 3, y - 3, 1, 1); c.fillRect(x + 3, y - 3, 1, 1); c.fillRect(x - 2, y - 2, 1, 1); c.fillRect(x + 2, y - 2, 1, 1); c.fillRect(x - 1, y - 1, 1, 1); c.fillRect(x + 1, y - 1, 1, 1); c.fillRect(x, y, 1, 1);
      c.fillStyle = "#ffe9a8"; c.fillRect(x - 2, y - 3, 5, 1); c.fillRect(x - 1, y - 2, 3, 1); c.fillRect(x, y - 1, 1, 1);
    }
    const p = this.player, L = this.plife;
    if (p && L.emote) { const S = p.sprite?.sheet, [ox, oy] = poseOff(p, p.facingLeft); drawEmote(c, p.x + ox, p.y - (S ? S.anchorY + S.offsetY - 8 : 34) + L.hop + oy, L.emote); }
    // 9.0: GỢI Ý — chỗ chưa xem / người chưa nói chuyện ở gần: dấu nhỏ nhấp nháy (đỡ phải dò từng góc phòng)
    const calm = !this.game.enemies.some((e) => !e.dead && e.story && !e.passive) && !this.raids.length && this.surviveT <= 0 && this.cine < 0.05;
    if (p && calm && !this.paused && !this.lockInput && !this.memory) {
      const seen = this.S.seen ?? {}, t = this.lifeT, hint = this.hintBuf ??= [];
      hint.length = 0;
      for (const o of this.objs) {
        const tp = o.def.type;
        if ((tp !== "look" && tp !== "npc" && tp !== "save") || seen[o.id] || o.def.hidden) continue;
        if (tp === "npc" && (!o.npc || o.npc.dead || o.npc.follow || (!o.def.event && !o.def.text) || !this.test(o.def))) continue;
        if (tp !== "npc" && !this.test(o.def)) continue;
        const x = tp === "npc" ? o.npc.x + Math.round(o.npc.life.shift) : o.mk.wall ? o.cx : o.spot.x;
        const y = tp === "npc" ? o.npc.headY() + o.npc.life.hop - (o.npc.life.emote ? 14 : 4) : o.mk.wall ? o.mk.row * T - 4 : o.spot.y - 14;
        const d2 = (x - p.x) ** 2 + (y - p.y) ** 2;
        if (d2 > 110 * 110) continue;
        hint.push({ o, tp, x, y, d2 });
      }
      hint.sort((A, B) => A.d2 - B.d2);
      for (const { o, tp, x, y, d2 } of hint.slice(0, 3)) {   // chỉ 3 chỗ gần nhất, không rối mắt
        const a = Math.min(1, (110 * 110 - d2) / (40 * 40)) * (0.55 + 0.45 * Math.sin(t * 4 + o.t)), bob = Math.round(Math.sin(t * 3 + o.t));
        const X = Math.round(x), Y = Math.round(y) + bob;
        c.globalAlpha = a;
        if (tp === "npc") {   // bong bóng "..." nhỏ: người này có chuyện để nói
          c.fillStyle = "#1a1420"; c.fillRect(X - 4, Y - 6, 9, 6); c.fillStyle = "#f4ecdc"; c.fillRect(X - 3, Y - 5, 7, 4); c.fillRect(X - 1, Y - 1, 2, 1);
          c.fillStyle = "#3a3440"; c.fillRect(X - 2, Y - 3, 1, 1); c.fillRect(X, Y - 3, 1, 1); c.fillRect(X + 2, Y - 3, 1, 1);
        } else {               // hình thoi vàng nhạt: có thứ để xem
          c.fillStyle = tp === "save" ? "#ffd27a" : "#e8dcc0";
          c.fillRect(X, Y - 3, 1, 1); c.fillRect(X - 1, Y - 2, 3, 1); c.fillRect(X - 2, Y - 1, 5, 1); c.fillRect(X - 1, Y, 3, 1); c.fillRect(X, Y + 1, 1, 1);
        }
        c.globalAlpha = 1;
      }
    }
  }

  // ---------------------------------------------------------------- ĐỔI NGƯỜI ĐIỀU KHIỂN (chương 2)
  /** Điều khiển 1 nhân vật khác ("me" = quay về người chơi). keep = giữ máu hiện tại */
  become(id, keep = false) {
    const p = this.player, g = this.game;
    const ch = id === "me" ? this.heroChar() : CHARACTERS.find((c) => c.id === id);
    if (!ch || !p) return;
    p.char = ch; p.skill = ch.skill;
    p.sprite = g.actorSprites.get(ch.id) ?? p.sprite;
    p.anim = p.sprite?.controller() ?? p.anim;
    p.skin = 0;
    p.baseSpeed = ch.stats.speed;
    p.maxHp = ch.stats.hp;
    if (!keep) p.hp = p.maxHp; else p.hp = Math.min(p.hp, p.maxHp);
    this.S.hero = id;
  }

  // ---------------------------------------------------------------- TƯƠNG TÁC (E)
  findInteract(p) {
    if (p?.inCar) return null;
    if (this.busy || this.paused) return null;
    let best = null, bd = STORY_CFG.interactR ** 2, fBest = null, fd = STORY_CFG.interactR ** 2;
    for (const o of this.objs) {
      const t = o.def.type;
      if (t === "zombie" || t === "trigger" || t === "spawn" || t === "exit") continue;
      if (t === "npc" && (o.npc?.dead || o.npc?.leaving || (o.npc?.follow && !o.def.event))) continue;
      // 9.0: người ĐI CÙNG luôn đứng sát mình -> chỉ được chọn khi quanh đó không có cửa / đồ vật nào (không che nút nhặt đồ, mở cửa)
      if (t === "npc" && o.npc?.follow) {
        const d = (o.npc.x - p.x) ** 2 + (o.npc.y - p.y) ** 2 * 1.3;
        if (d < fd * 0.6) { fd = d; fBest = o; }
        continue;
      }
      if (t !== "door" && !this.test(o.def)) continue;
      if (o.def.hidden && !this.test(o.def.hidden)) continue;
      const sx = o.npc ? o.npc.x : o.spot.x, sy = o.npc ? o.npc.y : o.spot.y;
      const d = (sx - p.x) ** 2 + (sy - p.y) ** 2 * 1.3;
      if (d < bd) { bd = d; best = o; }
    }
    best ??= fBest;
    if (!best) return null;
    const o = best, t = o.def.type;
    const label = this.fmt(o.def.label) || ({ door: "Mở cửa", item: "Nhặt", ammo: "Nhặt đạn", weapon: "Nhặt", note: "Đọc", save: "Ghi nhật ký", look: "Xem", npc: "Nói chuyện" }[t] ?? "Xem");
    const lx = o.npc ? o.npc.x : o.mk.wall ? o.cx : o.spot.x;
    const ly = o.npc ? o.npc.y - 46 : o.mk.wall ? o.mk.row * T - 14 : o.spot.y - 22;
    return { kind: "story", ref: o, label, x: lx, y: ly };
  }
  interact(t) { if (t.kind === "story" && !this.busy) this.call([(s) => s.use(t.ref)]); }

  async use(o) {
    const d = o.def, A = this.audio, snd = this.game.sound;
    (this.S.seen ??= {})[o.id] = true;   // 9.0: đã xem / đã nói chuyện -> thôi hiện dấu gợi ý
    switch (d.type) {
      case "door": {
        const openFlag = `open:${o.id}`;
        if (d.to && !this.ch.maps[d.to[0]]) { A.locked(snd); await this.say("", d.stuckText ?? "Cửa kẹt cứng, không mở được."); return; }
        if (d.locked && !this.flag(openFlag) && !(d.unlockFlag && this.test(d.unlockFlag))) {
          if (d.key && this.has(d.key)) {
            A.door(snd);
            await this.say("", d.unlockText ?? `Dùng **${this.items[d.key]?.name ?? d.key}** mở khóa.`);
            if (d.consume !== false) this.take(d.key);
            this.S.flags[openFlag] = true;
          } else {
            A.locked(snd);
            await this.say(d.lockWho ?? "", d.lockText ?? "Cửa khóa chặt.");
            if (d.lockEvent) await this.call(d.lockEvent, { free: true });
            return;
          }
        }
        const go = !!d.to && (!d.toIf || this.test(d.toIf));   // toIf: chỉ qua phòng khi điều kiện đúng (xét TRƯỚC sự kiện)
        if (d.event) { await this.exec(this.ch.events[d.event] ?? []); if (!go) return; }
        if (go) { A.door(snd); await this.goto(d.to[0], d.to[1]); }
        return;
      }
      case "item": {
        A.item(snd);
        this.give(d.item, d.n ?? 1);
        this.S.taken[o.id] = true;
        this.objs = this.objs.filter((q) => q !== o);
        const it = this.items[d.item];
        await this.say("", d.text ?? `Nhặt được: **${it?.name ?? d.item}**${(d.n ?? 1) > 1 ? ` x${d.n}` : ""}.`);
        if (d.event) await this.exec(this.ch.events[d.event] ?? []);
        return;
      }
      case "ammo": {
        A.item(snd);
        const tp = d.ammo === "auto" ? ammoTypeOf(this.player.weapons.find((w) => ammoTypeOf(w))) ?? "pistol" : d.ammo;
        addAmmo(tp, d.n ?? 6);
        this.S.taken[o.id] = true;
        this.objs = this.objs.filter((q) => q !== o);
        await this.say("", d.text ?? `Nhặt được **${d.n ?? 6} viên ${AMMO_TYPES[tp]?.name ?? "đạn"}**.`);
        return;
      }
      case "weapon": {
        A.item(snd);
        this.giveWeapon(d.weapon, d.name, d.ammo);
        this.S.taken[o.id] = true;
        this.objs = this.objs.filter((q) => q !== o);
        await this.say("", d.text ?? `Nhặt được **${d.name ?? WEAPONS[d.weapon]?.name}**.`);
        if (d.event) await this.exec(this.ch.events[d.event] ?? []);
        return;
      }
      case "note": {
        A.page(snd);
        const title = this.fmt(d.title), text = this.fmt(d.text);
        if (!this.S.notes.some((n) => n.title === title)) this.S.notes.push({ title, text });
        if (d.takeAway !== false) { this.S.taken[o.id] = true; this.objs = this.objs.filter((q) => q !== o); }
        this.paused = true;
        await this.ui.showNote(title, text, d.style ?? "paper");
        this.paused = false;
        if (d.event) await this.exec(this.ch.events[d.event] ?? []);
        return;
      }
      case "save": return this.savePrompt(d);
      case "look": {
        if (d.event) return this.exec(this.ch.events[d.event] ?? []);
        const lines = Array.isArray(d.text) ? d.text : [d.text];
        for (const ln of lines) await this.say(d.who ?? "", ln);
        return;
      }
      case "npc": {
        if (o.npc) { o.npc.faceLeft = this.player.x < o.npc.x; this.player.aim = Math.atan2(o.npc.y - this.player.y, o.npc.x - this.player.x); }
        if (d.event) return this.exec(this.ch.events[d.event] ?? []);
        if (d.text) for (const ln of [].concat(d.text)) await this.say(d.char, ln);
        return;
      }
    }
  }
  giveWeapon(id, name, ammo) {
    const p = this.player, w = this.makeW({ id, name, ammo });
    if (!w) return;
    const same = p.weapons.findIndex((x) => x && (x.def?.id ?? x.id) === id);
    if (same >= 0) { p.weapons[same] = w; p.slot = same; return; }
    if (!p.weapons[1]) p.weapons[1] = p.weapons[0];
    p.weapons[0] = w;
    p.slot = 0;
  }
  async savePrompt(d = {}) {
    this.paused = true;
    const i = await this.ui.choose(this.fmt(d.text ?? "Một cuốn sổ cũ và cây bút. Ghi lại vài dòng?"), ["Ghi nhật ký (lưu)", "Thôi"]);
    if (i === 0) {
      this.save();
      this.audio.save(this.game.sound);
      await this.ui.say({ name: "", text: "Đã ghi lại." });
    }
    this.paused = false;
  }
  /** Lưu toàn bộ tiến trình chương (localStorage) */
  save() {
    const p = this.player, S = this.S;
    S.saves++;
    const snap = {
      ...S, map: this.mapId, pos: { x: Math.round(p.x), y: Math.round(p.y) }, at: null,
      hp: p.hp, time: this.game.time,
      weapons: p.weapons.filter(Boolean).map((w) => ({ id: w.def?.id ?? w.id, name: w.name, ammo: w.ammo })),
      ammo: { ...(AMMO.pool ?? {}) },
    };
    writeSave({ chapter: this.ch.id, S: snap, G: this.G });
  }
  hasSave() { return loadSave()?.chapter === this.ch.id; }

  // ---------------------------------------------------------------- TÚI ĐỒ / HỒI MÁU
  async openInventory() {
    const p = this.player;
    this.paused = true;
    const data = () => ({
      chapter: this.ch.short ?? this.ch.title, place: this.def.name ?? "", objective: this.fmt(this.S.objective), hp: p.hp, maxHp: p.maxHp,
      ammo: p.weapon?.mag ? `${p.weapon.ammo} / ${AMMO.pool?.[ammoTypeOf(p.weapon)] ?? 0}` : "—",
      weapon: p.weapon?.label ?? p.weapon?.name ?? "",
      items: Object.entries(this.S.inv).map(([id, n]) => { const it = this.items[id] ?? { name: id }; return { id, n, name: it.name, desc: it.desc, draw: it.draw, use: !!it.heal }; }),
      notes: this.S.notes,
      clues: this.G.clues,
    });
    let reopen = true;
    while (reopen && !this.aborted) {
      reopen = false;
      await this.ui.openInv(data(), (id) => { if (this.useItem(id)) { this.ui.closeInv(); reopen = true; } }, async (n) => { this.ui.closeInv(); this.reading = n; reopen = true; });
      if (this.reading) { const n = this.reading; this.reading = null; this.audio.page(this.game.sound); await this.ui.showNote(n.title, n.text, n.style ?? "paper"); }
    }
    this.paused = false;
  }
  useItem(id) {
    const it = this.items[id], p = this.player;
    if (!it?.heal || !this.has(id)) return false;
    if (p.hp >= p.maxHp) { this.game.banner("Máu đang đầy", "#a8e0ff"); return false; }
    this.take(id);
    this.game.healPlayer(Math.min(it.heal, p.maxHp - p.hp));
    this.audio.item(this.game.sound);
    this.game.banner(`Dùng ${it.name}`, "#7cff9a");
    return true;
  }
  quickHeal() {
    const order = Object.keys(this.items).filter((k) => this.items[k].heal && this.has(k)).sort((a, b) => this.items[a].heal - this.items[b].heal);
    if (!order.length) { this.game.banner("Không còn gì để băng bó", "#ff7a5a"); return; }
    this.useItem(order[0]);
  }

  // ---------------------------------------------------------------- CẬP NHẬT
  /** Mỗi khung hình, kể cả khi đang hội thoại. Trả về true = thế giới đứng yên (đang mở hội thoại / ghi chú / túi đồ) */
  updateMeta(dt, input) {
    this.tickLife(dt);
    this.cine += ((this.cineTo ?? 0) - (this.cine ?? 0)) * Math.min(1, dt * 3.5);
    if (this.camFocus?.t > 0 && (this.camFocus.t -= dt) <= 0) this.camFocus = null;
    for (let i = this.timers.length - 1; i >= 0; i--) { const t = this.timers[i]; if ((t.t -= dt) <= 0) { this.timers.splice(i, 1); t.res(); } }
    if (this.fade !== this.fadeTo) { const s = this.fadeSpeed * dt; this.fade = this.fade < this.fadeTo ? Math.min(this.fadeTo, this.fade + s) : Math.max(this.fadeTo, this.fade - s); }
    this.flashA = Math.max(0, this.flashA - dt * 2.2);
    if (!this.ended) this.S.time = this.game.time;
    const eaten = this.ui.update(dt, input);
    this.audioMix(dt);
    if (this.ended) return true;
    if (!this.paused && !eaten && !this.lockInput && !this.memory) {
      if (input.pressed.has("tab") || input.pressed.has("i")) { this.call([(s) => s.openInventory()], { free: true }); return true; }
      if (input.pressed.has("f")) this.quickHeal();
    }
    return this.paused || eaten;
  }

  /** Khi thế giới đang chạy (sau khi quái đã cập nhật) */
  update(dt) {
    const g = this.game, p = this.player, cfg = STORY_CFG;
    this.dtNow = dt;
    if (this.boltWindows && !this.memory) {
      this.nextBolt -= dt;
      if (this.nextBolt <= 0) { this.nextBolt = rand(...cfg.boltEvery); this.bolt = 1; this.audio.thunder(g.sound, rand(0.3, 1.2)); this.react(p.x, p.y, { r: 400, hop: 1.5, emote: false, look: false, some: 0.35 }); }
    }
    this.bolt = Math.max(0, this.bolt - dt * 2.5);
    if (this.darkTo != null && this.def) { this.def.dark += (this.darkTo - this.def.dark) * Math.min(1, dt * 1.6); if (Math.abs(this.def.dark - this.darkTo) < 0.005) { this.def.dark = this.darkTo; this.darkTo = null; } }
    for (const L of this.world.lamps) {
      if (L.mode === "flicker") { L.ft = (L.ft ?? 0) - dt; if (L.ft <= 0) { L.on = !L.on; L.ft = L.on ? rand(0.4, 3.5) : rand(0.04, 0.25); } }
      else if (L.mode === "start") { L.st = (L.st ?? 0) + dt; const u = L.st; L.on = (u > 0.04 && u < 0.09) || (u > 0.17 && u < 0.21) || (u > 0.3 && u < 0.36) || u > 0.5; if (u > 0.55) L.mode = "on"; }   // 9.2: đèn tuýp mồi sáng
      else L.on = L.mode === "on";
    }
    // kẻ đuổi theo bám theo qua cửa
    if (this.chaserT > 0 && (this.chaserT -= dt) <= 0) {
      const C = this.S.chaser, s = this.chaserSpot;
      if (C && s) { const e = this.spawnZombie(C.kind, s.x, s.y, { aggro: true, rise: true, immortal: C.immortal !== false, chaser: true, hp: C.hp ?? 1, speed: C.speed ?? 1, tag: "chaser" }); e.spawnTime = 0.6; this.audio.growl(g.sound, 0.9); this.game.shake(0.2, 2); }
    }
    // zombie: lững thững quanh chỗ cũ, thấy / nghe người chơi thì lao tới
    let near = 1e9;
    for (const e of g.enemies) {
      if (e.dead || !e.story) continue;
      const Z = e.story, d2 = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
      if (Z.recall) {   // bị gọi về (lệnh recall): lê bước ra cửa rồi khuất sau cánh cửa
        if ((e.x - Z.recall.x) ** 2 + (e.y - Z.recall.y) ** 2 < 18 * 18 || (Z.recallT -= dt) <= 0) { e.dead = true; e.hp = 0; }
        continue;
      }
      if (e.passive) {
        if (Z.wander) { Z.t -= dt; if (Z.t <= 0) { Z.t = rand(2, 4.5); e.goalX = Z.hx + rand(-26, 26); e.goalY = Z.hy + rand(-14, 14); if (!this.world.walkable(e.goalX, e.goalY, 6)) { e.goalX = Z.hx; e.goalY = Z.hy; } } }
        if (!Z.hold && (e.hurtT > 0 || d2 < cfg.touch ** 2 || (d2 < cfg.sight ** 2 && this.world.lineOfSight(e.x, e.y - 12, p.x, p.cy)))) this.aggro(e);
      } else near = Math.min(near, d2);
      if (Z.bang > 0) Z.bang -= dt;
    }
    this.heart = near < 1e9 ? Math.max(0, 1 - Math.sqrt(near) / 220) : 0;
    if (p.hp <= p.maxHp * 0.3) this.heart = Math.max(this.heart, 0.5);
    this.tickRaids(dt);
    if (this.lineMove && this.line) {   // phòng tuyến tiến lên
      const M = this.lineMove, L = this.line, step = M.v * dt;
      if ((M.to - L.x) * Math.sign(M.v) <= 0) this.lineMove = null;
      else {
        L.x += step;
        for (const n of this.npcs) if (n.home && !n.dead) { const nx = n.home.x + step; if (this.world.walkable(nx, n.home.y, 5)) n.home.x = nx; }
      }
    }
    this.fightTick(dt);
    if (this.dread > 0) {   // tuyệt vọng: màn hình rung liên tục, tim đập dồn
      this.game.camera.shake(0.12, this.dread);
      if ((this.dreadBeat = (this.dreadBeat ?? 0) - dt) <= 0) { this.dreadBeat = 0.75 - Math.min(0.35, this.dread * 0.06); this.audio.heartbeat?.(g.sound, 0.5 + this.dread * 0.08); }
    }
    for (const n of this.npcs) n.update(dt, p, this.world, this);
    // 9.2: xe cộ · cổng · bức tường người · máu thịt · vệt đạn
    for (const c of this.cars) c.update(dt);
    for (const gt of this.gates) gt.update(dt);
    for (const sh of this.shutters) sh.update(dt);
    for (const pr of this.props) pr.update(dt);
    this.tickWalls(dt);
    this.tickRail(dt);
    if (this.camFocus?.track) { const q = this.camFocus.track; this.camFocus.x = q.x + (q.vx ?? 0) * 0.25; this.camFocus.y = q.y - (q.o ? 14 : 6); }
    if (this.noDie && p.hp < 1) p.hp = 1;
    this.gore.update(dt);
    for (const t of this.tracers) t.t += dt;
    if (this.tracers.length) this.tracers = this.tracers.filter((t) => t.t < t.life);
    for (const o of this.objs) o.t += dt;
    if (this.later.length) {
      const now = this.later.filter((o) => this.test(o.def) && !this.S.taken[o.id]);
      if (now.length) { this.later = this.later.filter((o) => !now.includes(o)); this.objs.push(...now); }
    }
    if (this.surviveT > 0) this.surviveT = Math.max(0, this.surviveT - dt);
    // vùng kích hoạt (đi vào là chạy sự kiện) + lối ra (đi vào là sang phòng khác)
    if (!this.busy) {
      for (const o of this.objs) {
        const d = o.def;
        if (d.type !== "trigger" && d.type !== "exit") continue;
        const w = (d.w ?? 1) * T, x0 = o.mk.col * T - (w - T) / 2;
        let h = (d.h ?? 1) * T;
        const y0 = o.mk.row * T - (h - T) / 2;
        // 9.3: phòng được nới rộng xuống dưới (def.grow = [hàng sàn cuối cũ, số hàng thêm]) -> vùng kích hoạt chắn ngang hành lang cũ kéo dài xuống phần sàn mới
        const gr = this.def?.grow;
        if (gr && d.type === "trigger" && (d.h ?? 1) >= 3 && y0 + h >= (gr[0] + 1) * T - 1) h += gr[1] * T;
        const inside = !(p.x < x0 || p.x > x0 + w || p.y < y0 || p.y > y0 + h + 3);
        if (!inside) { o.cool = false; continue; }
        if (o.cool) continue;   // đã báo rồi: phải bước ra khỏi vùng mới báo lại
        if (d.type === "trigger") {
          if (!this.test(d) || (d.once !== false && this.S.flags[`trig:${o.id}`])) continue;
          this.S.flags[`trig:${o.id}`] = true;
          this.call(d.event);
          break;
        }
        // lối ra
        const blocked = (d.to && !this.ch.maps[d.to[0]]) || (d.locked && !this.flag(`open:${o.id}`) && !(d.unlockFlag && this.test(d.unlockFlag)));
        if (blocked) {
          if (d.key && this.has(d.key) && this.ch.maps[d.to?.[0]]) { this.S.flags[`open:${o.id}`] = true; if (d.consume !== false) this.take(d.key); this.call([["sfx", "gate"], ["say", "", d.unlockText ?? "Đã mở khóa."], ["goto", ...d.to]]); break; }
          o.cool = true;
          const opts = [[x0 - 8, p.y], [x0 + w + 8, p.y], [p.x, y0 - 8], [p.x, y0 + h + 12]].filter(([x, y]) => this.world.walkable(x, y, 6));
          opts.sort((A, B) => (A[0] - p.x) ** 2 + (A[1] - p.y) ** 2 - ((B[0] - p.x) ** 2 + (B[1] - p.y) ** 2));
          if (opts[0]) { p.x = opts[0][0]; p.y = opts[0][1]; o.cool = false; }
          p.vx = p.vy = 0;
          this.call([["sfx", "locked"], ["say", d.lockWho ?? "", d.lockText ?? "Không qua được."]]);
          break;
        }
        this.call([["goto", ...d.to]]);
        break;
      }
    }
  }

  audioMix(dt) {
    const def = this.def, P = this.player;
    const buzz = this.world?.lamps?.some((L) => L.mode === "flicker" && L.on && P && (L.x - P.x) ** 2 + (L.y - P.y) ** 2 < 120 * 120) ? 1 : 0;
    const quiet = this.ended || this.memory;
    this.audio.update(this.game.sound, { rain: quiet ? (this.memory?.rain ?? 0) : def?.rain === false ? 0.15 : def?.indoorRain ?? 0.55, drone: quiet ? 0 : def?.drone ?? 0.9, buzz, heart: this.paused || this.memory ? 0 : this.heart }, dt);
  }

  // ---------------------------------------------------------------- ÁNH SÁNG
  lights(add, cam) {
    const p = this.player, F = STORY_CFG.flashlight, w = this.world, t = this.game.time;
    const base = this.def.dark ?? 0.9;
    w.biome.light.alpha = Math.max(0.08, base * (1 - this.bolt * 0.75));
    if (p && p.inCar) { /* 9.2: ngồi trong xe — đèn pha của xe thay đèn pin */ }
    else if (p && !this.def.noTorch) {
      add(p.x, p.cy, F.ring, null, 0.95, 0);
      const flick = Math.random() < 0.004 ? 0.25 : 1;
      add(p.x + Math.cos(p.aim) * 5, p.cy + Math.sin(p.aim) * 5, F.range, "#fff2c0", flick, 0.07, { ang: p.aim, spread: F.spread });
    } else if (p) add(p.x, p.cy, 60, null, 0.6, 0);
    // (lửa đầu nòng của các bạn: PremiumFx.lights — chỉ sáng quanh nòng)
    for (const L of w.lamps) if (L.on && cam.inView(L.x, L.y, L.r)) add(L.x, L.y, L.r * (0.97 + Math.sin(t * 9 + L.seed) * 0.03), L.color, L.a, 0.12);
    for (const o of this.objs) if (o.def.corpse && cam.inView(o.spot.x, o.spot.y, 40)) add(o.spot.x + 8, o.spot.y + 2, 40, "#fff2c0", 0.7, 0.1);   // đèn pin của người chết văng ra, vẫn còn sáng
    for (const c of this.cars) if (cam.inView(c.x, c.y, 260)) c.lightsInto(add);
    for (const t of this.tracers) if (t.t < 0.05) add(t.x0, t.y0, 50, "#ffb04a", 0.9, 0.3);
    for (const s of this.signs ?? []) if (cam.inView(s.x, s.y, 30) && !(s.broken && Math.sin(t * 17 + s.x) > 0.6)) add(s.x, s.y + 4, 30, "#45f0b0", 0.55, 0.22);   // bảng LỐI THOÁT
    for (const f of w.furniture) {
      if (f.kind === "vending" && cam.inView(f.x, f.y, 40)) add(f.x + 8, f.y - 4, 34, "#9ad8ff", 0.55, 0.18);
      else if ((f.kind === "pc" || f.kind === "monitor") && cam.inView(f.x, f.y, 40)) add(f.x + f.w / 2, f.y, 22, "#9ad8ff", 0.4, 0.2);
      else if (f.kind === "tank" && cam.inView(f.x, f.y, 50)) add(f.x + f.w / 2, f.y - 6, 30, "#8af0ff", 0.5, 0.2);
    }
    for (const wd of w.windows) { const x = wd.col * T + 8, y = wd.row * T + 20; if (cam.inView(x, y, 40)) add(x, y + 10, 26 + this.bolt * 60, this.def.day ? "#fff4d8" : "#8ab4ff", (this.def.day ? 0.6 : 0.28) + this.bolt * 0.7, 0.1); }
    for (const o of this.objs) {
      const tp = o.def.type;
      if (tp !== "door" && tp !== "exit" && tp !== "npc" && !this.test(o.def)) continue;
      if (tp === "save") add(o.cx, o.cy, 34 + Math.sin(t * 3) * 3, "#ffd27a", 0.75, 0.25);
      else if ((tp === "item" || tp === "ammo" || tp === "weapon" || tp === "note") && !o.def.hidden) add(o.cx, o.cy + 4, 12, "#ffe9a8", 0.35 + 0.25 * Math.sin(t * 4 + o.t), 0.12);
    }
  }

  // ---------------------------------------------------------------- VẼ
  drawGround(c) {
    const t = this.game.time;
    this.gore.drawGround(c, this.game.camera);
    for (const o of this.objs) {
      const tp = o.def.type;
      if (o.def.hidden) continue;
      if (o.def.corpse) { drawCorpse(c, o.def.corpse, Math.round(o.spot.x), Math.round(o.spot.y)); continue; }
      if (tp !== "door" && tp !== "exit" && tp !== "npc" && !this.test(o.def)) continue;
      const x = Math.round(o.cx), y = Math.round(o.cy + 4);
      if (tp === "item") drawItemSprite(c, this.items[o.def.item]?.draw ?? "key", x, y, t + o.t);
      else if (tp === "ammo") drawAmmoBox(c, o.def.ammo === "auto" ? "pistol" : o.def.ammo, x, y + 2, 1);
      else if (tp === "weapon") drawItemSprite(c, o.def.draw ?? "gun", x, y, t + o.t);
      else if (tp === "note") drawItemSprite(c, o.def.draw ?? "paper", x, y, t + o.t);
      else if (tp === "save") drawItemSprite(c, "journal", x, y, t + o.t);
      else if (tp === "look" && o.def.draw) drawItemSprite(c, o.def.draw, x, y, t + o.t);
      if (tp === "item" || tp === "ammo" || tp === "weapon" || tp === "note") {
        const k = (t * 1.2 + o.t) % 2.4;
        if (k < 0.5) { c.fillStyle = `rgba(255,255,230,${1 - k * 2})`; c.fillRect(x + 4, y - 7, 1, 3); c.fillRect(x + 3, y - 6, 3, 1); }
      }
    }
  }
  collectActors(list) {
    const cam = this.game.camera;
    for (const f of this.furn) if (cam.inView(f.x, f.y, 60)) list.push(f);
    for (const n of this.npcs) if (n.dead || n.follow || this.test(n.o.def)) list.push(n);
    for (const r of this.critters ?? []) list.push({ x: r.x, y: r.y, draw: (c) => drawRat(c, r) });
    for (const v of this.cars) if (cam.inView(v.x, v.y, 60)) list.push(v.actor());
    for (const gt of this.gates) list.push(gt.actor());
    for (const sh of this.shutters) list.push(sh.actor());
    for (const pr of this.props) list.push(pr.actor());
  }
  /** 9.2: lớp trên người (vẫn bị bóng tối che): mảnh thịt đang bay, ruồi */
  drawAir(c) { this.gore.drawAir(c, this.game.camera); }
  drawOverlay(c) {
    for (const v of this.cars) v.drawFx(c);
    if (this.tracers.length) {
      c.save(); c.globalCompositeOperation = "lighter";
      for (const t of this.tracers) { const k = 1 - t.t / t.life; c.strokeStyle = `rgba(255,214,140,${0.85 * k})`; c.lineWidth = 1; c.beginPath(); c.moveTo(Math.round(t.x0) + 0.5, Math.round(t.y0) + 0.5); c.lineTo(Math.round(t.x1) + 0.5, Math.round(t.y1) + 0.5); c.stroke(); }
      c.restore();
    }
    this.drawAmbient(c);
    drawAllyShots(c, this.npcs);
    this.drawLife(c);
    const t = this.game.time;
    for (const e of this.game.enemies) {
      if (e.dead || !e.story || e.spawnTime > 0.1) continue;
      const fx = Math.cos(e.facing ?? 0) >= 0 ? 1 : -1, x = Math.round(e.x + fx * 2), y = Math.round(e.y - 25 * (e.cfg.scale ?? 1));
      const a = e.passive ? 0.35 + 0.25 * Math.sin(t * 3 + e.serial) : 0.9;
      c.fillStyle = `rgba(255,40,30,${a})`; c.fillRect(x - 2, y, 1, 1); c.fillRect(x + 1, y, 1, 1);
      if (e.story.bang > 0) { c.fillStyle = "#ff3b3b"; c.font = "bold 9px monospace"; c.textAlign = "center"; c.fillText("!", x, y - 12 - (1 - e.story.bang) * 4); c.textAlign = "left"; }
    }
  }

  /** 9.0: vệt sáng xiên từ cửa sổ · bảng LỐI THOÁT · tia nước mưa ngoài trời (lớp phát sáng, tọa độ thế giới) */
  drawRays(c) {
    const g = this.game, def = this.def;
    if (!def || this.memory || !g.pfx) return;
    if (!def.outdoor) g.pfx.drawRays(c, this.world, g.camera, this.bolt, !!def.day);
    if (this.signs?.length) g.pfx.drawSigns(c, this.signs, this.lifeT);
    if (def.outdoor && def.weather === "rain" && def.rain !== false) g.pfx.rainSplashes(c, g.camera, this.paused ? 0 : this.dtNow ?? 0.016, 1);
  }

  /** HUD gọn kiểu game kinh dị */
  drawHUD(c, W, H) {
    const p = this.player, g = this.game;
    const esc = (t) => String(t).replace(/[&<>]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[m]));
    const ban = g.banners.filter((b, i, A) => A.findIndex((x) => x.text === b.text) === i).map((b) => `<div class="${b.big ? "big" : ""}" style="color:${b.color};opacity:${Math.min(1, b.life / 0.4).toFixed(2)}">${esc(b.text)}</div>`).join("");
    if (this.ended || this.memory) { this.ui.setBarks([]); this.ui.hudSet({ visible: !!this.memory, ban: this.memory ? ban : "" }); return; }
    c.save();
    c.textBaseline = "top";
    // tên + máu (khung đơn giản)
    const k = p.hp / p.maxHp;
    c.fillStyle = "rgba(6,4,10,0.72)"; c.fillRect(4, 4, 98, 26);
    c.fillStyle = "rgba(200,190,210,0.35)"; c.fillRect(4, 4, 98, 1); c.fillRect(4, 29, 98, 1); c.fillRect(4, 4, 1, 26); c.fillRect(101, 4, 1, 26);
    for (let i = 0; i < p.maxHp; i++) {
      const x = 8 + i * 9;
      if (x > 92) break;
      c.fillStyle = "#1a0e12"; c.fillRect(x, 18, 8, 6);
      c.fillStyle = i < p.hp ? (k <= 0.3 ? (Math.sin(g.time * 8) > 0 ? "#ff3a3a" : "#a01822") : "#c83040") : "#3a2a30";
      c.fillRect(x + 1, 19, 6, 4);
    }
    // vũ khí + đạn (góc dưới phải)
    const w = p.weapon;
    let gun = "";
    if (w) {
      const am = w.mag ? (w.reloadT > 0 ? "nạp đạn..." : `${w.ammo} / ${AMMO.pool?.[ammoTypeOf(w)] ?? 0}`) : "";
      gun = `<b>${esc(w.label ?? w.name)}</b>${am ? `<span class="${w.mag && w.ammo === 0 ? "empty" : ""}">${am}</span>` : ""}`;
    }
    // đồ băng bó
    const heals = Object.keys(this.S.inv).filter((id) => this.items[id]?.heal).reduce((n, id) => n + this.S.inv[id], 0);
    if (heals) { drawItemSprite(c, "bandage", 110, 18, 0); c.font = "8px monospace"; HUD.text(c, `x${heals}`, 117, 13, "#c8c0d8"); }
    // trùm
    const boss = g.enemies.find((e) => !e.dead && e.story && e.boss);
    if (boss) {
      const bw = 180, bx = Math.round(W / 2 - bw / 2), by = 10;
      c.fillStyle = "rgba(6,4,10,0.75)"; c.fillRect(bx - 3, by - 3, bw + 6, 17);
      c.font = "8px monospace"; c.textAlign = "center"; HUD.text(c, boss.cfg.name, W / 2, by - 1, "#e8d8e0"); c.textAlign = "left";   // (tên trùm ngắn, giữ trên khung)
      c.fillStyle = "#2a0e14"; c.fillRect(bx, by + 9, bw, 4);
      c.fillStyle = "#c82a3a"; c.fillRect(bx, by + 9, Math.round(bw * Math.max(0, boss.hp / boss.maxHp)), 4);
    }
    // 9.2: đang lái xe: thanh "XE" + số xác đã cán
    const car = p.inCar;
    if (car) {
      const bw = 120, bx = Math.round(W / 2 - bw / 2), by = H - 22, k2 = Math.max(0, car.hp / car.maxHp);
      c.fillStyle = "rgba(6,4,10,0.75)"; c.fillRect(bx - 3, by - 11, bw + 6, 20);
      c.font = "8px monospace"; c.textAlign = "left"; HUD.text(c, car.K.name.toUpperCase(), bx, by - 10, "#e8d8c8");
      c.textAlign = "right"; HUD.text(c, `XÁC: ${car.kills}`, bx + bw, by - 10, "#ff7060"); c.textAlign = "left";
      c.fillStyle = "#2a0e14"; c.fillRect(bx, by, bw, 5);
      c.fillStyle = k2 > 0.5 ? "#c8c0a0" : k2 > 0.25 ? "#e0902a" : Math.sin(g.time * 10) > 0 ? "#ff3a2a" : "#a01822"; c.fillRect(bx, by, Math.round(bw * k2), 5);
    }
    // đếm giờ cầm cự
    const timer = this.surviveT > 0 ? `${this.surviveLabel} ${fmtT(Math.ceil(this.surviveT))}` : "";
    c.restore();
    const cam = g.camera;
    this.ui.setBarks(this.paused ? [] : this.barks.map((b) => ({ text: b.text, fx: (b.n.x - cam.rx) / W, fy: (b.n.headY() - 6 - cam.ry) / H, a: Math.min(1, b.t / 0.15, (b.dur - b.t) / 0.3) })));
    this.ui.hudSet({ visible: true, name: p.char.name, room: this.def.name ?? "", obj: this.S.objective ? this.fmt(this.S.objective) : "", gun, timer, ban });
  }
  /** Hiệu ứng toàn màn hình (đè lên HUD) */
  drawScreen(c, W, H) {
    OPS.drawSpeed.call(this, c, W, H);   // 9.3: vệt gió khi lao xe
    if (this.vignette.width !== W || this.vignette.height !== H) { this.vignette = makeVignette(W, H, 0.78); this.grain = Array.from({ length: 4 }, () => makeGrain(W, H)); }   // 9.2: khung rộng
    if (this.memory) {   // ký ức: ấm, mờ, hạt phim dày
      c.fillStyle = "rgba(255,196,128,0.14)"; c.fillRect(0, 0, W, H);
      c.globalAlpha = 0.6; c.drawImage(this.vignette, 0, 0); c.globalAlpha = 0.1; c.drawImage(this.grain[(this.game.time * 12 | 0) & 3], 0, 0); c.globalAlpha = 1;
    } else {
      c.drawImage(this.vignette, 0, 0);
      c.globalAlpha = 0.07; c.drawImage(this.grain[(this.game.time * 24 | 0) & 3], 0, 0); c.globalAlpha = 1;
    }
    if (this.bolt > 0.6) { c.fillStyle = `rgba(210,225,255,${(this.bolt - 0.6) * 0.5})`; c.fillRect(0, 0, W, H); }
    if (this.dread > 0) {   // viền đỏ đập theo nhịp tim
      const k = 0.5 + 0.5 * Math.sin(this.game.time * 7.5);
      c.globalAlpha = Math.min(0.55, 0.12 + this.dread * 0.05) * (0.55 + 0.45 * k);
      c.drawImage(this.redVig ??= (() => { const v = document.createElement("canvas"); v.width = W; v.height = H; const x = v.getContext("2d"), gr = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.62); gr.addColorStop(0, "rgba(120,0,0,0)"); gr.addColorStop(1, "rgba(150,0,0,1)"); x.fillStyle = gr; x.fillRect(0, 0, W, H); return v; })(), 0, 0, W, H);
      c.globalAlpha = 1;
    }
    this.gore.drawScreen(c, W, H);   // 9.2: máu bắn lên màn hình
    if (this.cine > 0.01) {   // khung điện ảnh
      const h = Math.round(H * 0.11 * (1 - (1 - this.cine) ** 3));
      c.fillStyle = "#000"; c.fillRect(0, 0, W, h); c.fillRect(0, H - h, W, h);
    }
    if (this.flashA > 0) { c.fillStyle = this.flashCol; c.globalAlpha = Math.min(1, this.flashA); c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (this.fade > 0) { c.fillStyle = `rgba(0,0,0,${this.fade})`; c.fillRect(0, 0, W, H); }
  }

  // ---------------------------------------------------------------- CHẾT / KẾT THÚC
  onDeath() { this.aborted = true; this.lockInput = false; this.paused = false; this.ui.hideAll(); this.audio.sting(this.game.sound); }
  /** Hết chương: ghi tiến trình, sang chương sau */
  complete(info = {}) {
    if (this.ended) return;
    this.ended = true;
    const P = this.P, next = this.ch.next;
    P.G = clone(this.G);
    P.done[this.ch.id] = Date.now();
    if (next) { P.chapter = next; P.Gat[next] = clone(this.G); }
    saveProfile(P);
    clearSave();
    this.ui.hideAll();
    this.ui.showEnd({ kicker: info.kicker ?? this.ch.short, title: this.fmt(info.title ?? `HẾT ${this.ch.short?.toUpperCase() ?? "CHƯƠNG"}`), text: this.fmt(info.text ?? ""), time: fmtT(this.S.time), kills: this.S.kills, next: !!next },
      () => this.game.goMenu("story"), next ? () => this.game.startChapter(next) : null);
  }
  /** Kết thúc cả câu chuyện */
  finale(kind, info) {
    if (this.ended) return;
    this.ended = true;
    const P = this.P;
    P.G = clone(this.G);
    P.done[this.ch.id] = Date.now();
    P.endings[kind] = Date.now();
    P.clears = (P.clears ?? 0) + 1;
    P.chapter = this.ch.id;
    saveProfile(P);
    clearSave();
    this.ui.hideAll();
    this.audio.stop();
    this.ui.showEnding({ ...info, title: this.fmt(info.title), text: this.fmt(info.text), lines: (info.lines ?? []).map((s) => this.fmt(s)) }, () => this.game.goMenu("title"));
  }
  stop() {
    for (const c of this.cars) c.stop();
    if (this.goreBackup) { Object.assign(CORPSE_CFG, this.goreBackup.c); Object.assign(DECAL_CFG, this.goreBackup.d); Object.assign(BLOOD_FX, this.goreBackup.b); this.goreBackup = null; }
    if (this.player) this.player.inCar = null;
    this.aborted = true; this.audio.stop(); this.ui.hide(); AMMO.pool = null; if (this.game.sound.hook === this.soundHook) this.game.sound.hook = null; }
  /** Số người trong 33 bạn cùng lớp còn sống (theo những gì người chơi đã chứng kiến) */
  aliveCount() { return 33 - Object.keys(this.G.dead ?? {}).filter((id) => CLASS33.has(id)).length; }
  /** Gọi 1 lệnh kịch bản từ trong hàm: s.op("npcAt", 3, 4, "phong") */
  op(name, ...a) { const f = OPS[name]; if (!f) { console.warn("Lệnh kịch bản lạ:", name); return; } return f.apply(this, a); }
  /** 9.2: vị trí của 1 thứ: "điểm đánh dấu" | [cột, hàng] | "id người" | "car:key" | { x, y } -> { x, y, car?, npc? } */
  atXY(at, live = false) {
    if (at && typeof at === "object" && !Array.isArray(at)) return at;
    if (Array.isArray(at)) return { x: at[0] * T + T / 2, y: at[1] * T + T - 3 };
    if (typeof at === "string" && at.startsWith("car:")) { const v = this.findCar(at.slice(4)); if (v) return { x: v.x, y: v.y, car: v }; }
    const n = typeof at === "string" ? this.npcs.find((q) => !q.gone && (q.o.key === at || q.o.def.char === at)) : null;
    if (n) return { x: n.x, y: n.y, npc: n };
    if (at === "me") return { x: this.player.x, y: this.player.y };
    const m = this.world.markers[at];
    return m ? this.world.spotOf(m) : { x: this.player.x, y: this.player.y };
  }
  findCar(key) { return this.cars.find((c) => c.key === key) ?? null; }
  /** 9.2: zombie đổ ra liên tục phía trước (hoặc vây quanh) chiếc xe */
  tickRail(dt) {
    const R = this.rh;
    if (!R) return;
    const v = this.findCar(R.key);
    if (!v) return;
    R.t += dt;
    if ((R.next -= dt) > 0) return;
    const live = this.liveTagged(R.tag).length, max = R.max + R.ramp * R.t;
    R.next = rand(R.every[0], R.every[1]) / (1 + R.ramp * R.t * 0.02);
    if (live >= max) return;
    const n = Math.round(rand(R.burst[0], R.burst[1]));
    const cam = this.game.camera, W = this.world;
    for (let i = 0; i < n; i++) {
      let x, y;
      if (R.around) {   // vây quanh: ngoài rìa màn hình, cả hai phía
        const side = Math.random() < 0.5 ? -1 : 1;
        x = v.x + side * (cam.w / 2 + rand(10, 60)); y = rand(R.y0, R.y1);
      } else { x = v.x + (v.rail?.dir ?? 1) * (R.ahead + rand(0, 140)); y = rand(R.y0, R.y1); }
      if (!W.walkable(x, y, 5)) continue;
      const e = this.spawnZombie(Math.random() < R.runners ? "zRunner" : "zWalker", x, y, { aggro: true, rise: false, tag: R.tag, hp: 0.8 });
      e.spawnTime = 0.1;
    }
  }
  /** 9.2: "bức tường người" (lệnh wallHold): zombie dồn ứ lại trước mặt người đang chặn */
  tickWalls(dt) {
    // 9.3: đứng trên nóc xe: zombie chỉ bám quanh thành xe, không đứng lẫn vào trong / trên nóc
    const R = this.player?.onRoof;
    if (R) {   // vùng thân xe nhìn từ trên (cả phần nóc nhô lên phía trên): đẩy ra mép gần nhất
      const x0 = R.x - R.L / 2 - 6, x1 = R.x + R.L / 2 + 6, y0 = R.y - (R.Hh ?? 20) - 8, y1 = R.y + R.W / 2 + 6;
      for (const e of this.game.enemies) {
        if (e.dead || e.x <= x0 || e.x >= x1 || e.y <= y0 || e.y >= y1) continue;
        const dl = e.x - x0, dr = x1 - e.x, dt = e.y - y0, db = y1 - e.y, m = Math.min(dl, dr, dt, db);
        if (m === dl) e.x = x0; else if (m === dr) e.x = x1; else if (m === dt) e.y = y0; else e.y = y1;
      }
    }
    const S = this.stand;   // 9.3: đang vật lộn: zombie vây quanh nhưng không chồng lên người, vẫn thấy rõ Đô
    if (S && !S.dead && S.shield) {
      for (const e of this.game.enemies) {
        if (e.dead || !e.story) continue;
        const dx = e.x - S.x, dy = (e.y - S.y) * 1.6, d = Math.hypot(dx, dy);
        if (d < 15 && d > 0.01) { e.x = S.x + (dx / d) * 15; e.y = S.y + (dy / d) * 15 / 1.6; }
      }
    }
    if (!this.walls.length) return;
    for (const W of this.walls) {
      const n = W.n;
      if (!n || n.dead) continue;
      const sx = W.side === "left" ? -1 : 1, lim = W.x + sx * 13;
      if (W.backT > 0) W.backT -= dt;
      n.faceLeft = W.backT > 0 ? sx > 0 : sx < 0;   // 9.3: ngoảnh lại nhìn bạn bè một lần
      for (const e of this.game.enemies) {
        if (e.dead || !e.story || Math.abs(e.y - n.y) > (W.band ?? 56)) continue;
        // 9.3: con nào đứng trước (thấp hơn) Đô thì giữ xa hơn để không che mất người đang chặn
        const L = e.y > n.y - 2 ? W.x + sx * 19 : lim;
        if ((e.x - L) * sx < 0) { e.x = L; if (e.kx * sx < 0) e.kx = 0; }
      }
    }
  }
  findNpc(ref) { return this.npcs.find((n) => !n.dead && !n.leaving && (n.o.key === ref || n.o.def.char === ref)) ?? null; }

  // ---------------------------------------------------------------- TÌM ĐƯỜNG (người đi vòng qua bàn ghế)
  navGrid() {
    if (this.nav) return this.nav;
    const w = this.world, C = w.cols, R = w.rows, ok = new Uint8Array(C * R);
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) ok[r * C + c] = w.walkable(c * T + T / 2, r * T + T - 3, 4) ? 1 : 0;
    return (this.nav = { C, R, ok });
  }
  clearLine(x0, y0, x1, y1) {
    const w = this.world, d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 5);
    for (let i = 1; i <= n; i++) { const k = i / n; if (!w.walkable(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 4)) return false; }
    return true;
  }
  /** Danh sách điểm đi từ (x0,y0) tới (x1,y1) tránh vật cản; null nếu không có đường */
  findPath(x0, y0, x1, y1) {
    if (this.clearLine(x0, y0, x1, y1)) return [];
    const { C, R, ok } = this.navGrid();
    const cell = (x, y) => { let c = Math.max(0, Math.min(C - 1, Math.floor(x / T))), r = Math.max(0, Math.min(R - 1, Math.floor(y / T))); if (ok[r * C + c]) return r * C + c;
      for (const [dc, dr] of [[0, -1], [1, 0], [-1, 0], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]]) { const cc = c + dc, rr = r + dr; if (cc >= 0 && rr >= 0 && cc < C && rr < R && ok[rr * C + cc]) return rr * C + cc; } return -1; };
    const a = cell(x0, y0), b = cell(x1, y1);
    if (a < 0 || b < 0) return null;
    const prev = new Int32Array(C * R).fill(-2); prev[a] = -1;
    const q = [a];
    for (let qi = 0; qi < q.length && prev[b] === -2; qi++) {
      const i = q[qi], c = i % C, r = (i / C) | 0;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const cc = c + dc, rr = r + dr;
        if (cc < 0 || rr < 0 || cc >= C || rr >= R) continue;
        const j = rr * C + cc;
        if (!ok[j] || prev[j] !== -2) continue;
        if (dc && dr && (!ok[r * C + cc] || !ok[rr * C + c])) continue;   // không cắt góc
        prev[j] = i; q.push(j);
      }
    }
    if (prev[b] === -2) return null;
    const cells = []; for (let i = b; i !== -1; i = prev[i]) cells.push(i);
    cells.reverse();
    const pts = cells.map((i) => ({ x: (i % C) * T + T / 2, y: ((i / C) | 0) * T + T - 3 }));
    pts.push({ x: x1, y: y1 });
    // kéo thẳng: bỏ các điểm giữa nếu đi thẳng được
    const out = []; let cx = x0, cy = y0, k = 0;
    while (k < pts.length) {
      let far = k;
      for (let j = pts.length - 1; j > k; j--) if (this.clearLine(cx, cy, pts[j].x, pts[j].y)) { far = j; break; }
      out.push(pts[far]); cx = pts[far].x; cy = pts[far].y; k = far + 1;
    }
    return out;
  }
  /** Cửa / lối ra gần (x, y) nhất — nơi người bước vào hoặc đi ra */
  nearestEntrance(x, y) {
    let best = null, bd = 1e12;
    for (const o of this.objs) {
      const t = o.def.type;
      if (t !== "door" && t !== "exit") continue;
      const s = o.spot ?? { x: o.cx, y: o.cy }, d = (s.x - x) ** 2 + (s.y - y) ** 2;
      if (d < bd && this.world.walkable(s.x, s.y, 4)) { bd = d; best = { x: s.x, y: s.y, door: t === "door", mk: o.mk }; }
    }
    return best;
  }
  /** Cánh cửa hé mở một lúc (có người vừa đi qua) */
  openDoor(mk) { if (mk && mk.col !== undefined) (this.doorsOpen ??= []).push({ col: mk.col, row: mk.row, t0: this.lifeT }); }
  /** Phòng đang hiện rõ trên màn hình (không phải lúc vừa vào phòng / đang tối màn) */
  liveScene() { return this.fade < 0.15 && (this.lifeT - (this.enterT ?? 0)) > 1.0; }
  /** Nơi tụ tập (thư viện, nhà thi đấu, nhà xe): khoảng 1/3 số người đi loanh quanh chỗ mình */
  lively(n, key, o = {}) {
    if (o.still || o.dead || n.follow || !/^(thuvien|nhathidau|nhaxe)$/.test(this.mapId)) return;
    let h = 0; for (const ch of String(key)) h = (h * 31 + ch.charCodeAt(0)) | 0;
    if (Math.abs(h) % 3 === 0) n.mingle = true;
  }
  /** Người mới xuất hiện giữa cảnh: bước vào từ cửa gần nhất (hoặc từ chỗ vừa rời đi) thay vì hiện ra từ không khí */
  arrive(n, char, o = {}) {
    if (o.drop && this.liveScene()) { n.life.hop = -30; n.life.hopV = 0; n.alpha = 0; n.fadeV = 8; return; }   // rơi xuống từ ống thông gió / trần
    if (o.dead || o.pop || !this.liveScene()) return;
    const tx = n.x, ty = n.y;
    const old = this.npcs.find((m) => m !== n && m.leaving && !m.dead && m.o.def.char === char);
    let from = null;
    if (old) { from = { x: old.x, y: old.y }; old.gone = true; }
    else from = this.nearestEntrance(tx, ty);
    if (!from || (from.x - tx) ** 2 + (from.y - ty) ** 2 < 14 * 14) { if (!old) { n.alpha = 0; n.fadeV = 4; } return; }
    const path = this.findPath(from.x, from.y, tx, ty);
    if (!path) { n.alpha = 0; n.fadeV = 4; return; }
    n.x = from.x; n.y = from.y;
    if (!old) { n.alpha = 0; n.fadeV = 5; if (from.door) this.openDoor(from.mk); if (from.door && this.lifeT - (this.doorSndT ?? -9) > 0.6) { this.doorSndT = this.lifeT; this.audio.door?.(this.game.sound, 0.5); } }
    n.goal = { x: tx, y: ty, speed: 85, path, auto: true };
    n.faceLeft = tx < from.x;
  }
  /** Rời khỏi cảnh: hoặc mờ đi tại chỗ, hoặc đi tới cửa rồi mới mất */
  leave(n, walk = false) {
    this.objs = this.objs.filter((o) => o.npc !== n);
    if (!this.liveScene() || n.dead) { this.npcs = this.npcs.filter((x) => x !== n); return; }
    n.leaving = true; n.life.emote = null;
    const ex = walk && this.nearestEntrance(n.x, n.y);
    const path = ex ? this.findPath(n.x, n.y, ex.x, ex.y) : null;
    if (path) { n.goal = { x: ex.x, y: ex.y, speed: 95, path, auto: false, exitDoor: true }; n.onExit = () => { if (ex.door) { this.audio.door?.(this.game.sound); this.openDoor(ex.mk); } }; }
    else { n.goal = null; n.fadeV = -4; }
  }
}

// =====================================================================================
//  CÁC LỆNH KỊCH BẢN — dùng trong chapter.events: ["tên lệnh", tham số...]
// =====================================================================================
const OPS = {
  /** ["say", người, "lời"] — người: id nhân vật, "me" = người chơi, "" = lời dẫn, { name, char } */
  say(who, text, extra) { return this.say(who, text, extra); },
  /** ["think", người, "suy nghĩ"] — chữ nghiêng */
  think(who, text) { return this.say(who, text, { italic: true }); },
  /** ["choice", "câu hỏi", { "Lựa chọn 1": [lệnh...], ... }, người?] — tên lựa chọn bắt đầu bằng "?cờ|" thì chỉ hiện khi có cờ */
  async choice(prompt, opts, who) {
    this.paused = true;
    const all = Object.keys(opts);
    const keys = all.filter((k) => { const m = k.match(/^\?([^|]+)\|/); return !m || this.test(m[1]); });
    const labels = keys.map((k) => this.fmt(k.replace(/^\?[^|]+\|/, "")));
    const sp = who ? this.speaker(who) : null;
    if (sp) sp.face = this.faceFor(sp.charId, prompt);
    const i = await this.ui.choose(this.fmt(prompt), labels, sp);
    this.paused = false;
    this.lastChoice = keys[i];
    await this.exec(opts[keys[i]] ?? []);
  },
  /** ["note", "tiêu đề", "nội dung", kiểu?] — tờ giấy / tài liệu (cất vào túi đồ). kiểu: "paper" | "phone" | "board" */
  async note(title, text, style) {
    title = this.fmt(title); text = this.fmt(text);
    if (!this.S.notes.some((n) => n.title === title)) this.S.notes.push({ title, text, style });
    this.audio.page(this.game.sound);
    this.paused = true; await this.ui.showNote(title, text, style); this.paused = false;
  },
  /** ["board", "SĨ SỐ: 27/33"] — chữ phấn trên bảng đen */
  async board(text, sub) {
    this.audio.page(this.game.sound);
    this.paused = true; await this.ui.showNote("", this.fmt(text) + (sub ? `\n\n*${this.fmt(sub)}*` : ""), "board"); this.paused = false;
  },
  /** ["pa", "lời"] — loa phát thanh của trường */
  async pa(text) {
    this.audio.chime(this.game.sound);
    await this.wait(1.1);
    await this.say({ name: "Loa phát thanh" }, text, { style: "pa" });
  },
  wait(s) { return this.wait(s); },
  /** ["title", "CHƯƠNG 1", "dòng nhỏ"] — thẻ tiêu đề lớn giữa màn hình */
  title(big, small, dur = 3.2) { return this.ui.showTitle(this.fmt(big), this.fmt(small), dur); },
  objective(text) { this.S.objective = text; this.game.banner(this.fmt(text), "#e8d8a8", false, 2.6); },
  banner(text, color = "#ffe26b") { this.game.banner(this.fmt(text), color, false, 2.4); },
  /** ["hint", "chữ bàn phím", "chữ cảm ứng"] — hướng dẫn điều khiển */
  hint(pc, touch) { this.game.banner(this.fmt(this.game.touchMode ? touch ?? pc : pc), "#c8c0d8", false, 3.4); },
  flag(name, v = true) { this.S.flags[name] = v; },
  unflag(name) { delete this.S.flags[name]; },
  /** cờ / niềm tin / ký ức / sổ ghi chép XUYÊN CHƯƠNG */
  gflag(name, v = true) { this.G.f[name] = v; },
  gunflag(name) { delete this.G.f[name]; },
  trust(n) { this.G.trust = Math.max(0, Math.min(100, (this.G.trust ?? 50) + n)); },
  mem(n) { this.G.mem[n] = true; },
  clue(id, text) {
    if (this.G.clues.some((c) => c.id === id)) return;
    this.G.clues.push({ id, text: this.fmt(text) });
    this.audio.page(this.game.sound);
    this.game.banner("Đã ghi vào sổ", "#c8b890", false, 2);
  },
  /** ["gname", "thanhxuan", "Sương"] — đổi tên hiển thị của 1 nhân vật trong khung thoại */
  gname(id, name) { if (name) this.G.names[id] = name; else delete this.G.names[id]; },
  give(id, n = 1) { this.give(id, n); this.audio.item(this.game.sound); },
  take(id, n = 1) { this.take(id, n); },
  ammo(type, n) { addAmmo(type, n); },
  weapon(id, name, ammo) { this.giveWeapon(id, name, ammo); },
  /** ["loadout", [{ id, name, ammo }...], { pistol: 6 }] — thay toàn bộ vũ khí */
  loadout(list, ammo) { this.equip(list); if (ammo) for (const [t, n] of Object.entries(ammo)) if (AMMO.pool && AMMO.pool[t] !== undefined) AMMO.pool[t] = n; },
  heal(n = 99) { this.game.healPlayer(Math.min(n, this.player.maxHp - this.player.hp)); },
  hurt(n = 1) { const p = this.player; p.hp = Math.max(1, p.hp - n); this.flashCol = "#600008"; this.flashA = 0.6; this.game.shake(0.25, 3); },
  /** ["if", điều kiện, [lệnh nếu đúng], [lệnh nếu sai]] */
  async if(cond, yes = [], no = []) { await this.exec(this.test(cond) ? yes : no); },
  call(name) { return this.exec(this.ch.events[name] ?? []); },
  /** ["goto", "id phòng", "điểm đánh dấu"] */
  goto(map, at) { return this.goto(map, at); },
  /** ["spawn", "zWalker", "điểm", { aggro, rise, hp, tag, immortal, speed }] — zombie xuất hiện */
  spawn(kind, at, o = {}) {
    const m = this.world.markers[at];
    if (!m) return;
    const s = this.world.spotOf(m);
    this.spawnZombie(kind, s.x + (o.dx ?? 0), s.y + (o.dy ?? 0), { aggro: true, rise: true, ...o });
    if (!o.hold) this.react(s.x, s.y, { r: 260 });
  },
  /** ["boss", "zIce", "điểm", { hp, tag }] — trùm (có thanh máu) */
  boss(kind, at, o = {}) { OPS.spawn.call(this, kind, at, { tag: "boss", ...o }); this.audio.sting(this.game.sound); this.game.shake(0.5, 5); },
  /** ["waitKill", "tag"] — thả tay cho người chơi đánh tới khi hạ hết quái có tag (bỏ trống = mọi zombie trong phòng) */
  async waitKill(tag, max = 600) {
    const lock = this.lockInput;
    this.lockInput = false;
    let t = 0;
    while (!this.aborted && this.liveTagged(tag).length && t < max) { await this.wait(0.2); t += 0.2; }
    this.lockInput = lock;
  },
  /** ["survive", giây, "nhãn"] — cầm cự (thả tay), hiện đồng hồ đếm ngược */
  async survive(sec, label = "Cầm cự", o = {}) {
    const lock = this.lockInput;
    this.lockInput = false;
    this.surviveT = sec; this.surviveLabel = this.fmt(label);
    let clearT = 0;
    while (!this.aborted && this.surviveT > 0) {
      await this.wait(0.2);
      // 9.0: đã hạ sạch zombie và không còn đợt nào sắp tràn vào -> bỏ qua thời gian thừa
      const spawning = this.raids.some((R) => R.left > 0);
      const live = this.game.enemies.some((e) => !e.dead && e.story && !e.story.immortal && !e.passive);
      if (!o.full && !spawning && !live && this.surviveT > 0.5) {   // 9.3: { full: true } = phải chờ đủ giờ (cửa đang mở)
        if ((clearT += 0.2) >= 0.8) {
          for (const R of this.raids) for (const D of R.deaths) if (!D.done) { D.done = true; OPS.die.call(this, D.who, "wound"); }   // người "đã bị cắn" giữa trận gục xuống
          this.surviveT = 0;
          this.game.banner("Đã dọn sạch", "#e8d8a8", false, 1.8);
        }
      } else clearT = 0;
    }
    this.surviveT = 0;
    this.lockInput = lock;
  },
  /** ["clearZombies"] — dọn hết zombie trong phòng (diễn cảnh) */
  clearZombies(tag) { for (const e of this.game.enemies) if (!e.dead && e.story && (!tag || e.story.tag === tag)) { e.dead = true; e.hp = 0; } },
  /**
   * ["raid", "cửa", { total, max, every: [giây, giây], burst: [min, max], runners, tag, hp, deaths: [[giây, ai], ...] }]
   * Zombie tràn vào từng đợt qua cửa (không chờ). total: tổng số con · max: tối đa cùng lúc trong phòng ·
   * deaths: ai gục xuống ở giây thứ mấy kể từ lúc bắt đầu (giữa trận, không phải trước / sau trận)
   */
  raid(at, o = {}) {
    const m = this.world.markers[at];
    if (!m) return;
    const s = this.world.spotOf(m), mx = m.col * T + T / 2, my = m.row * T + T / 2;
    let ix = s.x - mx, iy = s.y - my;
    if (Math.hypot(ix, iy) < 2) { ix = (this.world.cols * T) / 2 - s.x; iy = (this.world.rows * T) / 2 - s.y; }
    const l = Math.hypot(ix, iy) || 1;
    this.openDoor(m);
    this.raids.push({
      x: s.x, y: s.y, in: { x: ix / l, y: iy / l }, left: o.total ?? 24, max: o.max ?? 12, t: 0, next: 0,
      every: o.every ?? [0.6, 1.4], burst: o.burst ?? [1, 3], tag: o.tag ?? "raid", run: o.runners ?? 0.35, hp: o.hp ?? 1, first: o.first ?? 0, spread: o.spread ?? 0,
      deaths: (o.deaths ?? []).map(([t, who]) => ({ t, who, done: false })),
    });
  },
  /** ["raidStop", "tag"?] — thôi tràn vào (zombie đã vào phòng vẫn còn) */
  raidStop(tag = null) { this.raids = this.raids.filter((R) => tag && R.tag !== tag); },
  /** ["arm", ["id"...]?] — mọi người (hoặc vài người) rút vũ khí vào thế chiến đấu */
  arm(who = null, o = {}) {
    let k = 0;
    for (const n of this.npcs) {
      if (!this.canFight(n) || (who && !who.includes(n.o.def.char)) || ALLY.noFight.has(n.o.def.char)) continue;
      const C = readyAlly(n, this.ch.no ?? 9);
      C.cd = 0.3 + Math.random() * 0.6;
      if (o.rifle || this.G.f.sung_qd) { n.arm = "gun"; C.rifle = true; C.ammo = ALLY.rifle.mag; C.dry = false; }
      if (n.arm && k++ < 2 && Math.random() < 0.6) this.bark(n, "fight");
    }
    if (o.line != null) this.formLine(o.line, o.dir ?? 1, who);
  },
  /** ["advance", cột, giây] — phòng tuyến từ từ tiến lên tới cột đó (đẩy lùi bầy zombie) */
  advance(col, secs = 30) {
    if (!this.line) return;
    const to = col * T + T / 2;
    this.lineMove = { to, v: (to - this.line.x) / Math.max(1, secs) };
  },
  /** ["waitRaid", "tag"] — thả tay cho người chơi đánh tới khi đợt tràn vào hết và hạ hết con có tag này */
  async waitRaid(tag, max = 600) {
    const lock = this.lockInput;
    this.lockInput = false;
    let t = 0;
    while (!this.aborted && (this.raids.some((R) => R.tag === tag) || this.liveTagged(tag).length) && t < max) { await this.wait(0.25); t += 0.25; }
    this.lockInput = lock;
  },
  /** ["line", null] — phòng tuyến vỡ: ai nấy tự đánh, không giữ hàng nữa */
  line(col = null, dir = 1) { if (col == null) { this.line = null; for (const n of this.npcs) n.home = null; } else this.formLine(col, dir); },
  /** ["cine", true | false] — khung điện ảnh (2 dải đen trên dưới) */
  cine(on = true) { this.cineTo = on ? 1 : 0; },
  /** ["cam", "mốc" | [cột, hàng] | null, tốc độ] — máy quay lia tới một chỗ (null: trở về người chơi) */
  cam(at = null, k = 0.5) {
    if (at == null) { this.camFocus = null; return; }
    if (typeof at === "string" && at.startsWith("car:")) { const v = this.findCar(at.slice(4)); if (v) { this.camFocus = { x: v.x, y: v.y, k, track: v }; return; } }
    const m = Array.isArray(at) ? { x: at[0] * T + T / 2, y: at[1] * T + T / 2 } : this.world.markers[at] ? this.world.spotOf(this.world.markers[at]) : this.findNpc(at);
    if (m) this.camFocus = { x: m.x, y: m.y - (m.o ? 14 : 0), k, track: m.o ? m : null };
  },
  /** ["slow", giây, tốc độ] — quay chậm */
  slow(t = 0.8, k = 0.35) { this.slowmo(t, k); },
  /**
   * ["recall", "tag", "cửa"] — một tiếng rít tần số cao: zombie khựng lại, lảo đảo, rồi quay đầu lê bước ra cửa và khuất (chờ xong).
   * Con nào có tag khác thì không bị ảnh hưởng.
   */
  async recall(tag, at) {
    const m = this.world.markers[at], s = m ? this.world.spotOf(m) : { x: this.player.x, y: this.player.y };
    const door = m ? { x: m.col * T + T / 2, y: m.row * T + T / 2 } : s;
    this.audio.whine?.(this.game.sound);
    const list = this.liveTagged(tag);
    // khựng lại, lảo đảo tại chỗ
    for (const e of list) { e.stun?.(0.9 + Math.random() * 0.6); e.tgt = null; e.story.hold = true; e.story.wander = false; e.passive = true; e.goalX = e.x; e.goalY = e.y; e.kx = 0; e.ky = 0; }
    this.game.shake(0.4, 2);
    await this.wait(1.6);
    // rồi như bị giật dây: quay đầu, lê bước ra cửa
    for (const e of list) if (!e.dead) { e.story.recall = door; e.story.recallT = 7 + Math.random() * 2; e.goalX = s.x; e.goalY = s.y; e.spd = (e.spd ?? 1) * 1.7; }
    for (let i = 0; i < 90 && this.liveTagged(tag).length && !this.aborted; i++) {
      for (const e of this.liveTagged(tag)) if ((e.x - s.x) ** 2 + (e.y - s.y) ** 2 < 20 * 20) { e.goalX = door.x; e.goalY = door.y; }   // tới trước cửa thì bước ra
      await this.wait(0.1);
    }
    OPS.clearZombies.call(this, tag);
  },
  /** ["dry"] — súng của các bạn hết sạch đạn (chuyển sang lấy báng súng đập) */
  dry() { for (const n of this.npcs) if (n.combat && n.arm === "gun" && n.o.def.char !== "aotrang") { n.combat.dry = true; n.combat.reload = 0; } },
  /** ["dread", 0..6] — tuyệt vọng: màn hình rung liên tục + viền đỏ + tim đập (0: tắt) */
  dread(a = 3) { this.dread = a; },
  /** ["huddle", cột, ["id" không đi]] — mọi người dồn về góc phòng phía cột này (sau trận, đứng co cụm) */
  huddle(col, except = []) {
    const w = this.world, used = new Set(), list = this.npcs.filter((n) => !n.dead && !n.leaving && !n.follow && this.canFight(n) && n.o.def.char !== "aotrang" && !except.includes(n.o.def.char) && !except.includes(n.o.key));
    list.forEach((n, i) => {
      for (let k = 0; k < 40; k++) {
        const c = col + (k % 4) + ((i % 3) - 1), r = 4 + ((i * 3 + k) % (w.rows - 6)), x = c * T + T / 2, y = r * T + T - 3;
        if (c <= 0 || c >= w.cols - 1 || used.has(r * w.cols + c) || !w.walkable(x, y, 5)) continue;
        used.add(r * w.cols + c);
        n.home = null; n.mingle = false;
        n.goal = { x, y, speed: 80 + Math.random() * 30, path: this.findPath(n.x, n.y, x, y) ?? [] };
        break;
      }
    });
  },
  /** ["sic", "tag", ai] — zombie có tag này nhắm thẳng vào một người */
  sic(tag, ref) { const n = this.findNpc(ref); if (!n) return; for (const e of this.liveTagged(tag)) { e.story.force = n; e.story.hold = false; e.passive = false; e.tgt = n; } },
  /** ["meCap", số] — tối đa bao nhiêu zombie cùng nhắm vào người chơi khi đang có các bạn đánh cùng (mặc định 2) */
  meCap(n = 2) { this.meCap = n; },
  /** ["safe", true | false] — diễn cảnh hỗn chiến: zombie không nhắm / không cắn người chơi */
  safe(on = true) { this.safe = !!on; },
  /** ["killZombies", "tag", "id người bắn"] — những người cầm súng (mặc định Áo Trắng) lần lượt bắn hạ từng con */
  async killZombies(tag = null, by = "aotrang") {
    const sh = this.npcs.filter((n) => !n.dead && !n.leaving && (n.o.def.char === by || n.o.key === by));
    if (!sh.length) { OPS.clearZombies.call(this, tag); return; }
    for (const n of sh) readyAlly(n, 9);
    for (let i = 0, guard = 0; guard < 120 && !this.aborted; guard++, i++) {
      const s = sh[i % sh.length], C = s.combat;
      let z = null, bd = 1e12;
      for (const e of this.liveTagged(tag)) { const d = (e.x - s.x) ** 2 + (e.y - s.y) ** 2; if (d < bd) { bd = d; z = e; } }
      if (!z) break;
      C.aim = Math.atan2(z.cy - (s.y - 12), z.x - s.x); C.alert = 2; s.faceLeft = z.x < s.x; s.life.look = z; s.life.lookT = 0.4;
      const x0 = s.x + Math.cos(C.aim) * 10, y0 = s.y - 12 + Math.sin(C.aim) * 4;
      C.shot = { x0, y0, x1: z.x, y1: z.cy, t: 0.06 }; C.flashT = 0.07;
      if (this.game.pfx) this.game.pfx.muzzle(x0, y0, C.aim, 0.95, true); else this.game.flashMuzzle?.(x0, y0, "#ffd27a", 4, C.aim);
      this.game.sound.play("shoot", 0.3);
      this.game.damageEnemy(z, 999, C.aim, 120, { noCrit: true, noNum: true, ally: true });
      this.game.shake(0.06, 1);
      await this.wait(0.12 + Math.random() * 0.1);
    }
    OPS.clearZombies.call(this, tag);
  },
  /** ["chaser", "zTeacher", { immortal, hp, speed }] — kẻ đuổi theo bám qua các phòng · ["chaser", null] — thôi đuổi */
  chaser(kind, o = {}) { this.S.chaser = kind ? { kind, ...o } : null; if (!kind) { this.chaserT = -1; OPS.clearZombies.call(this, "chaser"); } },
  /** ["mortal", "tag"] — quái bất tử thành đánh được (trùm cuối của kẻ đuổi theo) */
  mortal(tag) { for (const e of this.game.enemies) if (e.story && e.story.tag === tag) e.story.immortal = false; },
  /** ["npc", "điểm", "id nhân vật", { face, event, dead }] — thêm 1 người đứng ở điểm đánh dấu */
  npc(at, char, o = {}) {
    const m = this.world.markers[at];
    if (!m) return;
    const spot = this.world.spotOf(m), obj = { id: `${this.mapId}:npc:${at}`, key: at, def: { type: "npc", char, ...o }, mk: m, spot, cx: spot.x, cy: spot.y, t: 0 };
    obj.npc = new StoryNPC(obj, spot.x + (o.dx ?? 0), spot.y + (o.dy ?? 0), this.game.actorSprites.get(char));
    if (o.dead) { obj.npc.dead = true; obj.npc.deadT = 9; }
    this.arrive(obj.npc, char, o);
    this.npcs.push(obj.npc); this.objs.push(obj);
  },
  /** ["npcAt", cột, hàng, "id", { face, event, text, dead }] — đặt 1 người theo tọa độ ô */
  npcAt(col, row, char, o = {}) {
    const x = col * T + T / 2, y = row * T + T - 3, key = o.key ?? `${char}`;
    if (this.npcs.some((n) => n.o.key === key && !n.dead && !n.leaving)) return;
    if (this.G.dead?.[char] && !o.dead && !o.force) return;   // đã chết ở chương trước
    const obj = { id: `${this.mapId}:npc:${key}`, key, def: { type: "npc", char, ...o }, mk: { col, row }, spot: { x, y }, cx: x, cy: y, t: 0 };
    obj.npc = new StoryNPC(obj, x, y, this.game.actorSprites.get(char));
    if (o.dead) { obj.npc.dead = true; obj.npc.deadT = 9; }
    if (o.left) obj.npc.faceLeft = true;
    this.lively(obj.npc, key, o);
    this.arrive(obj.npc, char, o);
    this.npcs.push(obj.npc); this.objs.push(obj);
  },
  /** ["crowd", [[cột, hàng, "id", {…}], ...]] — đặt cả nhóm người */
  crowd(list) { for (const [c, r, id, o] of list) OPS.npcAt.call(this, c, r, id, o ?? {}); },
  /** ["clearNpcs"] — dọn hết người đang đứng trong phòng (trừ bạn đi cùng và người đã chết) · ["clearNpcs", true] — dọn cả xác */
  clearNpcs(all = false) { for (const n of this.npcs.slice()) if (!n.follow && (all || !n.dead)) { this.npcs = this.npcs.filter((x) => x !== n); this.objs = this.objs.filter((o) => o.npc !== n); } },
  /** ["npcGone", ai] — người rời cảnh (mờ đi) */
  npcGone(ref, now = false) {
    const n = this.findNpc(ref) ?? this.npcs.find((x) => !x.leaving && (x.o.key === ref || x.o.def.char === ref));
    if (!n) return;
    if (now) { this.npcs = this.npcs.filter((x) => x !== n); this.objs = this.objs.filter((o) => o.npc !== n); return; }
    this.leave(n, false);
  },
  /** ["npcLeave", ai] — người tự đi ra cửa gần nhất rồi mới khuất */
  npcLeave(ref) { const n = this.findNpc(ref); if (n) this.leave(n, true); },
  /** ["npcWalk", ai, "điểm", tốc độ?, chờ?] — 1 người tự đi tới điểm đánh dấu */
  async npcWalk(ref, at, speed = 70, block = true) {
    const n = this.findNpc(ref), m = Array.isArray(at) ? null : this.world.markers[at];
    if (!n || (!m && !Array.isArray(at))) return;
    const s = m ? this.world.spotOf(m) : { x: at[0] * T + T / 2, y: at[1] * T + T - 3 };   // mốc, hoặc [cột, hàng]
    n.goal = { x: s.x, y: s.y, speed, path: this.findPath(n.x, n.y, s.x, s.y) ?? [] };
    if (!block) return;
    let t = 0;
    while (n.goal && !n.goal.done && t < 8 && !this.aborted) { await this.wait(0.05); t += 0.05; }
    n.goal = null;
  },
  /**
   * 9.0 ["flee", ["id"...], "điểm" | [cột, hàng], { speed, stagger, shout: ["id", "câu"] }] — cả nhóm chạy thục mạng tới 1 chỗ rồi khuất
   * (không chờ). Ai không có trong phòng / đã chết / đang là góc nhìn của người chơi thì bỏ qua.
   */
  flee(list, at, o = {}) {
    const m = Array.isArray(at) ? null : this.world.markers[at];
    if (!m && !Array.isArray(at)) return;
    const s = m ? (m.wall ? { x: m.col * T + T / 2, y: m.row * T + T + 2 } : this.world.spotOf(m)) : { x: at[0] * T + T / 2, y: at[1] * T + T - 3 };
    let k = 0;
    for (const id of list) {
      const n = this.findNpc(id);
      if (!n || (n.follow && !o.party) || id === this.S.hero) continue;   // 9.3: { party: true } = cả bạn đi cùng cũng chạy
      const delay = (o.stagger ?? 0.18) * k++ + Math.random() * 0.15;
      this.objs = this.objs.filter((q) => q.npc !== n);
      n.leaving = true; n.waitFlee = true; n.mingle = false; n.life.emote = null; if (n.pose) { n.poseTo = 0; n.poseK = 0; n.pose = null; }
      const go = () => {
        n.waitFlee = false;
        if (n.dead) return;
        const path = this.findPath(n.x, n.y, s.x, s.y) ?? [];
        n.goal = { x: s.x, y: s.y, speed: (o.speed ?? 120) * (0.9 + Math.random() * 0.25), path, auto: false, exitDoor: true };
        n.onExit = () => { if (m?.wall) { this.openDoor(m); if (this.lifeT - (this.doorSndT ?? -9) > 0.5) { this.doorSndT = this.lifeT; this.audio.door?.(this.game.sound); } } };
      };
      this.timers.push({ t: delay, res: go });
    }
    if (o.shout) OPS.shout.call(this, ...o.shout);
  },
  /** 9.0 ["shout", "id", "câu"] — 1 câu ngắn hiện trên đầu người đó (không dừng cảnh) */
  shout(ref, text, dur = 1.9) {
    const n = this.npcs.find((x) => !x.dead && !x.gone && (x.o.key === ref || x.o.def.char === ref));
    if (!n) return;
    this.barks = this.barks.filter((b) => b.n !== n);
    this.barks.push({ n, text: this.fmt(text), t: 0, dur });
  },
  /** 9.0 ["chatter", [[ "id A", "câu A", "id B", "câu B" ], ...] | null] — cả phòng xôn xao: từng cặp quay sang nói chuyện với nhau */
  chatter(pairs = null) { this.chat = pairs ? { pairs: pairs.slice(), t: 0.6, last: -1 } : null; },
  /** 9.0 ["zWalk", "tag", "điểm" | [cột, hàng]] — đám zombie có tag lững thững đi tới 1 chỗ (chưa lao vào ai) */
  zWalk(tag, at) {
    const m = Array.isArray(at) ? null : this.world.markers[at];
    const s = m ? this.world.spotOf(m) : { x: at[0] * T + T / 2, y: at[1] * T + T - 3 };
    for (const e of this.liveTagged(tag)) { e.story.hold = true; e.story.wander = false; e.passive = true; e.tgt = null; e.goalX = s.x + (Math.random() - 0.5) * 24; e.goalY = s.y + (Math.random() - 0.5) * 12; }
  },
  /** 9.1 ["doorHit", "A", mạnh] — có thứ gì đập mạnh vào cửa: rung, bụi rơi từ khung, tiếng rầm */
  doorHit(at, k = 1) {
    const m = this.world.markers[at];
    if (!m) return;
    const x = m.col * T + T / 2, y = m.row * T + T;
    this.audio.bang?.(this.game.sound);
    this.game.shake(0.18 + 0.12 * k, 2 + 2 * k);
    this.game.pfx?.burst(x, y + 2, Math.PI / 2, Math.round(3 * k), ["#8a8070", "#6a6050"]);
    this.react(x, y, { r: 300, hop: 1 + k, emote: k >= 1, look: true, some: 0.7 });
  },
  /** 9.1 ["breakDoor", "A"] — cửa bị phá tung: mảnh gỗ văng khắp nơi, bụi cuộn, chớp sáng, rung mạnh, quay chậm 1 nhịp (cửa vỡ giữ nguyên trong phòng) */
  breakDoor(at) {
    const m = this.world.markers[at];
    if (!m) return;
    const list = ((this.S.broken ??= {})[this.mapId] ??= []);
    if (!list.some((b) => b.col === m.col && b.row === m.row)) list.push({ col: m.col, row: m.row, t0: this.lifeT });
    const x = m.col * T + T / 2, y = m.row * T + T;
    this.game.pfx?.burst(x, y, Math.PI / 2, 30);
    this.audio.crash?.(this.game.sound, 1);
    this.flashCol = "#fff0d8"; this.flashA = 0.55;
    this.game.shake(0.55, 7);
    this.slowmo(0.5, 0.3);
    this.react(x, y, { r: 9999, hop: 2.5, me: true });
  },
  /** 9.1 ["zoom", "điểm" | [cột, hàng] | "ref người" | null, k, tốc độ] — đẩy máy quay vào gần (k 1.2–1.8); null = thả ra */
  zoom(at = null, k = 1.4, sp = 2.5) {
    const pf = this.game.pfx;
    if (!pf) return;
    if (at === null) { pf.zoom(1, undefined, undefined, sp); return; }
    let x, y;
    const n = typeof at === "string" ? this.npcs.find((q) => !q.gone && (q.o.key === at || q.o.def.char === at)) : null, m = typeof at === "string" && !n ? this.world.markers[at] : null;
    if (n) { x = n.x; y = n.y - 12; }
    else if (m) { x = m.col * T + T / 2; y = m.row * T + T; }
    else if (Array.isArray(at)) { x = at[0] * T + T / 2; y = at[1] * T + 8; }
    else { x = this.player.x; y = this.player.y - 12; }
    pf.zoom(k, x, y, sp);
  },
  /** 9.1 ["impact"] — 2–3 khung hình đảo màu đỏ kiểu anime đúng khoảnh khắc va chạm */
  impact(t = 0.09) { this.game.pfx?.impact(t); },
  /** 9.1 ["bleed", "ref", giây] — máu phun thành từng nhịp từ người bị cắn */
  bleed(ref, secs = 1.2) {
    const n = this.npcs.find((x) => x.o.key === ref || x.o.def.char === ref);
    if (!n) return;
    const beats = Math.round(secs / 0.16);
    for (let i = 0; i < beats; i++) this.timers.push({ t: i * 0.16, res: () => { const k = 1 - i / beats; this.game.blood?.spray?.("red", n.x + (n.faceLeft ? -3 : 3), n.y - 6, Math.round(4 + 6 * k), -Math.PI / 2 + (Math.random() - 0.5) * 1.6, 30 + 40 * k, 1.1); } });
  },
  /** 9.1 ["convulse", "ref", giây] — người (kể cả xác) co giật */
  convulse(ref, secs = 0.6) {
    const n = this.npcs.find((x) => x.o.key === ref || x.o.def.char === ref);
    if (!n) return;
    n.convulse = 1; this.timers.push({ t: secs, res: () => { n.convulse = 0; } });
  },
  npcFace(ref, dir) { const n = this.findNpc(ref); if (n) { n.faceLeft = dir === "left" || (dir === "player" && this.player.x < n.x); n.life.look = null; n.life.glance = 0; } },
  /** ["pose", ai | "me", "lie" | "sit" | null] — nằm / ngồi / đứng dậy (null). Người chơi đang nằm/ngồi thì không đi được */
  pose(ref, kind = null) {
    const t = ref === "me" ? this.player : this.findNpc(ref);
    if (!t) return;
    if (kind) { if (t.pose !== kind) t.poseK = 0; t.pose = kind; t.poseTo = 1; if (!this.liveScene()) t.poseK = 1; }   // đang chiếu thì ngồi / ngã từ từ
    else if (t.pose) t.poseTo = 0;
  },
  /** ["panic", "điểm"?] — mọi người hoảng loạn bỏ chạy tán loạn, tránh xa nguồn nguy hiểm (điểm / zombie gần nhất) */
  panic(at = null) {
    const p = this.player, w = this.world;
    let src = at ? w.spotOf(at) : null;
    if (!src) { let bd = 1e12; for (const e of this.game.enemies) { if (e.dead) continue; const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2; if (d < bd) { bd = d; src = { x: e.x, y: e.y }; } } }
    src ??= { x: p.x, y: p.y };
    for (const n of this.npcs) {
      if (n.dead || n.follow || n.leaving || n.o.def.char === "aotrang" || n.o.def.calm) continue;   // người được huấn luyện thì không chạy loạn
      n.mingle = false; if (n.pose) n.poseTo = 0;
      const d = Math.random() * 0.3;
      lifeHop(n.life, 2.5, d); if (!n.life.emote && Math.random() < 0.3) lifeEmote(n.life, "!", 0.9, d);
      const base = Math.atan2(n.y - src.y, n.x - src.x);
      for (let k = 0; k < 8; k++) {
        const a = base + (Math.random() - 0.5) * 2.2, r = 50 + Math.random() * 90, tx = n.x + Math.cos(a) * r, ty = n.y + Math.sin(a) * r * 0.8;
        if (!w.walkable(tx, ty, 4)) continue;
        const path = this.findPath(n.x, n.y, tx, ty);
        if (path) { n.goal = { x: tx, y: ty, speed: 95 + Math.random() * 40, path, auto: true, panic: true }; break; }
      }
    }
  },
  /** ["allLeave"] — mọi người (cả bạn đi cùng) tự đi ra cửa gần nhất rồi khuất */
  allLeave() { for (const n of [...this.npcs]) if (!n.dead && !n.leaving) this.leave(n, true); },
  /** ["approach", ai] — người này bước lại sát bên người chơi */
  approach(ref) { const n = this.findNpc(ref); if (n) this.approach(n); },
  /** ["getUp", ai | "me"] — từ từ đứng dậy (chờ xong) */
  async getUp(ref = "me") {
    const t = ref === "me" ? this.player : this.findNpc(ref);
    if (!t?.pose) return;
    t.poseTo = 0;
    for (let i = 0; i < 30 && t.pose; i++) await this.wait(0.05);
  },
  /** ["emote", ai | "me", "!" | "?" | "..." | "sweat", giây] — bong bóng cảm xúc */
  emote(ref, kind = "!", dur = 1.2) { const L = ref === "me" ? this.plife : this.findNpc(ref)?.life; if (L) { lifeEmote(L, kind, dur); if (kind === "!") lifeHop(L, 2.5); } },
  /** ["die", ai, "kiểu"] — 1 người gục xuống (máu, tiếng hét) */
  die(ref, how = "bite") {
    const n = this.findNpc(ref);
    if (!n) return;
    // zombie gần nhất lao vào người đó
    if (how === "bite") {
      let z = null, bd = 90 * 90;
      for (const e of this.game.enemies) { if (e.dead || !e.story) continue; const d = (e.x - n.x) ** 2 + (e.y - n.y) ** 2; if (d < bd) { bd = d; z = e; } }
      if (z) { const d = Math.sqrt(bd) || 1, k = Math.max(0, d - 10) / d; this.world.moveBody(z, (n.x - z.x) * k, (n.y - z.y) * k, 6); }
    }
    n.dead = true; n.deadT = 0; n.goal = null;
    (this.G.dead ??= {})[n.o.def.char] = true;
    if (n.o.def.follow) this.S.party = this.S.party.filter((id) => id !== n.o.def.char);
    n.o.def = { ...n.o.def, follow: false, event: null };
    this.game.blood?.spray?.("red", n.x, n.y, 10, Math.random() * Math.PI * 2, 18, 1.1);
    if (how === "bite" || how === "maul") { this.gore?.maul(n.x, n.y); this.audio.tear?.(this.game.sound, 0.8); }
    if (how === "shot") { this.gore?.burst(n.x, n.y, 14, Math.random() * Math.PI * 2, 6, 0.8); this.game.decals?.addPool("red", n.x + 6, n.y + 1, 1.5, 3); }
    if (how !== "quiet") this.audio.scream?.(this.game.sound);
    this.react(n.x, n.y, { r: 260, me: (this.player.x - n.x) ** 2 + (this.player.y - n.y) ** 2 < 200 * 200 });
    this.game.shake(0.2, 2);
  },
  /** ["dead", "id"...] — ghi nhận 1 người đã chết (ngoài màn hình) */
  dead(...ids) { for (const id of ids) (this.G.dead ??= {})[id] = true; this.S.party = this.S.party.filter((x) => !ids.includes(x)); },
  /** ["turn", ai, "zWalker"] — 1 người biến thành zombie ngay tại chỗ */
  async turn(ref, kind = "zWalker", o = {}) {
    const n = this.findNpc(ref);
    if (!n) return;
    // co giật một lúc rồi mới hóa
    if (this.liveScene() && o.now !== true) { n.convulse = 0.7; lifeEmote(n.life, "!", 0.7); this.audio.growl?.(this.game.sound, 0.4); await this.wait(0.7); n.convulse = 0; }
    (this.G.dead ??= {})[n.o.def.char] = true;
    OPS.npcGone.call(this, ref, true);
    if (n.o.def.follow) this.S.party = this.S.party.filter((id) => id !== n.o.def.char);
    this.spawnZombie(kind, n.x, n.y, { aggro: true, rise: false, tag: o.tag ?? "turned", hp: o.hp ?? 1 });
    this.react(n.x, n.y, { r: 260, me: true });
    this.audio.growl(this.game.sound, 0.9);
    this.flashCol = "#400008"; this.flashA = 0.5;
  },
  /** ["party", "add" | "remove" | "clear", id] — bạn đi cùng */
  party(op, id) {
    const S = this.S;
    if (op === "clear") { for (const pid of S.party) OPS.npcGone.call(this, `party:${pid}`); S.party = []; return; }
    if (op === "add" && this.G.dead?.[id]) return;
    if (op === "remove") { S.party = S.party.filter((x) => x !== id); const n = this.findNpc(`party:${id}`); if (n) OPS.npcGone.call(this, `party:${id}`, true); return; }
    if (!S.party.includes(id)) S.party.push(id);
    const stand = this.npcs.find((n) => n.o.def.char === id && !n.dead && !n.follow);
    const [fx, fy] = this.formationSpot(S.party.length - 1);
    const x = stand?.x ?? fx, y = stand?.y ?? fy;
    if (stand) OPS.npcGone.call(this, stand.o.key, true);
    this.addFollower(id, S.party.length - 1, x, y);
  },
  /** ["become", "id nhân vật" | "me"] — đổi người điều khiển */
  become(id) { this.become(id, false); },
  /** ["pickPov", "event sau khi chọn"] — chọn 1 trong 33 bạn cùng lớp (chương 2) */
  async pickPov(list, locked = []) {
    this.paused = true;
    const lockSet = new Set(locked.filter((id) => !(id === "thanhxuan" && (this.P.clears ?? 0) > 0)));
    const id = await this.ui.pickChar(list.map((cid) => ({ id: cid, name: this.G.names[cid] ?? CHARACTERS.find((c) => c.id === cid)?.name ?? cid, locked: lockSet.has(cid) })));
    this.paused = false;
    this.G.pov = id;
    this.G.victims = victimsOf({ pov: id });
    this.S.flags.pov = id;
  },
  /** ["memory", số, "phòng", "điểm", "sự kiện"] — sống lại 1 mảnh ký ức rồi quay về chỗ cũ */
  async memory(n, map, at, ev) {
    const p = this.player, back = { map: this.mapId, x: p.x, y: p.y, party: this.S.party.slice() };
    this.G.mem[n] = true;
    this.G.f["mem" + n] = true;   // cho điều kiện "g:memN" (đồ vật gợi ký ức chỉ xem được một lần)
    this.S.party = [];
    this.memory = { rain: this.ch.maps[map]?.memRain ?? 0.2 };
    delete this.S.flags.bang_mem;   // ký ức nào cũng bắt đầu lúc đầu chưa quấn băng
    this.audio.memoryTone?.(this.game.sound);
    this.game.banners.length = 0;   // thông báo cũ (mục tiêu...) không vắt sang cảnh ký ức
    await this.goto(map, at);
    await this.exec(this.ch.events[ev] ?? []);
    await this.fadeOut(1.2);
    this.memory = null;
    delete this.S.flags.bang_mem;
    this.S.party = back.party;
    this.game.storySwitchMap(back.map);
    this.enterMap({ x: back.x, y: back.y });
    this.fadeTo = 0; this.fadeSpeed = 1.2;
  },
  /** ["walk", "điểm"] — người chơi tự đi tới điểm đánh dấu (diễn cảnh) */
  async walk(at, timeout = 4) {
    const m = this.world.markers[at];
    if (!m) return;
    const s = this.world.spotOf(m), p = this.player;
    this.autoWalk = s;
    let t = 0;
    while ((p.x - s.x) ** 2 + (p.y - s.y) ** 2 > 16 && t < timeout && !this.aborted) { await this.wait(0.05); t += 0.05; }
    this.autoWalk = null;
  },
  /** ["walkTo", cột, hàng] — người chơi tự đi tới ô (cột, hàng) */
  async walkTo(col, row, timeout = 4) {
    const s = { x: col * T + T / 2, y: row * T + T - 3 }, p = this.player;
    this.autoWalk = s;
    let t = 0;
    while ((p.x - s.x) ** 2 + (p.y - s.y) ** 2 > 16 && t < timeout && !this.aborted) { await this.wait(0.05); t += 0.05; }
    this.autoWalk = null;
  },
  /** ["warpAt", cột, hàng] — đặt người chơi tới ô (cột, hàng) */
  warpAt(col, row) { const p = this.player; p.x = col * T + T / 2; p.y = row * T + T - 3; p.vx = p.vy = 0; this.game.camera.snap(p.x, p.cy); },
  /** ["torch", true|false] — bật / tắt đèn pin (phòng ban ngày không cần) */
  torch(on) { this.def.noTorch = !on; if (on) this.def.day = false; },
  /** ["warp", "điểm"] — đặt người chơi tới điểm đánh dấu ngay */
  warp(at) { const m = this.world.markers[at]; if (!m) return; const s = this.world.spotOf(m), p = this.player; p.x = s.x; p.y = s.y; this.game.camera.snap(p.x, p.cy); },
  /** ["face", góc độ hoặc "up"/"down"/"left"/"right"] */
  face(dir) { this.faceAng = typeof dir === "number" ? dir : { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[dir] ?? 0; this.player.aim = this.faceAng; },
  lights(mode) { for (const L of this.world.lamps) L.mode = mode; },
  dark(a) { this.def.dark = a; },
  thunder() { this.bolt = 1; this.audio.thunder(this.game.sound, 0.2); this.react(this.player.x, this.player.y, { r: 9999, hop: 1.5, emote: false, look: false, some: 0.5 }); },
  /** ["scare"] — hù: chớp đỏ + tiếng rít + rung mạnh */
  scare() { this.flashCol = "#600008"; this.flashA = 1.1; this.audio.scare(this.game.sound); this.game.shake(0.5, 6); this.react(this.player.x, this.player.y, { r: 9999, look: false, me: true }); },
  shake(t = 0.3, amp = 3) { this.game.shake(t, amp); this.react(this.player.x, this.player.y, { r: 9999, hop: amp >= 4 ? 2 : 1.2, emote: false, look: false, some: 0.6 }); },
  flash(color = "#ffffff", t = 0.6) { this.flashCol = color; this.flashA = t; },
  /** ["sfx", "door" | "locked" | "gate" | "bang" | "growl" | "page" | "item" | "save" | "sting" | "heartbeat" | "chime" | "scream" | "radio" | "gunfire" | "hum"] */
  sfx(name, vol = 0.6) { const A = this.audio; if (typeof A[name] === "function") A[name](this.game.sound, vol); else this.game.sound.play(name, vol); },
  fade(dir, t = 0.6) { if (dir === "out") return this.fadeOut(t); this.fadeTo = 0; this.fadeSpeed = 1 / Math.max(0.05, t); return this.wait(t); },
  save() { return this.savePrompt(); },
  /** ["autosave"] — lưu lặng lẽ (đầu chương / trước trận lớn) */
  autosave() { this.save(); this.S.saves--; },
  /** ["end", { title, text }] — hết chương */
  end(info) { this.complete(info); return STOP; },
  /** ["ending", "good" | "normal" | "bad_alone" | "bad_sacrifice", { title, text, lines }] — kết thúc câu chuyện */
  ending(kind, info) { this.finale(kind, info); return STOP; },

  // ================================================================ 9.2: XE CỘ · PHÁ TƯỜNG · CỔNG · BẮN · MÁU ME · ĐIỆN
  /** ["car", "key", "van"|"pickup"|"truck"|"ambulance"|"jeep"|"sedan", điểm | [cột, hàng], góc độ (0 = sang phải, 90 = xuống), { color, lights, siren, flood (độ), hp, solid, ghost }] */
  car(key, kind, at, deg = 0, o = {}) {
    const q = this.atXY(at);
    const v = new Vehicle(this, key, kind, q.x + (o.dx ?? 0), q.y + (o.dy ?? 0), (deg * Math.PI) / 180, { ...o, flood: o.flood != null ? (o.flood * Math.PI) / 180 : null });
    if (o.engine) v.engineOn = true;
    this.cars.push(v);
  },
  carGone(key) { const v = this.findCar(key); if (!v) return; v.stop(); v.removeSolid(); this.cars = this.cars.filter((c) => c !== v); },
  /** ["carPath", "key", [[cột, hàng, tốc độ?, [lệnh khi tới]?], ...], { wait, ghost, lights, max }] — xe tự chạy theo đường (kịch bản) */
  carPath(key, pts, o = {}) {
    const v = this.findCar(key);
    if (!v) return;
    v.removeSolid(); v.driver = "ai"; v.engineOn = true;
    if (o.ghost !== undefined) v.ghost = o.ghost;
    if (o.lights !== undefined) v.lights = o.lights;
    v.path = pts.map(([c, r, sp, fn, rr]) => ({ x: c * T + T / 2, y: r * T + T / 2, v: sp ?? 170, r: rr, fn: typeof fn === "function" ? fn : fn ? () => OPS.bg.call(this, fn) : null }));
    if (o.wait === false) return;
    return new Promise((res) => { let done = false; const fin = () => { if (!done) { done = true; res(); } }; v.onPath = fin; this.timers.push({ t: o.max ?? 25, res: fin }); });
  },
  /** ["carDrive", "key"] — người chơi lên xe và lái (WASD / cần gạt = hướng muốn đi, SPACE = phanh tay) */
  carDrive(key) {
    const v = this.findCar(key);
    if (!v) return;
    v.removeSolid(); v.driver = "player"; v.engineOn = true; v.lights = true; v.ghost = false; v.path = null;
    const p = this.player; p.inCar = v; p.x = v.x; p.y = v.y;
    this.audio.ignition?.(this.game.sound);
  },
  /** ["carExit", "key"] — bước ra khỏi xe (ra phía có chỗ trống) */
  carExit(key) {
    const v = this.findCar(key), p = this.player;
    if (!v) return;
    if (p.inCar === v) p.inCar = null;
    v.driver = null; v.input.dx = v.input.dy = 0;
    for (const side of [-1, 1, 0]) {
      const [x, y] = side ? v.pt(4, side * (v.W / 2 + 9)) : v.pt(-v.L / 2 - 10, 0);
      if (this.world.walkable(x, y, 5)) { p.x = x; p.y = y; break; }
    }
    p.vx = p.vy = 0;
    v.addSolid();
  },
  /** ["carWait", "key", { kills, below (máu % dưới mức), secs, dead }] — chờ tới khi đủ điều kiện (cái nào tới trước) */
  async carWait(key, o = {}) {
    const v = this.findCar(key);
    if (!v) return;
    let t = 0;
    const lock = this.lockInput;
    if (v.driver === "player") this.lockInput = false;   // 9.3: đang chờ thì người chơi phải lái được (trước đây bị khóa cả đoạn)
    try { await OPS.carWaitLoop.call(this, v, o); } finally { this.lockInput = lock; }
  },
  async carWaitLoop(v, o) {
    let t = 0;
    while (!this.aborted) {
      if (o.kills != null && v.kills >= o.kills) return;
      if (o.below != null && v.hp / v.maxHp <= o.below) return;
      if (o.dead && v.dead) return;
      if (o.x != null && v.x >= o.x) return;
      if (o.secs != null && t >= o.secs) return;
      if (o.near && (v.x - o.near[0] * T - 8) ** 2 + (v.y - o.near[1] * T - 8) ** 2 < (o.r ?? 40) ** 2) return;
      await this.wait(0.1); t += 0.1;
    }
  },
  /** 9.3 ["crashFx", "key"] — cú tông kết liễu: mảnh vỡ, kính vỡ, lửa, xe xoay ngang */
  crashFx(key) {
    const v = this.findCar(key), g = this.game;
    if (!v) return;
    const [fx, fy] = v.pt(v.L / 2, 0);
    g.pfx?.burst(fx, fy, v.ang, 34, ["#fff4c8", "#ffd27a", "#ff7a2a", "#ff4a1a"]);
    g.pfx?.burst(fx, fy, v.ang + Math.PI, 18, ["#9aa4ae", "#d8e4ee", "#5a6066"]);
    g.pfx?.burst(v.x, v.y, -Math.PI / 2, 22, ["#3a3a3a", "#5a5a5a", "#222"]);
    g.pfx?.impact?.(0.2);
    this.flashCol = "#fff4e0"; this.flashA = 0.7;
    this.audio.bang?.(g.sound); this.audio.crash?.(g.sound, 1); OPS.sfx.call(this, "explosion", 0.7);
    v.av = (Math.random() < 0.5 ? -1 : 1) * 3.2; v.vx *= 0.55;
    for (const e of g.enemies) if (!e.dead && (e.x - fx) ** 2 + (e.y - fy) ** 2 < 60 * 60) { const a = Math.atan2(e.y - fy, e.x - fx); g.damageEnemy?.(e, 99, a, 420, { noNum: true }); }
  },
  /** 9.3: lao xe đường ray: vệt gió tốc độ dọc màn hình + rung nhẹ theo vận tốc */
  drawSpeed(c, W, H) {
    const v = this.player?.inCar;
    const sp = v?.rail && !v.dead ? Math.abs(v.vx) : 0;
    this.spK = (this.spK ?? 0) + ((sp > 40 ? Math.min(1, sp / 170) : 0) - (this.spK ?? 0)) * 0.08;
    if (this.spK < 0.03) return;
    const now = performance.now(), dt = Math.min(0.05, (now - (this.spT ?? now)) / 1000); this.spT = now;
    this.speedL ??= Array.from({ length: 30 }, () => ({ x: Math.random() * W, y: Math.random() * H, l: 20 + Math.random() * 60, s: 0.6 + Math.random() * 0.8 }));
    const dir = v?.rail?.dir ?? 1;
    c.save(); c.globalCompositeOperation = "lighter";
    for (const L of this.speedL) {
      L.x -= dir * (500 + 900 * this.spK) * L.s * dt;
      if (L.x < -L.l || L.x > W + L.l) { L.x = dir > 0 ? W + Math.random() * 40 : -Math.random() * 40; L.y = Math.random() * H; }
      const edge = Math.abs(L.y - H / 2) / (H / 2);   // giữa màn hình thưa, rìa dày
      const a = this.spK * 0.38 * (0.25 + edge * 0.75);
      c.fillStyle = `rgba(230,235,255,${a})`; c.fillRect(L.x, L.y | 0, L.l * this.spK, 1);
    }
    c.restore();
    // viền tối hai bên như ống kính lia nhanh
    const gr = c.createLinearGradient(0, 0, W, 0), k = 0.28 * this.spK;
    gr.addColorStop(0, `rgba(0,0,0,${k})`); gr.addColorStop(0.18, "rgba(0,0,0,0)"); gr.addColorStop(0.82, "rgba(0,0,0,0)"); gr.addColorStop(1, `rgba(0,0,0,${k})`);
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
  },
  /** 9.3 ["lastFight", { hold }] — đánh tới cùng: chờ tới khi HẾT SẠCH ĐẠN, hoặc bị vây kín (đủ nhiều con sát bên trong 1 lúc) / máu cạn */
  async lastFight(o = {}) {
    const p = this.player, lock = this.lockInput;
    this.lockInput = false;
    let crowdT = 0;
    while (!this.aborted) {
      await this.wait(0.15);
      const w = p.weapon, type = w ? ammoTypeOf(w) : null;
      const left = (w?.ammo ?? 0) + (type ? (AMMO.pool?.[type] ?? 0) : 0);
      if (left <= 0 && !w?.reloading) { this.S.flags.het_dan = true; break; }
      let near = 0;
      for (const e of this.game.enemies) if (!e.dead && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 38 * 38) near++;
      crowdT = near >= (o.crowd ?? 6) ? crowdT + 0.15 : Math.max(0, crowdT - 0.3);
      if (crowdT >= (o.hold ?? 1.6) || p.hp <= 1) { this.S.flags.het_dan = false; break; }
    }
    this.lockInput = lock;
  },
  carHurt(key, n = 10) { const v = this.findCar(key); if (v) v.hp = Math.max(0, v.hp - n); },
  carBoom(key) { this.findCar(key)?.explode(); },
  /** ["carSet", "key", { lights, siren, engineOn, armor, maxV, flood (độ), driver, vx, vy }] */
  carSet(key, o = {}) {
    const v = this.findCar(key);
    if (!v) return;
    const q = { ...o };
    if (q.flood != null) q.flood = (q.flood * Math.PI) / 180;
    if (q.flood === false) q.flood = null;
    Object.assign(v, q);
    if (o.engineOn === false) { v.eng?.stop(); v.eng = null; }
  },
  /** ["breach", cột0, hàng0, cột1, hàng1, hướng độ] — phá thủng tường: gạch đá văng, bụi mù, rung mạnh */
  breach(c0, r0, c1, r1, deg = 0, quiet = false) {
    const x0 = c0 * T, y0 = r0 * T, x1 = (c1 + 1) * T, y1 = (r1 + 1) * T;
    this.world.breach(x0, y0, x1, y1);
    this.furn = this.furn.filter((F) => this.world.furniture.includes(F.f));
    this.nav = null;
    if (quiet) return;
    const a = (deg * Math.PI) / 180, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, pf = this.game.pfx;
    for (let i = 0; i < 4; i++) pf?.burst(cx + rand(-8, 8), cy + rand(-8, 8), a, 24, ["#5a5650", "#7a7268", "#3a3a3c", "#a89878", "#2a2622"]);
    for (let i = 0; i < 14; i++) pf?.smoke.push({ x: cx + rand(-14, 14), y: cy + rand(-10, 10), vx: Math.cos(a) * rand(10, 60), vy: Math.sin(a) * rand(10, 40) - rand(4, 14), r: rand(4, 7), gr: rand(10, 20), t: 0, life: rand(1.5, 3), a: rand(0.3, 0.45), col: "#a09888" });
    this.audio.crash?.(this.game.sound, 1.3); this.audio.metal?.(this.game.sound, 0.7);
    this.game.shake(0.7, 8); pf?.impact(0.08);
    this.flashCol = "#fff0d8"; this.flashA = 0.4;
    this.react(cx, cy, { r: 9999, hop: 2.5, me: true });
  },
  /** ["gateTiles", cột0, hàng, cột1, hướng độ, lực] — cổng sắt vẽ trên bản đồ (ký tự "!") bị húc tung: 2 cánh văng ra */
  gateTiles(c0, r, c1, deg = 90, sp = 240, quiet = false) {
    const x0 = c0 * T, y0 = r * T, x1 = (c1 + 1) * T, y1 = (r + 1) * T;
    this.world.def.noRubble = true; this.world.breach(x0, y0, x1, y1); this.world.def.noRubble = false;
    this.furn = this.furn.filter((F) => this.world.furniture.includes(F.f));
    this.nav = null;
    if (quiet) return;
    const g = new Gate(this, x0, y1 - 2, x1 - x0);
    g.key = `tiles${c0}`; this.gates.push(g);
    OPS.gateBreak.call(this, g.key, deg, sp);
  },
  /** ["shutter", "key", cột, hàng0, hàng1, mở 0..1] — cửa cuốn chống cháy chắn ngang hành lang */
  shutter(key, col, r0, r1, open = 0) { this.shutters = this.shutters.filter((q) => q.key !== key); this.shutters.push(new Shutter(this, key, col, r0, r1, open)); },
  /** ["shutterTo", "key", mở 0..1, tốc độ] — kéo lên / hạ xuống (tốc độ: phần / giây; 0 = đóng sập) */
  shutterTo(key, open, sp = 1.5) {
    const q = this.shutters.find((x) => x.key === key);
    if (!q) return;
    q.to = open; q.sp = sp;
    this.audio.gate?.(this.game.sound);
  },
  /** ["mist", ref | điểm | [cột, hàng], giây] — xịt thuốc khử trùng: sương trắng phủ kín */
  mist(at, secs = 1.5) {
    const q = this.atXY(at), pf = this.game.pfx;
    this.audio.spray?.(this.game.sound, secs);
    const n = Math.round(secs * 12);
    for (let i = 0; i < n; i++) this.timers.push({ t: i / 12, res: () => pf?.smoke.push({ x: q.x + rand(-10, 10), y: q.y - rand(2, 10), vx: rand(-20, 20), vy: rand(-14, 2), r: rand(3, 5), gr: rand(10, 18), t: 0, life: rand(1.4, 2.6), a: rand(0.25, 0.4), col: "#dfe8e4" }) });
  },
  /** ["block", cột0, hàng0, cột1, hàng1] — chặn vô hình (không cho đi qua) */
  block(c0, r0, c1, r1) { this.world.solids.push({ x: c0 * T, y: r0 * T, w: (c1 - c0 + 1) * T, h: (r1 - r0 + 1) * T, wall: true, low: true }); this.world.buildGrid(); this.nav = null; },
  /** ["gate", "key", cột, hàng, số ô] — cổng sắt đóng kín (chặn đường) */
  gate(key, c, r, cols) { const g = new Gate(this, c * T, r * T + T - 2, cols * T); g.key = key; this.gates.push(g); },
  /** ["gateBreak", "key", hướng độ, lực] — cổng bị húc tung */
  gateBreak(key, deg = 90, sp = 220) {
    const g = this.gates.find((q) => q.key === key);
    if (!g) return;
    g.smash((deg * Math.PI) / 180, sp);
    this.game.shake(0.6, 7); this.game.pfx?.impact(0.07); this.flashCol = "#ffffff"; this.flashA = 0.35;
    this.react(g.x + g.w / 2, g.y, { r: 9999, hop: 2.5, me: true });
  },
  /** ["fire", "ai", đích (ref người | "car:key" | điểm | [cột, hàng]), số phát, { every, dmg, spread, vol, kill }] — bắn một loạt (kịch bản) */
  async fire(ref, at, n = 6, o = {}) {
    const sh = this.npcs.find((q) => !q.dead && !q.gone && (q.o.key === ref || q.o.def.char === ref));
    if (!sh) return;
    sh.arm = "gun";
    sh.combat ??= { hp: 99, cd: 99, ammo: 30, reload: 0, down: 0, swing: 0, shot: null, alert: 1, aim: 0, warned: false, flashT: 0, stuck: 0, side: 1, kick: 0, swingA: 0 };
    sh.combat.rifle = true;
    for (let i = 0; i < n && !this.aborted; i++) {
      const tg = this.atXY(at, true), C = sh.combat;
      const sx = sh.x + (tg.x < sh.x ? -6 : 6), sy = sh.y - 12;
      const tx = tg.x + rand(-(o.spread ?? 8), o.spread ?? 8), ty = tg.y - (tg.car ? 6 : 12) + rand(-(o.spread ?? 8), o.spread ?? 8) * 0.6;
      const a = Math.atan2(ty - sy, tx - sx);
      sh.faceLeft = tx < sh.x; C.alert = 2; C.aim = a; C.kick = 1; C.flashT = 0.05;
      const mx = sx + Math.cos(a) * 14, my = sy + Math.sin(a) * 14;
      this.tracers.push({ x0: mx, y0: my, x1: tx, y1: ty, t: 0, life: 0.07 });
      this.game.pfx?.muzzle(mx, my, a, 1.1, true);
      this.audio.gun?.("rifle", o.vol ?? 0.7);
      if (tg.car) {
        tg.car.hp = Math.max(o.minHp ?? 0, tg.car.hp - (o.dmg ?? 1.5));
        this.game.pfx?.burst(tx, ty, a + Math.PI, 3, ["#ffd890", "#c8c8c0", "#5a5a60"]);
        if (Math.random() < 0.3) this.audio.glass?.(this.game.sound, 0.35); else this.audio.bang?.(this.game.sound);
        tg.car.blood = Math.min(3, tg.car.blood + 0.06);
      } else if (tg.npc) {
        this.game.pfx?.hit(tx, ty, a, false); this.game.blood?.spray("red", tg.npc.x, tg.npc.y, 12, a, 5, 0.9);
      } else this.game.pfx?.burst(tx, ty, a + Math.PI, 2, ["#c8c0a0", "#6a6a70"]);
      this.timers.push({ t: 0.06, res: () => { C.kick = 0; C.flashT = 0; } });
      await this.wait(o.every ?? 0.09);
    }
    this.timers.push({ t: 1.2, res: () => { if (sh.combat) sh.combat.alert = 0; } });
  },
  /** ["gibs", ref | điểm | [cột, hàng], số mảnh, lực] — thịt nát văng tung tóe */
  gibs(at, n = 12, power = 1) { const q = this.atXY(at); this.gore.burst(q.x, q.y, 10, -Math.PI / 2, n, power, Math.PI * 2); this.audio.splat?.(this.game.sound, 0.8); },
  /** ["feed", ref, giây, { n }] — bị xâu xé: thịt, máu văng từng nhịp, tiếng nhai, co giật */
  feed(ref, secs = 3) {
    const n = this.npcs.find((q) => q.o.key === ref || q.o.def.char === ref);
    if (!n) return;
    const beats = Math.round(secs / 0.32);
    n.convulse = 1;
    this.gore.decals?.addPool("red", n.x + 4, n.y + 1, 2.2, secs);
    for (let i = 0; i < beats; i++) this.timers.push({ t: i * 0.32 + rand(0, 0.12), res: () => {
      if (this.aborted) return;
      this.gore.burst(n.x + rand(-6, 6), n.y, rand(4, 10), rand(0, Math.PI * 2), 2 + ((Math.random() * 3) | 0), 0.55, 2.5, ["meat", "meat", "gut", "skin", "cloth"]);
      if (i % 2 === 0) this.audio.tear?.(this.game.sound, 0.6);
    } });
    this.timers.push({ t: secs, res: () => { n.convulse = 0; } });
  },
  /** ["lightsOn", { from: [cột, hàng], gap, dark }] — đèn bật lần lượt từ gần tới xa (đèn tuýp mồi sáng tách tách) */
  async lightsOn(o = {}) {
    const w = this.world, f = o.from ? { x: o.from[0] * T + 8, y: o.from[1] * T + 8 } : this.player;
    const lamps = w.lamps.slice().sort((a, b) => (a.x - f.x) ** 2 + (a.y - f.y) ** 2 - ((b.x - f.x) ** 2 + (b.y - f.y) ** 2));
    this.audio.breaker?.(this.game.sound);
    if (o.dark != null) this.darkTo = o.dark;
    for (const L of lamps) {
      if (this.aborted) return;
      L.mode = "start"; L.st = 0;
      this.audio.tubeStart?.(this.game.sound, 0.5);
      await this.wait(o.gap ?? 0.16);
    }
  },
  /** ["lamp", cột, hàng, { r, color, mode, a }] — thêm 1 bóng đèn */
  lamp(c, r, o = {}) { this.world.lamps.push({ x: c * T + 8, y: r * T + 8, r: o.r ?? 80, color: o.color ?? "#f4f0e0", mode: o.mode ?? "on", seed: (c * 7 + r * 13) % 97, a: o.a ?? 0.85, on: o.mode !== "off" }); },
  /** ["darkTo", mức] — trời / phòng sáng dần (hoặc tối dần) tới mức này */
  darkTo(a) { this.darkTo = a; },
  /** ["shove", ai, "left"|"right", lực] — người này xô bật đám zombie phía trước (cận chiến tay không / vai) */
  shove(ref, dir = "left", k = 1) {
    const n = this.findNpc(ref);
    if (!n) return;
    const sx = dir === "left" ? -1 : 1, g = this.game;
    n.faceLeft = sx < 0; lifeHop(n.life, 2);
    n.shoveT = 0.18;
    let hit = 0;
    for (const e of g.enemies) {
      if (e.dead || !e.story) continue;
      const dx = e.x - n.x, dy = e.y - n.y;
      if (dx * sx < -6 || Math.abs(dx) > 44 * k || Math.abs(dy) > 30) continue;
      e.kx += sx * (220 + Math.random() * 120) * k; e.ky += rand(-40, 40); e.stun?.(0.5); hit++;
      g.pfx?.hit(e.cx, e.cy, sx > 0 ? 0 : Math.PI, false);
    }
    g.shake(0.15, 2 + hit * 0.3); this.audio.thump?.(90, 40, 0.18, 0.6); this.audio.flesh?.(0.7);
    if (hit) g.pfx?.impact(0.04);
  },
  /** ["wallHold", ai | null, cột, "left"|"right"] — 1 người đứng chặn: zombie phía bên kia KHÔNG vượt qua được, dồn ứ lại (null = buông) */
  wallHold(ref, col, side = "left") {
    for (const W of this.walls) if (W.n) W.n.shield = false;
    if (!ref) { this.walls = []; return; }
    const n = this.findNpc(ref);
    if (!n) return;
    n.shield = true; n.faceLeft = side === "left"; n.life.look = null; n.life.glance = 0;
    this.walls = [{ n, x: col * T + T / 2, side, band: this.def?.overlook ? 40 : 56 }];   // 9.3: hành lang có lan can: chỉ chặn ở khe hẹp (phía dưới đã có rào chắn)
  },
  /** 9.3 ["steelDoor", "D"] — biến cửa ở mốc này thành cửa cuốn thép (đèn xoay, mở từ từ) */
  steelDoor(at) { const m = this.world.markers[at]; if (!m) return; this.props = this.props.filter((q) => q.key !== at); const d = new SteelDoor(this, m); d.key = at; this.props.push(d); },
  /** 9.3 ["doorAlarm", "D"] — cửa thép bắt đầu chạy: đèn xoay, giật mình 1 cái */
  doorAlarm(at) { this.prop(at)?.startAlarm(); this.playSfx("gate", 0.5); this.game.shake(0.3, 2.5); },
  /** 9.3 ["doorOpen", "D", giây] — cửa thép cuốn lên dần trong ngần ấy giây */
  doorOpen(at, sec = 30) { this.prop(at)?.open(sec); },
  /** 9.3 ["breakerPanel", "2"] — tủ cầu dao tổng gắn tường ở mốc này */
  breakerPanel(at) { const m = this.world.markers[at]; if (!m) return; this.props = this.props.filter((q) => q.key !== at); const b = new BreakerPanel(this, m, this.test("co_dien")); b.key = at; this.props.push(b); },
  /** 9.3 ["breaker", "on" | "off" | "spark"] — gạt cầu dao / bật ngược tóe lửa */
  breaker(state) { for (const q of this.props) if (q instanceof BreakerPanel) q.set(state); },
  /** 9.3 ["lastStand", ai, giây] — buông chặn rồi vẫn vật lộn: đấm, hất, bị cắn, lùi từng bước, rồi mới gục */
  async lastStand(ref, secs = 5) {
    const n = this.findNpc(ref), g = this.game;
    if (!n) return;
    n.shield = true; this.stand = n;
    const yells = ["RA!!", "CÒN ĐỨA NÀO NỮA!!", "CHƯA ĐÂU!!", "...ĐI ĐI MÀ..."];
    let t = 0, k = 0;
    while (t < secs && !this.aborted && !n.dead) {
      let z = null, bd = 36 * 36;
      for (const e of g.enemies) { if (e.dead || !e.story) continue; const d = (e.x - n.x) ** 2 + (e.y - n.y) ** 2; if (d < bd) { bd = d; z = e; } }
      if (z) {
        n.faceLeft = z.x < n.x; n.shoveT = 0.2; lifeHop(n.life, 1.5);
        const a = Math.atan2(z.y - n.y, z.x - n.x);
        g.damageEnemy?.(z, k % 3 === 2 ? 99 : 2, a, 300, { noNum: true });
        g.shake(0.12, 2); this.audio.thump?.(90, 40, 0.18, 0.6); this.audio.flesh?.(0.7);
      } else { n.faceLeft = !n.faceLeft; }
      if (k % 3 === 1) {   // bị cắn: máu, khựng, lùi một bước
        OPS.bleed.call(this, ref, 0.5); OPS.convulse.call(this, ref, 0.2);
        this.world.moveBody(n, n.faceLeft ? 3 : -3, 0, 4);
        this.playSfx("tear", 0.5);
      }
      if (k % 3 === 0) OPS.shout.call(this, ref, yells[Math.min(yells.length - 1, (k / 3) | 0)], 1.2);
      k++;
      const step = Math.max(0.3, 0.55 - k * 0.02) + Math.random() * 0.12;   // càng về sau càng đuối, đòn chậm & yếu đi
      await this.wait(step); t += step;
    }
    n.shield = false; this.stand = null;
  },
  /** 9.3 ["wallLook", giây] — người đang chặn ngoảnh lại phía sau một lúc (vẫn giữ chặn) */
  wallLook(t = 2) { for (const W of this.walls) W.backT = t; },
  /** 9.3 ["fleeAll", "điểm", { speed, stagger }] — mọi người trong phòng (kể cả bạn đi cùng) bỏ chạy ra 1 cửa, trừ người đang chặn */
  fleeAll(at, o = {}) {
    const hold = new Set(this.walls.map((W) => W.n));
    const ids = this.npcs.filter((n) => !n.dead && !n.leaving && !hold.has(n)).sort((A, B) => B.x - A.x).map((n) => n.o.key);
    OPS.flee.call(this, ids, at, { speed: 125, stagger: 0.22, ...o, party: true });
  },
  /** ["bg", [lệnh...]] — chạy song song một chuỗi lệnh (không khóa người chơi; đổi phòng thì tự dừng) */
  bg(steps) {
    const m = this.mapId;
    (async () => {
      for (const st of steps) {
        if (this.aborted || this.ended || this.mapId !== m) return;
        if (typeof st === "function") { await st(this); continue; }
        if (!Array.isArray(st)) continue;
        const [op, ...a] = st, fn = OPS[op];
        if (!fn) continue;
        const r = fn.apply(this, a);
        if (r && typeof r.then === "function") await r;
      }
    })().catch((e) => console.error("Lỗi kịch bản (bg)", e));
  },
  /** ["povTake", "id", [vũ khí...], { đạn }] — chuyển sang điều khiển 1 người khác (giữ lại đồ của nhân vật chính để trả lại sau) */
  povTake(id, weapons = null, ammo = null) {
    const p = this.player;
    this.povBack ??= { weapons: p.weapons.slice(), slot: p.slot, ammo: { ...(AMMO.pool ?? {}) }, hp: p.hp, hero: this.S.hero ?? "me", party: this.S.party.slice() };
    this.become(id, false);
    if (weapons) OPS.loadout.call(this, weapons, ammo);
  },
  /** ["povReturn"] — trở lại làm nhân vật chính */
  povReturn() {
    const B = this.povBack, p = this.player;
    if (!B) return;
    this.povBack = null;
    p.inCar = null; p.onRoof = null; p.hidden = false;
    this.become(B.hero, false);
    p.weapons = B.weapons; p.slot = B.slot; p.hp = Math.max(1, B.hp);
    if (AMMO.pool) Object.assign(AMMO.pool, B.ammo);
    this.S.party = B.party;
  },
  /** ["roof", "key" | null] — leo lên nóc xe (đứng trên đó bắn, không đi được) */
  roof(key) {
    const p = this.player, v = key ? this.findCar(key) : null;
    if (p.onRoof) p.onRoof.roofer = false;
    if (!v) { p.onRoof = null; return; }
    if (p.inCar === v) { p.inCar = null; v.driver = null; }
    if (!v.box) v.addSolid();
    if (v.dead) { v.ang = Math.cos(v.ang) >= 0 ? 0 : Math.PI; v.av = 0; v.vx = v.vy = 0; v.removeSolid?.(); v.addSolid(); }   // 9.3: xe nằm ngang hẳn cho rõ nóc
    p.onRoof = v; v.roofer = true; p.roofDx = 0;
    p.x = v.x; p.y = v.y - v.Hh + 2; p.vx = p.vy = 0;
  },
  /** ["noDie", true|false] — cảnh diễn: người chơi không chết (máu tụt tới 1 thì dừng) */
  noDie(on = true) { this.noDie = !!on; },
  /** ["hideMe", true|false] — giấu người chơi (đã có diễn viên thay thế trong cảnh) */
  hideMe(on = true) { this.player.hidden = !!on; },
  /** ["npcHere", "id", { key, pose, dx, dy }] — đặt 1 người đúng chỗ người chơi đang đứng (để diễn thay) */
  npcHere(id, o = {}) {
    const p = this.player, d = this.ch.maps[this.mapId];
    const n = new StoryNPC({ id: `${this.mapId}:${o.key ?? id}`, key: o.key ?? id, def: { type: "npc", char: id, face: p.facingLeft ? "left" : "right" }, mk: { col: 0, row: 0 }, spot: { x: p.x, y: p.y }, cx: p.x, cy: p.y, t: 0 }, p.x + (o.dx ?? 0), p.y + (o.dy ?? 0), this.game.actorSprites.get(id));
    n.o.npc = n;
    if (o.pose) { n.pose = o.pose; n.poseK = 1; n.poseTo = 1; }
    this.npcs.push(n); this.objs.push(n.o);
    void d;
  },
  /** ["railHorde", "key" | null, { every: [a, b], burst: [a, b], ahead, y0, y1, runners, max, ramp }] — zombie đổ ra liên tục quanh chiếc xe (đoạn Duy) */
  railHorde(key, o = {}) { this.rh = key ? { key, t: 0, next: 0.2, every: o.every ?? [0.6, 1.1], burst: o.burst ?? [2, 4], ahead: o.ahead ?? 360, y0: o.y0 ?? 0, y1: o.y1 ?? 9999, runners: o.runners ?? 0.25, max: o.max ?? 34, ramp: o.ramp ?? 0, around: !!o.around, tag: o.tag ?? "rail" } : null; },
  /** ["sicAll", tag, ref] — tất cả zombie có tag lao vào 1 người */
  sicAll(tag, ref) { OPS.sic.call(this, tag, ref); },
};

/** 33 bạn cùng lớp (không tính người chơi, thầy Tuấn, Áo Trắng) */
const CLASS33 = new Set(["trung", "phong", "thiennhan", "quoctien", "thanhxuan", "tingo", "tando", "quocviet", "khaihoan", "ducdung", "quoccuong", "dangkhoa",
  "duy", "truonggiang", "vinhthinh", "ducanh", "tiendat", "trongkhoa", "tuankiet", "congnguyen", "trongtri", "tuananh", "lethinh", "quyet", "ductien",
  "vanvinh", "nhathuy", "nhu", "ngan", "hoaibao", "quison", "minhthat", "dinhtrong"]);
/** 4 người chết ở chương 2 (đổi người nếu người chơi điều khiển trúng 1 trong số họ) */
export const VICTIMS = ["minhthat", "quocviet", "vanvinh", "congnguyen"];
export const VICTIM_SPARE = ["tiendat", "khaihoan"];
export function victimsOf(G) {
  if (G?.victims) return G.victims;
  const v = VICTIMS.slice(), spare = VICTIM_SPARE.filter((x) => x !== G?.pov);
  const i = v.indexOf(G?.pov);
  if (i >= 0) v[i] = spare[0];
  return v;
}

// =====================================================================================
//  HÌNH VẼ VẬT PHẨM NHỎ TRÊN SÀN
// =====================================================================================
export function drawItemSprite(c, kind, x, y, t) {
  const R = (col, a, b, w, h) => { c.fillStyle = col; c.fillRect(x + a, y + b, w, h); };
  R("rgba(0,0,0,0.35)", -5, 1, 10, 2);
  const bob = Math.round(Math.sin(t * 2.5));
  y += bob - 1;
  switch (kind) {
    case "key": R("#2a2010", -5, -4, 11, 5); R("#e8c040", -4, -3, 4, 3); R("#e8c040", 0, -2, 5, 1); R("#e8c040", 3, -2, 1, 2); R("#fff0a0", -4, -3, 1, 1); break;
    case "card": R("#101418", -5, -5, 10, 7); R("#e8eef2", -4, -4, 8, 5); R("#3a7ac8", -4, -4, 8, 1); R("#8a96a0", -3, -1, 4, 1); break;
    case "bandage": R("#3a3a3a", -4, -5, 9, 7); R("#f0ece0", -3, -4, 7, 5); R("#d84040", -1, -4, 2, 5); R("#d84040", -3, -2, 7, 1); break;
    case "medkit": R("#2a0a0a", -5, -7, 11, 9); R("#d83030", -4, -6, 9, 7); R("#ffffff", -1, -5, 2, 5); R("#ffffff", -3, -3, 6, 1); break;
    case "can": R("#1a1a1a", -3, -7, 6, 9); R("#7a4a2a", -2, -6, 4, 7); R("#c8a060", -2, -4, 4, 2); R("#d0d0d0", -2, -7, 4, 1); break;
    case "paper": R("#2a2820", -4, -4, 9, 6); R("#e8e4d4", -3, -3, 7, 4); R("#8a8678", -2, -2, 5, 1); R("#8a8678", -2, 0, 3, 1); break;
    case "photo": R("#1a1814", -4, -5, 9, 7); R("#f0ece0", -3, -4, 7, 5); R("#6a8ab0", -2, -3, 5, 2); R("#c89a6a", -2, -1, 5, 1); break;
    case "umbrella": R("#14181c", -6, -6, 12, 4); R("#2a4a7a", -5, -5, 10, 2); R("#4a6a9a", -4, -5, 4, 1); R("#2a2a30", 0, -3, 1, 5); R("#2a2a30", -1, 1, 2, 1); break;
    case "lunchbox": R("#1a1410", -5, -5, 10, 7); R("#e8a8b8", -4, -4, 8, 5); R("#f8d8e0", -4, -4, 8, 1); R("#c87890", -1, -4, 2, 5); break;
    case "bracelet": R("#2a3038", -3, -3, 7, 4); R("#c8d8e8", -2, -2, 5, 2); R("#ffffff", 0, -3, 1, 1); R("#a6ecff", 0, -2, 1, 1); break;
    case "radio": R("#0a0a0c", -4, -7, 8, 9); R("#3a3a40", -3, -6, 6, 7); R("#8a8a96", -2, -5, 4, 2); R("#ff4040", 1, -2, 1, 1); R("#2a2a30", 2, -10, 1, 4); break;
    case "chalk": R("#2a2420", -4, -2, 8, 3); R("#e84040", -3, -1, 6, 1); break;
    case "pills": R("#1a1a1a", -3, -6, 6, 8); R("#e8e8e8", -2, -5, 4, 6); R("#3a8ac8", -2, -3, 4, 2); break;
    case "journal": R("#1a0e08", -5, -5, 11, 7); R("#6a3a20", -4, -4, 9, 5); R("#e8e0c8", -4, -4, 4, 5); R("#d84040", 2, -6, 1, 4); break;
    case "gun": R("#0a0a0c", -6, -4, 12, 5); R("#4a4a52", -5, -3, 10, 2); R("#3a3a40", -4, -1, 3, 3); R("#8a8a96", -5, -3, 6, 1); break;
    case "rifle": R("#0a0a0c", -8, -4, 16, 5); R("#4a4a52", -7, -3, 14, 2); R("#5a3a22", -8, -3, 4, 3); R("#3a3a40", -1, -1, 2, 3); break;
    case "phone": R("#0a0a0c", -3, -6, 6, 9); R("#3a6aa8", -2, -5, 4, 6); break;
    case "pipe": R("#1a1a1c", -7, -3, 14, 3); R("#8a8e94", -6, -2, 12, 1); break;
    default: R("#e8c040", -2, -3, 4, 4);
  }
}

function makeGrain(w, h) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const g = cv.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  for (let i = 0; i < w * h; i++) { const on = Math.random() < 0.18; const v = Math.random() < 0.5 ? 0 : 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = on ? 255 : 0; }
  g.putImageData(img, 0, 0);
  return cv;
}
