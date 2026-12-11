# Sprint 3 · Triển khai An Cư lên Vercel

**Đầu mối Đoàn Công Minh · 10/12/2026.** Bản ứng viên kỹ thuật lấy từ `main` tại `7a6183c3566a71e906c4cf9db92e164727090aa1`. [CI của bản ứng viên](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/48514361319)

## Image, schema và kiểm nghiệm

- Verify và Publish image cùng thành công cho `7a6183c`. Image nạp từ artifact `ancu-image` của CI có ID `sha256:2d273a7a095c20e290eb2c2ac198c89a4a806f92e5529e122d9b932c8f8c2109`.
- Bản thử dùng MySQL 8.4 riêng, nạp `01 → 02 → 05 → 06 → 07 → 08`, tạo hai tài khoản bằng `DemoAccountSql`, rồi nạp fixture 09. A101 kỳ `2026-10`, `DEMO-AREA`, phải thu 490.000 đ và đã thu 0.
- Chromium và HTTP đạt trên image CI. Khách chưa đăng nhập trả 401. BQL đọc và bị từ chối khi ghi (403). Kế toán ghi 300.000 đ, còn 190.000 đ, khoản thử 200.000 đ bị chặn, thu nốt 190.000 đ về 0. Biên nhận đầu vẫn hiện dư 190.000 đ. Đã lặp lại luồng trên bộ chứa Spring Boot và MySQL chuẩn bị cho hạ tầng online.

## Hạ tầng và bàn giao

- URL chính thức là **[ancu.vercel.app](https://ancu.vercel.app)** trong workspace Vercel Personal **An Cu Project**, project `ancu-s3`. Tên miền cũ `ancu-s3.vercel.app` chuyển hướng 308 sang tên miền mới. [Deployment Production](https://vercel.com/an-cu-project/ancu-s3/EWrF7puM7HP47irzcc2bXBPndwJr) ở trạng thái Ready. Giao diện build từ `frontend/` ở chế độ API, rewrite chỉ chuyển `/api/v1/` về Spring Boot qua HTTPS.
- [Spring Boot trên Railway](https://railway.com/project/0693d48f-33d1-45eb-952b-9d7d2911f3d3/service/0643ca9d-7b05-4b76-a3d8-bdd2ae782485?id=94aeed18-dd47-463b-ad6f-636b0409ad36) và [MySQL 8.4.13](https://railway.com/project/0693d48f-33d1-45eb-952b-9d7d2911f3d3/service/e8a46341-b68f-4ec5-9262-9d9c6cc5cb84?id=d5877648-2f76-414e-8cef-7885071366bd) đều ở trạng thái Success trong project Trial `ancu-s3`. MySQL có volume 500 MB gắn ở `/var/lib/mysql`; đã kiểm danh sách domain của MySQL trống. API dùng JDBC trên mạng Railway riêng và quyền của bootstrap 3.2.1.
- Bộ API triển khai lấy `app.jar` và tệp web từ image CI. Bộ MySQL dùng SQL của repo. Xem [runbook triển khai](../closeout/demo-runbook.md#vercel-và-railway) để lặp lại cách dựng. Mật khẩu cần được cấp riêng và giữ ngoài Git.
- Build Vercel cloud đã qua với gói frontend loại `.env*`, cấu hình CLI và tệp backend. Lượt thử build Windows gặp giới hạn quyền tạo symbolic link; bản thử trong container Linux và deploy cloud đều qua.
- Kiểm bằng HTTP và Chromium qua URL chính thức đã qua. Trang mở với HTTPS, API khách trả 401, BQL và Kế toán đăng nhập trong hai phiên riêng, cùng đọc đúng A101 **490.000 đ, chưa thu, lịch sử trống**. BQL không có nút ghi thu. Các thao tác ghi tiền đã chạy trên DB thử, dữ liệu online dành cho người chấm vẫn ở trạng thái ban đầu.
- Chuyển URL cho Huấn để điền [biên bản kiểm độc lập](handover.md) từ máy khác. Hai mật khẩu demo nằm trong tệp DPAPI ngoài repo trên máy Công Minh; cấp qua kênh riêng.
