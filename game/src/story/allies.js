// =====================================================================================
//  ĐỒNG ĐỘI CHIẾN ĐẤU (cốt truyện)
//  Khi có zombie hung hãn trong phòng, các bạn không đứng đờ nữa:
//   · có SÚNG  -> giữ khoảng cách, bắn (có khi trượt), hết băng thì nạp; hết sạch đạn thì lấy báng súng đập
//   · có GẬY / ỐNG SẮT -> xông vào đánh, đẩy bật zombie ra
//   · tay không -> lùi ra xa, bị dồn sát thì xô zombie ra rồi lách đi
//  Zombie cũng nhắm cả các bạn chứ không chỉ người chơi (StoryRun.fightTick). Các bạn có "giáp cốt truyện":
//  bị cắn nhiều thì ngã khuỵu một lúc rồi gượng dậy — chỉ chết khi kịch bản bảo chết (lệnh die).
// =====================================================================================

export const ALLY = {
  armRate: 0.66,          // tỉ lệ người có vũ khí khi giao chiến (~2/3)
  gunShare: 0.45,         // trong số có vũ khí: bao nhiêu phần là súng
  gunFromChapter: 4,      // đầu đêm (chương 1–3) chưa ai có súng: chỉ gậy gộc
  sight: 230,             // thấy zombie hung hãn trong bán kính này thì vào thế chiến đấu
  gun: { range: 170, keep: 62, cd: [0.6, 1.0], dmg: 0.9, hit: 0.7, mag: 6, reload: 1.5, knock: 70 },
  melee: { reach: 17, cd: [0.65, 0.95], dmg: 0.75, knock: 200, speed: 72 },
  butt: { dmg: 0.35, knock: 150 },                    // hết đạn: lấy báng súng đập
  // súng trường quân đội (chương Kho Quân Khí trở đi): bắn từng loạt ngắn 3–5 viên
  rifle: { range: 210, cd: [0.08, 0.13], burst: [3, 5], pause: [0.5, 1.0], dmg: 0.8, hit: 0.75, mag: 30, reload: 1.8, knock: 95 },
  shove: { reach: 16, cd: 1.3, knock: 160 },
  flee: { near: 80, speed: 80 },
  hp: 4,                  // số lần bị cắn trước khi ngã khuỵu
  downT: 1.6,             // ngã khuỵu bao lâu rồi gượng dậy
  biteCD: 0.9,
  bossMul: 0.4,           // bạn bè đánh trùm yếu hơn (trận trùm là của người chơi)
  noFight: new Set(["thaylam", "baove", "aotrang"]),  // không cầm vũ khí lao vào zombie
  noTarget: new Set(["aotrang"]),                     // zombie không đụng tới (Áo Trắng: mùi thuốc trên đồ bảo hộ, chính họ thả zombie vào)
  // ai cầm gì là cố định theo tính cách nhân vật; người không có trong danh sách thì chia theo tên
  armed: {
    aotrang: null, thanhxuan: "gun", tando: "gun", lethinh: "gun", trongtri: "gun", dinhtrong: "gun",
    quyet: "melee", duy: "melee", phong: "melee", tuankiet: "melee", dangkhoa: "melee", trongkhoa: "melee", nhathuy: "melee", tingo: "melee", ducanh: "melee",
    trung: null, nhu: null, thiennhan: null, vinhthinh: null, quoctien: null,
  },
};

const rnd = (a, b) => a + Math.random() * (b - a);
function hop(L, h) { if (!L || L.hop < 0) return; L.hopH = h; L.hopV = -Math.sqrt(2 * 520 * h); }
function hash(s) { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); }

/** Vũ khí của người này: "gun" | "melee" | null (cố định theo tên: lần nào chơi cũng vậy) */
export function armFor(char, chapterNo = 9) {
  if (ALLY.noFight.has(char)) return null;
  let a = ALLY.armed[char];
  if (a === undefined) {
    const k = (hash(char) % 1000) / 1000;
    a = k < ALLY.armRate ? (k < ALLY.armRate * ALLY.gunShare ? "gun" : "melee") : null;
  }
  if (a === "gun" && chapterNo < ALLY.gunFromChapter) a = "melee";
  return a;
}

function freshCombat() { return { hp: ALLY.hp, cd: rnd(0.2, 0.8), ammo: ALLY.gun.mag, reload: 0, down: 0, swing: 0, shot: null, alert: 0, aim: 0, warned: false, flashT: 0, stuck: 0, side: 1, kick: 0, swingA: 0 }; }

/** Zombie hung hãn gần nhất mà người này thấy được */
function nearestZombie(run, n, r) {
  let best = null, bd = r * r;
  for (const e of run.game.enemies) {
    if (e.dead || !e.story || e.passive || e.spawnTime > 0.15 || e.story.hold || e.story.recall) continue;
    const d = (e.x - n.x) ** 2 + (e.y - n.y) ** 2;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

/** Bước đi tự do có va chạm tường — trả về quãng đã đi */
function step(run, n, dx, dy, v, dt) {
  const l = Math.hypot(dx, dy) || 1, ox = n.x, oy = n.y;
  run.world.moveBody(n, (dx / l) * v * dt, (dy / l) * v * dt, 4);
  const m = Math.hypot(n.x - ox, n.y - oy);
  n.moving = m > 0.02;
  return m;
}
/** Vừa bắn vừa di chuyển: lách ngang, nhích lên lùi xuống, thỉnh thoảng đứng khựng để ngắm; không rời xa chỗ đứng */
function strafe(run, n, dx, dy, dt, home) {
  const C = n.combat;
  if ((C.strT = (C.strT ?? 0) - dt) <= 0) {
    C.strT = rnd(0.45, 1.1);
    const r = Math.random();
    C.strDir = r < 0.2 ? 0 : r < 0.6 ? 1 : -1;          // 20% đứng ngắm, còn lại lách trái / phải
    C.strFwd = rnd(-0.5, 0.35);                          // hơi lùi hoặc hơi nhích lên
    C.strV = rnd(28, 46);
  }
  if (home) { const hx = home.x - n.x, hy = home.y - n.y; if (hx * hx + hy * hy > 26 * 26) { step(run, n, hx, hy, 55, dt); return; } }
  if (!C.strDir) { n.moving = false; return; }
  const l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
  const m = step(run, n, -uy * C.strDir + ux * C.strFwd, ux * C.strDir + uy * C.strFwd, C.strV, dt);
  if (m < C.strV * dt * 0.3) C.strDir = -C.strDir;       // đụng bàn ghế thì đổi hướng
}
/** Lùi ra xa; kẹt góc thì lách ngang một lúc */
function backOff(run, n, dx, dy, v, dt) {
  const C = n.combat;
  if (C.stuck < 0) { C.stuck = Math.min(0, C.stuck + dt); step(run, n, -dy * C.side, dx * C.side, v, dt); return; }
  const m = step(run, n, -dx, -dy, v, dt);
  if (m < v * dt * 0.25) { if ((C.stuck += dt) > 0.4) { C.side = -C.side; C.stuck = -0.5; } }
  else C.stuck = 0;
}

/**
 * Mỗi khung hình cho 1 người. Trả về true nếu người đó đang bận chiến đấu (bỏ qua đi theo / đi loanh quanh).
 */
export function allyThink(run, n, dt, chapterNo) {
  const C = n.combat ??= freshCombat();
  C.flashT = Math.max(0, C.flashT - dt);
  if (C.shot && (C.shot.t -= dt) <= 0) C.shot = null;
  if (n.dead || n.leaving || n.o.def.calm || ALLY.noTarget.has(n.o.def.char)) return false;   // Áo Trắng: zombie không đụng tới, họ đứng nhìn
  // ngã khuỵu vì bị cắn: ngồi bệt một lúc rồi gượng dậy
  if (C.down > 0) {
    n.moving = false;
    // ngồi bệt, chống tay lết lùi ra xa con gần nhất
    const z = nearestZombie(run, n, 60);
    if (z) { const l = Math.hypot(n.x - z.x, n.y - z.y) || 1; run.world.moveBody(n, ((n.x - z.x) / l) * 14 * dt, ((n.y - z.y) / l) * 14 * dt, 4); n.faceLeft = z.x < n.x; }
    if ((C.down -= dt) <= 0) { C.hp = ALLY.hp - 1; n.poseTo = 0; }
    return true;
  }
  if (n.pose) return false;
  if (n.goal && !n.goal.auto) return false;                       // đang đi theo kịch bản: không chen ngang
  C.cd -= dt; C.swing = Math.max(0, C.swing - dt); C.alert = Math.max(0, C.alert - dt); C.kick = Math.max(0, C.kick - dt * 9);
  if (n.goal?.rally && !n.goal.done) {                             // đang chạy về phòng tuyến
    const zz = nearestZombie(run, n, 40);
    if (!zz) { C.alert = 2.5; return false; }
    n.goal = null;
  }
  const z = nearestZombie(run, n, ALLY.sight);
  if (!z) return false;
  const dx = z.x - n.x, dy = z.y - n.y, d = Math.hypot(dx, dy) || 1;
  // vừa hoảng loạn bỏ chạy: chạy cho xong đã (trừ khi bị áp sát)
  if (n.goal?.panic && !n.goal.done && d > 34) return false;
  if (n.goal?.auto) n.goal = null;
  n.mingle = false;
  C.alert = 2.5;
  // giữ phòng tuyến (lệnh arm có line): người cầm gậy không lao quá xa khỏi hàng, người cầm súng đứng sau hàng
  const L = !n.follow && run.line && n.home ? run.line : null;
  const beyond = L ? (z.x - L.x) * L.dir < -L.reach : false;           // zombie còn ở sâu bên kia phòng tuyến
  if (n.arm === undefined) {
    n.arm = armFor(n.o.def.char, chapterNo);
    if (run.G?.f?.sung_qd && !ALLY.noFight.has(n.o.def.char)) { n.arm = "gun"; C.rifle = true; C.ammo = ALLY.rifle.mag; }   // ai cũng có súng trường
  }
  C.aim = Math.atan2(z.cy - (n.y - 12), z.x - n.x);
  n.faceLeft = dx < 0;
  n.life.look = z; n.life.lookT = 0.3; n.life.glance = 0;
  if (!C.warned) { C.warned = true; if (Math.random() < 0.3) run.bark?.(n, "fight"); }
  const strong = !z.story.immortal && !z.story.chaser;
  let arm = strong ? n.arm : null;                                 // kẻ bất tử (thầy Tuấn...) : ai cũng tránh xa
  if (arm === "gun" && C.dry) arm = "butt";

  if (arm === "gun") {
    const G = C.rifle ? ALLY.rifle : ALLY.gun;
    if (C.reload > 0) { C.reload -= dt; if (C.reload <= 0) C.ammo = G.mag; if (d < ALLY.gun.keep + 20) backOff(run, n, dx, dy, 52, dt); else strafe(run, n, dx * -1, dy * -1, dt, L ? n.home : null); return true; }
    if (d < ALLY.gun.keep) backOff(run, n, dx, dy, 60, dt);              // lùi giữ khoảng cách
    else if (L) strafe(run, n, dx, dy, dt, n.home);              // đứng sau phòng tuyến, vừa bắn vừa lách
    else if (d > G.range * 0.85) step(run, n, dx, dy, 58, dt);    // tiến lại cho vừa tầm
    else strafe(run, n, dx, dy, dt, null);
    if (d < G.range && C.cd <= 0 && run.world.lineOfSight(n.x, n.y - 12, z.x, z.cy)) {
      C.cd = rnd(G.cd[0], G.cd[1]); C.ammo--; C.kick = 1;
      if (C.rifle && (C.burst = (C.burst ?? Math.round(rnd(G.burst[0], G.burst[1]))) - 1) <= 0) { C.burst = undefined; C.cd = rnd(G.pause[0], G.pause[1]); }   // hết loạt: ngừng một nhịp
      const hit = Math.random() < G.hit;
      const mx = n.x + Math.cos(C.aim) * 10, my = n.y - 12 + Math.sin(C.aim) * 4;
      const a2 = hit ? C.aim : C.aim + rnd(-0.18, 0.18), L = hit ? d : d + 60;
      C.shot = { x0: mx, y0: my, x1: n.x + Math.cos(a2) * L, y1: n.y - 12 + Math.sin(a2) * L, t: 0.06 };
      C.flashT = 0.07;
      if (run.game.pfx) run.game.pfx.muzzle(mx, my, C.aim, C.rifle ? 0.95 : 0.8, true); else run.game.flashMuzzle?.(mx, my, "#ffd27a", 3, C.aim);
      run.game.sound.play(C.rifle ? "rifle" : "shoot", C.rifle ? 0.12 : 0.14);
      run.game.ejectShell?.(n.x, n.y - 12, C.aim, "brass");
      if (hit) run.game.damageEnemy(z, G.dmg * (z.boss ? ALLY.bossMul : 1), C.aim, G.knock, { noCrit: true, noNum: true, ally: true });
      run.noise?.(n.x, n.y, 120);
      if (C.ammo <= 0) { C.reload = G.reload; if (Math.random() < 0.35) run.bark?.(n, "reload"); }
    }
    return true;
  }
  if (arm === "melee" || arm === "butt") {
    const M = ALLY.melee, B = arm === "butt" ? ALLY.butt : M;
    if ((C.back = Math.max(0, (C.back ?? 0) - dt)) > 0) backOff(run, n, dx + -dy * C.side * 0.6, dy + dx * C.side * 0.6, 62, dt);   // đánh xong lùi chéo ra, không đứng đó cho cắn
    else if (beyond) strafe(run, n, dx, dy, dt, n.home);          // chờ ở hàng, nhấp nhổm, không đuổi sang
    else if (d > M.reach) step(run, n, dx + -dy * 0.25 * C.side, dy + dx * 0.25 * C.side, M.speed, dt);   // lao vào hơi chếch, không thẳng tuột
    else n.moving = false;
    if (d <= M.reach + 4 && C.cd <= 0) {
      C.cd = rnd(M.cd[0], M.cd[1]); C.swing = 0.2; C.swingA = Math.atan2(dy, dx);
      if (Math.random() < 0.6) { C.back = rnd(0.25, 0.45); C.side = Math.random() < 0.5 ? 1 : -1; }
      run.game.damageEnemy(z, B.dmg * (z.boss ? ALLY.bossMul : 1), Math.atan2(dy, dx), B.knock, { noCrit: true, noNum: true, ally: true });   // đánh bật zombie ra
      run.game.sound.play("punch", 0.22);
      hop(n.life, 1.2);
    }
    return true;
  }
  // tay không (hoặc gặp kẻ bất tử): lùi xa, bị dồn sát thì xô ra
  const F = ALLY.flee, S = ALLY.shove;
  // bạn đi cùng: còn xa thì cứ chạy theo người chơi (nhất là khi bị thầy Tuấn đuổi), chỉ né khi bị áp sát
  if (n.follow && d >= (strong ? F.near : 60)) return false;
  if (strong && d < S.reach && C.cd <= 0) {
    C.cd = S.cd; C.swing = 0.15;
    z.kx += (dx / d) * S.knock; z.ky += (dy / d) * S.knock;
    z.stun?.(0.25);
    run.game.sound.play("punch", 0.16);
    if (Math.random() < 0.4) n.life.emote = { kind: "sweat", t: 0, dur: 1.2 };
  }
  if (d < F.near) backOff(run, n, dx, dy, F.speed, dt);
  else if (L) { const hx = n.home.x - n.x, hy = n.home.y - n.y; if (hx * hx + hy * hy > 64) step(run, n, hx, hy, 60, dt); else n.moving = false; }
  else n.moving = false;
  if (!n.moving && Math.random() < dt * 0.5) n.life.emote ??= { kind: "sweat", t: 0, dur: 1 };   // co rúm, run rẩy
  return true;
}

/** Vào thế (lệnh arm): rút vũ khí, thôi chạy loạn, đứng dậy */
export function readyAlly(n, chapterNo) {
  if (n.arm === undefined) n.arm = armFor(n.o.def.char, chapterNo);
  const C = n.combat ??= freshCombat();
  C.alert = 3;
  if (n.goal?.panic) n.goal = null;
  n.mingle = false;
  if (n.pose === "sit" && !(C.down > 0)) n.poseTo = 0;
  hop(n.life, n.arm ? 2 : 1);
  return C;
}

/** Zombie cắn trúng một người bạn */
export function allyHurt(run, n, z) {
  const C = n.combat ??= freshCombat();
  if (C.down > 0 || n.dead || n.pose) return;
  C.hp--;
  C.alert = 2.5;
  const a = Math.atan2(n.y - z.y, n.x - z.x);
  run.world.moveBody(n, Math.cos(a) * 6, Math.sin(a) * 6, 4);
  run.game.blood?.spray?.("red", n.x, n.y, 12, a, 5, 0.9);
  hop(n.life, 2);
  if (Math.random() < 0.5) n.life.emote = { kind: "!", t: 0, dur: 0.8 };
  if (C.hp > 0) { if (Math.random() < 0.25) run.bark?.(n, "bitten"); return; }
  // giáp cốt truyện: ngã khuỵu, gượng dậy
  C.down = ALLY.downT;
  n.pose = "sit"; n.poseTo = 1; n.poseK = Math.max(n.poseK ?? 0, 0.25); n.moving = false;
  if (Math.random() < 0.5) run.bark?.(n, "bitten");
}

/** Vũ khí trên tay (vẽ ngay sau người, cùng lớp) */
export function drawAllyGear(c, n, x, y) {
  const C = n.combat;
  if (!C || !n.arm || C.alert <= 0 || n.dead || n.pose || n.alpha < 0.5) return;
  const left = n.flip, hx = Math.round(x + (left ? -4 : 4)), hy = Math.round(y - 12);
  c.save(); c.translate(hx, hy);
  if (n.arm === "gun" && !C.dry) {
    const a = C.aim, kb = -Math.round(C.kick * 2);              // giật lùi khi bắn
    c.rotate(a - C.kick * 0.25 * (Math.cos(a) < 0 ? -1 : 1));
    if (Math.cos(a) < 0) c.scale(1, -1);
    const L = C.rifle ? 14 : 9;
    if (C.rifle) {   // súng trường: báng, thân, băng đạn cong, nòng dài
      c.fillStyle = "#3a2a1c"; c.fillRect(kb - 4, 0, 5, 2);
      c.fillStyle = "#1c1c22"; c.fillRect(kb, -1, L, 3); c.fillRect(kb + 5, 2, 2, 3); c.fillRect(kb + 7, 3, 1, 1);
      c.fillStyle = "#62626e"; c.fillRect(kb + 1, -1, L - 2, 1);
    } else {
      c.fillStyle = "#1c1c22"; c.fillRect(kb, -1, 9, 3); c.fillRect(kb + 1, 2, 2, 2);
      c.fillStyle = "#62626e"; c.fillRect(kb + 1, -1, 7, 1);
    }
    if (C.flashT > 0) {                                          // lửa đầu nòng
      c.fillStyle = "#fff3c4"; c.fillRect(kb + L, -1, 3, 3);
      c.fillStyle = "#ffb347"; c.fillRect(kb + L + 3, 0, 3, 1); c.fillRect(kb + L + 1, -3, 1, 2); c.fillRect(kb + L + 1, 2, 1, 2);
    }
  } else {
    // gậy / ống sắt / báng súng: giơ lên rồi bổ xuống
    const k = C.swing > 0 ? 1 - C.swing / 0.2 : 0, sw = C.swing > 0 ? -1.2 + k * 2.2 : -0.9;
    c.scale(left ? -1 : 1, 1);
    c.rotate(sw);
    const pipe = n.arm === "gun" || hash(n.o.def.char) % 2 === 0;
    c.fillStyle = pipe ? "#767b82" : "#6a4a2e"; c.fillRect(0, -1, 12, 2);
    c.fillStyle = pipe ? "#a8adb4" : "#8e6c46"; c.fillRect(0, -1, 12, 1);
  }
  c.restore();
}

/** Vệt đạn + vệt vung gậy của đồng đội (lớp phát sáng) */
export function drawAllyShots(c, npcs) {
  let any = false;
  for (const n of npcs) {
    const C = n.combat;
    if (C?.swing > 0 && n.arm && !n.dead) {                      // vệt vung gậy: cung trắng mờ dần
      const k = C.swing / 0.2;
      c.save(); c.globalAlpha = 0.55 * k; c.strokeStyle = "#e8eef8"; c.lineWidth = 2;
      c.beginPath(); c.arc(n.x, n.y - 11, 13, C.swingA - 1.1 + (1 - k) * 0.8, C.swingA + 0.3 + (1 - k) * 0.8); c.stroke(); c.restore();
    }
    const s = C?.shot;
    if (!s) continue;
    if (!any) { c.save(); c.globalCompositeOperation = "lighter"; c.lineWidth = 1; any = true; }
    const k = Math.max(0, s.t / 0.06);
    c.strokeStyle = `rgba(255,226,150,${0.35 + 0.55 * k})`;
    c.beginPath(); c.moveTo(s.x0, s.y0); c.lineTo(s.x1, s.y1); c.stroke();
  }
  if (any) c.restore();
}
