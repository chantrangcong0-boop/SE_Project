# HT.05 · Kế hoạch kiểm thử tích hợp Sprint 1–2

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

Phụ trách: Trang Công Chấn. Người rà: Nguyễn Danh Tiến Nam.

## Mục tiêu và phạm vi

Kiểm tra hồi quy các luồng Sprint 1–2 qua các lớp giao diện, API và cơ sở dữ liệu;
ưu tiên quyền truy cập, dữ liệu A101, xem trước/phát hành khoản phải thu và tính
nguyên vẹn dữ liệu khi yêu cầu bị từ chối. Danh sách ca và nguồn thực thi nằm trong
[integration-cases.md](integration-cases.md).

Không kiểm tra thu tiền, số dư, hủy/phát hành lại hoặc các chức năng Sprint 3. Quy
tắc demo Sprint 2 chưa thay thế quyết định nghiệp vụ: Q-S2-01 đến Q-S2-07 vẫn
Pending trong [Question Log](../../sprint-2/question-log.md). Test đạt chỉ xác nhận
code và dữ liệu thử đang làm đúng hành vi đã ghi, không phê duyệt các quy tắc đó.

## Đối tượng, vai trò và dữ liệu

| Thành phần | Phạm vi và cách kiểm |
| --- | --- |
| Giao diện | React ở API mode, luồng đăng nhập, căn hộ/cư dân, cấu hình phí/kỳ và khoản phải thu. Kịch bản Chromium kiểm thao tác thực; `npm test` chỉ kiểm logic/client với transport mô phỏng, không render DOM. |
| API/backend | Spring MVC, xác thực Bearer, phân quyền BQL/Kế toán, validation, dịch vụ và giao dịch phát hành. Dùng MockMvc trên H2 cho bộ kiểm nhanh. |
| Cơ sở dữ liệu | H2 chỉ xác nhận hành vi trong bộ test nhanh. Các khẳng định về migration, khóa duy nhất, collation, constraint hoặc giao dịch đồng thời phải kiểm thêm trên MySQL riêng. |
| Vai trò | Dùng BQL và ACCOUNTANT cho hành vi được phép; request không phiên và vai trò OTHER cho hành vi bị chặn. Ma trận phát hành hai vai trò hiện là hành vi demo; Q-S2-06 còn Pending. |
| A101 | Dùng seed tổng hợp [02_seed_demo.sql](../../../database/02_seed_demo.sql): căn ID 101, diện tích 70 m². Seed Sprint 2 [06_seed_sprint2_demo.sql](../../../database/06_seed_sprint2_demo.sql) tạo kỳ/phí/đích tính; ca HT.05 cần đối chiếu `70 × 7.000 = 490.000 đ`. Không dùng dữ liệu cư dân thật. |

## Môi trường và lệnh chạy

Chạy ở thư mục làm việc được ghi trong từng dòng. PowerShell dùng lệnh Windows dưới
đây; không đặt mật khẩu hoặc token trong dòng lệnh hay hồ sơ kiểm thử.

| Mục đích | Thư mục chạy | Điều kiện | Lệnh |
| --- | --- | --- | --- |
| Ca phát hành trên backend/H2 | `backend/` | JDK 25; H2 được cấu hình bởi test profile. Không cần DB đang chạy. | `.\mvnw.cmd -B -Dtest=ReceivableApiTest test` |
| Hồi quy toàn backend | `backend/` | JDK 25. Dùng khi thay đổi backend rộng hơn ca HT.05. | `.\mvnw.cmd -B verify` |
| Kiểm logic frontend | `frontend/` | Node theo lockfile. Không chứng minh giao diện DOM hay API thật. | Chạy lần lượt `npm test`, `npm run lint -- --deny-warnings`. |
| Kiểm tích hợp API với MySQL | Gốc repo, Git Bash | Docker; runner tạo MySQL demo riêng, cần image `ancu:ci` đã build. | `bash scripts/smoke-image.sh ancu:ci` |
| Kiểm trình duyệt với API/MySQL | Gốc repo, Git Bash | Điều kiện trên, cùng Node, Playwright và Chromium. | `bash scripts/smoke-image.sh ancu:ci browser` |
| Build image trước smoke nếu cần | Gốc repo | Docker, backend JAR và frontend `dist` API mode đã build theo quy trình repo. | `docker build -t ancu:ci .` |

Smoke runner dùng DB tạm và tự dọn sau khi hoàn tất. Không chạy
`tests/api/test_sprint2.py` độc lập trên DB dùng chung: bài này phát hành dữ liệu.
Nếu runner hoặc môi trường cô lập chưa sẵn sàng, ghi `SKIPPED` và lý do thay vì
chuyển sang DB không rõ nguồn gốc.

## Trình tự và tiêu chí kết luận

1. Chốt SHA thực tế của bản cần kiểm; ghi riêng nếu có thay đổi chưa commit.
2. Chạy test backend H2 mục tiêu sau mỗi sửa đổi liên quan tới phát hành. Kiểm tra
   status/mã lỗi và đọc lại toàn bộ bản ghi đã lưu sau request bị từ chối.
3. Với thay đổi tích hợp, chạy smoke MySQL; thêm Chromium khi luồng giao diện bị
   ảnh hưởng. So sánh kết quả ở API, DB và màn hình.
4. Ghi lệnh, môi trường, ngày, SHA, số test, PASS/FAIL/SKIPPED và đường dẫn nguồn
   hoặc log. Kết quả cũ trong test-results/integration là **đã ghi nhận trước đây**,
   không phải lượt chạy mới.

Đạt khi các ca trong phạm vi đều có kết quả, không có thay đổi ngoài ý muốn sau
request bị từ chối, và số liệu A101 cùng tổng kỳ khớp dữ liệu test. Lần kiểm hiện tại
được ghi riêng tại [integration-cases.md](integration-cases.md); không suy diễn kết
quả MySQL hoặc Chromium từ test H2.
