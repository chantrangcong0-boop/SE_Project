# Sprint 3 · Triển khai An Cư lên Vercel

**Đầu mối Đoàn Công Minh.** Bản bàn giao ngày 14/12/2026 chạy frontend trên Vercel và Spring Boot trên Railway từ cùng SHA `8574e651c298fa26e9d123e37f27b41b51dfda66` của `main`. [Demo An Cư](https://ancu.vercel.app) · [Commit triển khai](https://github.com/chantrangcong0-boop/SE_Project/commit/8574e651c298fa26e9d123e37f27b41b51dfda66)

## Bản đang phục vụ demo ngày 14/12/2026

CI của `8574e65` đạt cả Verify và Publish image. [Kết quả CI](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/49314303653)

| Thành phần | Phiên bản đang phục vụ demo |
| --- | --- |
| Frontend | Vercel Production build từ `frontend/` của `8574e65`. Tên miền `ancu.vercel.app` trỏ tới bản này. [Vercel Production](https://vercel.com/an-cu-project/ancu-s3/HUoh4EjhK7HfEFXVyfoWFmigtDX4) |
| Backend | Spring Boot chạy trên Railway từ JAR trích từ image CI của `8574e65`, ID `sha256:705cd3e6bede09d860d16fa8b97e4e68b195ad81b34e149a82636a07453a63ff`. Deployment ở trạng thái Success. [Railway API](https://railway.com/project/0693d48f-33d1-45eb-952b-9d7d2911f3d3/service/0643ca9d-7b05-4b76-a3d8-bdd2ae782485?id=bb5cb561-74b0-4889-83fc-79942b6cd607) |
| Cơ sở dữ liệu | MySQL 8.4 dùng schema demo `an_cu_ht3_demo` với migration 12–13 và seed 14 từ đợt 13/12. So với bản Railway trước, thư mục `database/` không đổi. Lượt này không chạy migration hay nạp lại seed. |

| Kiểm tra trên URL bàn giao | Kết quả sau khi triển khai `8574e65` |
| --- | --- |
| HTTPS và phiên bản | Trang trả HTTP 200. Mã SHA-256 của tệp JavaScript chính trên Vercel khớp với tệp trong image CI. API thống kê trả 401 khi chưa đăng nhập. |
| Đăng nhập và dữ liệu demo | BQL và Kế toán đăng nhập được trong các phiên riêng và mở được trang **Thống kê** trên Chromium. API trả đủ 20 căn, dữ liệu xe A101 và quỹ mẫu 1.000.000 đ. A101 còn phải thu **490.000 đ**, đã thu **0 đ**. |
| In báo cáo PDF | BQL và Kế toán đều in được báo cáo kỳ `2026-10` với bộ lọc A101 trên Chromium. Đã kiểm tra tiêu đề bản in, bộ lọc và tệp PDF được tạo. |

Các lượt kiểm trên demo chỉ đọc dữ liệu sau đăng nhập.

## Lượt triển khai trước đó ngày 14/12/2026

| Thành phần | Phiên bản ở lượt triển khai này |
| --- | --- |
| Frontend | Vercel Production build từ `frontend/` tại `29df9fd6ec5ec63397203716f01461f285e6b436` trên `main`. Verify và Publish image của SHA này đều đạt. [Commit frontend](https://github.com/chantrangcong0-boop/SE_Project/commit/29df9fd6ec5ec63397203716f01461f285e6b436) · [CI](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/49246499697) · [Vercel Production](https://vercel.com/an-cu-project/ancu-s3/CKm9hSii52mUTfL5zBcjydQtFGxc) |
| Backend | Spring Boot trên Railway tiếp tục dùng JAR của image CI tại `8808b60`. Đối chiếu `8808b60..29df9fd` không có thay đổi trong `backend/` và `database/`. [Railway API](https://railway.com/project/0693d48f-33d1-45eb-952b-9d7d2911f3d3/service/0643ca9d-7b05-4b76-a3d8-bdd2ae782485?id=55d6a975-0f11-434f-92fb-88eea75c4863) |
| Cơ sở dữ liệu | MySQL 8.4 tiếp tục dùng schema demo `an_cu_ht3_demo` với migration 12–13 và seed 14 từ đợt 13/12. Đợt này không cần chạy lại migration hay seed. |

| Kiểm tra trên URL bàn giao | Kết quả ngày 14/12/2026 |
| --- | --- |
| HTTPS | `ancu.vercel.app` trỏ tới Vercel Production của `29df9fd`. Trang trả HTTP 200. |
| Đăng nhập và dữ liệu demo | BQL và Kế toán đăng nhập được trong các phiên riêng. Đọc được 20 căn, thống kê, xe và quỹ mẫu. A101 vẫn phải thu **490.000 đ**, đã thu **0 đ**. |
| In báo cáo PDF | Cả hai vai trò in được báo cáo kỳ `2026-10` với bộ lọc A101 trên Chromium. Kiểm tiêu đề dành cho bản in, bộ lọc và nội dung tệp PDF được tạo. |

Các lượt kiểm trên demo chỉ đọc dữ liệu sau đăng nhập.

## Bản triển khai ngày 13/12/2026

- Vercel build từ `frontend/` của SHA `8808b60`. Spring Boot trên Railway dùng JAR lấy từ image CI cùng SHA, ID `sha256:3135931fe6e0276670201adb05a8783254d7d302774952bd32fa6d5b7cebede2`. Verify và Publish image đều đạt. [CI](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/49123191675) · [Vercel Production](https://vercel.com/an-cu-project/ancu-s3/9DmqFJQqdpkFp51moCfXY61hfffm) · [Railway API](https://railway.com/project/0693d48f-33d1-45eb-952b-9d7d2911f3d3/service/0643ca9d-7b05-4b76-a3d8-bdd2ae782485?id=55d6a975-0f11-434f-92fb-88eea75c4863)
- MySQL 8.4 dùng schema demo `an_cu_ht3_demo`. Đã áp các migration 12–13 và quyền ứng dụng theo script dựng DB, rồi nạp seed 14. A101 giữ khoản phải thu 490.000 đ và 0 lần thu. [Migration 12](../../database/12_ht3_bluemoon_tables.sql) · [Migration 13](../../database/13_ht3_bluemoon_alter.sql) · [Seed 14](../../database/14_seed_ht3_bluemoon_demo.sql)

| Kiểm tra | Kết quả ngày 13/12/2026 |
| --- | --- |
| MySQL trên bản sao DB demo | Chạy migration và seed hai lần thành công. Vẫn đủ 20 căn. Seed có 15 xe đang đăng ký, 4 loại phí mới và 3 khoản đóng góp tổng cộng 1.000.000 đ. |
| HTTPS và API trên URL bàn giao | Trang trả 200, API thống kê trả 401 ở phiên khách. BQL và Kế toán đều đăng nhập được và đọc được 20 căn, dữ liệu thống kê, quỹ mẫu và xe của A101. |
| Chromium trên URL bàn giao | Cả hai vai trò đăng nhập trong hai phiên riêng, mở được trang **Thống kê** và thấy mục tổng đóng góp theo đợt. Các lượt kiểm online chỉ đọc dữ liệu sau đăng nhập. |
| Tên miền chính | Vercel xác nhận `ancu.vercel.app` trỏ tới deployment của `8808b60`. Tên miền `ancu-s3.vercel.app` trả 308 về tên miền chính. |

## Cập nhật HT3.02 ngày 12/12/2026

- Khoảng 10:50–10:51 giờ Việt Nam, cập nhật Spring Boot từ JAR của image CI và build frontend từ `frontend/` của cùng SHA `5eb9010`. Verify và Publish image của SHA này đều đạt. Image CI có ID `sha256:dc12d1e0d4c485d05b7826875b3a459ae94658062621e056f122385cb24f9063`. [Deployment Spring Boot](https://railway.com/project/0693d48f-33d1-45eb-952b-9d7d2911f3d3/service/0643ca9d-7b05-4b76-a3d8-bdd2ae782485?id=94170ba7-7c0e-4c34-854a-b06a5090a25e) · [Deployment Vercel Production](https://vercel.com/an-cu-project/ancu-s3/2U1dgynBGTJmKYR576h6JWMbw7wJ)
- MySQL 8.4.13 dùng schema riêng `an_cu_ht3_demo` với migration 10, fixture 09 và seed 11. Spring Boot kết nối qua mạng riêng Railway. Giữ schema `an_cu_sprint1` của lượt trước để đối chiếu và phục hồi. Hai tài khoản demo dùng tiếp mật khẩu đã cấp riêng.
- Kiểm HTTPS trên URL bàn giao sau khi promote. API khách trả 401. BQL và Kế toán đăng nhập được trong hai phiên Chromium riêng. Cả hai vai trò đọc được 20 căn, A102 diện tích 62,50 m² và A101 **490.000 đ, chưa thu, lịch sử trống**. Tên miền cũ trả 308 về URL bàn giao. [Minh chứng HT3.02](../lich-su/sprint-3/migration-10-va-du-lieu-demo-ht3-02.md)
- Lượt triển khai này chạy mã ứng dụng `5eb9010`. Migration 10 và seed 11 được áp riêng từ worktree HT3.02.

## Lịch sử triển khai 10/12/2026

Bản ứng viên kỹ thuật của lượt đầu lấy từ `main` tại `7a6183c3566a71e906c4cf9db92e164727090aa1`. [CI của bản ứng viên](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/48514361319)

### Image, schema và kiểm nghiệm

- Verify và Publish image cùng thành công cho `7a6183c`. Image nạp từ artifact `ancu-image` của CI có ID `sha256:2d273a7a095c20e290eb2c2ac198c89a4a806f92e5529e122d9b932c8f8c2109`.
- Bản thử dùng MySQL 8.4 riêng, nạp `01 → 02 → 05 → 06 → 07 → 08`, tạo hai tài khoản bằng `DemoAccountSql`, rồi nạp fixture 09. A101 kỳ `2026-10`, `DEMO-AREA`, phải thu 490.000 đ và đã thu 0.
- Chromium và HTTP đạt trên image CI. Khách chưa đăng nhập trả 401. BQL đọc và bị từ chối khi ghi (403). Kế toán ghi 300.000 đ, còn 190.000 đ, khoản thử 200.000 đ bị chặn, thu nốt 190.000 đ về 0. Biên nhận đầu vẫn hiện dư 190.000 đ. Đã lặp lại luồng trên bộ chứa Spring Boot và MySQL chuẩn bị cho hạ tầng online.

### Hạ tầng và bàn giao lượt đầu

- Tên miền [ancu.vercel.app](https://ancu.vercel.app) được cấu hình trong workspace Vercel Personal **An Cu Project**, project `ancu-s3`. Tên miền cũ `ancu-s3.vercel.app` chuyển hướng 308. Giao diện build từ `frontend/` ở chế độ API và chuyển `/api/v1/` về Spring Boot qua HTTPS. [Deployment Vercel lượt đầu](https://vercel.com/an-cu-project/ancu-s3/EWrF7puM7HP47irzcc2bXBPndwJr)
- [Spring Boot trên Railway](https://railway.com/project/0693d48f-33d1-45eb-952b-9d7d2911f3d3/service/0643ca9d-7b05-4b76-a3d8-bdd2ae782485?id=94aeed18-dd47-463b-ad6f-636b0409ad36) và [MySQL 8.4.13](https://railway.com/project/0693d48f-33d1-45eb-952b-9d7d2911f3d3/service/e8a46341-b68f-4ec5-9262-9d9c6cc5cb84?id=d5877648-2f76-414e-8cef-7885071366bd) đều ở trạng thái Success trong project Trial `ancu-s3`. MySQL có volume 500 MB gắn ở `/var/lib/mysql`; đã kiểm danh sách domain của MySQL trống. API dùng JDBC trên mạng Railway riêng và quyền của bootstrap 3.2.1.
- Bộ API triển khai lấy `app.jar` và tệp web từ image CI. Bộ MySQL dùng SQL của repo. Xem [runbook triển khai](../lich-su/closeout-sprint-1-2/demo-runbook.md#vercel-và-railway) để lặp lại cách dựng. Mật khẩu cần được cấp riêng và giữ ngoài Git.
- Build Vercel cloud đã qua với gói frontend loại `.env*`, cấu hình CLI và tệp backend. Lượt thử build Windows gặp giới hạn quyền tạo symbolic link; bản thử trong container Linux và deploy cloud đều qua.
- Kiểm bằng HTTP và Chromium qua URL chính thức đã qua. Trang mở với HTTPS, API khách trả 401, BQL và Kế toán đăng nhập trong hai phiên riêng, cùng đọc đúng A101 **490.000 đ, chưa thu, lịch sử trống**. BQL không có nút ghi thu. Các thao tác ghi tiền đã chạy trên DB thử, dữ liệu online dành cho người chấm vẫn ở trạng thái ban đầu.
- Chuyển URL cho Huấn để điền [biên bản kiểm độc lập](../sprint-3/handover.md) từ máy khác. Hai mật khẩu demo nằm trong tệp DPAPI ngoài repo trên máy Công Minh; cấp qua kênh riêng.
