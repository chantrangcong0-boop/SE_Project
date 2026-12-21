# Sprint 3 · Minh chứng 3.3.5

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

**09/12/2026 · Đoàn Công Minh · Người rà Tạ Đức Hiển.** Lượt kiểm chạy trong worktree 3.3.5 có bootstrap DB từ commit `f3fb2d898d4106c481198f0bf3b3ed32662e5f1b` của [PR #19](https://github.com/chantrangcong0-boop/SE_Project/pull/19).

## Demo local

Image `ancu:s3-ci-4fde39d` được nạp từ artifact `ancu-image` của [GitHub Actions](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/47764174918). Image ID `sha256:d95e8a66445e98c02a8ff0ef2de4adb3fc11c59d4d135c208fec73844f31d027`. Runner dùng Windows, Git Bash, Docker Desktop Linux và MySQL 8.4 riêng cho mỗi lượt.

```text
bash scripts/start-sprint3-demo.sh ancu:s3-ci-4fde39d 18080
A101: 490000 VND due, zero payments.
RUNNING http://127.0.0.1:18080 · image ancu:s3-ci-4fde39d · BQL demo_bql · Kế toán demo_ketoan
BQL: local HTTP login and same-origin GET A101 490000 UNPAID PASS
ACCOUNTANT: local HTTP login and same-origin GET A101 490000 UNPAID PASS
```

Đã nạp migration 08 và fixture 09, tải trang chủ và kiểm API cùng origin bằng hai phiên riêng. Runner dọn container ứng dụng, MySQL thử và mạng Docker sau khi kiểm. Image CI này chứa ứng dụng Sprint 1–2. Luồng thu từng phần trên UI chờ image Sprint 3 đã ghép, sau đó Huấn kiểm độc lập.

## Phương án Vercel Preview

Kiểm bằng Node 24 cho `frontend/vercel.mjs` đạt. Cấu hình build Vite ở chế độ API và tạo rewrite `/api/v1/:path*` tới đúng đường dẫn trên origin HTTPS của Spring Boot. Các trường hợp thiếu origin, HTTP, kèm đường dẫn, thông tin đăng nhập, query hoặc fragment, và chế độ mock đều bị từ chối.

`npm ci`, `npm run lint -- --deny-warnings`, `npm test` (38/38) và `VITE_APARTMENT_DATA_SOURCE=api npm run build` đều qua. `.vercel/project.json` được Git bỏ qua.

URL Preview chờ nhóm chốt nơi chạy Spring Boot/MySQL và cấp quyền dự án Vercel. [Runbook cho hai phương án](../closeout-sprint-1-2/demo-runbook.md#6-sprint-3--môi-trường-demo-335)

**10/12/2026.** Xem [báo cáo triển khai Vercel](../../van-hanh/trien-khai-online.md) cho URL bàn giao và kết quả kiểm với bản Sprint 3 đã ghép.
