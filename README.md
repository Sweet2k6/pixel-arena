# Sĩ Số 33 (Pixel Arena)

Game đấu trường sinh tồn pixel art 2D (HTML5 Canvas + JavaScript thuần), giao diện 100% tiếng Việt.

**▶ Chơi ngay:** https://sweet2k6.github.io/pixel-arena/

## Bản 9.2.0 — tràn màn hình, xe cộ, máu me, làm lại các cảnh hi sinh
- **Tràn kín màn hình (máy tính + điện thoại):** cốt truyện dùng khung hình rộng theo tỉ lệ màn hình (vd cửa sổ 1920×950 → nhìn rộng 640×316 điểm ảnh, thấy nhiều hơn ~55%), phóng theo bội số nguyên cho pixel sắc nét, không còn viền đen bao quanh. Chỉnh độ rộng: `VIEW.targetH` trong `game/main.js`. Menu / chế độ khác giữ 480×270.
- **Xe cộ (`src/story/vehicle.js`):** xe dựng kiểu sprite stacking (14 lát pixel, 64 hướng → nhìn ra khối 3D): bán tải, xe van, xe tải quân đội, xe cứu thương, xe chỉ huy, ô tô. Lái được (WASD / cần gạt = hướng muốn đi, SPACE = phanh tay, E = còi), húc zombie nát bét, xe hỏng dần: kính nứt → móp, vỡ đèn → capo bẹp → khói trắng → khói đen → cháy → chết máy. Đèn pha, đèn hậu, đèn hú, đèn rọi, vệt lốp. Chế độ "đường ray" cho cảnh Duy (xe tự lao, chỉ bẻ lên / xuống).
- **Máu me (`src/story/gore.js`):** bắn vỡ đầu thì đầu nổ tung (xác không đầu, cổ phun máu theo nhịp), xe húc thì người văng xoay vòng hoặc nát thành từng mảnh (tay chân, ruột, xương, sọ, não, răng, mắt). Mảnh thịt bay vòng cung, nảy, trượt để lại vệt máu, rồi nằm lại luôn. Xác và vết máu giữ rất lâu, ruồi bu quanh xác. Bị cắn: máu bắn lên màn hình rồi chảy xuống. Phòng càng về cuối truyện càng nhiều vệt kéo lê, vũng máu, tay chân rời, dấu tay máu và chữ máu trên tường. Tắt: `GORE.on = false`.
- **Chương 2:** cảnh **Tấn Đô đẩy Quốc Việt** làm mồi cho zombie để tự lách qua cửa (máy quay đặt ở khung cửa, quay chậm). Cả lớp ùa ra lúc lũ quái đang xâu xé: vấp ngã, xô đẩy, ghế đổ. **Văn Vĩnh** quay lại lấy điện thoại, lảo đảo bước ra cầu cứu, rồi bị thầy Tuấn lôi ngược vào bóng tối. **Công Nguyên** đập cửa nhà vệ sinh, nhìn thấy giày của Minh Huy bên trong, bị vồ ngay trước cửa, máu chảy qua khe cửa.
- **Chương 3:** cảnh **Quí Sơn** làm lại: cửa Giáo Vụ bị phá tung, Sơn xịt bình chữa cháy vào mặt thầy, đập bình thép vào đầu thầy, bị cắn vẫn ôm ghì không buông.
- **Chương 5:** sửa lỗi vào nhà xe trước khi gặp Tấn Đô (giờ phải gặp Đô trước). **Trường Giang cướp xe:** chiếc bán tải hất văng Đức Anh, phá thủng tường nhà xe, cày qua sân trường, húc tung cổng chính, rồi bị Đội Áo Trắng xả súng. Giang bò ra giơ tay, bị xử bắn. Đội y tế xịt thuốc khử trùng, cho xác vào túi đen, xe tải lùi lại chắn cổng, loa thông báo cách ly. Sân trường nối thêm phần đường ngoài cổng với chốt chặn: xe tải, xe chỉ huy, xe cứu thương có đèn hú.
- **Chương 6:** **Thanh Xuân** giằng xé trước khi mở cửa (đoạn video Tuyết, nửa cây dù, lời xin lỗi). Phong chết vì đỡ cho Xuân, Áo Trắng gọi Xuân là "BL-07 — Sương", Xuân để lại chiếc vòng bông tuyết.
- **Chương 7:** **Lê Thịnh phản bội:** bán vị trí cả nhóm để đổi suất trực thăng, sập cửa chống cháy nhốt mọi người, chạy lên sân thượng thì bị chính "cứu hộ" bỏ rơi ("Sĩ số đã đủ"). **Trọng Trí** kéo cửa lên cứu người vừa bán đứng mình, Lê Thịnh bị lôi đi ngay khe cửa, Trí bị cắn vẫn giữ cửa tới chết.
- **Chương 9:** **Nhu bật điện:** đèn bật từng dãy (đèn tuýp mồi sáng tách tách), cả tòa nhà sáng trưng, zombie đổ về phía ánh sáng. **Tấn Đô** một mình chặn hành lang làm "bức tường người", xô bật từng đợt, bị cắn vẫn không lùi. **Phương Duy:** người chơi điều khiển Duy lái xe van (to gấp đôi) lao lên dốc hầm, húc nát bầy xác sống, xe hỏng dần, bốc khói, bốc cháy, chết máy. Duy trèo lên nóc xe cầm AK bắn tới viên cuối cùng, rồi bị lôi xuống.
- Lệnh mới cho người viết chương: `car`, `carPath`, `carDrive`, `carExit`, `carWait`, `carSet`, `carHurt`, `carBoom`, `breach` (phá tường), `gateTiles` / `gate` / `gateBreak`, `shutter` / `shutterTo` (cửa chống cháy), `fire` (NPC bắn một loạt), `gibs`, `feed` (cảnh xâu xé), `mist`, `lightsOn`, `lamp`, `darkTo`, `shove`, `wallHold`, `bg` (chạy song song), `povTake` / `povReturn`, `roof`, `railHorde`, `noDie`, `hideMe`, `npcHere`, `block`. Ô bản đồ mới: `!` = cổng sắt. Phòng có `lanes` (vạch kẻ đường), `gore` (0..3).

## Bản 9.1.0 — cảnh thầy Tuấn & Minh Thật kiểu điện ảnh, cửa vỡ tung
- **Cửa bị phá tung thật:** cửa rung và rơi bụi theo từng cú đập (to dần), rồi vỡ toác. Mảnh gỗ văng khắp lớp, nảy trên sàn rồi nằm lại, bụi gỗ cuộn lên, chớp sáng, rung mạnh, quay chậm, tiếng gỗ toác. Sau đó cửa vỡ còn nguyên trong phòng: lỗ tối, dằm gỗ bám khung, cánh cửa nằm rạp dưới sàn.
- **Cảnh thầy Tuấn (chương 2):** khung điện ảnh, đèn chập chờn, bốn cú đập cửa, thầy bước tới hỏi, tim đập trong im lặng, máy quay đẩy dần vào cửa. Cửa vỡ, thầy bị hất lùi, máy quay áp sát mặt thầy, khung hình đỏ đúng khoảnh khắc bị cắn, quay chậm, máu phun thành nhịp, cả lớp hét.
- **Cảnh Minh Thật:** máy quay đẩy dần vào xác thầy, tim đập. Xác thầy co giật hai lần, thầy ngồi dậy, Minh Thật chỉ kịp gọi "...Thầy?" thì bị vồ (khung hình đỏ, máu phun, rung).
- Lệnh mới cho người viết chương: `doorHit` (đập cửa), `breakDoor` (phá cửa), `zoom` (đẩy máy quay vào 1 người / 1 điểm, `null` để thả), `impact` (khung hình va chạm), `bleed` (máu phun thành nhịp), `convulse` (co giật, cả với xác).

## Bản 9.0.2 — sửa lỗi dấu tiếng Việt
- Chữ có chân (màn "Trước đó...", giấy tờ, tiêu đề chương, màn kết) trên Windows bị tách dấu ("tâ`ng", "xuô´ng") vì phông Georgia thiếu chữ tiếng Việt. Đổi sang Times New Roman / Noto Serif / Cambria — đủ dấu.

## Bản 9.0.1 — chương 2 làm lại, bỏ nhãn vai trò
- **Khung thoại:** bỏ dòng mô tả nhỏ cạnh tên (kiểu "Bộ não của nhóm").
- **Bỏ các tên nhóm tự đặt** khỏi lời thoại ("Boy phố", "Anh em đoàn kết", "Hội học giỏi"...): giờ gọi theo người dẫn đầu (đám Tấn Đô, Duy với mấy đứa...).
- **Chương 2 — giờ giải lao sôi động:** cả lớp xôn xao, từng cặp quay sang nói chuyện qua lại, có người cười nhún vai (lệnh mới `chatter`).
- **Chương 2 — thầy Tuấn:** cả lớp im bặt quay ra cửa, thầy bước tới hỏi, cửa bật tung, máy quay lia tới, quay chậm lúc bị cắn.
- **Chương 2 — sau khi chọn góc nhìn:**
  - Cả lớp vẫn còn trong phòng: người núp sau bàn, người đứng chết trân, đèn chập chờn.
  - Minh Thật quỳ bên thầy gọi cấp cứu, thầy co giật rồi ngồi dậy vồ lấy cậu ấy.
  - Thêm 4 zombie ký túc xá tràn vào, cả lớp chia **4 ngả** chạy ra cửa, mỗi nhóm hét hướng của mình (thư viện, nhà thi đấu, nhà xe, phòng máy tầng 3).
  - Ra hành lang thấy tận mắt người lên lầu, người chạy xuống cầu thang.
- **Chương 2 — làm rõ Văn Vĩnh và Công Nguyên:** thấy Văn Vĩnh dừng lại, đòi quay về lấy điện thoại, lách vào lớp, rồi tiếng hét và tiếng chuông điện thoại reo mãi. Thấy Công Nguyên đập cửa nhà vệ sinh van xin, bên trong không ai mở, zombie tới từ phía sau.
- **Chương 1:** xác bác bảo vệ được vẽ ra (đồng phục, mũ rơi, vũng máu), cây đèn pin văng cạnh tay vẫn còn sáng.
- **Đi cùng nhóm:** người đi cùng không còn "giành" nút E — gần cửa / đồ vật thì luôn ưu tiên mở cửa, nhặt đồ; lời nhắc [E] nổi trên câu nói của bạn bè.
- Lệnh mới cho người viết chương: `flee` (cả nhóm chạy tới 1 chỗ rồi khuất), `shout` (1 câu ngắn trên đầu), `chatter`, `zWalk` (zombie lững thững tới 1 chỗ). Đồ vật có `corpse: "guard"` thì vẽ xác người.

## Bản 9.0.0 — hiệu ứng cao cấp, lửa nòng thật, nhân vật chính mới, cốt truyện dễ theo dõi
- **Lửa đầu nòng thật:** mỗi phát chớp 2 khung hình, tia lửa hình sao khác nhau, chỉ **soi sáng một vùng quanh nòng súng** (không còn chớp trắng cả màn hình). Có khói súng bay lên, tàn lửa văng ra. Súng của bạn bè cũng vậy. Chỉnh trong `game/src/story/premiumFx.js` → `PFX`.
- **Hình ảnh cao cấp (cốt truyện):**
  - Chỗ thật sáng tỏa quầng mềm (bloom): đèn, lửa nòng, vệt đạn, cửa sổ lúc sét.
  - Màu kiểu điện ảnh: bóng tối ngả xanh lạnh, ánh sáng ấm.
  - Vệt sáng xiên từ cửa sổ, bảng **LỐI THOÁT** xanh phát sáng trên lối cầu thang.
  - Ngoài trời mưa có tia nước bắn và có sét.
  - Trúng zombie tóe sương máu, trúng đầu tóe mạnh hơn.
- **Âm thanh thật (cốt truyện):**
  - Tiếng súng nhiều lớp thay cho tiếng 8-bit, có vang phòng và vỏ đạn rơi leng keng. Nạp đạn nghe lách cách.
  - Tiếng trúng thịt, tiếng xác ngã, vung gậy nghe vút.
  - Bước chân theo mặt sàn: gạch, gỗ, xi măng, cỏ, đường ướt.
  - Mưa nghe hai bên trái phải, có nước nhỏ giọt.
- **Khung hội thoại mới:**
  - Chân dung nằm gọn trong khung, không còn chồi to ra ngoài. Ảnh được làm tối mép và ngả màu cho hợp không khí.
  - Mỗi người nói có một màu riêng. Lần đầu một bạn lên tiếng trong chương thì có thêm vai trò nhỏ cạnh tên, để dễ nhận ra ai là ai.
- **Nhân vật chính nam (pixel) làm lại:** tóc đen hai mái rẽ giữa, mắt sắc, vest đen mở cúc, sơ mi trắng, cà vạt sọc sẫm, dây chuyền bạc.
  - Muốn có chân dung anime trong khung thoại: lưu ảnh 3×3 ô (9 biểu cảm, cùng thứ tự với các bạn khác, cỡ nào cũng được) vào `game/assets/images/faces/hero_m.png`, game tự dùng.
- **Cốt truyện dễ theo dõi:**
  - Đầu mỗi chương có màn **"Trước đó..."** tóm tắt chuyện đã qua; đọc lại được trong Túi đồ → *Chuyện đến giờ*. Sửa nội dung trong `game/story/chapters.js` → `RECAPS`.
  - Ô **MỤC TIÊU** rõ hơn, nháy sáng khi có mục tiêu mới.
  - Lúc yên ổn, chỗ chưa xem và người chưa nói chuyện ở gần có dấu gợi ý nhỏ.
- **Bạn bè tự nhiên hơn:**
  - Đi có tăng tốc và giảm tốc, không giật cục.
  - Lên tiếng theo tình huống: lúc vào phòng mới (nhà vệ sinh, chỗ tối, ngoài mưa), lúc bạn hạ zombie hay bắn trúng đầu, lúc bạn máu thấp, lúc bạn nạp đạn giữa trận.
- **Sửa:** đoạn cầm cự (vd *"Tỉnh táo"* ở thư viện) tự bỏ qua thời gian thừa khi đã hạ hết zombie và không còn đợt nào tràn vào.

## Bản 8.2.0 — khuôn mặt anime, súng như thật, chương Kho Quân Khí
- **Khuôn mặt anime trong khung thoại:** 33 bạn trong lớp, mỗi bạn 9 biểu cảm (bình thường, vui, tức giận, buồn, sợ, ngạc nhiên, ngượng, suy tư, tự tin), cắt từ thư mục `anime face/Bảng biểu cảm`. Từng câu thoại đã được chọn biểu cảm theo ngữ cảnh (bảng trong `game/story/faces.js`). Nhân vật chính vẫn giữ mặt pixel.
  - Thay ảnh một bạn: sửa ảnh trong `anime face/Bảng biểu cảm`, rồi cắt lại thành `game/assets/images/faces/<id>.webp` (3×3 ô, mỗi ô 200px, cùng thứ tự).
  - Đổi biểu cảm một câu: sửa trong `faces.js`, hoặc ghi thẳng trong chương: `["say", "nhu", "...", { face: "vui" }]`.
- **Súng như ngoài đời (cốt truyện):** bắn trúng đầu là gục ngay; trúng người thì súng lục 2 phát, súng trường 1–2 phát. Súng lục phải nhả cò từng phát. Đạn bay rất nhanh thành một vệt sáng; mỗi phát lóe sáng, khung hình giật ngược, nòng hất lên (xả liên tục thì tản dần). Chỉnh trong `game/src/story/realGun.js`.
- **Chương 8 mới — Kho Quân Khí** (04:41–04:50, file `chuong7b.js`): bãi xe ngầm đầy zombie, cả nhóm lên kho súng của trung đội lính Viện thuê canh trường. Hạ trưởng ca đã biến đổi lấy thẻ, đọc sổ giao ca lấy mã. Nhấc súng khỏi giá thì còi báo động gọi cả bầy dưới thang máy hàng lên: mọi người cầm AK, SCAR, lập phòng tuyến và đẩy lùi bầy zombie về tận thang máy. Chương cuối thành **Chương 9 — Bình Minh**, ai cũng có súng trường.
- **Đức Tiến là lớp phó** (Đức Anh thành tổ trưởng, điểm danh thay khi Đức Tiến mất).
- Sửa: zombie bị xô lọt vào tường thì được đặt lại ra chỗ trống; bước sang phòng qua cầu thang hai chiều không còn bị bật qua lại.

## Bản 8.1.8 — zombie biết đi vòng, bạn bè vừa đi vừa bắn, màn hình tuyệt vọng
- Zombie bị bàn ghế, kệ sách chắn thì tìm đường vòng qua, không còn đứng dí vào tường.
- Người cầm súng vừa bắn vừa lách ngang, nhích lên lùi xuống, thỉnh thoảng khựng lại ngắm. Người cầm gậy lao vào hơi chếch, đánh xong lùi chéo ra.
- Cảnh thư viện: màn hình rung liên tục, viền đỏ đập theo nhịp tim, mạnh dần khi phòng tuyến vỡ (lệnh `dread`). Bỏ đoạn thoại Áo Trắng dạt ra hai bên.
- Cảnh Phong chết làm lại: những người còn sống dạt về góc phòng, chỉ Phong đứng gần Xuân; một con zombie không nghe lệnh lao vào Xuân, Phong chạy tới chắn, người áo trắng bắn hạ con zombie. Lệnh mới `huddle`, `sic`.

## Bản 8.1.7 — cảnh thư viện 03:20 làm lại kiểu điện ảnh
- **Áo Trắng là kẻ thả zombie:** họ bước vào, tách sang hai bên cửa, giơ một thiết bị phát tiếng rít tần số cao, và cả bầy ngoài sân ùa vào. Zombie không đụng tới họ, họ cũng không đánh zombie. Cuối cảnh, họ bấm thiết bị lần nữa: zombie khựng lại, lảo đảo, rồi quay đầu lê bước ra cửa sau.
- **Zombie tràn kín nửa phòng** (khoảng 38 con, đợt đầu 9 con xô vào cùng lúc, quay chậm). Học sinh lập **phòng tuyến giữa thư viện**: người cầm gậy đứng hàng đầu, người cầm súng đứng sau, người tay không lùi ra cuối phòng. Hết đạn thì phòng tuyến gãy.
- **Điện ảnh hơn:** khung đen trên dưới lúc diễn, máy quay lia tới cửa / tới người gục, quay chậm khi có người ngã.
- **Hoạt ảnh:** súng giật lùi khi bắn, lửa đầu nòng, vỏ đạn văng, vệt vung gậy; người bị cắn ngã khuỵu thì chống tay lết lùi.
- Zombie đang vồ một người bạn thì không cắn người chơi; số zombie người chơi hạ không tính các con bạn bè hạ.
- Lệnh mới: `cine`, `cam`, `slow`, `recall`, `line`, `meCap`; `arm` có thêm `{ line: cột }`; `raid` có thêm `first`, `spread`.

## Bản 8.1.6 — cùng nhau chiến đấu, băng quấn đầu
- **Các bạn không còn đứng nhìn:** khi zombie tràn vào, khoảng 2/3 số người có vũ khí. Người cầm súng lùi giữ khoảng cách rồi bắn (có lúc trượt, hết băng thì nạp). Người cầm gậy hoặc ống sắt xông vào đánh, đẩy bật zombie ra. Người tay không lùi ra xa, bị dồn sát thì xô zombie ra. Đầu đêm (chương 1–3) chưa ai có súng.
- **Zombie cắn cả người khác,** không chỉ nhắm vào bạn. Mỗi lúc chỉ tối đa 3 con xúm vào người chơi, số còn lại tản ra. Bạn bè bị cắn nhiều thì ngã khuỵu một lúc rồi gượng dậy. Chỉ ai kịch bản cho chết mới chết.
- **Chương 6, thư viện 03:20:** khoảng 26 con tràn qua cửa sau theo từng đợt. Cả phòng cùng chống trả, có người gục ngay giữa trận. Rồi hết đạn, thêm một đợt nữa phá vỡ hàng phòng thủ, thuốc ngủ ngấm, và Đội Áo Trắng bắn hạ từng con.
- Chương 5 (cổng trường) và chương 8 (hành lang B3, bãi xe ngầm, sân thượng) có thêm zombie kéo tới theo đợt, cả nhóm cùng giữ.
- **Băng quấn đầu:** nhân vật chính có dải băng trắng quấn sát quanh trán, vệt máu thấm phía trước. Băng có từ lúc tỉnh dậy trong nhà kho, được tháo ra ở chương 3 khi Xuân xem vết thương, rồi quấn lại.
- Lệnh mới cho người viết chương: `raid` (zombie tràn qua cửa theo đợt, có thể hẹn ai gục ở giây thứ mấy), `raidStop`, `arm`, `dry` (hết đạn), `safe` (cảnh hỗn chiến không làm người chơi mất máu), `killZombies` (người cầm súng lần lượt bắn hạ). Chỉnh trong `src/story/allies.js` → `ALLY`.

## Bản 8.1 — nhân vật sống động, bối cảnh chi tiết, chữ dễ đọc
- **Không còn đứng đờ:** lúc hội thoại thế giới vẫn sống — người nghe quay sang người nói, người nói nhún nhẹ, có dấu ▼ trên đầu người đang nói, máy quay nhích về phía người nói. Bong bóng cảm xúc (! ? … mồ hôi) tự hiện theo câu thoại.
- **Lời dẫn điều khiển nhân vật:** "Xuân tháo băng trên đầu bạn" thì Xuân bước tới; "cả lớp quay sang nhìn bạn" thì mọi người quay sang; gật đầu, lắc đầu, cười, bật khóc, quay lưng… đều có động tác.
- **Đi lại tự nhiên:** người mới bước vào từ cửa, người rời đi thì đi ra cửa hoặc mờ dần; tìm đường vòng qua bàn ghế; bạn đi cùng xếp rẻ quạt phía sau. Tư thế nằm / ngồi / đứng dậy (`pose`, `getUp`). Cảnh hoảng loạn (`panic`). Người sắp hóa zombie co giật trước.
- **Bối cảnh:** tự trang trí theo loại phòng (bảng tin, đồng hồ, bình chữa cháy, biển thoát hiểm, ống nước tầng hầm, cặp sách, ghế đổ, vũng nước…); bụi trong đèn pin, thiêu thân, chuột, gợn mưa trên vũng nước, giọt nước trên kính.
- **Chữ:** khung thoại và chữ trên màn hình to, sắc nét. Màn hình chính có **Cỡ chữ** và **Chữ hiện** (tốc độ).
- **Bớt khựng:** hiệu ứng đứng hình khi trúng đòn trong cốt truyện giảm mạnh.
- Lệnh mới cho người viết chương: `pose`, `getUp`, `emote`, `approach`, `npcLeave`, `allLeave`, `panic`, `walkTo`; tùy chọn `drop` (rơi từ trần), `pop` (hiện ngay, không bước vào), `mingle` (đi loanh quanh).

## Bản 8.0 — SĨ SỐ 33: cốt truyện 8 chương · 3 kết thúc · đạn vệt sáng
- **Tên game mới: Sĩ Số 33.** Màn hình chính: Tiếp tục · Trò chơi mới · Chọn chương · Giải trí · Hướng dẫn.
- **Tạo nhân vật**: chọn nam hoặc nữ, tự đặt tên. Tên được gọi trong lời thoại và trên loa.
- **8 chương**: Nhà Kho · Tiết Học Cuối · Sĩ Số · Tần Số · Cổng Trường · Bông Tuyết · Tầng Hầm B3 · Bình Minh. Tự lưu khi qua chương; chọn lại chương đã chơi.
- **Chương 2**: chọn 1 trong 33 bạn để xem đêm đó qua mắt họ. Góc nhìn của Thanh Xuân mở sau khi phá đảo một lần.
- **Thanh Xuân**: mật danh trong Viện là *Sương*. Lựa chọn của bạn với cô ấy quyết định kết thúc.
- **3 kết thúc**: Tốt (bạn, Thanh Xuân, Minh Huy, Đặng Quyết cùng sống, đủ 4 ký ức) · Thường · Xấu (Một Mình hoặc Hi Sinh).
- **Thầy Tuấn** đuổi theo ở chương 3–4, không hạ được, chỉ làm khựng lại.
- **Súng bắn ra vệt sáng** bay rất nhanh thay cho viên đạn (cả ở Giải Trí). Chỉnh trong `src/weapons.js` → `TRACER`.
- Giao diện viết lại kiểu game nhập vai cổ điển, bỏ biểu tượng cảm xúc; nút điện thoại ghi chữ rõ ràng. Đức Tiến là lớp phó.

## Bản 7.0 — CỐT TRUYỆN KINH DỊ theo chương · MÀN HÌNH CHÍNH MỚI · 22 bạn cùng lớp
- **Màn hình chính mới** (tên game *Lớp Học Cuối Cùng*): trường đại học về đêm, mưa, sét, cửa sổ chập chờn, bóng zombie lê bước. Chọn **CỐT TRUYỆN** · **GIẢI TRÍ** · **HƯỚNG DẪN** (chuột hoặc phím ↑↓ Enter). Đổi tên game: thẻ `h1` trong `game/index.html`.
- **Bỏ sảnh chờ**. 2 chế độ cũ (**Nhảy Dù Rút Quân** và **Sinh Tồn Theo Đợt** — trước gọi là Chế Độ Giải Trí) nằm trong **GIẢI TRÍ**: lưới chọn nhân vật chia nhóm, nhân vật đang chọn đứng giữa màn hình, nút Kho Vũ Khí / Nâng Cấp / Chọn Chế Độ. Bỏ dòng mô tả trong thẻ nhân vật.
- **CỐT TRUYỆN kiểu Nobihaza**: chơi theo chương, khám phá ngôi trường tối om bằng **đèn pin** (soi theo hướng chuột), sét lóe sáng qua cửa sổ, đèn trần chập chờn, zombie đứng rình trong bóng tối (chỉ thấy **mắt đỏ**) và lao tới khi thấy bạn / nghe tiếng súng. Cửa khóa + chìa khóa, tài liệu để đọc, bạn bè để nói chuyện, **hội thoại có chân dung** (chữ HTML sắc nét), lựa chọn, **túi đồ** (Tab / I / nút 🎒), băng gạc (F), **đạn hiếm**, **lưu game ở cuốn nhật ký**, màn *BẠN ĐÃ CHẾT* (tải lần lưu cuối), màn *HẾT CHƯƠNG*. Âm thanh tổng hợp: mưa, ù ù, tim đập khi zombie lại gần, sấm, cửa kẽo kẹt, hù dọa.
- **Chương 1 (bản mẫu)** *Đêm Ở Giảng Đường*: 5 phòng (phòng học B.204, hành lang tầng 2, nhà vệ sinh nam, phòng Giáo Vụ, sảnh tầng 1) để chạy thử hệ thống — sẽ thay bằng kịch bản thật.
- **Viết chương mới**: sao chép `game/story/chuong1.js` (đầu file có hướng dẫn đủ: vẽ phòng bằng chữ, cửa, vật phẩm, zombie, sự kiện, lời thoại), thêm vào `game/story/chapters.js` và `CODE_FILES` trong `index.html`.
- **22 bạn cùng lớp** (nhân vật phụ, không ghi mã số sinh viên) trong `game/classmates.js`: dùng làm nhân vật phụ trong cốt truyện, chọn chơi được ở Giải Trí. Thêm 5 kiểu tóc chung (ngắn, rẽ ngôi lệch, rối, tóc dài, bob). Minh Huy và Thanh Xuân xếp vào nhóm nhân vật chính.

## Bản 6.1 — NHÓM 9 SINH VIÊN (vẽ tỉ lệ người thật, không chibi)
- **9 nhân vật mới**: Diệu Phong, Trung, Phương Duy, Đặng Quyết, Tấn Đô, Vĩnh Thịnh, Nhu, Lê Thịnh, Thiện Nhân — vẽ theo ảnh & mô tả: chiều cao thật (1m67 → 1m80), vóc dáng gầy / thường / béo, kính cận gọng mảnh, nốt ruồi, râu lún phún, khẩu trang, mũ lưỡi trai, ba lô trước ngực, túi đeo chéo, cặp xách ngang, tóc mái chéo / mái bằng / tóc dựng / cạo 2 bên / mì tôm / tóc buộc ngọn vàng / rẽ ngôi bết...
- Kiểu vẽ mới `src/human.js`: người cao ~3 đầu, **đầu + tóc vẽ tay từng pixel**, viền theo màu của từng mảng. Hoạt ảnh: thở, chớp mắt, **động tác riêng** lúc đứng yên (Thiện Nhân đẩy gọng kính, Phong cười, Trung chống cằm, Duy vuốt tóc, Vĩnh Thịnh nắm quai ba lô, Đô giơ tay, Quyết nghiêng đầu, Nhu ngơ ngác nhìn quanh), chạy, nổi giận, trúng đòn.
- Kỹ năng tạm thời của cả nhóm: **Cuồng Nộ** (bắn nhanh gấp đôi 4 giây, giống Xạ Thủ). Mỗi người một khẩu súng & chỉ số riêng.
- Sảnh chờ có thêm chỗ đứng cho 18 nhân vật; tên hiện đúng trên đỉnh đầu.
- Sửa ngoại hình / chỉ số / kỹ năng: `game/students.js` (khối `human`, `stats`, `weapon`, `skill`), rồi chạy `node game/tools/bake-sprites.mjs phong trung duy quyet tando vinhthinh nhu lethinh thiennhan`.

## Bản 6.0.1 — MÁU CHÂN THẬT HƠN · sửa lỗi
- **Máu phun** theo hướng đạn mỗi lần trúng đòn (chí mạng / gục ngã phun nhiều hơn): giọt bay vòng cung rồi **rơi xuống thành giọt loang** có đuôi chỉ hướng bay.
- **Vết văng có hướng** (8 hướng): tâm loang không đều, giọt nhỏ dần ra xa, giọt to hình giọt nước; **vũng máu loang dần** dưới xác; xác trượt trên nền để lại **vệt kéo lê**.
- Máu tươi có **ánh ướt**, vài giây sau **khô lại sẫm màu**, rồi mờ dần. Màu theo loại quái: đỏ (zombie, người), dịch xanh (zombie phun độc, ếch, rắn), chất nhầy (slime), tím (mắt quỷ, vua slime, hồn ma tím), mảnh xương (bộ xương).
- Vết máu **không in đè lên tường / bao cát / hố** (tự cắt phần chồm lên); giọt rơi trúng tường thì không để vết; xác văng vào tường thì dừng lại.
- Sửa: **màn hình đen kịt khi thả dù** (vòng tròn mở màn không chạy trong lúc thả dù) · trong khoang bấm E để thôi nhìn cửa sổ bị mở lại ngay.
- Chỉnh nhanh trong `src/juice.js`: `BLOOD_FX` (số giọt), `DECAL_CFG` (số vết, thời gian khô / mờ), `STAIN` (màu máu).

## Có gì mới ở bản 6.0 — ĐẠI NÂNG CẤP HÌNH ẢNH & HOẠT ẢNH (giữ nguyên lối chơi)
- **Hoạt ảnh nhân vật + zombie mới** (`src/chibi.js`, mọi nhân vật chibi nướng lại): đứng yên thì **thở** (thân hạ, đầu hạ trễ 1 nhịp) và **chớp mắt**; chạy thì người đổ về trước, **tay sau vung**, đầu nảy theo quán tính, tóc / lông mũ / khăn / mũ trùm bay; thêm hàng **TRÚNG ĐÒN** (đầu bật ngửa, mắt nhắm "> <", miệng há).
- **Cảm giác đánh** (`src/juice.js`): quái trúng đạn **giật người + bật lùi + méo người** (lò xo); zombie & quái đi bộ **chui lên từ đất** (đất văng), quái bay hiện dần; quái chết **chớp trắng, văng theo hướng đạn, NGÃ GỤC** (slime / dơi / ma thì **bẹp dí**), nằm lại rồi chìm dần; để lại **vết máu đỏ sẫm / dịch xanh / mảnh xương** trên nền; vụ nổ để lại **vết cháy sém**. Người chơi cũng méo người khi lướt / tiếp đất / trúng đòn, có dáng trúng đòn. Mọi nhân vật & quái có **bóng dưới chân**.
- **Đạn quái phát sáng**: quả cầu có quầng sáng + lõi trắng + phập phồng + **vệt đuôi**; cầu lửa có tàn lửa, axit nhỏ giọt, cầu phép có tia lấp lánh (thay cho ô vuông phẳng). **Lửa đầu nòng** mới: tia sáng dài theo hướng ngắm + 2 tia chéo.
- **Thanh Máu / Giáp / Năng Lượng**: mất thì hiện **vệt sát thương** rồi tụt dần, hồi thì dâng lên + lóe sáng, vạch chia 10%, ánh sáng lướt; **sắp chết thì tim đập + thanh nhấp nháy đỏ** theo nhịp tim.
- **Chuyển cảnh**: vào trận / tiếp đất sau nhảy dù = **vòng tròn mở ra**; gục ngã = nhân vật **ngã xuống thành xác**, cả trận đứng hình, màn hình **khép vòng tròn** quanh xác.
- Chỉnh nhanh: `CORPSE_CFG`, `DECAL_CFG`, `BLOOD` trong `src/juice.js` · dáng đi / thở / chớp mắt: `CHIBI_ANIMS` trong `src/chibi.js`.

## Có gì mới ở bản 5.5 — KHOANG MÁY BAY MỚI: RỘNG, CHI TIẾT, ĐI LẠI TỰ DO
- **Khoang C-130 dài 1120px** (gấp 2.3 màn hình), **camera trượt theo** nhân vật, có lớp tiền cảnh trôi nhanh hơn tạo chiều sâu. Từ mũi tới đuôi: **buồng lái** (2 phi công, kính lớn nhìn ra trời lửa, radar quét, đường chân trời nghiêng theo máy bay, đồng hồ rung kim, đèn cảnh báo) · **vách ngăn** (rìu cứu hộ, dưỡng khí) · **khu tổ lái** (bàn bộ đàm có máy hiện sóng, màn hình nhiệm vụ đếm ngược, mũ treo móc, **bàn bản đồ** có đèn treo đung đưa + cốc cà phê bốc khói, **lính ngủ gật** Zzz) · **khoang hàng** (giá súng ARMORY, dù treo, lưới hàng, thùng đạn = TRANG BỊ, thùng phuy) · **đuôi** (**chỉ huy nhảy dù** giơ tay hô "ĐI! ĐI! ĐI!" khi đèn xanh, cửa JUMP, dốc sau thủy lực, đèn đỏ quay).
- **Đi lại tự do**: WASD / mũi tên / cần ảo, tăng tốc mượt, giữ <kbd>Shift</kbd> để chạy. **Bấm / chạm sàn** = nhân vật tự tìm đường vòng qua đồ vật (A*). Đồ vật vẽ theo **chiều sâu**: đi ra sau bàn / thùng hàng thì bị che.
- **Tương tác <kbd>E</kbd>** (hoặc chạm): hỏi phi công · nghe bộ đàm (có tiếng rè) · xem bản đồ · lay lính ngủ gật · **nhìn ra cửa sổ** (cận cảnh cánh máy bay, động cơ phun lửa, cánh quạt quay, pháo nổ, thành phố cháy bên dưới) · hỏi chỉ huy nhảy · trang bị · cửa nhảy. Thoại hiện thành bóng chữ; sửa câu thoại ở `LINES` trong `src/cabin.js`.
- Thanh vị trí dưới đáy màn hình + mũi tên "CỬA NHẢY" khi đèn xanh. Bảng trang bị mặc định **ẩn** để ngắm khoang (mở bằng Tab / nút / E ở thùng hàng).

## Có gì mới ở bản 5.4 — TRỜI TẬN THẾ · ÂM THANH MÁY BAY · MINH HUY
- **Bầu trời ngày tận thế** ngoài máy bay (`src/cabin.js`, bảng màu `DOOM`): trời đỏ quạch tối sầm, mây đen cuồn cuộn, **tia chớp**, **pháo phòng không nổ** quanh máy bay (khói đen trôi qua cửa sổ, ánh lửa hắt vào khoang, nổ gần thì khoang rung mạnh + đèn chập chờn). Cảnh lên máy bay: thành phố đổ nát bốc cháy, cột khói, bom nổ thành nấm khói, đèn pha quét trời, zombie lê về phía máy bay, xác xe cháy, tro bụi bay. Cảnh rơi tự do: lao xuống thành phố đang cháy. Nhịp chớp/nổ chỉnh ở `SKY_EVENTS`.
- **Âm thanh khoang máy bay** (`src/cabinAudio.js`, tổng hợp bằng Web Audio — không cần file): động cơ cánh quạt ù ù + nhịp đập cánh quạt, gió rít giật từng cơn, còi báo động phòng không ở sân bay, tiếng nổ xa (thấy chớp trước, nghe tiếng sau) / gần (đanh + mảnh văng lách cách), sấm rền, khung máy bay kẽo kẹt khi nhiễu động, còi báo nhảy khi đèn xanh / mở cửa, gió gào khi rơi tự do. Vẫn nghe tiếng máy bay khi đang chọn điểm nhảy. Nút Tắt tiếng có tác dụng; chỉnh to nhỏ ở `CABIN_VOLUME`.
- **Tí Ngố đổi tên thành MINH HUY** và đi **giày trắng** đế xám (`chibi.sole` trong `characters.js`).

## Có gì mới ở bản 5.3 — ĐI LẠI TRONG KHOANG · CẢNH LÊN MÁY BAY / NHẢY DÙ · TÍ NGỐ (nay là MINH HUY)
- **Đi lại trong khoang máy bay**: WASD / phím mũi tên, hoặc click / chạm vào sàn để đi tới. Đứng cạnh đống thùng hàng bấm <kbd>E</kbd> = mở/ẩn **Trang bị**; ra **cửa JUMP** ở đuôi khoang bấm <kbd>E</kbd> = nhảy dù. Bảng trang bị **bật/tắt** bằng <kbd>Tab</kbd> / <kbd>I</kbd> / nút "Ẩn trang bị" / nút × trên bảng.
- **Cảnh LÊN MÁY BAY**: sân bay lúc hoàng hôn, nhân vật chạy lên dốc sau của C-130, cửa gập lại, cánh quạt quay nhanh dần, cất cánh (Enter / click để bỏ qua).
- **Cảnh NHẢY KHỎI MÁY BAY**: chọn điểm nhảy trên bản đồ chiến thuật -> về khoang, cửa JUMP trượt mở, gió lùa, nhân vật chạy vòng qua thùng hàng ra cửa và lao ra, **rơi tự do qua mây** (đồng hồ độ cao), rồi mới bung dù xuống điểm đã chọn.
- **Nhân vật mới TÍ NGỐ** (`characters.js`, vẽ bằng code ở `src/chibi.js` kiểu đầu `"bowl"`): tóc ngố bát úp bết mồ hôi, 2 răng thỏ, lùn, áo giáp chiến thuật đen. Yếu nhất game (4 Máu, 3 Giáp), súng tay run; bù lại **15% né đòn**, **lục hòm nhanh gấp đôi**, **thêm 1 hộp đạn mỗi hòm**. Tuyệt chiêu **Hoảng Loạn Xả Đạn**: 2.5 giây xả 40 viên tứ phía.

## Có gì mới ở bản 5.2 — KHOANG MÁY BAY · ĐẠN THEO LOẠI · KHO SÚNG HD
- **Khoang máy bay** (`game/src/cabin.js`): bấm **LÊN MÁY BAY** ở Cổng Xuất Kích -> vào khoang C-130 vẽ pixel art: cửa sổ tròn có **mây trôi**, giá súng, thùng đạn, ghế lưới đỏ, dù treo, đèn nhảy đỏ -> xanh, khoang **rung nhẹ + nhiễu động** (đèn chớp, dây đung đưa), tiếng động cơ. **Chọn đồ (Kho Đồ, Túi Chiến Thuật, súng, thời lượng) nằm trong khoang**; bấm **CHỌN ĐIỂM NHẢY** để ra bản đồ chiến thuật. Ảnh nền riêng: `CABIN_IMAGES` trong `cabin.js`.
- **Đạn theo loại** (`game/src/ammo.js`, chế độ Rút Quân): 8 loại đạn, thay băng chỉ lấy từ đạn dự trữ đúng loại; HUD hiện `trong băng | dự trữ` + vạch màu loại đạn, hết thì báo **HẾT ĐẠN**. Nhặt **hộp đạn** từ hòm tiếp tế, zombie (zombie to rơi nhiều), hoặc nhặt súng (kèm 1 băng). Chế độ Giải Trí vẫn vô hạn đạn.
- **Kho Vũ Khí ảnh chi tiết (HD)**: M4A1, AKM, MP5A3, AWM, Remington 870, Glock 19, M249 dùng ảnh lớn cắt từ tấm ảnh súng của bạn (`game/assets/images/guns/hd/`); mọi thẻ có khung ảnh lớn. Trong trận vẫn dùng ảnh pixel nhỏ (ở 480x270 ảnh chi tiết bị nhòe).
- **Phụ kiện súng — nền móng Xưởng Vũ Khí** (`game/src/attachments.js`): Ống Ngắm Toàn Ký, Kính Chấm Đỏ, Kính 4x, Nòng Giảm Thanh, Lưỡi Lê, Tay Cầm Trước, Băng Đạn Mở Rộng — có ảnh, ô gắn, chỉ số và hàm `applyAttachments()`; đang hiện xem trước ở Kho Vũ Khí.
- **Cổng Xuất Kích**: 2 tab Rút Quân / Giải Trí **cùng 1 kích thước**, mỗi tab có 4 bước giới thiệu. 
- **Điện thoại**: chạm lần đầu ngay ở sảnh là bật **toàn màn hình + khóa ngang** (trước đây phải vào trận mới to ra).
- **Xem trực tiếp khi sửa**: chạy `Chay_Game.bat` -> mỗi khi file `game/dev-live.txt` đổi, trang tự tải lại (đang trong trận thì đợi về sảnh). Chỉ chạy trên máy nhà (localhost), không ảnh hưởng bản GitHub.
- Công cụ: `game/tools/remove_checker_bg.py` (tách nền ô caro GIẢ của ảnh AI), `game/tools/crop_hd_guns.py` (cắt súng/phụ kiện).

## Có gì mới ở bản 5.0 — NHẢY DÙ · NHIỆM VỤ · RÚT QUÂN
Lối chơi chính chuyển sang **Extraction Survival** (ván 5 / 7 / 10 phút). Lối chơi sinh tồn theo đợt cũ vẫn còn nguyên, nay là **Chế Độ Giải Trí** (chọn ở Cổng Xuất Kích).
- **Kho Đồ vĩnh viễn** (`game/src/stash.js`, localStorage): Hộp Cứu Thương, Bình Năng Lượng, Lựu Đạn, Mìn Cảm Ứng, Ống Tiêm Kích Thích + súng mang về từ trận. Người chơi mới được tặng bộ đồ khởi đầu.
- **Cổng Xuất Kích** (giữa sảnh, hoặc nút **Xuất Kích** / Enter): chọn chế độ, bỏ đồ từ Kho vào **Túi Chiến Thuật 4 ô** (`Z X C V` hoặc `3 4 5 6` trong trận), chọn 1 súng trong Kho, thời lượng và độ khó.
- **Rủi ro – phần thưởng:** rút quân thành công thì đồ còn trong túi + mọi thứ nhặt được về Kho, nhận Ngọc (Vàng nhặt được đổi ra Ngọc). Tử trận / bỏ trận thì mất toàn bộ đồ mang theo trong ván.
- **Nhảy dù** (`game/src/deploy.js`): bản đồ chiến thuật dạng ảnh trinh sát, click chọn 1 trong 6 Điểm Nhảy Dù (hiện mức nguy hiểm, khoảng cách tới nhiệm vụ, đường bay). Máy bay vận tải bay ngang kèm bóng đổ + tiếng động cơ, nhân vật bung dù rơi xuống, tiếp đất tạo bụi và **sóng xung kích** hất văng zombie, rồi mới tính giờ.
- **Bản đồ 3200x2240** (`game/src/extractMap.js`): 4 khu rõ rệt — Khu Dân Cư Đổ Nát, Trạm Quân Sự, Nghĩa Trang, Phòng Thí Nghiệm — chia bởi đường lớn hình chữ thập; 32 **Hòm Tiếp Tế / Túi Y Tế** rải rác (bấm **E** để lục, hòm có thể ra súng).
- **Zombie theo đàn 5–6 con** (`game/src/hordeAI.js`): Zombie Thường, Zombie Chạy Nhanh, Zombie Phun Độc (chết nổ axit), Zombie Đột Biến Khổng Lồ (Boss: húc, nhảy đập đất, gầm gọi đàn). Đàn tuần tra theo đội hình; thấy bạn hoặc nghe tiếng súng to thì **cả đàn hú lên (!)** và lao tới bao vây. Súng càng to càng vang xa (`noise` của từng vũ khí).
- **Nhiệm vụ động** (`game/src/missions.js`): mỗi ván 2–3 nhiệm vụ — Chiếm Cứ Điểm (0% → 100%, zombie tràn tới), Cứu Người Sống Sót (diệt đàn vây rồi E), Phá Hủy Ổ Dịch (kén đẻ zombie) hoặc Tải Dữ Liệu Hộp Đen. Có bảng nhiệm vụ, dấu trên minimap và mũi tên quanh nhân vật.
- **Rút quân** (`game/src/extraction.js`): xong ≥1 nhiệm vụ thì Điểm Rút Quân xanh mở; vào bãi đáp bấm **E** bắn pháo sáng, cầm cự **15 giây** trước đợt zombie cuối, trực thăng hạ cánh, chạy vào là **RÚT QUÂN THÀNH CÔNG**. Hết giờ: vùng độc + không kích.
- **Kho 48 vũ khí** (`game/src/guns.js`, `game/src/weapons.js`): **43 súng** có **băng đạn + nạp đạn (R)**, lửa nòng & vỏ đạn dạng sprite, và **5 vũ khí cận chiến** (Dao Găm, Xà Beng, Dao Rựa, Rìu, Dùi Cui), tất cả vẽ bằng ảnh thật. 14 khẩu dùng ảnh Pixel Armory (Pistol 17, Ổ Quay, UZI, MP5, M4A1, AK-47, Hoa Cải Bơm, Sawed-off, AWP, M79, Bazooka, Minigun, Laser Rifle, Plasma). Các khẩu còn lại cắt từ **tấm kho vũ khí 45 khẩu** (`game/assets/images/guns/armory/`): Colt M1911, Beretta M9, Desert Eagle, Combat Shotgun, Auto Shotgun, Double Barrel, SCAR-H, FAMAS, G36C, P90, Tommy Gun, Vector, Dragunov, M24, Barrett .50cal, Intervention, M249 SAW, RPK, M60, MG42, Stoner 63, Ray Gun, Ion Cannon, EMP Blaster, Súng Xung Kích, Súng Trường Lượng Tử, Súng Trường Tương Lai, Nguyên Mẫu X-1/X-2. Đổi `CLASSIC_USE_SHEET_ART = true` trong `guns.js` nếu muốn cả 11 khẩu cổ điển cũng dùng ảnh từ tấm này. Có ở Kho Vũ Khí (đã cuộn được hết danh sách), rương và hòm tiếp tế.
- **Thanh Máu / Giáp / Năng Lượng hiển thị theo %** ở cả 2 chế độ (năng lượng mỗi phát cũng tính theo %).
- **Hiệu năng:** zombie đi tuần ở xa camera chỉ cập nhật rẻ (viewport culling), đạn / quái / hiệu ứng vẫn dùng Object Pool; đo trong Chrome: ~135 zombie trên bản đồ, cả đàn lao vào cùng lúc vẫn 60 FPS.
- **Thay ảnh:** máy bay, dù, trực thăng, hòm đồ, túi y tế, pháo sáng, người sống sót, kén ổ dịch, trạm phát sóng → `EXTRACT_IMAGES` trong `game/src/extraction.js`; icon vật phẩm → `ITEM_IMAGES` trong `game/src/stash.js`; zombie → `game/assets/images/actors/zombie-*.png` (khai báo ở `game/fx-config.js`); súng → `game/assets/images/guns/` và `game/assets/images/guns/armory/` (`GUN_DATA`, `SHEET_GUNS` trong `game/src/guns.js`). Để trống thì game tự vẽ pixel art.
- **Thử nhanh:** `/game/#extract` (vào thẳng bản đồ chiến thuật), `/game/#autoplay-0-0-extract-god` (tự chơi chế độ Rút Quân, bất tử).

## Có gì mới ở bản 4.0
- **Sảnh chờ đi lại được** (thay menu tĩnh): nhân vật đang chọn đi bằng WASD trong căn phòng pixel ấm cúng; lại gần nhân vật khác + **E** (hoặc click / chạm) để đổi người. **Kho Vũ Khí** (góc trái) chế tạo & chọn vũ khí phụ, **Bàn Nâng Cấp** (góc phải) nâng vĩnh viễn Máu / Giáp / Hồi chiêu / Vũ khí khởi đầu cho từng nhân vật bằng **Ngọc**, **Cổng Dịch Chuyển** chọn bản đồ & độ khó. Nút **Vào Trận Nhanh** (Enter).
- **Ngọc** (lưu localStorage) nhận sau mỗi trận theo điểm, đợt, Boss.
- **Năng Lượng** (thanh xanh dương): vũ khí khởi đầu & cận chiến miễn phí, vũ khí mạnh tốn năng lượng mỗi phát. Quái, lọ năng lượng rơi ngọc xanh tự bay về.
- **5 độ hiếm** dùng chung cho vũ khí và thẻ: Thường (trắng) · Hiếm (xanh lá) · Sử Thi (xanh dương) · Huyền Thoại (cam) · Thần Thoại (đỏ). **21 vũ khí** (+ 8 vũ khí khởi đầu): mới có Găng Bão Tố, Cung Dài Thợ Săn, Búa Sấm Sét, Pháo Năng Lượng và 3 vũ khí Thần Thoại (Long Kiếm Diệt Thần, Pháo Hư Không, Cung Thần Bão).
- **Cận chiến combo 3 đòn** kiểu Dan the Man (đòn 3 quét rộng, hất văng, luôn chí mạng, khựng hình) và **mọi nhát chém phản đạn** của quái.
- **Vũ khí tích lực:** giữ chuột tụ lực (vòng sáng quanh chân), thả ra bắn xuyên thấu cực mạnh (Cung Săn của Thợ Săn cũng tích lực được).
- **Súng giật nòng, văng vỏ đạn** nảy trên sàn; **rung màn hình có hướng** theo hướng bắn / vụ nổ / trúng đòn.
- **Nhặt vũ khí bằng E**, 2 khẩu giống nhau cùng ★ → **GHÉP** (phím G / nút GHÉP) lên ★+1; 2 khẩu ★3 tiến hóa thành Thần Thoại; có công thức ghép chéo.
- **Báo hiệu sinh quái:** 0.5 giây trước khi quái xuất hiện có **vòng ngắm đỏ** phát sáng dưới đất đúng chỗ đó (Boss: vòng to, 1.1 giây).
- **Vật thể tương tác:** thùng gỗ, lọ năng lượng (đập vỡ rơi Vàng / Năng Lượng / Tim), bụi cây chắn đạn cả 2 phe.
- **Quái Tinh Anh** to hơn, viền phát sáng, có tố chất & kỹ năng riêng (Cuồng Phong, Bão Đạn, Bất Tử, Bạo Liệt), rơi nhiều thưởng.
- **Thương Nhân Bí Ẩn** (sau mỗi Boss) bán thuốc, bùa, vũ khí bằng **Vàng**; sự kiện **Tượng Thần** dâng vàng nhận bùa.
- **Game juice:** khựng hình 25ms khi chí mạng / đòn kết thúc combo / hạ Boss; số sát thương **trắng**, chí mạng **to vàng-đỏ có "!"**.

## Bản 3.0
- **8 nhân vật** (thêm Thánh Kỵ Sĩ, Thợ Săn, Tử Linh Sư, Bóng Đêm), mỗi người có **nội tại** riêng và tỉ lệ chí mạng riêng.
- **Hệ thống nâng cấp viết lại, chống "hack game":** thẻ có **độ hiếm** (Thường / Hiếm / Sử Thi / Huyền Thoại) và **giới hạn cấp**. Đạn Phân Tách tối đa +2 tia và mỗi tia yếu đi (2 tia x70%, 3 tia x55%). Chỉ số cộng tuyến tính, có trần/sàn (tốc bắn, hồi chiêu, tốc chạy...). 17 thẻ, được **đổi bộ thẻ 3 lần/trận** (phím R).
- **Đợt quái + 4 Boss luân phiên:** Hồn Ma Tím, Vua Slime (nhảy đè), Chúa Tể Đầu Lâu (xoáy cầu lửa), Mắt Quỷ Vương (tia laser quét). Mỗi đợt quái mạnh và đông hơn.
- **3 mức độ khó:** Dễ / Thường / Ác Mộng (nhân điểm x0.7 / x1 / x1.6).
- **5 loại quái mới:** Mắt Quỷ, Đầu Lâu Lửa (lao như tên bắn), Ếch Độc (nhảy cóc, phun axit), Rắn Độc, Pháp Sư Xương (triệu hồi + dịch chuyển).
- **6 vũ khí rương mới:** Súng Phun Độc, Đĩa Năng Lượng (nảy giữa các quái), Lưỡi Hái Tử Thần (hút máu), Súng Bắn Tỉa, Bệ Phóng Tên Lửa tầm nhiệt, Trượng Thiên Thạch. Vũ khí có độ hiếm; **nhặt trùng để nâng ★** (tối đa ★3).
- **Luật chơi mới:** chí mạng, combo nhân điểm (thưởng ở mốc x25/x50/x100), sự kiện ngẫu nhiên (Bầy Dơi, Mưa Thiên Thạch, Rương Vàng, Tinh Anh săn đuổi), Đền Thờ ban bùa 20 giây, quái rơi Tim hồi máu, ngọc EXP để lâu tự bay về.
- **Bản đồ thứ 5 — Nghĩa Trang Ma Ám** (sương mù, bia mộ, bàn tay ma giữ chân).
- **Bản đồ đẹp hơn:** sàn vẽ chi tiết theo từng biome (gạch vát cạnh, rêu, cỏ, xương, tuyết, phiến bazan...), đồ trang trí, đuốc và lò lửa, **ánh sáng động** (bóng tối + vùng sáng quanh nhân vật, đuốc, dung nham, đạn phép), thời tiết (bụi, đom đóm, tàn lửa, tuyết, sương mù), viền tối màn hình.
- **Màn hình Luật Chơi** (nút "?" ở menu), kỷ lục riêng từng nhân vật, thống kê cuối trận đầy đủ hơn, xem thẻ đã chọn khi tạm dừng.
- **Sửa lỗi & cân bằng:** Thanh Xuân không còn đóng băng quái vĩnh viễn (quái miễn nhiễm 1.2s sau khi tan băng), tuyệt chiêu Ngại Ngùng không còn xóa sổ Tinh Anh / Boss, gai băng không che nhân vật, Boss trâu hơn, nút tạm dừng trên điện thoại không đè chữ...
- **Tối ưu:** lưới va chạm tĩnh cho tường/cột (đạn và quái chỉ xét ô lân cận), ảnh PNG nén còn ~một nửa dung lượng, ánh sáng dùng vết sáng vẽ sẵn (bấm **L** để tắt nếu máy yếu).

## Nhân vật
| Nhân vật | Vũ khí | Kỹ năng | Nội tại |
|---|---|---|---|
| Xạ Thủ | Súng Lục | Cuồng Nộ (x2 tốc bắn) | 8% chí mạng |
| Võ Sư | Găng Sắt | Lướt Xung Kích | Bất tử lâu hơn khi bị đánh |
| Pháp Sư Năng Lượng | Trượng cầu năng lượng | Bão Cầu 360° | Giáp hồi nhanh gấp rưỡi |
| Thanh Xuân | Đường gai băng | Ngại Ngùng (băng + sét xóa quái thường) | Quái đóng băng nhận +20% sát thương |
| Minh Huy | Súng Trường Tập Bắn (tay run) | Hoảng Loạn Xả Đạn (40 viên tứ phía, 2.5s) | 15% né · lục hòm x2 · +1 hộp đạn/hòm |
| Thánh Kỵ Sĩ | Búa Thánh (choáng) | Khiên Thánh Quang (bất tử 3s, hồi máu) | Lên cấp hồi 1 Máu |
| Thợ Săn | Cung Săn (xuyên) | Mưa Tên | 12% chí mạng |
| Tử Linh Sư | Cầu linh hồn đuổi mục tiêu | Triệu Hồi Vong Linh | 15 quái gục hồi 1 Máu |
| Bóng Đêm | Phi Tiêu (nảy) | Ảnh Sát (dịch chuyển chém) | 18% chí mạng, lướt hồi nhanh |
| Diệu Phong | Tiểu Liên Tommy | Cuồng Nộ | Máu trâu (8), chạy chậm |
| Trung | Súng Trường M24 (chậm, cực chuẩn) | Cuồng Nộ | 15% chí mạng |
| Phương Duy | Vector Mini (cực nhanh) | Cuồng Nộ | 10% né, chạy nhanh |
| Đặng Quyết | Súng Trường G36C | Cuồng Nộ | Cân bằng |
| Tấn Đô | Desert Eagle (đạn nặng) | Cuồng Nộ | Giáp dày, 10% chí mạng |
| Vĩnh Thịnh | Tiểu Liên P90 | Cuồng Nộ | Ba lô trước ngực: 5% né |
| Nhu | Súng Tia Ray | Cuồng Nộ | 8% né, nhiều năng lượng |
| Lê Thịnh | Súng Trường SCAR | Cuồng Nộ | 10% chí mạng |
| Thiện Nhân | Colt M1911 (chuẩn) | Cuồng Nộ | Giáp dày, 6% né, 12% chí mạng |

## Điều khiển
| Phím | Tác dụng |
|---|---|
| WASD / mũi tên | Di chuyển (cả trong Sảnh chờ) |
| E | Sảnh: đổi nhân vật / dùng trạm · Trong trận: nhặt vũ khí, mua đồ, cầu phúc, lục hòm, giải cứu, bắn pháo sáng |
| Z X C V (hoặc 3 4 5 6) | Rút Quân: dùng đồ trong Túi Chiến Thuật |
| R | Nạp đạn (súng thật) |
| G | Ghép 2 vũ khí |
| Enter | Sảnh: Vào Trận Nhanh |
| Chuột trái | Tấn công (giữ để tích lực với cung / búa sấm / pháo) |
| Space / chuột phải | Kỹ năng nhân vật |
| Shift | Lướt nhanh |
| Q / lăn chuột / 1–2 | Đổi vũ khí |
| R | Đổi bộ thẻ nâng cấp (3 lần/trận) |
| P / Esc | Tạm dừng (xem thẻ đã chọn) · M: tắt tiếng · L: tắt/bật ánh sáng |

**Điện thoại:** xoay ngang · Sảnh chờ: chạm sàn để đi, chạm người / trạm để dùng · Trong trận: ngón trái kéo để chạy, ngón phải kéo để ngắm và bắn · nút tròn bên phải: Kỹ năng, Lướt, Đổi súng, E (nhặt), GHÉP.

## Chỉnh độ khó / cân bằng
- Số quái, rương, sự kiện, thời gian báo hiệu sinh quái: `SPAWN` · năng lượng: `ENERGY` · vàng: `GOLD` · luật đợt: `WAVE` · độ khó: `DIFFICULTY` · combo: `COMBO` · bùa: `BLESSINGS` — đầu file `game/main.js`.
- Chế độ Rút Quân: thời lượng, số đàn zombie, lịch Boss, pháo sáng, vùng độc → `EXTRACT` (`game/src/extraction.js`) · nhiệm vụ → `MISSION_TYPES` (`game/src/missions.js`) · đàn zombie → `HORDE` (`game/src/hordeAI.js`) · vật phẩm → `ITEM_DEFS` (`game/src/stash.js`) · máy bay / dù → `DROP` (`game/src/deploy.js`).
- Sảnh chờ (vị trí trạm, đồ đạc): `game/src/lobby.js` · giá nâng cấp / chế tạo bằng Ngọc: `UPGRADES`, `CRAFT_COST` trong `game/src/progress.js` · hàng của Thương Nhân / Tượng Thần: `game/src/shop.js` · độ hiếm: `game/src/rarity.js`.
- Tố chất Tinh Anh: `ELITE_AFFIXES` trong `game/src/enemies.js` · công thức ghép: `RECIPES` trong `game/src/weapons.js` · vật thể phá được: `ENV.props` trong `game/src/world.js`.
- Máu / tốc độ / chiêu của quái và Boss: `ENEMY_TYPES` trong `game/src/enemies.js`.
- Thẻ nâng cấp (giới hạn cấp, độ hiếm, % tăng): `PERKS`, `SPLIT_DMG`, lớp `Mods` trong `game/src/perks.js`.
- Vũ khí: `WEAPONS`, `WEAPON_LEVELS` trong `game/src/weapons.js` · nhân vật: `game/characters.js`.
- Bản đồ, bẫy, ánh sáng, thời tiết: `BIOMES`, `ENV` trong `game/src/world.js`.

## Hoạt ảnh, hiệu ứng & hiệu năng
- **Nhân vật có hoạt ảnh thật:** Đứng yên · Chạy (bước nhanh dần theo tốc độ, tung bụi chân) · Lướt/Kỹ năng — điều khiển bởi `AnimationController` theo deltaTime (`game/src/animation.js`). Tự lật trái/phải theo chuột.
- **Vũ khí gắn vào tay** theo từng frame, xoay 360° theo chuột, giật lùi khi bắn, vung theo cung khi chém (chỉnh trong `WEAPON_CFG`, `game/main.js`).
- **Hiệu ứng spritesheet:** các hiệu ứng pixelfx đã được "nướng" sẵn thành PNG trong `game/assets/images/fx/` và `game/assets/images/actors/`, phát theo từng frame bởi `EffectManager` (`game/src/effects.js`, tối đa `MAX_EFFECTS = 150`).
- **Ánh sáng & thời tiết:** `game/src/ambient.js` (lớp tối + vết sáng chia nấc kiểu pixel art, hạt môi trường).
- **Chống lag khi quái đông:** Object Pool cho đạn / quái / ngọc EXP / hiệu ứng, lưới không gian cho quái + lưới va chạm tĩnh cho tường, khoảng cách bình phương, tản đội hình mềm (`CROWD` trong `game/src/enemies.js`).
- **Bộ đếm FPS** ở góc trên phải. Phím **H** bật thông số debug, khi đó phím **J** thả thêm 50 quái. Thử tải: mở `/game/#stress-300`.
- **Tự chơi để kiểm tra:** `/game/#autoplay-<nhân vật>-<bản đồ>` (thêm `-god` bất tử, `-wave-5` bắt đầu từ đợt 5, `-diff-2` độ khó Ác Mộng).

### Thêm nhân vật từ spritesheet vẽ bằng AI (nền ô caro giả)
`python game/tools/prepare_spritesheet.py anh_goc.png game/assets/images/actors/ten.png 40 4 8 4 --shy=0:3` (cần Pillow) — tự xóa nền ô caro, tách từng frame, thu nhỏ về cao 40px, căn chân. Rồi thêm khối `spritesheet` cho nhân vật trong `characters.js` (xem Thanh Xuân làm mẫu).

### Dùng spritesheet của bạn
Mở **`game/fx-config.js`**, đổi `src` của hiệu ứng (hoặc nhân vật) sang ảnh của bạn rồi điền `cols`, `rows` (hoặc `frameW`, `frameH`), `fps`, `anchorX`, `anchorY`; lệch thì chỉnh `offsetX`, `offsetY`. Ảnh chia không đều sẽ có cảnh báo trong Console (F12).

### Xuất lại PNG từ pixelfx
Sau khi đổi tham số pixelfx trong `fx-config.js` (palette, fps, số biến thể...): chạy `node game/tools/bake-sprites.mjs` (cần Node.js 18+), hoặc chỉ vài mục: `node game/tools/bake-sprites.mjs meteor portal`. Thiếu file PNG nào thì game cũng tự nướng lại lúc tải (chậm hơn vài giây).

## Chạy trên máy
Bấm đúp `Chay_Game.bat` (cần Python): mở server **không cache** `serve.py` nên sửa code xong chỉ cần F5 là thấy bản mới. Hoặc mở bằng bất kỳ web server tĩnh nào rồi vào `/game/`.
- **Cập nhật xong mà game vẫn như cũ?** Trình duyệt đang dùng file cũ trong bộ nhớ đệm: bấm **Ctrl + F5** một lần. Mỗi lần sửa code / CSS, tăng `GAME_VERSION` ở đầu `game/index.html` (vd `5.1.2` → `5.1.3`) để mọi người chơi (kể cả trên GitHub Pages) tự tải bản mới. Thêm file `.js` mới thì thêm tên vào `CODE_FILES` cuối `game/index.html`.

## Cập nhật lên GitHub
- Sửa xong bấm đúp **`Day_Len_GitHub.bat`** → link chơi tự cập nhật sau ~1 phút.
- Hoặc để **`Tu_Dong_Cap_Nhat.bat`** chạy trong lúc sửa: cứ 30 giây có thay đổi là tự đẩy lên.

## Ghi công
Hiệu ứng pixel dùng thư viện [pixelfx](pixelfx-main/) (MIT License — xem `pixelfx-main/LICENSE` và `pixelfx-main/NOTICE.md`).
