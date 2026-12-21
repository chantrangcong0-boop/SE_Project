# Kiểm thử · An Cư 2.0

Số liệu lấy từ [lượt CI trên `b7e809b`](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/50743307261), nhánh `release/v2.0`, ngày 21/12/2026. Kết quả của các mốc cũ nằm trong hồ sơ từng sprint.

## Kết quả

| Lớp | Công cụ | Kết quả |
| --- | --- | --- |
| Backend | JUnit, MockMvc, H2 chế độ MySQL | 348/348 đạt |
| Frontend | `node --test` | 167/167 đạt |
| Lint | Oxlint, coi cảnh báo là lỗi | Đạt |
| API trên MySQL 8.4 thật | Python gọi HTTP vào image Docker | Đạt |
| Trình duyệt trên MySQL 8.4 thật | Playwright, Chromium | Đạt ba kịch bản: phát hành khoản, ghi thu, cư dân |
| Thư viện frontend | `npm ci` | 0 cảnh báo lỗ hổng |

156 trong 348 test backend là ma trận quyền: gọi từng API bằng khách, BQL và Kế toán. Không nên đọc 348 là 348 tình huống nghiệp vụ khác nhau.

## Backend kiểm những gì

| Lớp test | Số ca | Nội dung |
| --- | ---: | --- |
| `PermissionMatrixTest` | 156 | Quyền theo vai trò của các API |
| `AuthFlowTest` | 50 | Đăng nhập, phiên, đăng xuất, dữ liệu vào sai |
| `UserAdminApiTest` | 26 | Tạo, khóa, đặt lại mật khẩu, giữ BQL cuối cùng |
| `ResidentApiTest` | 20 | Cư dân, chủ hộ, chuyển đi, CCCD |
| `ReceivableApiTest` | 20 | Xem trước, phát hành, chống trùng |
| `ResidentRecordsApiTest` | 13 | Tạm trú, tạm vắng, lịch sử biến động |
| `ApartmentApiTest` | 11 | Căn hộ và kiểm phiên bản |
| `BlueMoonBillingApiTest` | 8 | Phí theo chỉ số, phí xe, quỹ đóng góp |
| `PaymentReadApiTest` | 8 | Công nợ, lịch sử, biên nhận, báo cáo |
| `VehicleAndPasswordApiTest` | 8 | Phương tiện, đổi mật khẩu |
| `TokenStoreTest` | 8 | Hết hạn, thu hồi, giới hạn số phiên |
| `PaymentWriteApiTest` | 6 | Ghi thu, thu vượt, gửi lặp, hủy |
| `FeeCalculationTest` | 6 | Công thức và làm tròn |
| `StatisticsApiTest` | 5 | Số liệu thống kê |
| `ApartmentDeleteLinksApiTest`, `LoginAttemptLimiterTest`, `BackendApplicationTests` | 3 | Xóa căn còn liên kết, giới hạn đăng nhập, khởi động ứng dụng |

Frontend có 27 file test, nằm cạnh file được kiểm. Chúng kiểm logic và HTTP giả lập, không dựng giao diện. Phần giao diện do Playwright kiểm.

## CI chạy thêm trên MySQL thật

| Bộ | Kiểm tra |
| --- | --- |
| `api` | [test_sprint1.py](../../tests/api/test_sprint1.py) và [test_sprint2.py](../../tests/api/test_sprint2.py) |
| `browser` | [sprint2-browser.mjs](../../tests/api/sprint2-browser.mjs): cấu hình phí, kỳ thu, phát hành |
| `payments-flow` | [sprint3_payments.py](../../tests/api/sprint3_payments.py): thu từng phần căn A101 đến hết nợ |
| `payments-race` | Cùng file: hai phiên ghi thu đồng thời, chỉ một phiên thành công |
| `payments-browser` | [sprint3-issued-browser.mjs](../../tests/api/sprint3-issued-browser.mjs): ghi thu và xem biên nhận trên giao diện |
| `residents-browser` | [ht305-residents-browser.mjs](../../tests/api/ht305-residents-browser.mjs): quản lý cư dân |

Mỗi bộ dựng MySQL riêng rồi xóa sau khi chạy. [Cách chạy lại](../van-hanh/ci-cd.md#chạy-lại-trên-máy-có-docker)

## Chưa được CI kiểm

- **Kịch bản trình duyệt chạy tay:** các file `.mjs` còn lại trong [tests/api](../../tests/api), gồm báo cáo, đổi mật khẩu, quỹ đóng góp và các ca sửa lỗi của bản 2.0.
- **Kiểm migration và seed:** hai bộ `payments-db`, `ht3-db` và [verify-ht3-resident-seeds.sh](../../tests/db/verify-ht3-resident-seeds.sh).
- **Nghiệm thu tay:** cột kết quả trên trình duyệt của [18 ca phần mở rộng](../sprint-3/bluemoon-test-cases.md) còn trống.
- **Hiệu năng và tải:** chưa đo.

Tỷ lệ phủ dòng code chưa được đo, nên tài liệu này không nêu con số đó.

## Truy từ yêu cầu đến ca kiểm

| Phạm vi | Truy vết | Kết quả tại thời điểm sprint |
| --- | --- | --- |
| Sprint 1 | [Ma trận](../sprint-1/traceability.md) | [Kết quả](../sprint-1/test-results.md) |
| Sprint 2 | [Ma trận](../sprint-2/traceability.md) | [Kết quả](../sprint-2/test-results.md) |
| Sprint 3 | [Ma trận](../sprint-3/traceability.md) | [Kết quả](../sprint-3/test-results.md) |
| Phần mở rộng | [Ca kiểm QĐ-03 đến QĐ-09](../sprint-3/bluemoon-test-cases.md) | Cột kiểm tự động trong cùng file |
| Bản 2.0 | [Từng việc sửa và PR](../../CHANGELOG.md#5-chi-tiết-từng-thay-đổi) | CI của từng PR |
