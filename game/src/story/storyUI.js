// =====================================================================================
//  GIAO DIỆN CỐT TRUYỆN (HTML phủ lên canvas)
//    khung HỘI THOẠI có chân dung, gõ chữ từng ký tự · LỰA CHỌN · GIẤY TỜ / BẢNG ĐEN / ĐIỆN THOẠI · TÚI ĐỒ + SỔ GHI CHÉP
//    THẺ TIÊU ĐỀ CHƯƠNG · CHỌN NGƯỜI (chương 2) · BẠN ĐÃ CHẾT · HẾT CHƯƠNG · KẾT THÚC + chữ chạy cuối game
//  Phím: E / Enter / Space = tiếp · ↑↓ (W S) chọn · Esc / Tab đóng. Chuột / chạm cũng được.
// =====================================================================================
import { drawItemSprite } from "./storyRun.js";

const TYPE_SPEED = 52;    // ký tự / giây khi gõ chữ hội thoại (mặc định — đổi được ở màn hình chính)
/** Tùy chọn đọc chữ (lưu trên máy): cỡ chữ & tốc độ chữ hiện */
export const READ_OPTS = {
  key: "siso33.read",
  sizes: [["Vừa", 0.88], ["Lớn", 1], ["Rất lớn", 1.18]],
  speeds: [["Chậm", 30], ["Vừa", TYPE_SPEED], ["Nhanh", 90], ["Hiện ngay", 100000]],
  load() { try { return { size: 1, speed: 1, ...JSON.parse(localStorage.getItem(this.key) ?? "{}") }; } catch { return { size: 1, speed: 1 }; } },
  save(o) { try { localStorage.setItem(this.key, JSON.stringify(o)); } catch { /* bộ nhớ đầy / bị chặn: bỏ qua */ } },
  apply(o = this.load()) { document.documentElement.style.setProperty("--read", String(this.sizes[o.size]?.[1] ?? 1)); },
  speed() { return this.speeds[this.load().speed]?.[1] ?? TYPE_SPEED; },
};

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/** *chữ nghiêng* · **chữ đậm** · [r]chữ đỏ[/r] trong lời thoại */
const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>").replace(/\[r\](.+?)\[\/r\]/gs, '<span class="sr-red">$1</span>').replace(/\n/g, "<br>");

// ---------------------------------------------------------------- KHUÔN MẶT ANIME (khung thoại)
// assets/images/faces/<id>.webp: 3×3 ô, mỗi ô 200px, thứ tự như bảng biểu cảm
export const FACE_KEYS = ["thuong", "vui", "gian", "buon", "so", "ngac", "ngung", "nghi", "tutin"];
// 9.0: nhân vật chính nam có thể có ảnh riêng: assets/images/faces/hero_m.png (3×3 ô, cỡ nào cũng được) — chưa có thì dùng mặt pixel
const OPTIONAL_FACES = new Set(["hero_m"]);
export const ANIME_FACES = new Set(["hero_m", "congnguyen", "dangkhoa", "dinhtrong", "ducanh", "ducdung", "ductien", "duy", "hoaibao", "khaihoan", "lethinh", "minhthat", "ngan", "nhathuy", "nhu", "phong", "quison", "quoccuong", "quoctien", "quocviet", "quyet", "tando", "thanhxuan", "thiennhan", "tiendat", "tingo", "trongkhoa", "trongtri", "truonggiang", "trung", "tuananh", "tuankiet", "vanvinh", "vinhthinh"]);
const FACE_IMG = new Map();
/** Ảnh khuôn mặt của 1 nhân vật (tải 1 lần, dùng lại) */
export function faceImage(id) {
  if (!ANIME_FACES.has(id)) return null;
  let im = FACE_IMG.get(id);
  if (!im) {
    im = new Image(); im.decoding = "async";
    const v = `?v=${window.GAME_VERSION ?? 1}`, base = `assets/images/faces/${id}`;
    im.onerror = () => { im.failed = true; };   // không có ảnh: dùng mặt pixel
    im.src = OPTIONAL_FACES.has(id) ? `${base}.png${v}` : `${base}.webp${v}`;
    FACE_IMG.set(id, im);
  }
  return im.failed ? null : im;
}
/** Tải trước khuôn mặt cả lớp (lúc vào cốt truyện) để lúc nói không bị trống */
export function preloadFaces(ids = ANIME_FACES) { for (const id of ids) faceImage(id); }

/** Màu nhấn riêng cho mỗi người nói (ổn định theo tên): ấm, dịu, dễ đọc trên nền tối */
const ACCENTS = ["#e8c98a", "#9fd0e8", "#e8a0a8", "#b8d89a", "#d0b0f0", "#f0b884", "#8fd8c4", "#e0d090", "#a8b8f0", "#f0a0c8"];
function accentOf(name) { let h = 0; for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) | 0; return ACCENTS[Math.abs(h) % ACCENTS.length]; }

function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }

export class StoryUI {
  constructor(stage, sprites, sound) {
    this.sprites = sprites;
    this.sound = sound;
    this.root = el("section", "story-ui hidden");
    this.root.setAttribute("aria-live", "polite");
    stage.appendChild(this.root);
    // --- hội thoại ---
    this.dlg = el("div", "sd-box hidden");
    this.dlgFace = el("canvas", "sd-face"); this.dlgFace.width = 26; this.dlgFace.height = 24;
    this.dlgName = el("div", "sd-name");
    this.dlgText = el("div", "sd-text");
    this.dlgMore = el("div", "sd-more", "▼");
    this.dlgChoices = el("ol", "sd-choices hidden");
    const body = el("div", "sd-body"); body.append(this.dlgName, this.dlgText, this.dlgChoices);
    this.dlg.append(this.dlgFace, body, this.dlgMore);
    this.dlg.addEventListener("pointerdown", (e) => { if (!e.target.closest(".sd-choices")) this.advance(); });
    // --- giấy tờ ---
    this.note = el("div", "sn-wrap hidden");
    this.noteCard = el("article", "sn-card");
    this.note.appendChild(this.noteCard);
    this.note.addEventListener("pointerdown", () => this.closeNote());
    // --- túi đồ ---
    this.inv = el("div", "si-wrap hidden");
    this.inv.addEventListener("pointerdown", (e) => { if (e.target === this.inv) this.closeInv?.(); });
    // --- tiêu đề chương ---
    this.title = el("div", "st-title hidden");
    // --- chọn người ---
    this.pick = el("div", "sp-wrap hidden");
    // --- màn chết / hết chương / kết ---
    this.over = el("div", "so-wrap hidden");
    // nút túi đồ (điện thoại không có phím Tab)
    this.bag = el("button", "su-bag", "Túi đồ");
    this.bag.type = "button";
    this.bag.addEventListener("pointerdown", (e) => { e.stopPropagation(); this.onBag?.(); });
    // --- chữ trên màn hình (sắc nét, không vẽ vào khung 480px nữa) ---
    this.hud = el("div", "sh-hud");
    this.hName = el("div", "sh-name"); this.hRoom = el("div", "sh-room"); this.hObj = el("div", "sh-obj");
    this.hGun = el("div", "sh-gun"); this.hBan = el("div", "sh-ban"); this.hPrompt = el("div", "sh-prompt hidden"); this.hTimer = el("div", "sh-timer");
    this.hud.append(this.hName, this.hRoom, this.hObj, this.hGun, this.hBan, this.hTimer, this.hPrompt);
    this.hudCache = {};
    this.root.append(this.hud, this.title, this.bag, this.dlg, this.note, this.inv, this.pick, this.over);
    this.cur = null;       // khung đang mở: { kind, resolve, ... }
    // ĐIỆN THOẠI: đang hội thoại thì chạm BẤT KỲ ĐÂU là sang câu tiếp
    this.root.addEventListener("pointerdown", (e) => {
      if (e.target !== this.root) return;
      if (this.cur?.kind === "say") this.advance();
    });
  }

  show() { this.root.classList.remove("hidden"); }
  hide() { this.root.classList.add("hidden"); this.hideAll(); }
  hideAll() {
    for (const e of [this.dlg, this.note, this.inv, this.title, this.over, this.pick, this.recap]) e?.classList.add("hidden");
    this.setPrompt(null);
    clearInterval(this.creditT);
    this.cur = null;
  }
  get busy() { return !!this.cur; }
  /** Cập nhật chữ HUD (chỉ ghi vào DOM khi thay đổi) */
  hudSet(d) {
    const C = this.hudCache;
    const set = (k, node, v, html = false) => { if (C[k] === v) return; C[k] = v; if (html) node.innerHTML = v; else node.textContent = v; node.classList.toggle("hidden", !v); };
    set("name", this.hName, d.name ?? "");
    set("room", this.hRoom, d.room ?? "");
    if (C.obj !== (d.obj ?? "") && d.obj) { this.hObj.classList.remove("new"); void this.hObj.offsetWidth; this.hObj.classList.add("new"); }   // mục tiêu mới: nhấp sáng
    set("obj", this.hObj, d.obj ?? "");
    set("gun", this.hGun, d.gun ?? "", true);
    set("timer", this.hTimer, d.timer ?? "");
    set("ban", this.hBan, d.ban ?? "", true);
    const vis = d.visible ? "1" : "0";
    if (C.vis !== vis) { C.vis = vis; this.hud.classList.toggle("hidden", !d.visible); }
    const quiet = this.cur ? "1" : "0";   // đang hội thoại / đọc giấy: ẩn chữ ở mép dưới cho khỏi đè
    if (C.quiet !== quiet) { C.quiet = quiet; this.hud.classList.toggle("quiet", !!this.cur); }
  }
  /** Câu nói bâng quơ trên đầu người đi cùng: list = [{ text, fx, fy, a }] */
  setBarks(list) {
    this.barkEls ??= [];
    while (this.barkEls.length < list.length) { const d = el("div", "sh-bark"); this.hud.append(d); this.barkEls.push(d); }
    this.barkEls.forEach((d, i) => {
      const b = list[i];
      if (!b) { if (d.style.display !== "none") d.style.display = "none"; return; }
      d.style.display = "";
      if (d.textContent !== b.text) d.textContent = b.text;
      d.style.left = `${(b.fx * 100).toFixed(2)}%`; d.style.top = `${(b.fy * 100).toFixed(2)}%`; d.style.opacity = b.a.toFixed(2);
    });
  }
  /** Lời nhắc [E] ngay trên đồ vật: fx, fy = vị trí theo tỉ lệ khung hình (0..1) */
  setPrompt(txt, fx = 0, fy = 0) {
    const P = this.hPrompt;
    if (!txt) { if (!P.classList.contains("hidden")) P.classList.add("hidden"); this.hudCache.prompt = null; return; }
    if (this.hudCache.prompt !== txt) { this.hudCache.prompt = txt; P.textContent = txt; }
    P.classList.remove("hidden");
    P.style.left = `${(fx * 100).toFixed(2)}%`; P.style.top = `${(fy * 100).toFixed(2)}%`;
  }

  // ---------------------------------------------------------------- CHÂN DUNG
  /** Vẽ phần đầu của nhân vật (frame đứng yên) vào canvas chân dung */
  drawFace(cv, charId, face = "thuong") {
    // có ảnh anime thì vẽ khuôn mặt đúng biểu cảm; chưa tải xong thì chờ rồi vẽ lại
    const im = faceImage(charId);
    // ảnh tùy chọn (nhân vật chính) đang tải: tạm vẽ mặt pixel, tải xong thì vẽ lại bằng ảnh anime
    if (im && OPTIONAL_FACES.has(charId) && !(im.complete && im.naturalWidth)) {
      const want = charId + face;
      im.addEventListener("load", () => { if (this.faceWantPx === want) this.drawFace(cv, charId, face); }, { once: true });
      this.faceWantPx = want;
      return this.drawPixelFace(cv, charId);
    }
    if (im) {
      const k = Math.max(0, FACE_KEYS.indexOf(face));
      this.faceWantPx = null;
      const paint = () => {
        if (this.faceWant !== charId + face) return;
        if (cv.width !== 200) { cv.width = 200; cv.height = 200; }
        const g2 = cv.getContext("2d");
        g2.imageSmoothingEnabled = true; g2.imageSmoothingQuality = "high";
        g2.clearRect(0, 0, 200, 200);
        const cs = (im.naturalWidth || 600) / 3, ins = cs * 0.012;   // ô theo kích thước thật của ảnh (600, 1024...), chừa mép tránh lem vạch lưới
        // 9.0: ảnh hơi ngả trầm cho hợp không khí kinh dị, mép tối dần (nền pastel của ảnh không chói)
        try { g2.filter = "saturate(0.82) contrast(1.06) brightness(0.96)"; } catch { /* trình duyệt cũ */ }
        g2.drawImage(im, (k % 3) * cs + ins, ((k / 3) | 0) * (im.naturalHeight || 600) / 3 + ins, cs - ins * 2, (im.naturalHeight || 600) / 3 - ins * 2, 0, 0, 200, 200);
        try { g2.filter = "none"; } catch { /* bỏ qua */ }
        g2.globalCompositeOperation = "source-atop";
        const vg = g2.createRadialGradient(100, 92, 48, 100, 100, 150);
        vg.addColorStop(0, "rgba(10,8,18,0)"); vg.addColorStop(0.7, "rgba(10,8,18,0.38)"); vg.addColorStop(1, "rgba(10,8,18,0.82)");
        g2.fillStyle = vg; g2.fillRect(0, 0, 200, 200);
        const bg = g2.createLinearGradient(0, 120, 0, 200);
        bg.addColorStop(0, "rgba(8,6,14,0)"); bg.addColorStop(1, "rgba(8,6,14,0.55)");
        g2.fillStyle = bg; g2.fillRect(0, 0, 200, 200);
        g2.fillStyle = "rgba(40,60,110,0.10)"; g2.globalCompositeOperation = "soft-light"; g2.fillRect(0, 0, 200, 200);
        g2.globalCompositeOperation = "source-over";
      };
      this.faceWant = charId + face;
      cv.classList.remove("none"); cv.classList.add("anime");
      if (im.complete && im.naturalWidth) paint();
      else { if (cv.width !== 200) { cv.width = 200; cv.height = 200; } cv.getContext("2d").clearRect(0, 0, 200, 200); im.addEventListener("load", paint, { once: true }); }
      if (this.faceKey !== charId + face) { this.faceKey = charId + face; cv.classList.remove("pop"); void cv.offsetWidth; cv.classList.add("pop"); }
      return true;
    }
    this.faceWantPx = null;
    return this.drawPixelFace(cv, charId);
  }
  /** Mặt pixel (cắt phần đầu từ spritesheet) khi nhân vật chưa có ảnh anime */
  drawPixelFace(cv, charId) {
    this.faceWant = null; this.faceKey = null;
    cv.classList.remove("anime");
    if (cv.width !== 26) { cv.width = 26; cv.height = 24; }
    const g = cv.getContext("2d");
    g.clearRect(0, 0, cv.width, cv.height);
    const S = charId && this.sprites?.get(charId);
    if (!S) { cv.classList.add("none"); return false; }
    cv.classList.remove("none");
    const a = S.maskActor(), sh = S.sheet, idle = S.anims.idle ?? Object.values(S.anims)[0];
    const col = idle.seq ? idle.seq[0] ?? 0 : 0, row = idle.row ?? 0;
    const top = Math.round(sh.anchorY + a.y) - 1;
    const sx = sh.sx[col] + Math.round(sh.anchorX) - 13, sy = sh.sy[row] + top;
    g.imageSmoothingEnabled = false;
    g.drawImage(sh.image, sx, sy, 26, 24, 0, 0, 26, 24);
    return true;
  }

  /** Bảng tên: tên (màu riêng của người nói) + vai trò nhỏ lần đầu xuất hiện trong chương */
  setName(name, role, color) {
    this.dlgName.innerHTML = name ? `<span>${esc(name)}</span>${role ? `<span class="sd-role">${esc(role)}</span>` : ""}` : "";
    this.dlgName.classList.toggle("hidden", !name);
    this.dlg.style.setProperty("--acc", color || (name ? accentOf(name) : "#8a84a0"));
  }

  // ---------------------------------------------------------------- HỘI THOẠI
  /** line = { name, charId, text, color, italic, style } -> Promise (bấm tiếp) */
  say(line) {
    this.typeSpeed = READ_OPTS.speed();
    this.show();
    this.dlgChoices.classList.add("hidden");
    this.dlg.className = "sd-box";
    if (!line.name) this.dlg.classList.add("narr");
    if (line.italic) this.dlg.classList.add("think");
    if (line.style) this.dlg.classList.add(`sd-${line.style}`);
    this.setName(line.name, line.role, line.color);
    const face = line.charId && line.style !== "pa" ? this.drawFace(this.dlgFace, line.charId, line.face) : false;
    this.dlgFace.classList.toggle("hidden", !face);
    this.full = rich(line.text);
    this.plain = String(line.text ?? "").replace(/\*\*|\*|\[\/?r\]/g, "");
    this.shown = 0; this.typing = true;
    this.dlgText.innerHTML = "";
    this.dlgMore.classList.add("hidden");
    return new Promise((resolve) => { this.cur = { kind: "say", resolve, t: 0 }; });
  }
  /** Bấm tiếp: đang gõ -> hiện hết; đã hiện hết -> sang câu sau */
  advance() {
    const c = this.cur;
    if (!c || c.kind !== "say") return;
    if (this.typing) { this.typing = false; this.dlgText.innerHTML = this.full; this.dlgMore.classList.remove("hidden"); return; }
    this.cur = null;
    this.dlg.classList.add("hidden");
    c.resolve();
  }

  /** Lựa chọn trong khung thoại -> Promise<chỉ số> */
  choose(prompt, options, who = null) {
    this.show();
    this.dlg.className = "sd-box";
    const face = who?.charId ? this.drawFace(this.dlgFace, who.charId, who.face) : false;
    this.dlgFace.classList.toggle("hidden", !face);
    this.setName(who?.name, null, who?.color);
    if (!who?.name) this.dlg.classList.add("narr");
    this.dlgText.innerHTML = rich(prompt);
    this.typing = false;
    this.dlgMore.classList.add("hidden");
    this.dlgChoices.innerHTML = "";
    options.forEach((o, i) => {
      const li = el("li", "", `<button type="button">${rich(o)}</button>`);
      li.firstChild.addEventListener("pointerdown", (e) => { e.stopPropagation(); this.pick1(i); });
      li.addEventListener("pointerenter", () => { if (this.cur?.kind === "choice") { this.cur.sel = i; this.markChoice(); } });
      this.dlgChoices.appendChild(li);
    });
    this.dlgChoices.classList.remove("hidden");
    return new Promise((resolve) => { this.cur = { kind: "choice", resolve, sel: 0, n: options.length, t: 0 }; this.markChoice(); });
  }
  markChoice() { [...this.dlgChoices.children].forEach((li, i) => li.classList.toggle("on", i === this.cur.sel)); }
  pick1(i) {
    const c = this.cur;
    if (!c || c.kind !== "choice" || c.t < 0.25) return;   // chặn bấm nhầm ngay khi vừa hiện
    this.cur = null;
    this.dlgChoices.classList.add("hidden");
    this.dlg.classList.add("hidden");
    this.sound?.play?.("uiSelect", 0.4);
    c.resolve(i);
  }

  // ---------------------------------------------------------------- GIẤY TỜ
  showNote(title, text, kind = "paper") {
    this.show();
    this.noteCard.className = `sn-card sn-${kind ?? "paper"}`;
    this.noteCard.innerHTML = `${title ? `<h3>${esc(title)}</h3>` : ""}<div class="sn-text">${rich(text)}</div>`;
    this.note.classList.remove("hidden");
    return new Promise((resolve) => { this.cur = { kind: "note", resolve, t: 0 }; });
  }
  closeNote() {
    const c = this.cur;
    if (!c || c.kind !== "note" || c.t < 0.3) return;
    this.cur = null;
    this.note.classList.add("hidden");
    c.resolve();
  }

  // ---------------------------------------------------------------- TÚI ĐỒ
  /** data = { items, notes, clues, objective, hp, maxHp, chapter, place, ammo, weapon } */
  openInv(data, onUse, onRead) {
    this.show();
    const items = data.items.length ? data.items.map((it, i) => `<li class="si-item${it.use ? " usable" : ""}"><canvas class="si-ico" width="16" height="14" data-draw="${esc(it.draw ?? "")}"></canvas><b>${esc(it.name)}</b>${it.n > 1 ? `<small>x${it.n}</small>` : ""}<p>${esc(it.desc ?? "")}</p>${it.use ? `<button type="button" data-use="${i}">Dùng</button>` : ""}</li>`).join("") : `<li class="si-empty">Không có gì.</li>`;
    const docs = [...data.notes.map((n, i) => `<li><button type="button" data-note="${i}">${esc(n.title)}</button></li>`)];
    const notes = docs.length ? docs.join("") : `<li class="si-empty">Chưa có giấy tờ nào.</li>`;
    const clues = data.clues?.length ? data.clues.map((c) => `<li>${rich(c.text)}</li>`).join("") : `<li class="si-empty">Chưa ghi gì.</li>`;
    const hpState = data.hp <= data.maxHp * 0.3 ? ["bad", "Nguy kịch"] : data.hp <= data.maxHp * 0.6 ? ["mid", "Bị thương"] : ["ok", "Ổn"];
    this.inv.innerHTML = `<div class="si-card">
      <header><h2>Túi đồ</h2><span>${esc(data.place)}</span><button type="button" class="si-x" aria-label="Đóng">×</button></header>
      <p class="si-obj">${esc(data.objective || "")}</p>
      <p class="si-hp">Tình trạng: <b class="${hpState[0]}">${hpState[1]}</b>${data.weapon ? ` · ${esc(data.weapon)}${data.ammo !== "—" ? ` (${esc(data.ammo)})` : ""}` : ""}</p>
      <div class="si-cols"><section><h3>Đồ đạc</h3><ul class="si-items">${items}</ul></section>
      <section><h3>Giấy tờ</h3><ul class="si-notes">${notes}</ul><h3>Sổ ghi chép</h3><ul class="si-clues">${clues}</ul></section></div></div>`;
    for (const cv of this.inv.querySelectorAll("canvas[data-draw]")) { const g = cv.getContext("2d"); g.imageSmoothingEnabled = false; drawItemSprite(g, cv.dataset.draw || "key", 8, 12, 0); }
    this.inv.querySelector(".si-x").addEventListener("pointerdown", () => this.closeInv());
    this.inv.querySelectorAll("[data-use]").forEach((b) => b.addEventListener("pointerdown", (e) => { e.stopPropagation(); onUse(data.items[+b.dataset.use].id); }));
    this.inv.querySelectorAll("[data-note]").forEach((b) => b.addEventListener("pointerdown", (e) => { e.stopPropagation(); onRead(data.notes[+b.dataset.note]); }));
    this.inv.classList.remove("hidden");
    return new Promise((resolve) => { this.cur = { kind: "inv", resolve }; this.closeInv = () => { if (this.cur?.kind !== "inv") return; this.cur = null; this.inv.classList.add("hidden"); resolve(); }; });
  }

  // ---------------------------------------------------------------- 9.0: "TRƯỚC ĐÓ..."
  /** Màn tóm tắt chuyện đã qua (bấm E / chạm để tiếp) */
  showRecap(kicker, title, text) {
    this.show();
    this.recap ??= (() => { const d = el("div", "sr-wrap hidden"); this.root.appendChild(d); d.addEventListener("pointerdown", () => { if (this.cur?.kind === "recap" && this.cur.t > 0.6) this.closeRecap(); }); return d; })();
    const paras = String(text).split(/\n+/).map((p, i) => `<p style="animation-delay:${(0.35 + i * 0.45).toFixed(2)}s">${rich(p)}</p>`).join("");
    this.recap.innerHTML = `<div class="sr-card"><small>Trước đó</small><div class="sr-text">${paras}</div><div class="sr-next">${esc(kicker)}${title ? ` · ${esc(title)}` : ""}<span>Bấm E để tiếp</span></div></div>`;
    this.recap.classList.remove("hidden");
    return new Promise((resolve) => { this.cur = { kind: "recap", resolve, t: 0 }; });
  }
  closeRecap() {
    const c = this.cur;
    if (!c || c.kind !== "recap") return;
    this.cur = null;
    this.recap.classList.add("out");
    setTimeout(() => { this.recap.classList.add("hidden"); this.recap.classList.remove("out"); c.resolve(); }, 380);
  }

  // ---------------------------------------------------------------- TIÊU ĐỀ CHƯƠNG
  showTitle(big, small, dur = 3.2) {
    this.show();
    this.title.innerHTML = `<small>${esc(small ?? "")}</small><h1>${esc(big)}</h1>`;
    this.title.classList.remove("hidden");
    this.title.style.animation = "none"; void this.title.offsetWidth; this.title.style.animation = `stTitle ${dur}s ease forwards`;
    return new Promise((resolve) => setTimeout(() => { this.title.classList.add("hidden"); resolve(); }, dur * 1000));
  }

  // ---------------------------------------------------------------- CHỌN NGƯỜI (chương 2)
  /** list = [{ id, name, locked }] -> Promise<id> */
  pickChar(list) {
    this.show();
    this.pick.innerHTML = `<div class="sp-card"><h2>Lúc đó, ai đang ở trong lớp?</h2><p>Chọn một người để xem chuyện đã xảy ra qua mắt họ.</p><ol class="sp-grid"></ol></div>`;
    const grid = this.pick.querySelector(".sp-grid");
    const cells = list.map((c, i) => {
      const li = el("li", c.locked ? "locked" : "");
      const b = el("button", "", "");
      b.type = "button";
      const cv = el("canvas"); cv.width = 26; cv.height = 24;
      if (!c.locked) this.drawFace(cv, c.id);
      b.append(cv, el("span", "", c.locked ? "???" : esc(c.name)));
      b.addEventListener("pointerdown", (e) => { e.stopPropagation(); if (!c.locked && this.cur?.kind === "pick") { this.cur.sel = i; this.markPick(); this.donePick(); } });
      b.addEventListener("pointerenter", () => { if (this.cur?.kind === "pick" && !c.locked) { this.cur.sel = i; this.markPick(); } });
      li.appendChild(b); grid.appendChild(li);
      return li;
    });
    this.pick.classList.remove("hidden");
    const first = list.findIndex((c) => !c.locked);
    return new Promise((resolve) => { this.cur = { kind: "pick", resolve, sel: Math.max(0, first), list, cells, t: 0 }; this.markPick(); });
  }
  markPick() { const c = this.cur; c.cells.forEach((li, i) => li.classList.toggle("on", i === c.sel)); c.cells[c.sel]?.scrollIntoView?.({ block: "nearest" }); }
  movePick(d) {
    const c = this.cur, n = c.list.length;
    let i = c.sel;
    for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (!c.list[i].locked) break; }
    c.sel = i; this.markPick();
  }
  donePick() {
    const c = this.cur;
    if (!c || c.kind !== "pick" || c.t < 0.4 || c.list[c.sel].locked) return;
    this.cur = null;
    this.pick.classList.add("hidden");
    this.sound?.play?.("uiSelect", 0.5);
    c.resolve(c.list[c.sel].id);
  }

  // ---------------------------------------------------------------- CHẾT / HẾT CHƯƠNG / KẾT
  showDeath(hasSave, onRetry, onMenu) {
    this.show();
    this.over.className = "so-wrap so-dead";
    this.over.innerHTML = `<div class="so-card"><h2>Bạn đã chết</h2>
      <nav class="so-menu"><button type="button" data-a="retry">${hasSave ? "Tải lần lưu cuối" : "Chơi lại chương"}</button><button type="button" data-a="menu">Về màn hình chính</button></nav></div>`;
    this.bindOver(onRetry, onMenu);
  }
  showEnd(info, onMenu, onNext) {
    this.show();
    this.over.className = "so-wrap so-end";
    this.over.innerHTML = `<div class="so-card"><small>${esc(info.kicker ?? "")}</small><h2>${esc(info.title)}</h2>${info.text ? `<p>${rich(info.text)}</p>` : ""}
      <p class="so-meta">Thời gian ${esc(info.time)} · Hạ ${info.kills} zombie</p>
      <nav class="so-menu">${onNext ? `<button type="button" data-a="retry">Chương tiếp theo</button>` : ""}<button type="button" data-a="menu">Về màn hình chính</button></nav></div>`;
    this.bindOver(onNext ?? onMenu, onMenu);
  }
  bindOver(onA, onB) {
    const btns = [...this.over.querySelectorAll(".so-menu button")];
    btns.forEach((b, i) => {
      b.addEventListener("click", () => { if (this.cur?.kind === "over" && this.cur.t > 0.5) (b.dataset.a === "retry" ? onA : onB)(); });
      b.addEventListener("pointerenter", () => { if (this.cur?.kind === "over") { this.cur.sel = i; this.markOver(); } });
    });
    this.over.classList.remove("hidden");
    this.cur = { kind: "over", acts: btns.map((b) => (b.dataset.a === "retry" ? onA : onB)), btns, sel: 0, t: 0 };
    this.markOver();
  }
  markOver() { const c = this.cur; c.btns.forEach((b, i) => b.classList.toggle("on", i === c.sel)); }
  /** Màn kết thúc câu chuyện: tên kết, lời kết, rồi chữ chạy */
  showEnding(info, onDone) {
    this.show();
    this.over.className = "so-wrap so-ending";
    const lines = (info.lines ?? []).map((s) => `<p>${rich(s)}</p>`).join("");
    this.over.innerHTML = `<div class="so-card"><small>${esc(info.kicker ?? "Kết thúc")}</small><h2>${esc(info.title)}</h2><div class="so-story">${rich(info.text ?? "")}</div>
      <div class="so-credits"><div class="so-roll">${lines}<p class="so-thanks">Cảm ơn đã chơi.</p></div></div>
      <nav class="so-menu"><button type="button" data-a="menu">Về màn hình chính</button></nav></div>`;
    const roll = this.over.querySelector(".so-roll");
    let y = 0;
    clearInterval(this.creditT);
    this.creditT = setInterval(() => { y += 0.5; roll.style.transform = `translateY(${-y}px)`; if (y > roll.scrollHeight + 40) y = -120; }, 33);
    this.bindOver(onDone, onDone);
  }

  // ---------------------------------------------------------------- PHÍM
  /** Trả về true nếu giao diện đang "ăn" phím (game không xử lý tiếp) */
  update(dt, input) {
    const c = this.cur, k = input.pressed;
    if (c && c.t !== undefined) c.t += dt;
    if (c?.kind === "say" && this.typing) {
      this.shown += dt * (this.typeSpeed ?? TYPE_SPEED);
      const n = Math.min(this.plain.length, Math.floor(this.shown));
      if (n >= this.plain.length) { this.typing = false; this.dlgText.innerHTML = this.full; this.dlgMore.classList.remove("hidden"); }
      else { this.dlgText.textContent = this.plain.slice(0, n); if (n % 3 === 0 && n !== this.lastBlip) { this.lastBlip = n; this.onBlip?.(); } }
    }
    // chân dung nhún nhẹ theo nhịp chữ khi đang nói
    const bob = c?.kind === "say" && this.typing && Math.floor((c.t ?? 0) * 8) % 2 === 1;
    if (bob !== this.faceBob) { this.faceBob = bob; this.dlgFace.classList.toggle("bob", bob); }
    this.root.classList.toggle("tap", c?.kind === "say");
    if (!c) return false;
    const go = k.has("e") || k.has("enter") || k.has(" ");
    if (c.kind === "say") { if (go || k.has("mouse1x")) this.advance(); return true; }
    if (c.kind === "choice") {
      if (k.has("arrowup") || k.has("w")) { c.sel = (c.sel + c.n - 1) % c.n; this.markChoice(); this.sound?.play?.("uiSelect", 0.2); }
      if (k.has("arrowdown") || k.has("s")) { c.sel = (c.sel + 1) % c.n; this.markChoice(); this.sound?.play?.("uiSelect", 0.2); }
      for (let i = 0; i < c.n; i++) if (k.has(String(i + 1))) { this.pick1(i); return true; }
      if (go) this.pick1(c.sel);
      return true;
    }
    if (c.kind === "note") { if (go || k.has("escape")) this.closeNote(); return true; }
    if (c.kind === "recap") { if ((go || k.has("escape")) && c.t > 0.6) this.closeRecap(); return true; }
    if (c.kind === "inv") { if (k.has("tab") || k.has("i") || k.has("escape")) this.closeInv(); return true; }
    if (c.kind === "pick") {
      const cols = Math.max(1, Math.round((this.pick.querySelector(".sp-grid")?.clientWidth ?? 600) / (c.cells[0]?.clientWidth || 80)));
      if (k.has("arrowleft") || k.has("a")) this.movePick(-1);
      if (k.has("arrowright") || k.has("d")) this.movePick(1);
      if (k.has("arrowup") || k.has("w")) { for (let s = 0; s < cols; s++) this.movePick(-1); }
      if (k.has("arrowdown") || k.has("s")) { for (let s = 0; s < cols; s++) this.movePick(1); }
      if (go) this.donePick();
      return true;
    }
    if (c.kind === "over") {
      if (k.has("arrowup") || k.has("w") || k.has("arrowleft")) { c.sel = (c.sel + c.btns.length - 1) % c.btns.length; this.markOver(); }
      if (k.has("arrowdown") || k.has("s") || k.has("arrowright")) { c.sel = (c.sel + 1) % c.btns.length; this.markOver(); }
      if ((k.has("enter") || k.has(" ") || k.has("e")) && c.t > 0.5) c.acts[c.sel]();
      else if (k.has("escape") && c.t > 0.5) c.acts[c.acts.length - 1]();
      return true;
    }
    return false;
  }
}
