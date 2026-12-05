// =====================================================================================
//  ĐIỀU KHIỂN CẢM ỨNG (điện thoại / máy tính bảng, chơi màn hình NGANG)
//
//  - Nửa trái màn hình : cần điều khiển DI CHUYỂN (chạm ở đâu, cần hiện ở đó)
//  - Nửa phải màn hình : cần NGẮM + BẮN (kéo theo hướng nào là bắn hướng đó, có hỗ trợ ngắm)
//  - Cột nút bên phải  : Đổi súng · Nhặt/Tương tác (E) · Ghép vũ khí · Kỹ năng · Lướt · Tạm dừng
//  Kết quả ghi vào `input` (dùng chung với bàn phím/chuột trong main.js):
//    input.joy       = { x, y }  vector di chuyển (-1..1)
//    input.touchAim  = góc ngắm (radian) hoặc null nếu không ngắm
//    input.mouse.left = true khi đang kéo cần ngắm (= giữ cò)
// =====================================================================================

/** Thiết bị cảm ứng chính (điện thoại / tablet) — laptop cảm ứng sẽ tự bật khi chạm màn hình lần đầu */
export const isTouchDevice = () => matchMedia("(hover: none) and (pointer: coarse)").matches;

const STICK_EM = 3.4;     // bán kính cần điều khiển (đơn vị em của #stage)
const DEAD = 0.18;        // vùng chết

export class TouchControls {
  /** actions: { press(key), goMenu() } */
  constructor(stage, input, actions) {
    this.stage = stage;
    this.input = input;
    this.actions = actions;
    this.visible = false;
    input.joy = { x: 0, y: 0 };
    input.touchAim = null;
    this.build();
  }

  build() {
    const root = document.createElement("div");
    root.id = "touch";
    root.className = "touch-ui hidden";
    root.innerHTML = `
      <div class="tz tz-left"></div>
      <div class="tz tz-right"></div>
      <div class="stick stick-move idle"><div class="knob"></div><span class="stick-label">DI CHUYỂN</span></div>
      <div class="stick stick-aim idle"><div class="knob"></div><span class="stick-label">NGẮM · BẮN</span></div>
      <button type="button" class="tbtn t-pause" data-key="p" aria-label="Tạm dừng">❚❚</button>
      <button type="button" class="tbtn t-swap" data-key="q" aria-label="Đổi vũ khí">ĐỔI<small>SÚNG</small></button>
      <button type="button" class="tbtn t-use disabled" data-key="e" aria-label="Nhặt / tương tác">E<small class="t-use-lb">NHẶT</small></button>
      <button type="button" class="tbtn t-merge hidden" data-key="g" aria-label="Ghép vũ khí">GHÉP</button>
      <button type="button" class="tbtn t-skill" data-key=" " aria-label="Kỹ năng"><span class="cd"></span>KỸ<small>NĂNG</small></button>
      <button type="button" class="tbtn t-dash" data-key="shift" aria-label="Lướt"><span class="cd"></span>LƯỚT</button>
      <!-- CỐT TRUYỆN: bắn từng phát (chạm 1 lần = 1 viên), hồi máu, nạp đạn -->
      <button type="button" class="tbtn t-fire" data-key="fire" aria-label="Bắn">BẮN</button>
      <button type="button" class="tbtn t-heal" data-key="f" aria-label="Băng bó">BĂNG<small>BÓ</small></button>
      <button type="button" class="tbtn t-reload2" data-key="r" aria-label="Nạp đạn">NẠP</button>
      <div class="t-bagrow hidden" aria-label="Túi Chiến Thuật">
        <button type="button" class="t-bag empty" data-key="z" aria-label="Ô túi 1"></button>
        <button type="button" class="t-bag empty" data-key="x" aria-label="Ô túi 2"></button>
        <button type="button" class="t-bag empty" data-key="c" aria-label="Ô túi 3"></button>
        <button type="button" class="t-bag empty" data-key="v" aria-label="Ô túi 4"></button>
        <button type="button" class="t-reload" data-key="r" aria-label="Nạp đạn">R</button>
      </div>
      <div class="t-pausemenu hidden">
        <p>TẠM DỪNG</p>
        <button type="button" class="btn-start t-resume">TIẾP TỤC</button>
        <button type="button" class="btn-secondary t-home">VỀ MENU</button>
      </div>`;
    this.stage.append(root);
    this.root = root;
    this.el = {
      zl: root.querySelector(".tz-left"), zr: root.querySelector(".tz-right"),
      move: root.querySelector(".stick-move"), aim: root.querySelector(".stick-aim"),
      skill: root.querySelector(".t-skill"), dash: root.querySelector(".t-dash"), swap: root.querySelector(".t-swap"),
      use: root.querySelector(".t-use"), useLb: root.querySelector(".t-use-lb"), merge: root.querySelector(".t-merge"),
      pauseMenu: root.querySelector(".t-pausemenu"),
      bagRow: root.querySelector(".t-bagrow"), bags: [...root.querySelectorAll(".t-bag")],
    };
    this.bagSig = "";
    this.bindStick(this.el.zl, this.el.move, (x, y, on) => {
      this.input.joy.x = on ? x : 0;
      this.input.joy.y = on ? y : 0;
    });
    this.bindStick(this.el.zr, this.el.aim, (x, y, on) => {
      const m = Math.hypot(x, y);
      if (on && m > DEAD) { this.input.touchAim = Math.atan2(y, x); this.input.mouse.left = !this.story; }   // cốt truyện: cần chỉ để NGẮM, bắn bằng nút BẮN
      else { if (!on) this.input.touchAim = null; this.input.mouse.left = false; }
    });
    // Nút bấm: chạm = nhấn phím tương ứng
    for (const b of root.querySelectorAll(".tbtn, .t-bag, .t-reload")) {
      const press = (e) => { e.preventDefault(); e.stopPropagation(); b.classList.add("down"); this.actions.press(b.dataset.key); if (b.dataset.key === "fire") this.input.fireHeld = true; navigator.vibrate?.(8); };
      const up = (e) => { e.preventDefault(); b.classList.remove("down"); if (b.dataset.key === "fire") this.input.fireHeld = false; };   // 9.3: giữ nút BẮN = súng tự động xả liên tục
      b.addEventListener("touchstart", press, { passive: false });
      b.addEventListener("touchend", up, { passive: false });
      b.addEventListener("touchcancel", up, { passive: false });
    }
    root.querySelector(".t-resume").addEventListener("click", () => this.actions.press("p"));
    root.querySelector(".t-home").addEventListener("click", () => this.actions.goMenu());
  }

  /** Cần điều khiển "nổi": chạm vào vùng nào thì tâm cần đặt tại đó */
  bindStick(zone, stick, onChange) {
    const knob = stick.querySelector(".knob");
    let id = null, ox = 0, oy = 0;
    const radius = () => STICK_EM * parseFloat(getComputedStyle(this.stage).fontSize);
    const local = (t) => { const r = this.stage.getBoundingClientRect(); return [t.clientX - r.left, t.clientY - r.top]; };
    const set = (t) => {
      const [x, y] = local(t), R = radius();
      let dx = x - ox, dy = y - oy;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      onChange(dx / R, dy / R, true);
    };
    zone.addEventListener("touchstart", (e) => {
      e.preventDefault();
      if (id !== null) return;
      const t = e.changedTouches[0];
      id = t.identifier;
      [ox, oy] = local(t);
      stick.style.left = `${ox}px`; stick.style.top = `${oy}px`;
      stick.classList.remove("idle"); stick.classList.add("active");
      set(t);
    }, { passive: false });
    zone.addEventListener("touchmove", (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) if (t.identifier === id) set(t);
    }, { passive: false });
    const end = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== id) continue;
        id = null;
        knob.style.transform = "";
        stick.style.left = stick.style.top = "";
        stick.classList.add("idle"); stick.classList.remove("active");
        onChange(0, 0, false);
      }
    };
    zone.addEventListener("touchend", end);
    zone.addEventListener("touchcancel", end);
  }

  /** Gọi mỗi frame: ẩn/hiện, vòng hồi chiêu trên nút */
  sync(game, playing) {
    const S = game.story, talk = !!(S && (S.paused || S.lockInput || S.ended || game.storyUI?.busy));   // đang hội thoại / diễn cảnh: ẩn nút
    const show = playing && !game.choosing && !game.shopping && !talk;
    if (!!S !== this.story) { this.story = !!S; this.root.classList.toggle("story", this.story); this.root.querySelector(".stick-aim .stick-label").textContent = S ? "NGẮM · ĐÈN PIN" : "NGẮM · BẮN"; }
    if (show !== this.visible) {
      this.visible = show;
      this.root.classList.toggle("hidden", !show);
      if (!show) this.reset();
    }
    if (!show) return;
    this.el.pauseMenu.classList.toggle("hidden", !game.paused);
    const p = game.player;
    this.el.skill.style.setProperty("--cd", String(p.skillCd > 0 ? p.skillCd / p.skillCdMax : 0));
    this.el.skill.style.setProperty("--skill", p.skill.color);
    this.el.dash.style.setProperty("--cd", String(p.rollCd / p.rollCdMax));
    this.el.swap.classList.toggle("disabled", !p.weapons[1]);
    this.el.use.classList.toggle("disabled", !game.interactTarget);
    this.el.use.classList.toggle("ready", !!(S && game.interactTarget));
    const lb = S && game.interactTarget ? String(game.interactTarget.label ?? "XEM").toUpperCase().slice(0, 14) : "NHẶT";
    if (this.el.useLb.textContent !== lb) this.el.useLb.textContent = lb;
    this.el.merge.classList.toggle("hidden", !p.mergeable);
    // Rút Quân: 4 nút Túi Chiến Thuật + nút nạp đạn (vẽ lại icon khi túi thay đổi)
    const run = game.run;
    this.el.bagRow.classList.toggle("hidden", !run);
    if (run) {
      const sig = run.bag.map((s) => (s ? `${s.id}${s.n}` : "-")).join("|");
      if (sig !== this.bagSig) {
        this.bagSig = sig;
        run.bag.forEach((s, i) => {
          const b = this.el.bags[i];
          b.replaceChildren();
          b.classList.toggle("empty", !s);
          if (!s) return;
          const cv = document.createElement("canvas"); cv.width = cv.height = 16;
          const c2 = cv.getContext("2d"); c2.imageSmoothingEnabled = false; game.drawItemIcon?.(c2, s.id, 0, 0, 16);
          const n = document.createElement("span"); n.className = "cnt"; n.textContent = s.n;
          b.append(cv, n);
        });
      }
    }
  }

  reset() {
    this.input.joy.x = this.input.joy.y = 0;
    this.input.touchAim = null;
    this.input.mouse.left = false;
  }
}
