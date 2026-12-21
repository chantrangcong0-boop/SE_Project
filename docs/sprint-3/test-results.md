# Kết quả kiểm thử Sprint 3 · A101

Ngày chạy 11/12/2026. Image local build từ mã ứng dụng Sprint 3 trên `c10524d`, nhánh kiểm thử ghép commit `fc9e899`. Dùng Windows, JDK 25, Node 24, Docker và MySQL 8.4.13 thử riêng. [Lượt kiểm gốc của Tiến Nam](../lich-su/sprint-3/tich-hop-a101-3.3.2.md) lưu lịch sử ngày 09/12.

| Phạm vi | Lệnh | Kết quả |
| --- | --- | --- |
| Backend/H2 | `.\mvnw.cmd -B verify` trong `backend/` | 93/93, gồm ca tiền null và phiên đã thu hồi. |
| Frontend | `npm test`, `npm run lint -- --deny-warnings`, `npm run build` trong `frontend/` | 73/73, lint và build API đạt. |
| TC-S3-01–07, 09–11 | `bash scripts/smoke-image.sh ancu:s3-closeout payments-flow` | Đạt. 300.000 → còn 190.000 → từ chối 200.000 → thu nốt 190.000. Hai biên nhận. 401/403/400/404/409 đúng hợp đồng. Dữ liệu giữ nguyên sau lỗi. |
| TC-S3-08 | `bash scripts/smoke-image.sh ancu:s3-closeout payments-race` | Đạt trên MySQL. Hai phiên gửi 300.000 với hai mã khác nhau. Một 201, một 409, số đã thu 300.000 và còn nợ 190.000. |
| Giao diện | `bash scripts/smoke-image.sh ancu:s3-closeout payments-browser` | Đạt trên Edge Chromium. Kế toán ghi hai lần; UI chặn tiền vượt nợ; BQL xem được hai biên nhận và không có nút ghi. Bộ chạy tạo ảnh theo từng bước. |

Các lệnh ghi thu chỉ chạy trên DB dùng một lần. Với URL dành cho người chấm, kết quả kiểm độc lập tại lượt này giới hạn ở trang HTTPS và phản hồi API của phiên khách. Xem [biên bản bàn giao](handover.md).

<a id="ht308-results"></a>
## Lượt kiểm 12/12/2026 · 3.3.2 và HT3.08

Bản ghép local từ `d3b65c6` và thay đổi HT3.08, Windows, Java 25.0.5, Node 26.13.1, MySQL 8.4.13 và Chrome Chromium. MySQL chỉ lắng nghe ở loopback, mỗi kịch bản có dữ liệu giả riêng. Trình duyệt dùng frontend build ở chế độ API cùng origin với Spring Boot.

| Thư mục | Lệnh và phạm vi | Kết quả |
| --- | --- | --- |
| `frontend/` | `npm.cmd test`, `npm.cmd run lint -- --deny-warnings`, `npm.cmd run build` với `VITE_APARTMENT_DATA_SOURCE=api` | PASS · 78 test, lint và build. |
| `backend/` | `.\mvnw.cmd -B -o "-Dmaven.repo.local=$cache" "-Dproject.build.directory=$buildDir" "-DargLine=-javaagent:$agent" verify`. Cache Maven có sẵn được sao sang thư mục ghi được, Mockito dùng Java agent vì attach bị giới hạn. | PASS · 99 test MockMvc/H2. Báo cáo/CSV đi qua cấu hình bảo mật thực của ứng dụng trong MockMvc. |
| Gốc repo | `python -B tests/api/sprint3_payments.py flow` | PASS · gốc 490.000 đ, thu 300.000 còn 190.000, 200.000 bị từ chối, thu 190.000 còn 0. Lặp nhận 409, hai biên nhận khớp MySQL. |
| Gốc repo | `python -B tests/api/sprint3_payments.py race` | PASS · một 201 và một 409 khi gửi đồng thời, chỉ một lần thu 300.000 đ. Hủy đồng thời phục hồi số dư đúng một lần. |
| Gốc repo | `node tests/api/sprint3-issued-browser.mjs` với `ANCU_SPRINT3_UI_FLOW=1` | PASS · Kế toán chọn Tiền mặt/Chuyển khoản, xem hai biên nhận giữ số dư tại lần thu. BQL xem lịch sử, không có nút ghi thu. |
| Gốc repo | `node tests/api/sprint3-report-browser.mjs` | PASS · báo cáo, lọc, tải CSV và công nợ qua kỳ trên API/MySQL và trình duyệt. Xem chi tiết bên dưới. |

<a id="ht308-report"></a>
### Báo cáo và công nợ

| Ca | Actual |
| --- | --- |
| TC-S3-20 | PASS API/MySQL/Chrome · tháng 10 có ba dòng, mỗi trạng thái một khoản. Tổng phải thu 1.047.500 đ, đã thu 420.000 đ, còn nợ 627.500 đ. Lần thu 300.000 đ đã hủy không được cộng. BQL và Kế toán đều mở được báo cáo. |
| TC-S3-21 | PASS API/MySQL/Chrome · ba bộ lọc gửi cùng request, A101 còn một dòng với 490.000 / 300.000 / 190.000 đ. Mã căn không khớp cho danh sách rỗng và tổng 0. |
| TC-S3-22 | PASS tải tệp trên Chrome và đối chiếu byte · đúng tên, UTF-8 BOM, 7 cột tiếng Việt, một dòng khớp các tổng trên màn hình. Kết quả lọc rỗng chỉ có tiêu đề, API khách trả 401. Excel desktop NOT VERIFIED vì Windows từ chối mở phiên Excel qua COM. |
| TC-S3-23 | PASS API/MySQL/Chrome · ba khoản của A101 ở tháng 10 và 11, tổng 1.100.000 / 910.000 / 190.000 đ. API chỉ trả A101. UI đã kiểm ở 390 px, giao diện tối. |
| TC-S3-24 | PASS API/MySQL/Chrome · B201 chưa phát hành có tổng 0 và thông báo rỗng, căn không tồn tại trả 404. |

<a id="ht308-other"></a>
### Các ca phụ thuộc đầu việc khác

| Ca | Actual và phần còn chờ |
| --- | --- |
| 12 | Form gửi phương thức và API từ chối giá trị sai hoặc thiếu, đã kiểm. Phương thức trên lịch sử và biên nhận chờ HT3.07. |
| 13–14 | MockMvc xác nhận lịch sử và biên nhận giữ bản ghi đã hủy với metadata, hủy/ghi lại điều chỉnh đúng số dư. MySQL xác nhận số dư khi hủy và thu lại, kể cả hủy đồng thời. Nhãn hủy và luồng hủy trên UI chờ HT3.07. |
| 15–16 | PASS MockMvc/H2 · 409 khi hủy lại, 400 lý do trống, 404 ID thiếu, 401/403 đúng quyền, dữ liệu giữ nguyên sau yêu cầu lỗi. Ca đối chiếu nút hủy của hai vai trò chờ HT3.07. |
| 17–19 | PASS API/H2 cho đóng kỳ, siết sửa phạm vi/phát hành, thu trên kỳ đã đóng và phân quyền. Tiêu chí thao tác đóng kỳ bằng giao diện chờ HT3.07. |
| 25–27 | PASS trên CI `main` tại `29df9fd` ngày 14/12/2026 ([run 49246499697](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/49246499697)). `ResidentApiTest` (MockMvc/H2) kiểm thêm, sửa, gán chủ hộ, 409 khi trùng chủ hộ, chuyển đi giữ lịch sử, 400 tên rỗng, 403 Kế toán, 401 chưa đăng nhập. Lượt `residents-browser` trên MySQL 8.4 và Chromium in `PASS AC-S3-09.1`, `09.2`, `09.3` và lưu 4 ảnh ở artifact `ht305-residents`. |
| 28–30 | PASS API trên CI `main` tại `29df9fd` ([run 49246499697](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/49246499697)): `UserAdminApiTest` kiểm tạo tài khoản không lộ mật khẩu, 409 khi trùng tên, khóa thu hồi mọi phiên, đặt lại mật khẩu, 409 khi tự khóa; `PermissionMatrixTest` kiểm 403 với Kế toán. Phần giao diện có 10 ca Chromium đạt trên MySQL thật ở [biên bản HT3.06](../lich-su/sprint-3/quan-ly-tai-khoan-ht3-06.md) ngày 12/12, chạy trên nhánh trước khi merge. |
| 31 | PASS H2 cho phép làm tròn A102 thành 437.563 đ khi xem trước và phát hành. Bộ test snapshot hiện có kiểm tra giữ số tiền khi đổi giá. Ví dụ A101 490.000 đ được kiểm bằng fixture riêng ở luồng 3.3.2. |

### Ghi chú rà 3.3.3–3.3.4

[Sprint Review](sprint-review.md) còn ghi đang chờ tài khoản cho URL công khai. [Biên bản bàn giao](handover.md#kiểm-có-đăng-nhập) đã bổ sung kiểm hai vai trò trên bản demo được ghi là `7a6183c` ngày 11/12. Đó là minh chứng của bản demo cũ. Lượt HT3.08 xác minh bản ghép local, chưa kiểm lại đăng nhập độc lập trên URL công khai và chưa có CI cho diff HT3.08. Hiển dùng kết quả local này khi rà bản nộp.

### Kiểm lại xuất CSV ngày 13/12/2026

Bản thử từ `5e2347e` với thay đổi kiểm phiên bản CSV. Nếu phiên khác ghi thu sau khi báo cáo đã hiển thị, API xuất trả `409 REPORT_CHANGED` và giao diện yêu cầu tải lại. Sau khi tải lại, Chrome hiển thị số dư mới. Ca này chạy trên MySQL 8.4.13 thử riêng.

| Phạm vi | Kết quả |
| --- | --- |
| Backend · `.\mvnw.cmd -B -o "-Dmaven.repo.local=$cache" "-DargLine=-javaagent:$agent" verify` tại `backend/` | PASS · 100 test MockMvc/H2. Ca hồi quy xác nhận CSV khớp phiên bản được tải, API trả 409 và không phát tệp sau khi có lần thu khác. |
| Frontend · `npm.cmd test`, `npm.cmd run lint -- --deny-warnings`, `npm.cmd run build` ở chế độ API tại `frontend/` | PASS · 78 test, lint và build. |
| `node tests/api/sprint3-report-browser.mjs` tại gốc repo | PASS · TC-S3-20–24, cả ca xuất CSV hợp lệ và ca dữ liệu thay đổi trước khi xuất. Excel desktop và bản ghép với `main` hiện tại còn chờ kiểm. |


### Kiểm lại sau khi ghép `main` ngày 13/12/2026

Bản HT3.08 được ghép với `main` tại `bdde235` (đã có HT3.07). Chạy trên Windows với Java 25, Node và MySQL 8.4.13. Mỗi kịch bản dùng một MySQL riêng trên loopback, dữ liệu mới và frontend build ở chế độ API.

| Lệnh | Kết quả |
| --- | --- |
| `npm.cmd test`, `npm.cmd run lint -- --deny-warnings`, `npm.cmd run build` với `VITE_APARTMENT_DATA_SOURCE=api` | PASS. 96 test, lint và build. |
| `.\mvnw.cmd -B -o "-Dmaven.repo.local=$cache" "-DargLine=-javaagent:$agent" verify` trong `backend/` | PASS. 244 test, gồm kiểm quyền trên MockMvc/H2. |
| `python -B tests/api/sprint3_payments.py flow` và `race` | PASS. A101 từ 490.000 còn 190.000 rồi 0 đ, hai biên nhận. Thu vượt và gửi lặp giữ nguyên dữ liệu. Ghi đồng thời trả một 201 và một 409. Ca đóng kỳ, hủy và thu lại cũng đạt. |
| `node tests/api/sprint3-issued-browser.mjs` với `ANCU_SPRINT3_UI_FLOW=1` | PASS. Kế toán ghi hai lần và xem biên nhận. UI chặn thu vượt, BQL chỉ đọc luồng ghi thu. |
| `node tests/api/sprint3-report-browser.mjs` | PASS. TC-S3-20–24 đi qua API, MySQL và Chrome. Hai vai trò thấy Báo cáo kỳ thu, chỉ BQL thấy Tài khoản. Tệp CSV tải xuống khớp byte dự kiến, có BOM và 7 cột. Báo cáo cũ bị chặn xuất khi một phiên khác ghi thu. |

Mở tệp bằng Excel desktop vẫn chờ xác minh. Luồng A101 trên bản ghép local dùng làm căn cứ rà kịch bản 3.3.4. Kịch bản demo cũ cần bổ sung thao tác chọn phương thức thu ở bước 2 và 4. SHA và đăng nhập trên URL demo của bản bàn giao cuối cần được đối chiếu khi Hiển chốt bản 3.3.3.
