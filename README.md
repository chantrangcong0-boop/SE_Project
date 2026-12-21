# AN CƯ · Hệ thống quản lý chung cư

An Cư là ứng dụng web giúp một chung cư quản lý hồ sơ căn hộ, tính phí, thu tiền và theo dõi công nợ. Hệ thống dùng cho hai vai trò: Ban quản lý (BQL) và Kế toán. Đây là dự án của môn IT3180.

**Đọc tài liệu:** bắt đầu từ [docs/README.md](docs/README.md). Trang đó chỉ rõ muốn biết gì thì đọc file nào.

## Phiên bản

| Bản | Ở đâu | Tình trạng |
| --- | --- | --- |
| 2.0 | Nhánh `release/v2.0`, là bản bạn đang đọc | Đang hoàn thiện. [Khác gì so với 1.0](CHANGELOG.md) |
| 1.0 | Nhánh `main`, commit `cf37e28` | Giữ nguyên làm bản nộp v1 |

### Tài khoản demo có sẵn trên web

Bản 2.0 dùng sẵn hai tài khoản demo, mỗi vai trò một tài khoản. Mở [An Cư](https://ancu.vercel.app) và đăng nhập, không cần tạo tài khoản mới.

| Tài khoản | Mật khẩu | Vai trò |
| --- | --- | --- |
| `bql` | `123456` | Ban quản lý (`BQL`) |
| `ketoan` | `123456` | Kế toán (`ACCOUNTANT`) |

- Dữ liệu demo là dữ liệu giả và dùng chung. Vui lòng không đổi mật khẩu hoặc khóa hai tài khoản này để người khác còn đăng nhập được.
- Tính đến 21/12/2026, web vẫn chạy bản 1.0. Trong lúc chờ đưa bản 2.0 lên, có thể thử bản 2.0 bằng cách [chạy trên máy mình](docs/van-hanh/chay-local.md). Bản chạy trên máy dùng tài khoản `demo_bql` và `demo_ketoan` với mật khẩu bạn tự đặt.

## Chức năng

| Nhóm | Làm được gì |
| --- | --- |
| Tài khoản | Đăng nhập, phân quyền theo vai trò, tạo và khóa tài khoản, đổi mật khẩu |
| Hồ sơ | Căn hộ, cư dân, chủ hộ, tạm trú/tạm vắng, lịch sử biến động, phương tiện |
| Cấu hình thu | Danh mục phí với 5 cách tính, đơn giá theo ngày hiệu lực, kỳ thu, chỉ số điện nước |
| Thu tiền | Xem trước và phát hành khoản, thu từng phần, biên nhận, hủy lần thu ghi nhầm, công nợ |
| Quỹ và báo cáo | Quỹ đóng góp, báo cáo kỳ (CSV, PDF), thống kê |

Ví dụ xuyên suốt tài liệu: căn A101 rộng 70 m², phí 7.000 đ/m², phải thu 490.000 đ. Thu 300.000 đ thì còn nợ 190.000 đ.

Phần chưa làm và lỗi còn mở được ghi ở [Giới hạn đã biết](docs/final/GIOI_HAN.md).

## Công nghệ và cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| [`frontend/`](frontend) | React 19, Vite 8, JavaScript |
| [`backend/`](backend) | Spring Boot 4, Java 25 |
| [`database/`](database) | Script MySQL 8.4: schema, migration và dữ liệu demo |
| [`tests/`](tests) | Kiểm thử gọi API thật và trình duyệt |
| [`scripts/`](scripts) | Dựng demo local, kiểm image Docker |
| [`docs/`](docs/README.md) | Tài liệu |
| [`AGENTS.md`](AGENTS.md), [`agent.team/`](agent.team) | Quy tắc làm việc cho thành viên và AI của nhóm khi sửa repo |

## Chạy và kiểm thử

- [Chạy trên máy mình](docs/van-hanh/chay-local.md): cần Node.js 24, JDK 25, MySQL 8.4.
- [Kiểm thử](docs/final/KIEM_THU.md): 364 test backend và 191 test frontend, cùng các kịch bản trên MySQL và trình duyệt thật.
- [CI/CD](docs/van-hanh/ci-cd.md): GitHub Actions chạy với mọi pull request.

## Bảo mật khi làm việc với repo

- Không đưa mật khẩu MySQL, token hoặc file `.env` lên GitHub.
- Mỗi thành viên dùng tài khoản MySQL riêng trên máy mình.
- Dữ liệu demo là giả lập. Không nhập thông tin người thật vào bản demo.
