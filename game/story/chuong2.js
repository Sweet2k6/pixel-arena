// =====================================================================================
//  CHƯƠNG 2 — TIẾT HỌC CUỐI   (hồi tưởng 20:45 – 21:30, Minh Huy kể)
//  Phần A: giờ giải lao bình thường, đi một vòng lớp làm quen 33 người.
//  Phần B: 21:15 — sinh viên ký túc xá lao vào cắn thầy Tuấn. Người chơi bị bịt mắt, đánh ngất từ phía sau.
//  Phần C: CHỌN 1 TRONG 33 NGƯỜI, điều khiển người đó chạy khỏi lớp. Mỗi góc nhìn thấy một mảnh sự thật khác.
//          4 người chết (story VICTIMS ở storyRun.js — chọn trúng ai thì đổi người dự bị).
// =====================================================================================
import { room, dayRoom } from "./rooms.js";

/** Chỗ ngồi giờ giải lao: [cột, hàng, id, lời nói khi bấm E] */
const SEATS = [
  [3, 7, "trung", "Học xong tiết này về ngủ. Mai còn thi Mạng máy tính."],
  [4, 7, "phong", "Hê hê, {ten}! Ăn bánh không? Nhân đậu xanh đó."],
  [6, 7, "thiennhan", "Câu 3 đề cương là cây AVL. Xoay trái hai lần. {Ong} hiểu chưa?"],
  [7, 7, "quoctien", "Ừm. Bàn này hơi chật."],
  [11, 7, "nhu", "{ten} ơi, mưa vầy về có ướt không? Tui quên đem áo mưa rồi..."],
  [13, 7, "ngan", "Hôm nay {ong} lạ ghê. Ngồi im re vậy."],
  [14, 7, "hoaibao", "Tui buồn ngủ quá trời."],
  [17, 7, "quison", "Mai {ong} cho tui mượn vở chép bài nha."],
  [18, 7, "minhthat", "Đừng có nói chuyện. Lát thầy vào bây giờ."],
  [20, 7, "dinhtrong", "Cuối tuần đi phượt Tà Xùa không? Thiếu một người."],
  [3, 10, "tando", "Gì nhìn? Đi chỗ khác chơi."],
  [4, 10, "quocviet", "Ơ... {ong} có thấy cái bút của tui đâu không?"],
  [6, 10, "khaihoan", "Tối nay đá bóng không? À mưa. Thôi."],
  [7, 10, "ducdung", "..."],
  [10, 10, "quoccuong", "Hít đất thi không? Ba mươi cái."],
  [11, 10, "dangkhoa", "Code của tui chạy rồi. Đừng hỏi tại sao."],
  [14, 10, "tingo", "{ten}, lát về đi ăn bánh tráng trộn không? Tui bao. Nói chơi, {ong} bao."],
  [17, 10, "tuananh", "Tối nay leo rank. Vào đúng 11 giờ nha."],
  [18, 10, "lethinh", "Ê {ten}, nghe chuyện con ma ký túc xá chưa? Ha, giỡn thôi."],
  [20, 10, "quyet", "...Ừ."],
  [21, 10, "ductien", "Lớp trưởng nghỉ, tui là lớp phó nên tui điểm danh thay. Đừng chạy đâu nha."],
  [3, 13, "duy", "Anh em, xong tiết đi nhậu. Ai không đi là không phải anh em."],
  [4, 13, "truonggiang", "Tui về sớm. Có lịch ôn thi."],
  [6, 13, "vinhthinh", "...(Vĩnh Thịnh kéo khẩu trang lên cao hơn, không nói gì.)"],
  [7, 13, "ducanh", "Tổ một đủ người rồi nha lớp phó. Tui đếm hai lần rồi."],
  [10, 13, "tiendat", "Hehe, đề kiểm tra tui có rồi. Muốn xem không? Giỡn."],
  [11, 13, "trongkhoa", "Có ai còn mì gói không..."],
  [13, 13, "tuankiet", "Ừ. Chào."],
  [14, 13, "congnguyen", "{ten}! Nghe tui kể chuyện cười nè. ...Thôi quên mất rồi."],
  [19, 12, "trongtri", "Máy chiếu lại hư. Tui sửa thử."],
  [16, 11, "nhathuy", "Suỵt, tui đang đọc."],
  [19, 11, "vanvinh", "Thấy cái điện thoại mới của tui chưa? Mới mua hôm qua đó."],
];
/** 33 người có thể chọn ở Phần C (thứ tự hiện trên màn chọn) */
const CLASS = ["trung", "phong", "thiennhan", "quoctien", "thanhxuan", "tingo", "tando", "quocviet", "khaihoan", "ducdung", "quoccuong", "dangkhoa",
  "duy", "truonggiang", "vinhthinh", "ducanh", "tiendat", "trongkhoa", "tuankiet", "congnguyen", "trongtri",
  "tuananh", "lethinh", "quyet", "ductien", "vanvinh", "nhathuy", "nhu", "ngan", "hoaibao", "quison", "minhthat", "dinhtrong"];

const seatOf = (id) => SEATS.find((s) => s[2] === id) ?? [12, 11, id];

/** 9.0: cả lớp xôn xao giờ giải lao — từng cặp quay sang nói chuyện: [người A, câu A, người B, câu B] */
const CHATTER = [
  ["phong", "Trung ơi, cho tui chép bài tập về nhà đi mà.", "trung", "Tự làm đi. Có ba câu."],
  ["phong", "Bánh đậu xanh nè, ai ăn hông? Hê hê.", "quoctien", "...Cho tui một cái."],
  ["lethinh", "Ê, nghe chuyện con ma ký túc xá chưa?", "tuananh", "Xạo. Kể hoài một chuyện."],
  ["congnguyen", "Biết sao con gà qua đường không?", "khaihoan", "Thôi khỏi! Ha ha ha!"],
  ["vanvinh", "Coi nè, camera 108 chấm, chụp mưa nét căng.", "tiendat", "Chụp tui cái coi! Hehe."],
  ["duy", "Xong tiết đi nhậu nha. Ai không đi là không phải anh em.", "tando", "Mưa vầy đi đâu mày."],
  ["quoccuong", "Hít đất thi không? Ba mươi cái.", "hoaibao", "Tui ngủ. Kêu tui khi nào hết tiết."],
  ["nhu", "Ngân ơi, có dư áo mưa không?", "ngan", "Không... tui cũng quên đem."],
  ["dinhtrong", "Cuối tuần lên Tà Xùa nha! Săn mây!", "quison", "Tiền đâu mà đi ông."],
  ["trongkhoa", "Có ai còn mì gói không...", "congnguyen", "Có nè! Mì tôm chua cay, đổi lấy nửa ổ bánh mì."],
  ["dangkhoa", "Code chạy rồi. Đừng ai hỏi tại sao.", "trongtri", "Chạy là được rồi, ha ha."],
  ["ductien", "Mười phút nữa điểm danh nha mọi người!", "ducanh", "Tổ một đủ rồi nha lớp phó."],
  ["minhthat", "Trật tự chút đi. Thầy sắp vô rồi đó.", "tiendat", "Dạ thưa lớp trưởng tương lai. Hehe."],
  ["tingo", "Tối nay ăn bánh tráng trộn không? Tui bao. Nói chơi.", "phong", "Ha ha! Huy bao thiệt thì tui đi!"],
  ["truonggiang", "Ồn quá. Tui đang ôn bài.", "duy", "Học bá lại lên tiếng kìa anh em."],
  ["quocviet", "Ủa cây bút tui đâu rồi ta...", "nhathuy", "Suỵt. Nó nằm dưới ghế {ong} kìa."],
  ["tuankiet", "...", "tuananh", "Kiệt nói gì đi chứ, ngồi im ru vậy."],
];
/** 9.0: lúc hỗn loạn cả lớp chia 4 ngả (người dẫn đầu đứng đầu danh sách) */
const RUN_GROUPS = [
  { ids: ["trung", "phong", "thiennhan", "quoctien", "nhu", "quison", "hoaibao", "tingo"], shout: "Xuống thư viện tầng 1! Cửa ở đó chắc nhất!" },
  { ids: ["tando", "khaihoan", "ducdung", "quoccuong", "dangkhoa", "dinhtrong"], shout: "Theo tao! Xuống nhà thi đấu!" },
  { ids: ["duy", "vinhthinh", "truonggiang", "ducanh", "tiendat", "trongkhoa", "tuankiet", "trongtri"], shout: "Anh em! Ra nhà xe, lấy xe mà chạy!" },
  { ids: ["ductien", "quyet", "lethinh", "tuananh", "nhathuy"], shout: "Lên tầng 3! Phòng máy có cửa sắt!" },
];
const STRAYS = ["vanvinh", "congnguyen", "ngan"];
const POVX = (s) => s.G.pov;

export default {
  id: "ch2", no: 2, next: "ch3",
  title: "Tiết Học Cuối",
  short: "Chương 2",
  loadout: { weapons: [{ id: "gBaton", name: "Cán chổi" }], ammo: { pistol: 0 } },
  zombieHp: 2.0,
  start: { map: "lop", at: "1" },
  objective: "Giờ giải lao",

  intro: "intro",

  maps: {
    lop: dayRoom("lop", {
      name: "Phòng B.204", dark: 0.35, indoorRain: 0.4,
      onEnter: "lop_vao",
      onLoad: "lop_load",
      objects: {
        A: { type: "door", label: "Ra hành lang", event: "cua_lop", to: ["hanhlang", "B"], toIf: "pov_chay" },
        3: { type: "look", label: "Xem bảng", text: "Bảng ghi: *Kiểm tra giữa kỳ — Cấu trúc dữ liệu. Tuần sau.*", unless: "hon_loan" },
        4: { type: "look", label: "Nhìn ra cửa sổ", text: "Mưa to. Ở cổng trường có mấy chiếc xe trắng đậu sẵn từ lúc nào.", unless: "hon_loan" },
      },
    }),
    hanhlang: room("hanhlang", {
      onEnter: "hl_vao",
      lights: [[8, 4, { mode: "flicker" }], [20, 4, { mode: "flicker" }], [32, 4, { mode: "flicker", color: "#ffd0a0" }], [44, 4, { mode: "on" }], [6, 9, { mode: "flicker", color: "#ffd890" }], [24, 9, { mode: "off" }], [40, 9, { mode: "flicker", color: "#c8e0ff" }]],
      objects: {
        B: { type: "door", label: "Phòng B.204", locked: true, lockText: "Không quay lại được nữa." },
        C: { type: "door", label: "Nhà vệ sinh nam", locked: true, lockText: "Có người giữ chặt cửa từ bên trong." },
        D: { type: "door", label: "Phòng Giáo Vụ", locked: true, lockText: "Khóa." },
        K: { type: "door", label: "Kho dụng cụ", locked: true, lockText: "Khóa trái từ bên ngoài. Ổ khóa còn mới tinh." },
        U: { type: "exit", to: ["hanhlang3", "S"], h: 3, under: "/", locked: true, lockText: "Không, phải xuống dưới." },
        E: { type: "trigger", event: "het_chay", w: 2, h: 3, under: "/" },
        6: { type: "zombie", kind: "zRunner" },
        9: { type: "trigger", event: "hl_vanvinh", h: 5 },
        5: { type: "trigger", event: "hl_wc", h: 5 },
        4: { type: "trigger", event: "hl_kho", w: 2, h: 5 },
      },
    }),
    wc: room("wc", { dark: 0.95, objects: { C: { type: "door", label: "Cửa", locked: true, lockText: "Không. Không được mở." } } }),
    thuvien: room("thuvien", { objects: { L: { type: "door", locked: true, lockText: "Đã khóa." }, Q: { type: "door", locked: true, lockText: "Đã khóa." } } }),
  },

  events: {
    intro: [
      ["fade", "out", 0.01],
      ["wait", 0.4],
      ["title", "TIẾT HỌC CUỐI", "Chương 2", 3.4],
      ["say", "tingo", "Tối nay... lúc đầu vui lắm."],
      ["say", "tingo", "Tiết ba. Ngoài trời mưa to. Giờ giải lao cả lớp ồn như cái chợ — đứa ăn vặt, đứa chơi game, đứa bàn chuyện cuối tuần."],
      ["fade", "in", 1.6],
      ["say", "", "*20:45 — Giờ giải lao.*"],
      ["objective", "Giờ giải lao — ra cửa lớp"],
      ["hint", "Đi quanh lớp, bấm E để nói chuyện với mọi người", "Đi quanh lớp, chạm E để nói chuyện"],
    ],
    lop_vao: [
      ["if", "!hon_loan", [
        (s) => { for (const [c, r, id, text] of SEATS) OPSdo(s, "npcAt", c, r, id, { text }); },
        // giờ giải lao: người ngồi tại chỗ, người quay sang nói chuyện với bạn bên cạnh, vài người đi loanh quanh
        (s) => {
          s.npcs.forEach((n, i) => {
            if (n.dead || n.follow) return;
            const k = ((i * 37 + 11) % 100) / 100;
            if (k < 0.4) { n.pose = "sit"; n.poseK = n.poseTo = 1; }
            else if (k < 0.58) n.mingle = true;
            else {
              const nb = s.npcs.filter((m) => m !== n && !m.dead && Math.abs(m.y - n.y) < 20).sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x))[0];
              if (nb) n.faceLeft = nb.x < n.x;
            }
          });
        },
        ["npcAt", 12, 3, "thaylam", { text: "Mười lăm phút nữa vào lớp nha các em. Đừng đi xa." }],
        ["chatter", CHATTER],
      ]],
    ],
    cua_lop: [
      ["if", "!xuan_den", [
        ["flag", "xuan_den"],
        ["npcAt", 20, 3, "thanhxuan", { key: "xuan_door" }],
        ["sfx", "door"],
        ["say", "", "Cánh cửa mở ra trước khi bạn kịp chạm tay. Thanh Xuân đứng đó, áo mưa trắng còn nhỏ nước."],
        ["say", "thanhxuan", "...A. Xin lỗi. Tui tới trễ."],
        ["say", "me", "Ướt hết rồi kìa. Nè, khăn giấy."],
        ["say", "", "Xuân nhìn gói khăn giấy rất lâu, như không biết phải cầm nó thế nào."],
        ["say", "thanhxuan", "...Cảm ơn."],
        ["say", "", "Cô quay mặt đi. Hai tai đỏ ửng."],
        ["sfx", "chime"],
        ["say", "thaylam", "Vào lớp các em. Tiết ba."],
        ["chatter", null],
        ["fade", "out", 0.8],
        ["npcGone", "xuan_door"],
        ["npcAt", 10, 7, "thanhxuan"],
        ["warpAt", 13, 10],
        ["face", "up"],
        ["fade", "in", 0.8],
        ["say", "thaylam", "Rồi. Hôm nay mình ôn cây nhị phân tìm kiếm. Ai lên bảng..."],
        ["thunder"],
        ["say", "", "*21:14.*"],
        // 9.1: cảnh thầy Tuấn — đập cửa, im lặng, cửa vỡ tung, quay chậm, máy quay đẩy sát
        ["cine", true],
        ["lights", "flicker"],
        ["wait", 0.6],
        ["doorHit", "A", 0.6],
        ["wait", 0.9],
        ["doorHit", "A", 1],
        ["say", "", "Cửa lớp rung lên. Không phải tiếng gõ. Là tiếng đập."],
        ["doorHit", "A", 1.2],
        ["wait", 0.4],
        ["doorHit", "A", 1.4],
        ["say", "", "Cả lớp im bặt. Mọi cái đầu cùng quay ra cửa."],
        ["say", "minhthat", "Chắc bên ký túc xá lại đánh nhau..."],
        ["npcWalk", "thaylam", [16, 3], 45],
        ["zoom", "A", 1.25, 1.2],
        ["say", "thaylam", "Ai ngoài đó? Có chuyện gì vậy? Các em ngồi yên."],
        ["sfx", "heartbeat"],
        ["wait", 1.2],
        ["breakDoor", "A"],
        ["impact", 0.08],
        ["spawn", "zRunner", "A", { aggro: false, rise: false, tag: "ktx0", wander: false, hold: true }],
        (s) => { const n = s.findNpc("thaylam"); if (n) { s.world.moveBody(n, -12, 2, 6); n.life.emote = null; } },
        ["zoom", "A", 1.5, 5],
        ["say", "", "RẦM! Cánh cửa vỡ toác, mảnh gỗ văng khắp lớp. Một sinh viên lạ bước qua đống vụn — áo ký túc xá rách toạc, mắt đỏ ngầu, cổ nổi đầy gân đen."],
        ["say", "thaylam", "Em... em gì ơi? Em bị thương à? Để thầy—"],
        ["zoom", "thaylam", 1.75, 6],
        ["zWalk", "ktx0", [16, 3]],
        ["wait", 0.35],
        ["impact", 0.1],
        ["slow", 1.5, 0.25],
        ["die", "thaylam"],
        ["bleed", "thaylam", 1.4],
        ["shout", "nhu", "Á!!!"], ["shout", "phong", "Thầy!!"], ["shout", "quoctien", "Trời ơi!"], ["shout", "ductien", "Chạy đi!!"],
        ["say", "", "Hắn chồm tới, cắn ngập vào cổ thầy Tuấn. Máu phun thành vệt lên tấm bảng đen. Thầy ngã ngửa ra sau, kính văng xuống sàn."],
        ["zoom", null, 1, 3],
        ["cine", false],
        ["cam", null],
        ["lights", "off"],
        ["dark", 0.92],
        ["torch", true],
        ["flag", "hon_loan"],
        ["shake"],
        ["panic"],
        ["say", "", "Cả lớp vỡ tung. Tiếng ghế đổ. Tiếng hét. Ai đó xô bạn ngã dúi xuống bàn."],
        ["say", "me", "Huy! Huy đâu rồi!"],
        ["wait", 0.4],
        ["flash", "#000000", 1.2],
        ["say", "", "Một bàn tay lạnh buốt bịt lấy mắt bạn từ phía sau."],
        ["say", { name: "???" }, "...lỗi..."],
        ["sfx", "bang"],
        ["fade", "out", 0.3],
        ["wait", 1.2],
        ["say", "tingo", "Tui thấy {ong} ngã xuống. Rồi đèn tắt hẳn."],
        ["say", "tingo", "Lúc đó... ai cũng chỉ lo chạy."],
        ["clearNpcs", true],
        ["clearZombies"],
        ["pickPov", CLASS, ["thanhxuan"]],
        ["call", "pov_bat_dau"],
      ]],
    ],
    pov_bat_dau: [
      (s) => { const [c, r] = seatOf(s.G.pov); OPSdo(s, "become", s.G.pov); OPSdo(s, "warpAt", c, r); },
      ["loadout", [{ id: "gBaton", name: "Cán chổi" }]],
      ["clearZombies"],
      ["npcAt", 15, 4, "thaylam", { dead: true, force: true }],
      // 9.0: cả lớp vẫn còn đó — dạt về cuối phòng, người núp sau bàn, người đứng chết trân
      (s) => {
        const v = s.G.victims, skip = new Set([s.G.pov, "thanhxuan", v[0], v[1]]);
        const all = [...RUN_GROUPS.flatMap((g) => g.ids), ...STRAYS];
        all.forEach((id, i) => {
          if (skip.has(id)) return;
          const [c, r] = seatOf(id), k = (i * 53 + 7) % 10;
          OPSdo(s, "npcAt", c, Math.min(13, r + (k < 4 ? 1 : 0)), id, { key: id, pop: true, still: true });
          const n = s.findNpc(id);
          if (n) { if (k < 3) { n.pose = "sit"; n.poseK = n.poseTo = 1; } n.faceLeft = n.x > 15 * 16; }
        });
        OPSdo(s, "npcAt", 16, 4, v[0], { key: "v0", pop: true, left: true });
        OPSdo(s, "npcAt", 17, 6, v[1], { key: "v1", pop: true });
        if (s.G.pov !== "tando") { const n = s.findNpc("tando"); if (n) { n.x = 18 * 16 + 8; n.y = 6 * 16 + 13; } }
      },
      ["pose", "v0", "sit"],
      // đèn chập chờn (không tắt hẳn) để thấy cả lớp đang hoảng loạn; đèn pin chiếu về phía thầy
      ["lights", "flicker"], ["dark", 0.74],
      (s) => { const p = s.player; p.aim = Math.atan2(4 * 16 + 8 - p.cy, 15 * 16 + 8 - p.x); },
      ["fade", "in", 1.2],
      ["say", "", "*21:16 — Góc nhìn của {pov}.*"],
      ["say", "", "Đèn trần chập chờn, lúc sáng lúc tắt. Cả lớp dạt về cuối phòng, người núp sau bàn, người đứng chết trân."],
      ["call", "pov_dau"],
      // ---- Minh Thật và thầy Tuấn (khung điện ảnh, máy quay đẩy dần vào)
      ["cine", true],
      ["cam", [15, 4], 0.8],
      ["zoom", [15, 4], 1.35, 1.2],
      ["sfx", "heartbeat"],
      (s) => s.say(s.G.victims[0], "Thầy ơi! Thầy Tuấn! Thầy nghe em nói không?!"),
      ["say", "", "{v0} quỳ cạnh thầy, hai tay đè lên vết thương ở cổ. Máu trào qua kẽ tay."],
      ["shout", "ductien", "Đừng lại gần! Thật, lùi ra!"],
      (s) => s.say(s.G.victims[0], "Thầy còn thở! Ai có điện thoại gọi cấp cứu đi! Đứng đó làm gì hết vậy?!"),
      ["shout", "nhu", "Gọi rồi... không ai bắt máy hết..."],
      ["wait", 0.8],
      ["convulse", "thaylam", 0.4],
      ["sfx", "growl"],
      ["say", "", "Ngón tay thầy Tuấn giật nhẹ. Một cái. Rồi thêm một cái."],
      ["convulse", "thaylam", 1.2],
      (s) => s.say(s.G.victims[0], "Thầy...? Thầy tỉnh rồi! Mọi người ơi, thầy tỉnh—"),
      ["zoom", [15, 4], 1.8, 5],
      ["npcGone", "thaylam", true],
      ["spawn", "zTeacher", "3", { aggro: false, rise: true, immortal: true, tag: "thay", speed: 0.7, dx: 96, dy: 16, hold: true }],
      ["wait", 0.7],
      ["slow", 1.8, 0.25],
      ["say", "", "Thầy Tuấn ngồi dậy. Chậm rãi. Đầu nghiêng một góc không thể nào."],
      (s) => s.say(s.G.victims[0], "...Thầy?"),
      ["impact", 0.1],
      ["die", "v0"],
      ["bleed", "v0", 1.6],
      ["sfx", "scream"],
      ["shake", 0.5, 5],
      ["say", "", "Thầy vồ lấy {v0}. Tiếng hét của cậu ấy tắt nghẹn giữa chừng."],
      ["zoom", null, 1, 2.5],
      ["cine", false],
      ["cam", null],
      ["panic"],
      ["shake", 0.4, 4],
      // ---- 4 con nữa từ hành lang tràn vào
      ["wait", 0.6],
      ["sfx", "bang"],
      ["spawn", "zRunner", "A", { tag: "ktx", hold: true, aggro: false, wander: false }],
      ["spawn", "zWalker", "A", { tag: "ktx", hold: true, aggro: false, wander: false, dx: -14 }],
      ["spawn", "zWalker", "A", { tag: "ktx_an", hold: true, aggro: false, wander: false, dx: 14 }],
      ["spawn", "zRunner", "A", { tag: "ktx_an", hold: true, aggro: false, wander: false, dy: 10 }],
      ["zWalk", "ktx", [18, 4]], ["zWalk", "ktx_an", [19, 5]],
      ["sfx", "growl"],
      ["say", "", "Ngoài cửa, thêm bốn sinh viên ký túc xá lảo đảo bước vào. Áo dính máu. Miệng há ra, gầm gừ."],
      ["call", "pov_cua"],
      ["zWalk", "ktx_an", [17, 6]],
      // ---- cả lớp chia 4 ngả
      (s) => {
        for (const G of RUN_GROUPS) {
          const lead = G.ids.find((id) => id !== s.G.pov && s.findNpc(id));
          OPSdo(s, "flee", G.ids, "A", { speed: 125, stagger: 0.22, shout: lead ? [lead, G.shout] : null });
        }
        OPSdo(s, "flee", STRAYS, "A", { speed: 115, stagger: 0.4 });
        // 9.2: hỗn loạn thật: người vấp ngã rồi lồm cồm bò dậy chạy tiếp, ghế đổ rầm rầm, xô đẩy ở khung cửa
        const runners = s.npcs.filter((n) => n.leaving && !n.dead);
        for (let k = 0; k < Math.min(5, runners.length); k++) {
          const n = runners[(k * 7 + 3) % runners.length];
          s.timers.push({ t: 0.6 + k * 0.55 + Math.random() * 0.3, res: () => { if (n.dead || n.gone) return; n.pose = "lie"; n.poseK = 1; n.poseTo = 0; s.bark(n, "bitten", ["Á!", "Đừng đẩy!!", "Chân tui!", "Tránh ra!!", "Ối!"][k]); s.audio.bang?.(s.game.sound); s.game.pfx?.burst(n.x, n.y, Math.random() * 6.28, 4, ["#6a4a2a", "#8a6238"]); } });
        }
        for (let k = 0; k < 6; k++) s.timers.push({ t: 0.3 + k * 0.4 + Math.random() * 0.3, res: () => { s.audio.bang?.(s.game.sound); s.game.shake(0.1, 1.2); } });
      },
      ["say", "", "Trong lúc lũ quái còn mải xâu xé {v1}, cả lớp ùa ra cửa. Xô đẩy. Vấp ngã. Giẫm lên nhau. Mỗi nhóm hét một hướng: thư viện, nhà thi đấu, nhà xe, phòng máy tầng 3."],
      ["wait", 1.8],
      ["objective", "Chạy khỏi lớp, xuống cầu thang cuối hành lang"],
      ["hint", "Thầy Tuấn không thể bị hạ. Chạy!", "Thầy Tuấn không thể bị hạ. Chạy!"],
      ["autosave"],
      ["mortal", "ktx"],
      (s) => { for (const e of s.game.enemies) if (e.story?.tag === "thay" || e.story?.tag === "ktx") { e.story.hold = false; s.aggro(e, true); } },
      ["flag", "pov_chay"],
    ],
    // ---------- MỖI GÓC NHÌN MỘT MẢNH SỰ THẬT ----------
    pov_dau: [
      ["if", (s) => POVX(s) === "nhu", [
        ["think", "nhu", "Lúc 20:50 tui đứng ở cửa sổ. Bác bảo vệ đứng dưới cổng nói chuyện với một người mặc áo blouse trắng."],
        ["think", "nhu", "Người đó đưa bác một cái phong bì. Bác nhìn quanh rồi nhét vào túi."],
        ["clue", "nhu_baove", "(Góc nhìn Nhu) Lúc 20:50, bác bảo vệ **nhận phong bì** của một người mặc áo blouse trắng ở cổng."],
      ]],
      ["if", (s) => POVX(s) === "trung", [
        ["think", "trung", "Cả lớp la hét. Chỉ có một người không hoảng: Thiện Nhân. Cậu ta đứng yên, gõ điện thoại."],
        ["clue", "trung_tn", "(Góc nhìn Trung) Lúc hỗn loạn, **Thiện Nhân không hề hoảng**, đứng yên gõ điện thoại."],
      ]],
      ["if", (s) => POVX(s) === "thiennhan", [
        ["think", "thiennhan", "Bình tĩnh. Mọi thứ đúng như dự kiến."],
        ["flash", "#000000", 1.4],
        ["sfx", "radio"],
        ["say", "", "*(Đoạn ký ức này bị nhiễu. Ba phút biến mất.)*"],
        ["clue", "tn_3phut", "(Góc nhìn Thiện Nhân) Ký ức của cậu ta **mất ba phút** ngay lúc hỗn loạn."],
      ]],
      ["if", (s) => POVX(s) === "thanhxuan", [
        ["think", "thanhxuan", "Bây giờ. Phải là bây giờ, trước khi anh Nhân kịp tới chỗ cậu ấy."],
        ["think", "thanhxuan", "Xin lỗi. Ngủ một chút thôi."],
        ["say", "", "Xuân đánh ngất {ten} từ phía sau, kéo vào kho dụng cụ, quấn băng, viết lên cửa một dòng phấn đỏ."],
        ["clue", "xuan_that", "(Góc nhìn Xuân) **Chính Xuân** đánh ngất mình và giấu mình vào nhà kho. Cô nói: trước khi \"anh Nhân\" kịp tới."],
      ]],
      ["if", (s) => POVX(s) === "tingo", [["think", "tingo", "Phải tìm {ten}... Không, phải chạy trước đã. Xin lỗi..."]]],
      ["if", (s) => POVX(s) === "ngan", [["think", "ngan", "Đúng giờ. Phải về chỗ của mình."]]],
    ],
    // 9.2: CÚ ĐẨY — Tấn Đô lấy {v1} làm mồi để tự mình lách qua cửa. Máy quay đặt ngay khung cửa, quay chậm.
    pov_cua: [
      ["cine"],
      ["cam", [19, 4], 0.9],
      ["say", "", "Mấy cái xác sống lảo đảo chắn gần cửa. Cả lớp dồn cục ở cuối phòng. Không ai dám bước lên trước."],
      ["if", (s) => POVX(s) === "tando", [
        ["think", "tando", "Tao phải ra. Tao phải ra trước."],
        ["walkTo", 21, 5, 2.2],
      ], [
        ["shout", "tando", "Tránh ra! Tao ra trước!"],
        ["npcWalk", "tando", [21, 5], 150],
      ]],
      ["npcWalk", "v1", [20, 6], 150, false],
      (s) => s.say(s.G.victims[1], "Đô! Đợi tui với! Đợi tui—"),
      ["zWalk", "ktx", [20, 4]],
      ["wait", 0.5],
      ["zoom", [20, 5], 1.5, 3],
      ["say", "", "Một con quái quay phắt lại, lao thẳng về phía hai người đang đứng sát cửa."],
      ["if", (s) => POVX(s) === "tando", [
        ["think", "tando", "Nó tới rồi. Một trong hai đứa. Tao hay nó."],
        ["say", "", "Hai bàn tay của chính bạn túm lấy cổ áo {v1}, xô mạnh về phía con quái."],
      ], [
        ["npcFace", "tando", "left"],
        ["say", "", "Tấn Đô quay lại. Túm lấy cổ áo {v1}. Và xô mạnh — thẳng về phía con quái."],
      ]],
      ["slow", 1.4, 0.25], ["impact"], ["shake", 0.4, 4],
      ["npcWalk", "v1", [18, 5], 260, false],
      ["wait", 0.18],
      ["pose", "v1", "lie"],
      (s) => s.say(s.G.victims[1], "ĐÔ?!"),
      ["sicAll", "ktx", "v1"],
      ["wait", 0.35],
      ["die", "v1", "bite"], ["feed", "v1", 3.5],
      ["sfx", "scream"],
      ["if", (s) => POVX(s) === "tando", [
        ["clue", "tando_day", "(Góc nhìn Tấn Đô) **Tấn Đô đẩy {v1}** về phía con quái làm mồi, để tự mình lách qua cửa."],
      ], [["if", (s) => POVX(s) === "ducdung", [
        ["think", "ducdung", "Tui thấy. Tui thấy hết. Nó cố tình."],
        ["clue", "tando_day", "(Góc nhìn Đức Dũng) **Tấn Đô đẩy {v1}** về phía con quái làm mồi, rồi lách qua cửa."],
      ], [["say", "", "Mọi chuyện diễn ra chưa tới hai giây. Trong ánh đèn chập chờn, không ai dám chắc mình vừa thấy gì."]]]]],
      ["if", (s) => POVX(s) !== "tando", [["flee", ["tando"], "A", { speed: 160 }]]],
      ["zoom", null, 1, 2.5],
      ["cam", null], ["cine", false],
      ["if", (s) => POVX(s) === "vinhthinh", [
        ["hurt", 1],
        ["think", "vinhthinh", "Nó cắn trúng tay mình lúc mình chen qua. Không sâu lắm. Không sao. Không ai thấy."],
        ["say", "", "Vĩnh Thịnh kéo tay áo xuống, kéo khẩu trang lên cao hơn."],
        ["clue", "vt_can", "(Góc nhìn Vĩnh Thịnh) Thịnh **bị cắn vào tay** ngay từ đầu, và giấu đi."],
      ]],
    ],
    lop_load: [
      ["if", { if: "hon_loan", unless: "het_chay" }, [
        ["dark", 0.92], ["lights", "off"], ["torch", true],
        ["spawn", "zTeacher", "3", { aggro: true, rise: false, immortal: true, tag: "thay", speed: 0.7, dx: 48, dy: 16 }],
        ["flag", "pov_chay"],
      ]],
    ],
    hl_vao: [
      ["if", "!hl_da_vao", [
        ["flag", "hl_da_vao"],
        // 9.0: thấy tận mắt cả lớp chạy mỗi người một ngả: nhóm lên lầu (bên trái), các nhóm khác xuống dưới (bên phải)
        (s) => {
          const up = RUN_GROUPS[3].ids.filter((id) => id !== s.G.pov).slice(0, 3), down = [RUN_GROUPS[0].ids, RUN_GROUPS[1].ids, RUN_GROUPS[2].ids].map((L) => L.find((id) => id !== s.G.pov)).filter(Boolean);
          up.forEach((id, i) => OPSdo(s, "npcAt", 4 + i, 4 + (i % 2), id, { key: "run_" + id, pop: true, still: true }));
          down.forEach((id, i) => OPSdo(s, "npcAt", 9 + i * 2, 4 + (i % 3), id, { key: "run_" + id, pop: true, still: true }));
          OPSdo(s, "flee", up.map((id) => "run_" + id), [2, 5], { speed: 120, stagger: 0.15, shout: up[0] ? ["run_" + up[0], "Lên lầu! Nhanh lên!"] : null });
          OPSdo(s, "flee", down.map((id) => "run_" + id), [47, 5], { speed: 135, stagger: 0.2, shout: down[0] ? ["run_" + down[0], "Xuống dưới! Đừng đứng lại!"] : null });
        },
        ["say", "", "Hành lang tối om. Mấy đứa lên lầu, mấy đứa lao về cầu thang cuối hành lang. Tiếng chân chạy rầm rập."],
        ["if", (s) => POVX(s) === "lethinh", [
          ["say", "", "Dưới chân Lê Thịnh có một chiếc bộ đàm ai đánh rơi. Đèn đỏ vẫn nhấp nháy."],
          ["think", "lethinh", "Của ai vậy ta... Cứ cầm đã."],
          ["clue", "lt_bodam", "(Góc nhìn Lê Thịnh) Thịnh **nhặt được một bộ đàm** đang bật trên hành lang."],
        ]],
      ]],
    ],
    hl_vanvinh: [
      // 9.0: {v2} quay lại lớp lấy điện thoại — người chơi thấy rõ từ đầu tới cuối
      (s) => OPSdo(s, "npcAt", 11, 5, s.G.victims[2], { key: "v2", pop: true, left: true }),
      ["emote", "v2", "!"],
      (s) => s.say(s.G.victims[2], "Khoan... khoan đã! Điện thoại! Điện thoại tui còn trong lớp!"),
      ["if", (s) => s.G.victims[2] === "vanvinh", [["say", "vanvinh", "Mới mua hôm qua đó! Hình, danh bạ, tài khoản ngân hàng, cái gì cũng trong đó!"]]],
      ["say", "me", "Đừng! Trong đó có tụi nó! Thầy Tuấn cũng—"],
      (s) => s.say(s.G.victims[2], "Lấy cái rồi ra liền! Năm giây thôi!"),
      ["cam", "B", 0.8],
      ["flee", ["v2"], "B", { speed: 140 }],
      ["wait", 0.9],
      ["say", "", "{v2} lách qua khe cửa, quay ngược vào lớp B.204."],
      ["wait", 0.7],
      ["sfx", "bang"], ["shake", 0.3, 3],
      ["say", "", "Bên trong vang lên tiếng bàn ghế đổ rầm rầm."],
      ["cine"],
      (s) => OPSdo(s, "npcAt", 6, 3, s.G.victims[2], { key: "v2b", pop: true }),
      ["npcWalk", "v2b", [6, 4], 70, false],
      ["bleed", "v2b", 1.4],
      ["zoom", [6, 4], 1.5, 3],
      (s) => s.say(s.G.victims[2], "C-cứu... cứu tui... lấy được rồi nè... điện thoại nè..."),
      ["spawn", "zTeacher", "B", { aggro: false, rise: false, immortal: true, hold: true, wander: false, tag: "thay2", dy: -6 }],
      ["sfx", "growl"], ["impact"], ["slow", 1.2, 0.3],
      ["say", "", "Một bàn tay xám ngoét túm lấy cổ áo {v2} từ phía sau. Là thầy Tuấn."],
      ["sfx", "scream"],
      ["flee", ["v2b"], "B", { speed: 210 }],
      (s) => { const m = s.world.markers.B, d = { x: m.col * 16 + 8, y: m.row * 16 + 8 }; for (const e of s.liveTagged("thay2")) { e.story.hold = true; e.passive = true; e.goalX = d.x; e.goalY = d.y; e.story.recall = d; e.story.recallT = 1.6; } },
      ["say", "", "Thầy lôi tuột {v2} ngược vào bóng tối. Hai gót giày cào lên nền gạch thành hai vệt dài."],
      ["zoom", null], ["cine", false],
      ["say", "", "Rồi tiếng chuông điện thoại reo lên sau cánh cửa — reo mãi, reo mãi. Không ai bắt máy."],
      ["cam", null],
      (s) => { (s.G.dead ??= {})[s.G.victims[2]] = true; },
      ["think", "me", "{v2} không ra nữa. ...Không được quay lại."],
    ],
    hl_wc: [
      ["sfx", "bang"], ["shake", 0.2, 2],
      ["if", (s) => POVX(s) === "tingo", [
        ["fade", "out", 0.3],
        ["say", "", "Bạn đang ở trong nhà vệ sinh. Hai tay giữ chặt cánh cửa."],
        ["sfx", "bang"],
        (s) => s.say(s.G.victims[3], "Huy! Tui biết {ong} ở trong đó! Mở cửa! Mở cửa đi Huy!!"),
        ["think", "tingo", "Không... không được. Mở ra là tụi nó vào hết."],
        ["sfx", "bang"], ["shake", 0.3, 3],
        ["sfx", "scream"],
        ["say", "", "Tiếng đập cửa ngừng."],
        ["think", "tingo", "Tui xin lỗi. Tui xin lỗi. Tui xin lỗi."],
        ["clue", "huy_cua", "(Góc nhìn Minh Huy) Huy **giữ chặt cửa nhà vệ sinh** trong khi {v3} đập cửa xin vào."],
        (s) => { (s.G.dead ??= {})[s.G.victims[3]] = true; },
        ["fade", "in", 0.6],
      ], [
        // 9.0: thấy rõ {v3} đập cửa nhà vệ sinh, không ai mở, zombie tới từ phía sau
        (s) => OPSdo(s, "npcAt", 17, 3, s.G.victims[3], { key: "v3", pop: true }),
        ["cam", [17, 3], 0.8],
        ["emote", "v3", "!"],
        (s) => s.say(s.G.victims[3], "Mở cửa! Ai trong đó mở cửa ra! Tụi nó tới rồi!!"),
        ["sfx", "bang"], ["shake", 0.25, 2],
        ["say", "", "{v3} đập cửa nhà vệ sinh liên hồi. Bên trong có tiếng thở dốc — có người. Nhưng không ai mở."],
        ["if", "alive:tingo", [
          ["say", "", "Qua khe hở dưới chân cửa, bạn thấy một đôi giày thể thao màu xanh lá đang ghì chặt xuống nền. Giày của Minh Huy."],
          (s) => s.say(s.G.victims[3], "Huy! Tui thấy giày {ong} rồi! Huy, mở cửa đi Huy!!"),
          ["clue", "huy_giay", "Ngoài cửa nhà vệ sinh tầng 2: {v3} đập cửa xin vào. **Bên trong là Minh Huy** (đôi giày xanh lá). Không ai mở."],
        ], [(s) => s.say(s.G.victims[3], "Làm ơn! Tui biết có người trong đó mà!! Cho tui vô với!")]],
        ["if", (s) => s.G.victims[3] === "congnguyen", [["say", "congnguyen", "Tui nè! Nguyên nè! Tui hứa không kể chuyện cười dở nữa! Mở cửa đi mà!!"]]],
        ["spawn", "zWalker", "C", { aggro: false, hold: true, wander: false, tag: "wc_z", dx: 56 }],
        ["zWalk", "wc_z", [18, 3]],
        ["wait", 1.3],
        ["emote", "v3", "sweat"],
        (s) => s.say(s.G.victims[3], "Không... không, không—"),
        ["slow", 1.2, 0.3], ["zoom", [17, 3], 1.45, 3], ["impact"],
        ["die", "v3", "bite"], ["feed", "v3", 3],
        ["sfx", "scream"],
        (s) => { const m = s.world.markers.C; if (m) s.game.decals?.addPool("red", m.col * 16 + 8, m.row * 16 + 18, 2, 4); },
        ["say", "", "Con quái vật ghì {v3} xuống ngay trước cửa. Tiếng đập cửa yếu dần, rồi tắt hẳn."],
        ["say", "", "Máu loang ra, chảy qua khe cửa, vào bên trong. Cánh cửa nhà vệ sinh vẫn đóng im."],
        ["zoom", null],
        ["cam", null],
        (s) => { (s.G.dead ??= {})[s.G.victims[3]] = true; for (const e of s.game.enemies) if (e.story?.tag === "wc_z") { e.story.hold = false; s.aggro(e, true); } },
      ]],
    ],
    hl_kho: [
      ["if", (s) => POVX(s) === "quyet", [
        ["thunder"],
        ["say", "", "Ánh chớp lóe lên. Cuối hành lang, một bóng người mặc áo mưa trắng đang kéo lê ai đó vào kho dụng cụ."],
        ["say", "", "Cổ tay người đó lóe lên một ánh bạc nhỏ, hình bông tuyết."],
        ["think", "quyet", "...Ai vậy?"],
        ["clue", "q_vongtay", "(Góc nhìn Quyết) Một người mặc **áo mưa trắng**, cổ tay đeo **vòng bạc hình bông tuyết**, kéo {ten} vào kho dụng cụ."],
      ]],
      ["if", (s) => POVX(s) === "thiennhan", [
        ["think", "thiennhan", "Không thấy {ten} đâu. Mẫu mất dấu rồi."],
        ["say", "", "Thiện Nhân lấy điện thoại ra, gõ rất nhanh. Rồi cất đi, mặt không biểu cảm."],
        ["clue", "tn_mat", "(Góc nhìn Thiện Nhân) Cậu ta gõ tin nhắn: **\"Mẫu mất dấu.\"**"],
      ]],
      ["if", (s) => POVX(s) === "ngan", [
        ["say", "", "Ngân rút chìa khóa trong túi áo, mở cửa phòng Giáo Vụ, rồi tự khóa trái mình bên trong."],
        ["think", "ngan", "Ở đây chờ. Họ dặn vậy."],
        ["clue", "ngan_chia", "(Góc nhìn Ngân) Ngân **có chìa phòng Giáo Vụ** và **tự khóa mình** trong đó. Không ai nhốt cô cả."],
        ["call", "het_chay"],
      ]],
    ],
    het_chay: [
      ["if", "!het_chay", [
        ["flag", "het_chay"],
        ["fade", "out", 1],
        ["clearZombies"],
        ["clearNpcs", true],
        ["become", "me"],
        ["dead", "thaylam"],
        ["say", "", "*Đêm đó, mỗi người chạy về một ngả.*"],
        ["say", "", "*Nhóm của Trung trốn vào thư viện. Tấn Đô dẫn mấy đứa xuống căn tin và nhà thi đấu. Duy cùng đám bạn giữ nhà xe. Đức Tiến kéo vài người lên khóa cửa phòng máy tầng 3.*"],
        ["goto", "thuvien", "1"],
        ["crowd", [[13, 12, "tingo"], [17, 12, "trung"], [15, 13, "thanhxuan"], [11, 9, "nhu"], [20, 9, "phong"], [8, 7, "thiennhan"], [23, 7, "quoctien"], [6, 9, "quison"]]],
        ["warpAt", 15, 11],
        ["face", "down"],
        ["fade", "in", 1],
        ["say", "tingo", "...Rồi tụi tui chạy xuống đây. Trên đường đi, {v3} bị tụi nó bắt kịp. Ổng chết khi đánh nhau với tụi nó."],
        ["if", (s) => s.G.clues.some((c) => c.id === "huy_cua"), [
          ["think", "me", "...Không phải vậy. {v3} chết ngoài cửa nhà vệ sinh. Huy ở bên trong."],
          ["clue", "huy_noidoi", "Huy kể {v3} \"chết khi đánh nhau\". **Huy đang nói dối.**"],
        ]],
        ["say", "tingo", "Lúc tụi tui quay lại tìm {ong} thì {ong} biến mất rồi."],
        ["say", "trung", "Câu hỏi là: ai đã đưa {ten} vào nhà kho. Và tại sao."],
        ["say", "", "Không ai trả lời. Thanh Xuân cúi mặt nhìn xuống sàn."],
        ["fade", "out", 1.2],
        ["end", { text: "" }],
      ]],
    ],
  },
};

/** Gọi 1 lệnh kịch bản từ trong hàm (dùng cho các bước cần tính toán) */
function OPSdo(s, op, ...a) { return s.op(op, ...a); }
