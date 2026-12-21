# Sprint 3 · Minh chứng kiểm 3.2.1

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

**Đoàn Công Minh · Người rà Lưu Thùy Dương.**

Kiểm trên MySQL 8.4 dùng một lần. Cơ sở mã ứng dụng và image CI là `4fde39d255ebb8559d3ca53ba94d984cb6b53f20`. [GitHub Actions](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/47764174918)

## Kiểm lần đóng gói · 09/12/2026

Lượt chạy lấy mã và script trực tiếp từ cây Git staging `a5519723cb0178d044e45158b07ef57006e95f40` trên Windows, Git Bash, Docker Desktop Linux và MySQL 8.4.13. Image `ancu:s3-ci-4fde39d` lấy từ artifact `ancu-image` của CI. Nội dung bổ sung sau lượt chạy là tệp minh chứng này.

| Lệnh chạy từ thư mục gốc | Kết quả |
| --- | --- |
| `bash scripts/smoke-image.sh ancu:s3-ci-4fde39d payments-db` | PASS. Tạo snapshot Sprint 2, áp 08, kiểm quyền và constraints bằng `ancu_ci`, rồi chạy lại migration và fixture. |
| `bash scripts/smoke-image.sh ancu:s3-ci-4fde39d api` | PASS. Sprint 1 HTTP 8/8 và Sprint 2 HTTP 1/1 trên DB sạch có 08. |
| `bash scripts/smoke-image.sh ancu:s3-ci-4fde39d browser` | PASS. Sprint 1 HTTP 8/8 và kịch bản Sprint 2 qua trên Edge Chromium. |
| `bash -n` và PowerShell parser | PASS. Kiểm cú pháp các script Bash và `start-local.ps1`. Runner Windows tương tác với MySQL native chưa chạy trong lượt này. |

### Log MySQL

```text
MySQL 8.4.13 | ancu_ci | 05 + 07 -> 08
A101 before/after migration: same snapshot (ID 1, 490000 VND), 0 payments
App grants: SELECT/INSERT succeed, UPDATE/DELETE blocked. FOR UPDATE allowed on period-fee, denied on receivables.
A101 receipts (paid, cumulative, remaining):
PT-DEMO-01    300000    300000    190000
PT-DEMO-02    190000    490000    0
PASS: snapshot, fixture, constraints, app grants and replay on disposable MySQL.
```

Ca MySQL so sánh toàn bộ dòng snapshot A101, kiểm hai khóa duy nhất, `CHECK` số tiền và hai FK. Mỗi khoản thu trong log được ghi trực tiếp trên DB thử. Phương án khóa ghi thu còn cần Chấn đối chiếu. Ca HTTP đồng thời và E2E Sprint 3 chờ bản tích hợp API/UI.
