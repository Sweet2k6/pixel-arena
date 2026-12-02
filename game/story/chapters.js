// =====================================================================================
//  DANH SÁCH CHƯƠNG — "Sĩ Số 33"
//  Mỗi chương là 1 file story/chuongX.js; `next` của chương này trỏ sang chương sau.
//  Thêm chương mới: tạo file, import vào đây, thêm vào CHAPTERS và thêm tên file vào CODE_FILES trong index.html.
// =====================================================================================
import chuong1 from "./chuong1.js";
import chuong2 from "./chuong2.js";
import chuong3 from "./chuong3.js";
import chuong4 from "./chuong4.js";
import chuong5 from "./chuong5.js";
import chuong6 from "./chuong6.js";
import chuong7 from "./chuong7.js";
import chuong7b from "./chuong7b.js";   // Chương 8 — Kho Quân Khí (chèn thêm; id "ch7b")
import chuong8 from "./chuong8.js";     // Chương 9 — Bình Minh (id vẫn là "ch8" để giữ bản lưu cũ)

export const CHAPTERS = [chuong1, chuong2, chuong3, chuong4, chuong5, chuong6, chuong7, chuong7b, chuong8];

/**
 * 9.0 — "TRƯỚC ĐÓ...": tóm tắt chuyện đã qua, hiện trước khi vào mỗi chương (và cất vào túi đồ: "Chuyện đến giờ").
 * Viết ngắn, chỉ nhắc những gì người chơi đã thấy. {ten} {ong} dùng được như trong lời thoại.
 */
export const RECAPS = {
  ch2: "Bạn tỉnh dậy trong nhà kho tầng 2, đầu quấn băng, không nhớ gì sau giờ giải lao.\nTin nhắn của Minh Huy dẫn bạn xuống **thư viện tầng 1**, nơi những người còn lại đang trốn.\n\nỞ đó, Minh Huy bắt đầu kể lại chuyện đã xảy ra tối nay, từ tiết học cuối...",
  ch3: "Minh Huy kể: giờ giải lao vẫn bình thường. Đến **21:15**, sinh viên ký túc xá lao vào lớp cắn thầy Tuấn.\nGiữa hỗn loạn, có ai đó bịt mắt và đánh ngất bạn từ phía sau.\n\nBây giờ là 00:30. Trong thư viện, mọi người đang điểm danh lại sĩ số.",
  ch4: "**Tên bạn không có trong danh sách lớp.** Loa trường vang lên, gọi đúng tên bạn.\nPhòng của Ngân trống trơn, chỉ còn chiếc bộ đàm rè rè.\nThầy Tuấn — giờ không còn là người — bắt đầu đuổi theo bạn qua từng phòng.",
  ch5: "Trên phòng máy tầng 3, bộ đàm của \"đội cứu hộ\" hứa sẽ có **5 suất trực thăng**.\nQuyết đã xem camera và đang giấu điều gì đó.\nĐêm biểu quyết đầu tiên kết thúc: Tuấn Anh bị cắn.",
  ch6: "Ở cổng trường, hai nhóm tranh nhau chiếc xe van. Vĩnh Thịnh lộ vết cắn.\nTrường Giang lái xe bán tải bỏ trốn — cổng mở ra, và **Đội Áo Trắng nổ súng**.\nKhông có cứu hộ nào cả. Những người còn sống chạy về thư viện.",
  ch7: "Đêm ở thư viện: Nhu thú nhận, Quyết nói ra cái tên trên camera.\n03:20 — cửa sau mở ra, Đội Áo Trắng thả cả bầy zombie vào. Nước uống đã bị bỏ thuốc ngủ.\nPhòng tuyến vỡ. Phong ngã xuống khi che cho Xuân. Bạn gục đi...",
  ch7b: "Bạn tỉnh dậy dưới **tầng hầm B3**, trong phòng thí nghiệm của Viện Bạch Lộ.\nNgân là người của Viện. Thiện Nhân là \"Người Gác Sổ\". Hồ sơ nhắc tới Mẫu 34, Sương và Tuyết.\nLối ra duy nhất là bãi xe ngầm — đầy zombie. Súng lục không đủ.",
  ch8: "Ở kho quân khí B2, nhóm lấy được súng của trung đội lính canh.\nGần 5 giờ sáng. Lúc **6 giờ**, Viện sẽ thiêu hủy cả ngôi trường.\nCòn một tiếng để ra khỏi đây.",
};
