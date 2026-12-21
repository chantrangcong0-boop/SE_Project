# Kịch bản Sprint Review 2

**Mục 2.9.2 · Thời lượng 6 phút.** Người demo thao tác lần lượt với tài khoản Ban quản lý (BQL) và Kế toán. Tiến Nam chuẩn bị bản chạy và ảnh dự phòng. Tạ Đức Hiển chọn người trình bày khi duyệt nội dung.

## Chuẩn bị

1. Dựng bản API với MySQL demo theo [hướng dẫn tích hợp](integration.md#dựng-bản-demo). Tạo hai tài khoản mẫu bằng mật khẩu do người chạy đặt.
2. Trên dữ liệu mới, dùng kỳ `2026-10`, phí `DEMO-AREA`, đơn giá 7.000 đ/m² và hai căn A101 (70 m²), A102 (62,50 m²). Dành kỳ `2026-11` để kiểm tra danh sách rỗng.
3. Mở hai cửa sổ riêng. Đăng nhập BQL ở cửa sổ thứ nhất và Kế toán ở cửa sổ thứ hai. Sau khi tải lại trang, đăng nhập lại để lấy phiên mới.

## Lời dẫn và thao tác

| Thời gian | Người thao tác | Thao tác và lời dẫn | Kết quả phải thấy |
| --- | --- | --- | --- |
| 0:00–0:50 | BQL | Mở **Danh mục phí**, xem đơn giá `DEMO-AREA`. Mở **Kỳ thu** và chỉ vào phạm vi tháng 10. “Ban quản lý cấu hình giá và danh sách căn áp dụng theo kỳ.” | Giá 7.000 đ/m². Kỳ 2026-10 có A101 và A102 cho phí diện tích. BQL thấy nút ghi cấu hình. |
| 0:50–1:30 | Kế toán | Mở danh mục và kỳ thu. “Tài khoản Kế toán đọc được cấu hình để đối chiếu trước khi phát hành.” | Có danh mục và kỳ, quyền ghi cấu hình bị từ chối. [Bảng quyền và kết quả](test-results.md#kiểm-tra-theo-vai-trò) |
| 1:30–2:40 | Cả hai | Ở mỗi cửa sổ, mở **Khoản phải thu**, chọn **2026-10** và **DEMO-AREA**, bấm **Xem trước**. “Hệ thống lấy giá hiệu lực theo ngày thực hiện tại Việt Nam. Đây là bước đối chiếu trước khi ghi.” | A101 = 70 × 7.000 = **490.000 đ**, A102 = **437.500 đ**, tổng **927.500 đ**. Màn hình hiện ngày áp giá và kỳ chưa có khoản đã phát hành. |
| 2:40–3:40 | Kế toán | Bấm **Phát hành khoản phải thu**, kiểm kỳ, phí, ngày áp giá và tổng trong hộp xác nhận, rồi xác nhận. “Hệ thống lưu toàn bộ các khoản của lần phát hành.” | Hai khoản được ghi. A101 có trạng thái **Chưa thanh toán**. Mở **Chi tiết A101** để xem giá 7.000 đ/m², diện tích 70 m² và thông tin người phát hành. |
| 3:40–4:40 | BQL | Ở cửa sổ vẫn còn bản xem trước, xác nhận phát hành cùng kỳ và phí. “Khi hai người thao tác trên cùng kỳ và phí, hệ thống giữ đợt đã phát hành.” | Phiên BQL nhận thông báo đã phát hành. Sau khi tải lại vẫn có 2 khoản, tổng **927.500 đ**. [Ca trùng và đồng thời](test-results.md#tc-s2-05) |
| 4:40–5:30 | Kế toán | Chuyển sang **2026-11**. “Mỗi kỳ có danh sách riêng, nên số tiền tháng trước không xuất hiện ở kỳ này.” | Hiện **Kỳ này chưa có khoản phải thu.** Có thể quay lại tháng 10 để kiểm hai khoản ban đầu. |
| 5:30–6:00 | Người trình bày | “Bản demo hoàn tất từ cấu hình đến phát hành và tra cứu. Các quyết định áp dụng dữ liệu thật được theo dõi trong Question Log.” | Mở [biên bản và backlog đề xuất](sprint-review.md), sau đó mở [các câu hỏi chờ quyết định](question-log.md). |

## Chạy lại và minh chứng dự phòng

- Nếu đã dùng kỳ mẫu, BQL tạo một tháng khác còn trống, chọn `DEMO-AREA` và đúng A101, A102 để diễn tập lại. Chọn thêm một kỳ chưa phát hành để trình bày danh sách rỗng.
- Bộ kiểm thử Chromium tự dựng MySQL mới và tạo ảnh cho các bước chính. Chạy `bash scripts/smoke-image.sh ancu:ci browser` sau khi [build và cài Chromium](integration.md#tái-chạy). Có thể lấy ảnh từ artifact `sprint-2-demo` trên [GitHub Actions](https://github.com/chantrangcong0-boop/SE_Project/actions/workflows/ci-cd.yml).
- Ảnh chụp sẵn trong repo gồm [cấu hình](../lich-su/evidence/sprint2-config.png), [bản tính trước](../lich-su/evidence/sprint2-preview.png), [A101 đã phát hành](../lich-su/evidence/sprint2-issued.png) và [phản hồi khi phát hành lặp](../lich-su/evidence/sprint2-duplicate.png).
