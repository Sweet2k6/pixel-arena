// =====================================================================================
//  TIẾN TRÌNH CỐT TRUYỆN (chiến dịch "Sĩ Số 33")
//
//  Hồ sơ người chơi (localStorage "pixelArena.story.profile"):
//    name, gender ("m" | "f")      — tên + giới tính chọn lúc bắt đầu
//    chapter                       — chương đang chơi tới
//    G                             — trạng thái XUYÊN CHƯƠNG: cờ (f), niềm tin (trust), mảnh ký ức (mem),
//                                    sổ ghi chép (clues), người đã chọn ở chương 2 (pov), tên hiển thị (names)
//    Gat[chId]                     — bản chụp G lúc bắt đầu từng chương (chơi lại chương / chết mà chưa lưu)
//    done[chId], endings, clears   — chương đã xong, các kết đã thấy, số lần phá đảo
//  Lần lưu giữa chương ("pixelArena.story.save"): { v, chapter, S (trạng thái chương), G, savedAt }
// =====================================================================================
const PKEY = "pixelArena.story.profile";
const SKEY = "pixelArena.story.save";
export const HERO_IDS = { m: "hero_m", f: "hero_f" };

const read = (k) => { try { return JSON.parse(localStorage.getItem(k) ?? "null"); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export const clone = (o) => JSON.parse(JSON.stringify(o ?? null));

export function newG() { return { f: {}, trust: 50, mem: {}, clues: [], pov: null, names: {}, dead: {} }; }

export function loadProfile() {
  const p = read(PKEY);
  if (!p || p.v !== 2 || !p.name) return null;
  p.G ??= newG(); p.Gat ??= {}; p.done ??= {}; p.endings ??= {}; p.clears ??= 0;
  return p;
}
export function saveProfile(p) { return write(PKEY, p); }
export function newProfile(name, gender) {
  const p = { v: 2, name: cleanName(name), gender: gender === "f" ? "f" : "m", chapter: "ch1", G: newG(), Gat: {}, done: {}, endings: {}, clears: 0, started: Date.now() };
  p.Gat.ch1 = clone(p.G);
  saveProfile(p);
  clearSave();
  return p;
}
/** Tên hợp lệ: bỏ khoảng trắng thừa, tối đa 14 ký tự, không ký tự lạ */
export function cleanName(s) {
  const t = String(s ?? "").replace(/[<>{}\[\]\\*_|`]/g, "").replace(/\s+/g, " ").trim().slice(0, 14);
  return t || "Bạn";
}

export function loadSave() { const s = read(SKEY); return s && s.v === 2 && s.chapter && s.S ? s : null; }
export function writeSave(s) { return write(SKEY, { ...s, v: 2, savedAt: Date.now() }); }
export function clearSave() { try { localStorage.removeItem(SKEY); } catch { /* bỏ qua */ } }
export function wipeAll() { try { localStorage.removeItem(PKEY); localStorage.removeItem(SKEY); } catch { /* bỏ qua */ } }
