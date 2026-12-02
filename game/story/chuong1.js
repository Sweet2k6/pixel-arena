// =====================================================================================
//  CHƯƠNG 1 — NHÀ KHO   (23:40 – 00:30)
//  Tỉnh dậy trong kho dụng cụ tầng 2, đầu quấn băng, không nhớ gì sau giờ giải lao. Tìm đường xuống thư viện.
//
//  CÁCH VIẾT 1 CHƯƠNG: xem danh sách lệnh (OPS) cuối src/story/storyRun.js và thư viện phòng story/rooms.js.
//  Trong lời thoại: {ten} tên người chơi · {ong}/{Ong} ông/bà · {m:chữ nam|chữ nữ} · *nghiêng* · **đậm** · [r]đỏ[/r]
//  Người nói: "me" = người chơi · "" = lời dẫn · id nhân vật ("tingo" = Minh Huy, "thanhxuan" = Thanh Xuân...)
// =====================================================================================
import { room } from "./rooms.js";

export default {
  id: "ch1", no: 1, next: "ch2",
  title: "Nhà Kho",
  short: "Chương 1",
  loadout: { weapons: [{ id: "gBaton", name: "Cán chổi" }], ammo: { pistol: 0 } },
  zombieHp: 2.4,
  start: { map: "kho", at: "1" },
  objective: "Tìm đường xuống thư viện tầng 1",

  items: {
    key_gv: { name: "Chìa khóa phòng Giáo Vụ", desc: "Chùm chìa có thẻ nhựa ghi GIÁO VỤ.", draw: "key" },
    key_stair: { name: "Chìa khóa cổng cầu thang", desc: "Chìa ổ khóa cổng xếp cầu thang tầng 2.", draw: "key" },
  },

  intro: "intro",

  maps: {
    kho: room("kho", {
      objects: {
        A: { type: "door", to: ["hanhlang", "K"], label: "Ra hành lang", event: "kho_cua" },
        2: { type: "look", label: "Xem", event: "aomua" },
      },
    }),
    hanhlang: room("hanhlang", {
      onEnter: "hanhlang_vao",
      objects: {
        D: { type: "door", to: ["giaovu", "D"], label: "Phòng Giáo Vụ", locked: true, key: "key_gv",
          lockText: "Cửa phòng Giáo Vụ khóa. Trên cửa dán tờ giấy: *Chìa khóa — liên hệ bảo vệ.*",
          unlockText: "Dùng **chìa khóa phòng Giáo Vụ** mở cửa. *Cạch.*" },
        E: { type: "exit", to: ["sanh", "S"], w: 2, h: 3, under: "/", locked: true, key: "key_stair",
          lockText: "Cổng xếp cầu thang bị khóa bằng một ổ khóa to tướng.", unlockText: "Mở ổ khóa cổng xếp... Cửa sắt rít lên ken két." },
        U: { type: "exit", to: ["hanhlang3", "S"], h: 3, under: "/", locked: true, lockText: "Lối lên tầng 3 bị chất bàn ghế chặn kín." },
        3: { type: "look", label: "Xem thi thể", event: "baove", corpse: "guard" },
        4: { type: "zombie", kind: "zWalker" },
        5: { type: "zombie", kind: "zWalker", if: "hanhlang_dot2" },
        6: { type: "zombie", kind: "zRunner", if: "hanhlang_dot2" },
        7: { type: "look", label: "Máy bán nước", event: "maybannuoc" },
        9: { type: "trigger", event: "hanhlang_dau", h: 5 },
      },
    }),
    lop: room("lop", {
      objects: {
        2: { type: "item", item: "bandage", text: "Trong ba lô ai đó bỏ quên có một cuộn **băng gạc**." },
        3: { type: "look", label: "Xem bảng", event: "bang" },
        4: { type: "look", label: "Nhìn ra cửa sổ", event: "cuaso" },
        5: { type: "note", title: "Sổ đầu bài", text: "Tiết 1–3: Cấu trúc dữ liệu. Giảng viên: Tuấn.\nSĩ số: **33/33**.\n\n*Ghi chú của thầy, chữ viết vội:*\n20:50 — Phòng y tế báo có sinh viên ký túc xá sốt cao, mắt đỏ, cắn người. Đã gọi cấp cứu. Cho lớp về sau giờ giải lao.", event: "sodaubai" },
      },
    }),
    wc: room("wc", {
      onEnter: "wc_vao",
      objects: {
        2: { type: "item", item: "key_gv", text: "Trên bồn rửa tay có chùm chìa khóa đề **Phòng Giáo Vụ**.", event: "wc_hu" },
        3: { type: "ammo", ammo: "pistol", n: 6, text: "Trong góc có hộp đạn rơi vãi: **6 viên đạn súng lục**." },
        4: { type: "look", label: "Buồng cuối", text: ["Cửa buồng cuối đóng kín. Dưới khe cửa có một vũng gì đó đen sẫm."], unless: "wc_hu_xong" },
      },
    }),
    giaovu: room("giaovu", {
      onEnter: "giaovu_vao",
      objects: {
        1: { type: "save" },
        2: { type: "note", title: "Thông báo khẩn", text: "Do dịch bệnh lạ bùng phát tại khu ký túc xá, nhà trường yêu cầu toàn bộ sinh viên, cán bộ **ở yên trong phòng, khóa cửa**, không tiếp xúc người có biểu hiện sốt cao, mắt đỏ, hung hăng.\n\nLực lượng chức năng sẽ đến hỗ trợ.\n\n*Bên dưới có ai viết bằng bút đỏ:*\n[r]Không ai đến cả.[/r]" },
        3: { type: "look", label: "Lục tủ hồ sơ", event: "tuhoso" },
        4: { type: "item", item: "medkit", text: "Trên tường có **hộp sơ cứu**." },
        5: { type: "npc", char: "ngan", event: "ngan" },
        6: { type: "look", label: "Micro", event: "micro" },
      },
    }),
    sanh: room("sanh", {
      objects: {
        L: { type: "door", label: "Gõ cửa thư viện", event: "thuvien" },
        R: { type: "door", locked: true, lockText: "Cửa hông bị chèn bằng một thanh sắt. Ngoài kia có tiếng gì đó cào lên kính.", label: "Cửa hông" },
        4: { type: "zombie", kind: "zWalker" },
        5: { type: "zombie", kind: "zWalker" },
        6: { type: "zombie", kind: "zBloater" },
        8: { type: "ammo", ammo: "pistol", n: 8, text: "Dưới gầm ghế có hộp đạn: **8 viên đạn súng lục**." },
        9: { type: "trigger", event: "sanh_vao", h: 5 },
      },
    }),
    thuvien: room("thuvien", { objects: { L: { type: "door", locked: true, lockText: "Trung đã cài then cửa lại." }, Q: { type: "door", locked: true, lockText: "Cửa sau bị khóa." } } }),
  },

  events: {
    intro: [
      ["fade", "out", 0.01],
      ["pose", "me", "lie"],
      ["wait", 0.5],
      ["title", "NHÀ KHO", "Chương 1", 3.4],
      ["sfx", "heartbeat"],
      ["fade", "in", 2.4],
      ["think", "me", "...Đầu đau quá."],
      ["getUp", "me"],
      ["wait", 0.3],
      ["think", "me", "Đây là đâu?"],
      ["say", "", "Sàn xi măng lạnh ngắt. Mùi bụi và dầu máy. Xung quanh là kệ sắt, thùng giấy, ghế gãy."],
      ["say", "", "Có ai đó đã quấn băng quanh đầu bạn. Nút buộc gọn gàng, cẩn thận."],
      ["think", "me", "Giờ giải lao... rồi sao nữa? Mình không nhớ gì hết."],
      ["sfx", "item"],
      ["say", "", "Điện thoại rung lên. Màn hình nứt một đường chéo. 4 tin nhắn, đều của Minh Huy."],
      ["note", "Tin nhắn — Minh Huy", "**21:31**  {ten} ơi {ong} đâu rồi???\n**21:40**  trả lời tui đi\n**22:15**  trường có chuyện rồi. ĐỪNG ra hành lang\n**23:02**  tụi tui trốn ở thư viện tầng 1. đọc được thì xuống đây", "phone"],
      ["think", "me", "23:41. Mình nằm đây hơn hai tiếng rồi sao?"],
      ["objective", "Tìm đường xuống thư viện tầng 1"],
      ["hint", "WASD: đi · Chuột: soi đèn pin · E: xem, nhặt, nói chuyện · Tab: túi đồ", "Cần trái: đi · Cần phải: soi đèn · E: xem, nhặt, nói chuyện"],
    ],
    aomua: [
      ["if", "aomua", [["say", "", "Chiếc áo mưa trắng nhét sau thùng giấy."]], [
        ["flag", "aomua"],
        ["say", "", "Sau thùng giấy có một chiếc áo mưa trắng bị nhét vội. Vẫn còn ướt."],
        ["think", "me", "Ai đó mới mặc nó... ngay tối nay."],
        ["clue", "aomua", "Trong nhà kho có một chiếc **áo mưa trắng** còn ướt, bị nhét vội sau thùng giấy."],
      ]],
    ],
    kho_cua: [
      ["if", "!kho_cua", [
        ["flag", "kho_cua"],
        ["say", "", "Mặt trong cánh cửa có ai viết bằng phấn đỏ, nét chữ run run:"],
        ["board", "[r]ĐỪNG RA NGOÀI[/r]"],
        ["think", "me", "Viết cho ai? ...Cho mình à?"],
        ["clue", "phando", "Mặt trong cửa nhà kho có dòng phấn đỏ: **ĐỪNG RA NGOÀI**. Người băng đầu cho mình cũng là người viết nó?"],
      ]],
    ],
    cuaso: [
      ["say", "", "Mưa trắng trời. Sân trường tối om."],
      ["thunder"],
      ["wait", 0.3],
      ["say", "", "Ánh chớp lóe lên. Dưới sân có mấy bóng người đứng giữa mưa."],
      ["think", "me", "Họ lê từng bước... Sao lại đi kiểu đó?"],
    ],
    bang: [
      ["say", "", "Bảng còn chữ của buổi học tối: *Kiểm tra giữa kỳ — Cấu trúc dữ liệu*."],
      ["say", "", "Ở góc bảng có ai viết thêm bằng phấn đỏ, rất nhỏ:"],
      ["board", "[r]SĨ SỐ: 29/33[/r]"],
      ["think", "me", "Hai mươi chín...?"],
      ["clue", "siso29", "Góc bảng lớp B.204 có dòng phấn đỏ: **SĨ SỐ: 29/33**."],
    ],
    sodaubai: [
      ["think", "me", "Sĩ số 33/33... Lớp mình có 34 người mà."],
      ["clue", "siso33", "Sổ đầu bài ghi **33/33**. Lớp có 34 người."],
    ],
    hanhlang_vao: [
      ["if", { if: "hanhlang_dot2", unless: "hanhlang_dot2_thay" }, [
        ["flag", "hanhlang_dot2_thay"],
        ["thunder"],
        ["think", "me", "Lại thêm mấy cái bóng nữa... Phải tới được cầu thang cuối hành lang."],
      ]],
    ],
    hanhlang_dau: [
      ["thunder"],
      ["spawn", "zTeacher", "F", { aggro: false, rise: false, immortal: true, tag: "glimpse", wander: false }],
      ["wait", 0.5],
      ["think", "me", "Cuối hành lang... có người đứng đó."],
      ["say", "", "Một người mặc sơ mi xanh nhạt, quay lưng lại, dùng ngón tay viết nguệch ngoạc lên tường."],
      ["think", "me", "Thầy... Tuấn?"],
      ["sfx", "growl"],
      ["thunder"],
      ["clearZombies", "glimpse"],
      ["wait", 0.4],
      ["think", "me", "Biến mất rồi. Chỉ còn mấy vệt đỏ trên tường."],
      ["hint", "Chuột trái: bắn / đánh · Shift: lướt né · R: nạp đạn · Q: đổi vũ khí", "Nút BẮN: mỗi lần chạm 1 phát · LƯỚT: né · R: nạp đạn"],
    ],
    baove: [
      ["if", "co_sung", [["say", "", "Thi thể bác bảo vệ. Không nên nhìn lâu."]], [
        ["sfx", "sting"],
        ["say", "me", "Bác... bác bảo vệ?"],
        ["say", "", "Cổ bác bị cắn nát. Máu vẫn còn ấm."],
        ["say", "", "Bên hông bác có một khẩu súng lục và cuốn sổ trực."],
        ["weapon", "gPistol", "Súng lục", 6],
        ["ammo", "pistol", 6],
        ["flag", "co_sung"],
        ["sfx", "item"],
        ["say", "", "Nhặt được **súng lục** (6 viên trong băng) và **6 viên đạn** dự trữ."],
        ["note", "Sổ trực của bảo vệ", "21:15 — Có tiếng la hét ở lớp B.204.\n21:40 — Ồn ở nhà vệ sinh nam tầng 2.\n22:05 — Sinh viên cắn người. Đã **khóa cổng cầu thang**, chìa cất trong **tủ hồ sơ phòng Giáo Vụ**.\n22:10 — Để quên chìa phòng Giáo Vụ trong **nhà vệ sinh nam**. Trời ơi.\n22:1"],
        ["objective", "Tìm chìa khóa phòng Giáo Vụ (nhà vệ sinh nam)"],
        ["if", "noi_ngan", [["clue", "ngan_so", "Sổ trực của bác bảo vệ ghi từng phút, nhưng **không có dòng nào** về việc nhốt Ngân trong phòng Giáo Vụ."]]],
      ]],
    ],
    maybannuoc: [
      ["if", "ca_phe", [["say", "", "Máy bán nước trống trơn."]], [
        ["sfx", "bang"],
        ["think", "me", "Đập thử phát xem..."],
        ["give", "coffee"],
        ["flag", "ca_phe"],
        ["say", "", "Một **lon cà phê** lăn ra."],
      ]],
    ],
    wc_vao: [
      ["if", "!wc_da_vao", [
        ["flag", "wc_da_vao"],
        ["say", "", "Mùi tanh nồng xộc lên mũi."],
        ["think", "me", "Tiếng nước nhỏ giọt... và tiếng gì đó sột soạt trong buồng cuối."],
      ]],
    ],
    wc_hu: [
      ["wait", 0.5],
      ["sfx", "bang"], ["shake", 0.3, 3],
      ["wait", 0.6],
      ["sfx", "bang"], ["shake", 0.3, 4],
      ["think", "me", "Cửa buồng cuối đang rung..."],
      ["wait", 0.5],
      ["scare"],
      ["spawn", "zRunner", "S", { rise: false }],
      ["flag", "wc_hu_xong"],
      ["objective", "Mở phòng Giáo Vụ trên hành lang"],
    ],
    giaovu_vao: [
      ["if", "!giaovu_da_vao", [
        ["flag", "giaovu_da_vao"],
        ["say", "", "Phòng Giáo Vụ còn một ngọn đèn bàn le lói. Ở đây có vẻ yên hơn."],
        ["hint", "Cuốn sổ phát sáng trên bàn: bấm E để lưu", "Cuốn sổ phát sáng trên bàn: chạm E để lưu"],
      ]],
    ],
    micro: [
      ["say", "", "Micro của loa phát thanh toàn trường. Đèn đỏ nhỏ ở chân micro vẫn đang sáng."],
      ["think", "me", "Vẫn bật... Có ai vừa dùng nó?"],
      ["clue", "micro", "Micro loa phát thanh trong phòng Giáo Vụ **vẫn bật** khi mình tới."],
    ],
    tuhoso: [
      ["if", "co_chia_cau_thang", [["say", "", "Tủ hồ sơ chỉ còn giấy tờ ẩm mốc."]], [
        ["sfx", "page"],
        ["say", "", "Ngăn kéo thứ hai, dưới xấp hồ sơ là một chiếc chìa có dán băng keo: **CẦU THANG T2**."],
        ["give", "key_stair"],
        ["flag", "co_chia_cau_thang"],
        ["flag", "hanhlang_dot2"],
        ["thunder"],
        ["wait", 0.3],
        ["sfx", "growl"],
        ["think", "me", "...Tiếng gì ngoài hành lang?"],
        ["objective", "Mở cổng cầu thang cuối hành lang"],
      ]],
    ],
    ngan: [
      ["if", "noi_ngan", [["say", "ngan", "Tui ở đây chờ. {Ong} đi cẩn thận nha..."]], [
        ["flag", "noi_ngan"],
        ["say", "ngan", "Á!! ...Ơ, {ten} hả? Hết hồn."],
        ["say", "me", "Ngân? Sao bà ở đây?"],
        ["say", "ngan", "Tui lên nộp bài thì... có người cắn bác bảo vệ. Bác đẩy tui vô đây rồi khóa cửa bên ngoài."],
        ["say", "ngan", "Bác nói đi tìm người giúp. Rồi không thấy quay lại nữa."],
        ["say", "ngan", "Mà... đầu {ong} sao vậy? Ai băng cho {ong} vậy?"],
        ["say", "me", "Tui không biết. Tỉnh dậy là đã vậy rồi."],
        ["say", "ngan", "...Vậy hả."],
        ["say", "ngan", "Chân tui run quá, không đi nổi. {Ong} cầm cái này đi."],
        ["give", "bandage", 2],
        ["say", "", "Ngân đưa cho bạn **2 cuộn băng gạc**."],
        ["say", "me", "Bà ở yên đây, khóa cửa lại. Tui xuống thư viện tìm mọi người rồi quay lại đón bà."],
        ["say", "ngan", "Ừ. Tui chờ. Cổng cầu thang bị khóa đó, bác bảo vệ hay cất chìa trong **tủ hồ sơ** góc phòng."],
        ["if", "!co_chia_cau_thang", [["objective", "Lục tủ hồ sơ tìm chìa khóa cầu thang"]]],
        ["if", "co_sung", [["clue", "ngan_so", "Sổ trực của bác bảo vệ ghi từng phút, nhưng **không có dòng nào** về việc nhốt Ngân trong phòng Giáo Vụ."]]],
      ]],
    ],
    sanh_vao: [
      ["think", "me", "Sảnh tầng 1..."],
      ["thunder"],
      ["think", "me", "Thư viện ở phía trên kia. Có ánh đèn hắt ra dưới khe cửa."],
      ["objective", "Vào thư viện"],
    ],
    thuvien: [
      ["sfx", "bang"],
      ["say", "me", "*Cốc cốc cốc!*"],
      ["wait", 0.6],
      ["say", "nhu", "A... ai đó?!"],
      ["say", "me", "Tui nè! {ten} đây!"],
      ["say", "trung", "{ten}? Có bị cắn không?"],
      ["say", "me", "Không! Mở cửa lẹ đi, ngoài này nhiều lắm!"],
      ["sfx", "door"],
      ["goto", "thuvien", "L"],
      ["crowd", [[15, 12, "thanhxuan"], [12, 12, "tingo"], [18, 12, "trung"], [11, 9, "nhu"], [20, 9, "phong"], [8, 7, "thiennhan", { left: true }], [23, 7, "quoctien"], [6, 9, "quison"]]],
      ["approach", "thanhxuan"],
      ["say", "", "Người đầu tiên lao tới là Thanh Xuân. Cô khựng lại cách bạn một bước, hai tay buông thõng, như không biết phải làm gì."],
      ["say", "thanhxuan", "...{Ong} tỉnh rồi. May quá."],
      ["say", "thanhxuan", "Đừng... đừng nhìn tui như vậy."],
      ["say", "tingo", "{ten}! Trời ơi, tui tưởng {ong} chết rồi!"],
      ["say", "trung", "Cửa. Khóa cửa lại trước đã."],
      ["say", "me", "Mọi người... chuyện gì đã xảy ra vậy? Tui không nhớ gì sau giờ giải lao."],
      ["say", "tingo", "{Ong} không nhớ gì thật hả?"],
      ["say", "tingo", "...Vậy để tui kể."],
      ["fade", "out", 1.4],
      ["end", { text: "" }],
    ],
  },
};
