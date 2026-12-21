# Bản tích hợp Sprint 2

## Dựng bản demo

1. Dùng MySQL 8.0.16+, JDK 25 và Node.js theo [README](../../README.md). Bản demo Windows dùng DB riêng `an_cu_local_demo` do `scripts/start-local.ps1` tạo. Script áp dụng schema 01 và migration 05, 07, 08, nạp seed 02 và 06 khi chưa có dữ liệu, rồi tạo hai tài khoản từ mật khẩu người chạy cung cấp.
2. Tài khoản ứng dụng cần `SELECT` trên DB đã chọn. Bổ sung quyền theo bảng bên dưới. Tài khoản quản trị schema dùng riêng. Không đưa mật khẩu DB vào mã nguồn hoặc minh chứng.
3. Từ `backend`, chạy `mvnw.cmd -B verify`, đặt `DB_URL`, `DB_USER`, `DB_PASSWORD`, rồi chạy `java -jar target/backend-0.0.1-SNAPSHOT.jar`. Vite chuyển tiếp `/api` tới backend cổng 8080.
4. Từ `frontend`, chạy `npm ci`, đặt `$env:VITE_APARTMENT_DATA_SOURCE = 'api'`, chạy `npm run dev`, rồi mở `http://localhost:5173`. Đăng nhập bằng hai tài khoản tổng hợp do runner tạo. [Cách tạo môi trường và tài khoản](../van-hanh/chay-local.md#dựng-mysql-thủ-công)

| Bảng | Quyền ghi của tài khoản DB ứng dụng |
| --- | --- |
| `apartments` | `INSERT, UPDATE, DELETE` nếu dùng màn căn hộ Sprint 1 |
| `fee_types`, `fee_rates` | `INSERT, UPDATE` |
| `billing_periods` | `INSERT, UPDATE`. `UPDATE` cho phép khóa hàng khi sửa phạm vi hoặc phát hành. |
| `billing_period_fees` | `INSERT, UPDATE, DELETE`. `UPDATE` cho phép khóa hàng khi phát hành. |
| `billing_targets` | `INSERT, DELETE` |
| `utility_readings` (từ migration 12, HT3.12) | `INSERT, UPDATE, DELETE`. Khi sửa phạm vi kỳ thu, ứng dụng xóa chỉ số trước khi thay danh sách căn hộ rồi khôi phục chỉ số của các căn vẫn thuộc phạm vi tính phí. |
| `receivables` | `INSERT` |
| `receivable_payments` (sau migration 08) | `INSERT`. [Quyền và thiết kế dữ liệu Sprint 3](../sprint-3/data-design.md) |

`start-local.ps1` tự áp dụng các quyền trên cho tài khoản ứng dụng của DB demo. Quản trị viên áp dụng migration 07 một lần trên DB chưa có migration này và áp dụng 08 sau khi đã có 05 và 07.

## Đường tích hợp và nghiệm thu

| Giao diện | Ranh giới API → DB | Kiểm thử |
| --- | --- | --- |
| Danh mục phí, đơn giá | REST cấu hình → `fee_types`, `fee_rates`. Dùng tên trường, mã lỗi và quyền ở [contract](receivables-api.md#api-cấu-hình). | [TC-S2-11/12](#kết-quả) · [Ảnh cấu hình](../lich-su/evidence/sprint2-config.png) |
| Kỳ thu và phạm vi | REST kỳ → `billing_periods`, `billing_period_fees`, `billing_targets`. BQL có thể tạo và sửa phạm vi của kỳ mở trước lần phát hành đầu tiên. | [TC-S2-13](#kết-quả) |
| Tính và xác nhận | API preview → công thức và giá có hiệu lực. Khi xác nhận, gửi đúng kỳ/phí và mã đối chiếu bản tính, rồi ghi cả đợt trong một giao dịch. | [TC-S2-15/16](#kết-quả) · [Ảnh xem trước](../lich-su/evidence/sprint2-preview.png) |
| Tra cứu hai kỳ, tổng và chi tiết | REST khoản phải thu → snapshot diện tích, giá, số tiền, trạng thái. Tổng trên toàn bộ bản ghi của kỳ đang xem. | [TC-S2-16](#kết-quả) · [Ảnh A101 sau phát hành](../lich-su/evidence/sprint2-issued.png) |
| Lỗi tải, tải lại và phát hành lặp | UI tải lại cùng kỳ khi gặp 409 hoặc người dùng bấm thử lại sau lỗi kết nối. API và DB giữ bản ghi gốc. | [TC-S2-17](#kết-quả) · [Ảnh trùng phát hành](../lich-su/evidence/sprint2-duplicate.png) |

Không có mock trên luồng chính. Ca TC-S2-17 chủ động ngắt một request trên trình duyệt để kiểm thông báo và nút thử lại; request kế tiếp đến API thật.

### Tái chạy

- Dùng `bash scripts/smoke-image.sh ancu:ci browser` để mỗi lần chạy có MySQL riêng và tự dọn sau test. Bộ trình duyệt tạo phí `S2-UI`, kỳ 2027-01 và phát hành khoản mẫu.
- Cài Playwright cho bài kiểm thử độc lập. Chạy `npm install --prefix backend/target/sprint2-browser --no-save --no-package-lock playwright@1.65.1`, rồi `node backend/target/sprint2-browser/node_modules/playwright/cli.js install chromium`. Đặt `PLAYWRIGHT_MODULE` thành đường dẫn tuyệt đối đến `backend/target/sprint2-browser/node_modules/playwright`. Dùng `CHROMIUM_EXECUTABLE` nếu đã có Chromium cục bộ.
- Runner tự đặt mật khẩu ngẫu nhiên và URL loopback. Có thể đặt `ANCU_SPRINT2_EVIDENCE` nếu muốn lưu ảnh. [Mã bài kiểm thử](../../tests/api/sprint2-browser.mjs)

## Kết quả

Chạy ngày 30/11/2026 trên Chromium, Spring Boot 4.0.9 và MySQL 8.4. Backend **83/83**, frontend **38/38**, build và lint thành công. Bài kiểm thử trình duyệt dùng hai phiên đăng nhập riêng và API thật. Smoke test HTTP trên MySQL demo xác nhận hai request đồng thời nhận 201/409, gọi lặp nhận 409 và giữ các dòng đã phát hành. [Smoke test HTTP](../../tests/api/test_sprint2.py)

| TC | Mong đợi | Kết quả |
| --- | --- | --- |
| TC-S2-11 | Lưu phí, sửa tên, đọc lại đúng tên, mã, cách tính. | Pass. Mã được chuẩn hóa; trùng mã và thay cách tính khi đã có giá bị từ chối. |
| TC-S2-12 | Lưu/sửa đơn giá, nhận lỗi ở trường hiệu lực khi chồng lấn và giữ snapshot của khoản đã phát hành. | Pass. Giá mẫu 125.000 → 126.000 đ/căn. Giá chồng lấn hiện lỗi cạnh ngày bắt đầu. |
| TC-S2-13 | Tạo/xem kỳ với đúng ngày, phí và căn; dữ liệu sai không lưu một phần. | Pass. 2027-01 lưu `S2-UI` cho A101. API kiểm ngày sai, mã căn sai hoặc trùng và tháng trùng. |
| TC-S2-14 | Kế toán xem, yêu cầu ghi bị từ chối và các nút ghi vắng trên UI. | Pass. Sáu request ghi trả 403, gồm sửa phạm vi kỳ. Cấu hình trước/sau trùng nhau. |
| TC-S2-15 | Bản tính cũ bị chặn khi giá đổi trước xác nhận; tính lại mới ghi được. | Pass. BQL xem 126.000, giá đổi thành 127.000, lần xác nhận đầu trả 409 và kỳ còn rỗng. Xem trước lại và phát hành thành công 127.000 đ. |
| TC-S2-16 | Chọn kỳ/phí → xem trước → xác nhận → đọc lại đúng dữ liệu. Gọi lặp giữ dữ liệu gốc. | Pass. 2026-10 gồm A101 490.000 và A102 437.500, tổng 927.500 đ. Kỳ 2026-11 ban đầu rỗng, sau phát hành có đúng một A101. Phiên thứ hai cùng kỳ/phí nhận 409 và UI tải lại đúng kỳ. |
| TC-S2-17 | Gặp lỗi tải thì báo rõ, thử lại được và UI không tràn ngang trên màn nhỏ. Luồng căn hộ Sprint 1 vẫn vào được. | Pass. Giao diện thử lại thành công, kiểm viewport 390 px và đọc lại A101. |

Đối chiếu MySQL sau bài kiểm thử:

| Kỳ | Phí | Căn hộ | Diện tích | Đơn giá | Phải thu | Trạng thái | Vai trò phát hành |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-10 | DEMO-AREA | A101 | 70,00 | 7.000 | 490.000 | UNPAID | ACCOUNTANT |
| 2026-10 | DEMO-AREA | A102 | 62,50 | 7.000 | 437.500 | UNPAID | ACCOUNTANT |
| 2026-11 | DEMO-AREA | A101 | 70,00 | 7.000 | 490.000 | UNPAID | ACCOUNTANT |
| 2027-01 | S2-UI | A101 | — | 127.000 | 127.000 | UNPAID | BQL |

Cơ sở dữ liệu từ chối mục tiêu với mã căn không tồn tại (1452) và khoản trùng khóa (1062). Sau hai thử nghiệm lỗi, kỳ 2026-10 vẫn có đúng hai khoản diện tích. Ba căn mẫu Sprint 1 giữ nguyên mã và diện tích.

## Lỗi đã sửa và câu hỏi còn mở

| Vấn đề | Tái hiện và bản sửa | Kiểm lại |
| --- | --- | --- |
| Giá đổi giữa xem trước và xác nhận | Mở bản tính, sửa giá từ một request BQL khác rồi xác nhận. UI mới gửi mã đối chiếu cùng yêu cầu; API chặn bản tính đã đổi. | TC-S2-15, kỳ rỗng cho đến khi xác nhận bản tính mới. |
| Dữ liệu hai kỳ và phát hành lặp | Đổi kỳ hoặc phát hành từ hai phiên đã mở bản tính. UI hủy tải của kỳ cũ khi chuyển màn, bắt 409 và tải lại kỳ đang chọn. | TC-S2-16/17; hai kỳ tách biệt, request lỗi có thể thử lại. |
| Khách HTTP kiểm thử dùng đường dẫn chưa có origin | Sau khi tạo kỳ, truy vấn trực tiếp với khách Playwright chưa có base URL. Bài kiểm thử dùng cùng origin với Vite. | Chạy lại đủ ca trên DB demo đã đặt lại. |
| Chốt quyền và chính sách dữ liệu | Quyền trên dữ liệu thật, cách làm tròn và phạm vi áp dụng còn chờ Huy, Dương và Hiển. | Bản demo đã kiểm quyền ghi và sửa phạm vi của BQL, quyền đọc và phát hành của hai vai trò. Các quyết định chính thức ghi trong [Question Log](question-log.md). |

[Kịch bản Sprint Review](demo-script.md) · [Biên bản và backlog đề xuất](sprint-review.md)
