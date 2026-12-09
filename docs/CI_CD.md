# CI/CD An Cư

Workflow [CI/CD](../.github/workflows/ci-cd.yml) chạy khi có pull request vào `main` và khi có commit mới trên `main`.

| Bước | Công việc |
| --- | --- |
| `Verify` | Maven Wrapper với JDK 25, `npm ci`, lint, test và Vite build ở chế độ API. Đóng gói frontend và API vào cùng image. Chạy smoke test HTTP và kịch bản Chromium với hai MySQL 8.4 tạm riêng. Ảnh của lượt qua kiểm thử được lưu trong artifact `sprint-2-demo`. |
| `Publish image` | Chỉ chạy trên `main` sau khi `Verify` thành công. Đưa đúng image đã kiểm thử lên GHCR với tag `sha-<commit>` và ghi digest vào tóm tắt workflow. GitHub cấp token cho job phát hành. |

Có thể đặt `Verify` thành status check bắt buộc trong ruleset của `main` để chặn merge khi CI lỗi.

## Chạy lại trên máy có Docker

Từ gốc repo, trong Bash có JDK 25, Node 24, Docker, OpenSSL, curl và Python 3.

```bash
(cd backend && bash mvnw -B verify)
(cd frontend && npm ci && npm run lint -- --deny-warnings && npm test && VITE_APARTMENT_DATA_SOURCE=api npm run build)
docker build -t ancu:ci .
bash scripts/smoke-image.sh ancu:ci
```

Smoke test khởi tạo và dọn hai container riêng. Mật khẩu demo được tạo mới cho mỗi lần chạy. Với Playwright và Chromium đã cài, chạy `bash scripts/smoke-image.sh ancu:ci browser` để dùng cùng cơ chế cô lập cho bộ test trình duyệt.

## Triển khai image đã phát hành

Chuẩn bị MySQL với [schema 01](../database/01_schema.sql), [migration 05](../database/05_sprint2_receivables.sql), [migration 07](../database/07_account_active.sql) và [migration 08](../database/08_sprint3_payments.sql) theo thứ tự. Migration 07 chạy một lần và khóa hai tài khoản demo cũ cho đến khi đổi mật khẩu. Nếu DB đã có schema Sprint 2, chạy 08 trên đúng DB. Với dữ liệu thật, cấp tài khoản qua quy trình của nhóm và bỏ qua các file seed demo. [Quyền và quy trình kiểm migration 08](sprint-3/data-design.md).

Trên máy Linux có Docker, lưu `DB_URL`, `DB_USER`, `DB_PASSWORD` và `APP_AUTH_ALLOWED_ORIGINS` trong file môi trường nằm ngoài repo. `DB_URL` dùng hostname MySQL mà container truy cập được. `APP_AUTH_ALLOWED_ORIGINS` chứa origin HTTPS công khai của ứng dụng, ví dụ `https://ancu.example.com`. Nếu package là riêng tư, đăng nhập `ghcr.io` bằng tài khoản có quyền đọc package.

```bash
image='ghcr.io/chantrangcong0-boop/se_project@sha256:<digest-from-workflow-summary>'
docker pull "$image"
docker run -d --name ancu --restart unless-stopped \
  --env-file /etc/ancu/runtime.env \
  -p 127.0.0.1:8080:8080 "$image"
```

Đặt reverse proxy HTTPS chuyển tới `127.0.0.1:8080`. Giao diện và `/api` dùng cùng địa chỉ. Để quay về bản trước, dùng digest đã triển khai trước đó và khởi động lại container với cùng cấu hình DB. Kiểm tra tương thích schema trước khi quay về nếu bản mới có migration. Phiên đăng nhập trong bộ nhớ sẽ hết khi thay container.
