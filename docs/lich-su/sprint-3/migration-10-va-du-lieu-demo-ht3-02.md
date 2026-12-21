# Hoàn thiện Sprint 3 · Kiểm migration 10 và dữ liệu demo

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

**HT3.02 · Đoàn Công Minh · 12/12/2026.** Mốc đối chiếu `5eb9010cfd3026a036de384191334e3c481207f8` cộng với thay đổi schema, fixture và script trong worktree `feature/ht3-02-database-cong-minh`. Người rà theo tracker là Lưu Thùy Dương.

[Tracker HT3.02](https://docs.google.com/spreadsheets/d/1mzhgLaLxGYUMpitPx8JBZCZ85MR2WeNTXVXW_xtTLPE/edit#gid=916790662&range=A29:M29) · [Thiết kế DB và ERD](../../sprint-3/data-design.md#ht3--migration-10)

| Lệnh và môi trường | Kết quả |
| --- | --- |
| `bash scripts/smoke-image.sh ancu:ht3-ci-5eb9010 ht3-db`, ở gốc repo, MySQL Docker 8.4.13 | PASS. Bootstrap 01 → 02 → 05 → 06 → 07 → 08 → 10. Fixture 09 + 11 có 20 căn, mỗi căn 1–3 cư dân và đúng một chủ hộ đang ở, A102 62,50 m², A101 490.000 đ với 0 lần thu. Chạy lại 10 và 11 giữ nguyên fixture. |
| `bash scripts/smoke-image.sh ancu:ht3-ci-5eb9010 payments-db`, ở gốc repo, MySQL Docker 8.4.13 | PASS. Nạp 08 và tạo hai giao dịch trước khi chạy 10 hai lần. Snapshot A101 và hai biên nhận gốc giữ nguyên. Kiểm phương thức `CASH`/`TRANSFER`, FK và mã lỗi khi hủy hai lần, quyền không sửa/xóa bản ghi hủy, giới hạn một chủ hộ đang ở, cột đóng kỳ và A102 làm tròn 437.563 đ. Cũng kiểm seed 11 sau seed 04. |
| `bash scripts/smoke-image.sh ancu:ht3-ci-5eb9010 payments-flow`, ở gốc repo, HTTP và MySQL Docker | PASS. Hai vai trò đăng nhập, BQL bị chặn ghi, ghi thu 300.000 đ, từ chối vượt số dư và request lặp, thu 190.000 đ còn lại, đọc hai biên nhận. |
| `bash ./mvnw -B verify`, thư mục `backend/`, Docker Temurin 25 | PASS. 93 test, 0 lỗi, 0 bỏ qua. |
| Bash `-n` với các script thay đổi và PowerShell Parser với `start-local.ps1` | PASS cú pháp. Kiểm luồng dựng DB qua Docker. |

Các lượt ghi dữ liệu dùng DB thử riêng. Kiểm online chỉ đăng nhập và đọc dữ liệu bàn giao. [Kết quả online](../../van-hanh/trien-khai-online.md#cập-nhật-ht302-ngày-12122026)
