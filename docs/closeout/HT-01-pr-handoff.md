# HT.01 · Nội dung PR và bàn giao của Nguyễn Đức Huy

Ngày chuẩn bị: 06/12/2026. Nhánh: `docs/ht-01-policy-huy`. Base dự kiến: `main`.

**Gói bàn giao:** đã soạn hồ sơ, kiểm thử và chuẩn bị mô tả bên dưới. Trạng thái nộp và URL PR được đối chiếu trên GitHub/sheet thực tế. SHA ứng dụng đã kiểm là `e806428c6a22d6218dc3cecaad03f85d5628ede6`; SHA commit tài liệu sẽ được Git tạo khi thực hiện bước nộp, không dùng SHA baseline để giả làm commit của Huy.

## Tiêu đề Draft PR

```text
HT.01 · Hồ sơ quy tắc Sprint 2
```

## Nội dung mô tả để dùng khi mở PR

Hồ sơ HT.01 ghi đủ bảy câu hỏi quy tắc Sprint 2 theo mã repo, tách hành vi demo có bằng chứng khỏi quyết định nghiệp vụ còn Pending. Có phép tính A101, ca A102 lẻ VNĐ, ma trận quyền và bàn giao câu hỏi ảnh hưởng ghi thu/định danh sang Sprint 3.

- [Bảng hiện trạng Q-S2-01…07](https://github.com/chantrangcong0-boop/SE_Project/blob/docs/ht-01-policy-huy/docs/closeout/HT-01-sprint2-policy-baseline.md): mỗi câu có nguồn, trạng thái và đầu việc tiếp nhận. Cả bảy **vẫn Pending** về quyết định nghiệp vụ.
- Đã đối chiếu hai công thức demo, chọn giá theo ngày phát hành giờ Việt Nam, phạm vi căn được gán, điều kiện sửa kỳ, quyền và snapshot. A101 `70 × 7000 = 490000`; tổng đợt diện tích `927500`, sau phí fixed tổng tất cả phí của kỳ là `1047500`.
- [MySQL/HTTP mới](https://github.com/chantrangcong0-boop/SE_Project/blob/docs/ht-01-policy-huy/docs/closeout/evidence/HT-01-mysql-2026-12-06.json): đồng thời trả 201/409; phát hành lại 409 giữ nguyên khoản; UNIQUE thật trả 1062; A102 `62.50 × 7001 = 437562.50` chặn toàn đợt, số khoản ghi mới bằng 0.
- **Q06** ảnh hưởng quyền ghi tiền: quyền phát hành của BQL/Kế toán hiện tại chưa phải ma trận thanh toán. **Q07** ảnh hưởng định danh: demo dùng căn hộ–kỳ–phí; nếu đổi sang hộ phải có quyết định trước migration. Q02/Q03 liên quan bảo toàn snapshot/đơn vị tiền; các câu phí khác chỉ chuyển phần ảnh hưởng trực tiếp ghi thu.
- Bàn giao [3.1.1 · Huy soạn quy tắc, Hiển duyệt](https://docs.google.com/spreadsheets/d/1nCfB7OQIdEKNLMDpVYHvNKt1qaHZ3PTEYN2xTS5Kr7Q/edit#gid=30612053&range=A14:J14) và [3.2.1 · Công Minh thiết kế/migration, đối chiếu Dương](https://docs.google.com/spreadsheets/d/1nCfB7OQIdEKNLMDpVYHvNKt1qaHZ3PTEYN2xTS5Kr7Q/edit#gid=30612053&range=A18:J18). HT.01 không triển khai thanh toán và không tự chốt các câu Pending.

Nguồn ứng dụng được kiểm: [`e806428c6a22d6218dc3cecaad03f85d5628ede6`](https://github.com/chantrangcong0-boop/SE_Project/commit/e806428c6a22d6218dc3cecaad03f85d5628ede6). Baseline sheet: `1c86dc7`. Commit tài liệu HT.01 xem trong tab Commits của PR thực tế.

Kiểm chứng ngày 06/12/2026:

| Lệnh / phép kiểm | Kết quả |
| --- | --- |
| Tại `backend`: `.\mvnw.cmd -B "-Dtest=FeeCalculationTest,ReceivableApiTest" package` | PASS: 18 test, không lỗi/bỏ qua; [JUnit đã lọc thông tin riêng](https://github.com/chantrangcong0-boop/SE_Project/blob/docs/ht-01-policy-huy/docs/closeout/evidence/HT-01-junit-2026-12-06.json). |
| Tại gốc repo: `python -B tests/api/test_sprint2.py`, backend trên DB MySQL mới riêng | PASS: 1 smoke unittest với nhiều assertion; [log](https://github.com/chantrangcong0-boop/SE_Project/blob/docs/ht-01-policy-huy/docs/closeout/evidence/HT-01-http-smoke-2026-12-06.txt). |
| Kiểm riêng 11 nhóm M01–M11 trên MySQL 8.4.13 | PASS; [bằng chứng](https://github.com/chantrangcong0-boop/SE_Project/blob/docs/ht-01-policy-huy/docs/closeout/evidence/HT-01-mysql-2026-12-06.json) và [bước tái kiểm](https://github.com/chantrangcong0-boop/SE_Project/blob/docs/ht-01-policy-huy/docs/closeout/HT-01-verification-notes.md). M02 dùng lại cùng lần HTTP smoke ở trên. |

Thay đổi chỉ gồm tài liệu và minh chứng; không đổi API/schema/quyền. Chưa chạy browser E2E, full regression, Docker smoke hoặc CI mới. Dịch vụ thử đã dừng; không dùng mật khẩu hoặc dữ liệu thật trong bằng chứng.

Đề nghị **Hiển** rà đủ bảy câu, cách giữ Pending và phạm vi chuyển sang Sprint 3; **Dương** rà khóa từng khoản, khóa đợt phát hành và ảnh hưởng nếu đổi từ căn sang hộ. Nội dung đã kiểm không tự biến thành quyết định nghiệp vụ đã được duyệt.

## Các bước nộp còn lại

Các bước xuất bản chỉ thực hiện sau khi Huy cho phép commit/push/Draft PR, theo giới hạn đã đặt trong phiên làm việc và `AGENTS.md`.

1. Rà diff, chỉ stage các tệp HT.01 mới trong `docs/closeout/`, không thêm hai tệp T6 có sẵn ở working tree.
2. Kiểm tài khoản Git/GitHub đúng của Huy; dùng commit có nội dung, ví dụ `docs: complete HT.01 Sprint 2 policy baseline`. Ghi SHA commit thực tế khi nộp.
3. Push nhánh `docs/ht-01-policy-huy`, mở **Draft PR** vào `main` với tiêu đề/mô tả phía trên. Các link đầu ra trong phần mô tả trỏ tới nhánh này và sẽ truy cập được sau khi push.
4. Dán **URL PR thực tế** vào cột **J**, chọn **Chờ review** ở cột **I**, cho dòng **HT.01 (5)** và **HT.01.1–.3 (26–28)** của [tab Hoàn thiện trước mắt](https://docs.google.com/spreadsheets/d/1nCfB7OQIdEKNLMDpVYHvNKt1qaHZ3PTEYN2xTS5Kr7Q/edit#gid=1791368251). Không dán đường dẫn máy cá nhân thay cho link nhóm mở được.
5. Sửa theo review nếu có. Chỉ chuyển **Hoàn thành** sau khi reviewer đối chiếu tiêu chí và link đã gắn. Các câu quyết định còn Pending được theo dõi tiếp như hồ sơ chỉ rõ.

HT.02 là việc Huy rà khi Dương gửi PR; chưa có đầu ra để xác nhận review. Sprint 3 để sau, gồm 3.1.1 và 3.1.4 của Huy; không đánh dấu các việc đó hoàn thành bằng bộ kiểm Sprint 2 này.
