// =====================================================================================
//  SÚNG NHƯ NGOÀI ĐỜI (chỉ trong cốt truyện)
//  · Bắn trúng ĐẦU: zombie gục ngay (trừ trùm / kẻ bất tử)
//  · Bắn trúng NGƯỜI: súng lục 2 phát, súng trường 1–2 phát, hoa cải sát mặt là đủ
//  · Súng lục không bấm liên thanh được; đạn bay rất nhanh (một vệt sáng xẹt qua)
//  · Mỗi phát: khung hình giật ngược, nòng hất lên (bắn liên tục thì tản dần), lửa đầu nòng lóe sáng cả phòng
// =====================================================================================

/** Chỉnh theo từng khẩu: body = phần máu mất khi trúng thân (1 = chết luôn), kick = độ hất nòng mỗi phát (radian),
 *  cap = khoảng cách tối thiểu giữa 2 phát (giây), flash = độ lóe sáng màn hình */
export const REAL = {
  gPistol: { body: 0.55, kick: 0.07, cap: 0.32, flash: 0.05 },
  gColt: { body: 0.7, kick: 0.09, cap: 0.36, flash: 0.06 },
  gBeretta: { body: 0.5, kick: 0.06, cap: 0.28, flash: 0.05 },
  gRevolver: { body: 0.9, kick: 0.14, cap: 0.5, flash: 0.08 },
  gDeagle: { body: 0.9, kick: 0.14, cap: 0.45, flash: 0.08 },
  gPump: { body: 0.3, kick: 0.16, cap: 0.85, flash: 0.1 },          // mỗi viên chì
  gSawedoff: { body: 0.3, kick: 0.2, cap: 0.4, flash: 0.1 },
  gAk47: { body: 0.75, kick: 0.045, cap: 0.1, flash: 0.035 },
  gScar: { body: 1.0, kick: 0.055, cap: 0.13, flash: 0.04 },
  gM4: { body: 0.65, kick: 0.035, cap: 0.09, flash: 0.03 },
  gRpk: { body: 0.75, kick: 0.04, cap: 0.11, flash: 0.035 },
  gMp5: { body: 0.4, kick: 0.025, cap: 0.075, flash: 0.025 },
  gUzi: { body: 0.35, kick: 0.035, cap: 0.07, flash: 0.025 },
  _: { body: 0.55, kick: 0.05, cap: 0.25, flash: 0.04 },
};
export const BULLET_SPEED = 4.6;     // đạn bay nhanh gấp bao nhiêu lần bình thường
export const BLOOM_MAX = 0.22;       // nòng hất tối đa (radian) khi xả liên tục
export const BLOOM_RECOVER = 5.5;    // hồi lại nhanh cỡ nào khi ngừng bắn

/** Gắn thông số "súng thật" vào 1 khẩu súng của người chơi trong cốt truyện */
export function realGun(w) {
  if (!w || w.type !== "firearm") return w;
  const R = REAL[w.id] ?? REAL._;
  w.real = R;
  w.bulletSpeed = (w.bulletSpeed ?? 500) * BULLET_SPEED;
  if (!w.auto) w.fireRate = Math.max(w.fireRate, R.cap);    // súng lục: phải nhả cò, không bấm liên thanh
  else w.fireRate = Math.max(w.fireRate, R.cap);
  return w;
}
