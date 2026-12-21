# HT.07 · Kiểm thử hồi quy Sprint 1–2

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

Người phụ trách **Nguyễn Danh Tiến Nam**. Người rà **Trang Công Chấn**. Ngày chạy **06/12/2026**, giờ Việt Nam.

Baseline của sheet là `1c86dc7`. Lượt này kiểm ứng dụng từ `e806428c6a22d6218dc3cecaad03f85d5628ede6` (bản `main` đã ghép HT.06), kết hợp với bản sửa test HT.07 trên nhánh `test/ht-07-regression-tien-nam`. Hai commit chỉ khác tệp hướng dẫn và tài liệu, theo `git diff --name-only 1c86dc7..e806428`. [CI của bản ứng dụng](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/47608452329)

## Kết quả từng ca

Dữ liệu giả từ seed Sprint 1–2. Các ca dưới đây dùng cùng SHA ứng dụng ở trên và có [log kiểm thử](hoi-quy-log-ht-07.txt). Các tên ảnh trong bảng nằm ở `backend/target/ht-07/evidence/` trên máy đã chạy.

| Mã ca | Vai trò và dữ liệu | Thao tác | Mong đợi | Kết quả thực tế và minh chứng |
| --- | --- | --- | --- | --- |
| REG-S1-01 | BQL và Kế toán, hai tài khoản demo | Đăng nhập bằng hai tài khoản, thử sai mật khẩu và thiếu trường qua API. Đăng xuất Kế toán trong UI rồi gọi API bằng phiên cũ. | Cả hai vào được ứng dụng. Sai mật khẩu nhận 401, thiếu trường nhận 400. Đăng xuất nhận 204 và phiên cũ nhận 401. | **PASS** · API Sprint 1 và log browser `Hardening`. |
| REG-S1-02 | BQL và Kế toán, A101 | Gọi API đọc khi chưa đăng nhập, sau đó dùng hai phiên hợp lệ. Gửi PATCH diện tích bằng Kế toán và đọc lại A101. | Thiếu phiên trả 401. Cả hai vai trò được xem. Kế toán ghi bị 403, A101 giữ 70 m². | **PASS** · API Sprint 1, nhóm AC-02. |
| REG-S1-03 | BQL và Kế toán, A101 và hai cư dân mẫu | Tra mã chính xác, mã có khoảng trắng/chữ thường và mã chỉ khớp một phần qua API. Mở chi tiết A101 ở UI BQL và đọc cư dân qua API. | Mã đầy đủ đã chuẩn hóa trả đúng A101 70 m². API tìm theo mã một phần trả rỗng. Danh sách cư dân chỉ thuộc A101. | **PASS** · API Sprint 1, nhóm AC-05/06/09. Browser cũng kiểm tìm theo tiền tố trên UI và mở chi tiết. |
| REG-S2-01 | Kế toán, kỳ 2026-10 và 2026-11 | Sau khi phát hành tháng 10, chuyển tháng 11, xác nhận danh sách rỗng rồi phát hành cho A101. Quay về tháng 10, thử phục hồi sau lỗi mạng, sau đó bấm **Tải lại**. | Tháng 11 hiện đúng một dòng A101 490.000 đ. Tháng 10 gọi lại API đúng kỳ, vẫn có hai khoản với tổng 927.500 đ và giữ nguyên dữ liệu lúc phát hành của A101. | **PASS** · Browser bắt được GET tháng 10 trả 200 và so toàn bộ dữ liệu với lần đọc trước. Ảnh `sprint2-period-reload.png`. |
| REG-S2-02 | BQL, phí thử `S2-UI` | Tạo và sửa loại phí, lưu đơn giá 125.000 đ/căn, sửa thành 126.000 rồi nhập thêm một khoảng hiệu lực chồng lấn. | Tên và giá đã sửa hiện đúng. Khoảng chồng lấn bị từ chối và trường ngày có lỗi. | **PASS** · Browser `TC-S2-11/12`, ảnh `sprint2-config.png`. |
| REG-S2-03 | BQL, kỳ thử 2027-01 và phí `S2-UI` | Tạo kỳ cho A101 và A102. Sửa phạm vi, bỏ A102 và đọc lại. | Kỳ được lưu với đúng phí và phạm vi sau sửa chỉ còn A101. | **PASS** · Browser `TC-S2-13`. |
| REG-S2-04 | Kế toán, cấu hình phí/giá/kỳ | Mở danh mục và kỳ thu. Thử các API ghi cấu hình bị cấm và so dữ liệu trước/sau. | Đọc được, nút ghi bị ẩn, sáu API ghi trả 403 và dữ liệu cấu hình giữ nguyên. | **PASS** · Browser `TC-S2-14`. |
| REG-S2-05 | BQL và Kế toán, tháng 10, `DEMO-AREA` | Chọn kỳ và phí, bấm **Xem trước**, kiểm riêng dòng A101 và đọc danh sách đã phát hành qua API. | A101 có 70 m² × 7.000 đ/m² = 490.000 đ. Xem trước chưa sinh khoản phải thu. | **PASS** · Browser xác nhận số tiền đúng dòng A101 ở hai phiên. API Sprint 2 xác nhận chưa ghi. Ảnh `sprint2-preview.png`. |
| REG-S2-06 | Kế toán, tháng 10, `DEMO-AREA` | Xác nhận phát hành, mở chi tiết A101 và đọc lại danh sách qua API. | Hai khoản, tổng 927.500 đ. A101 lưu 490.000 đ, `UNPAID`, diện tích 70 m² và đơn giá 7.000 đ/m². | **PASS** · Browser và API Sprint 2. Ảnh `sprint2-issued.png`. |
| REG-S2-07 | BQL và Kế toán, cùng kỳ/phí tháng 10 | Sau khi Kế toán phát hành, xác nhận từ bản xem trước cũ còn mở ở BQL. Kiểm thêm gọi đồng thời và gọi lặp qua API trên DB mới. | UI báo đã phát hành và tải lại danh sách. API báo 409 cho lần trùng. Vẫn đúng hai dòng với dữ liệu ban đầu. | **PASS** · Browser `TC-S2-03/05/16` và API Sprint 2 `TC-S2-03/04/05`. Ảnh `sprint2-duplicate.png`. |

Truy vết tại [tiêu chí Sprint 1](../../sprint-1/acceptance-criteria.md), [tiêu chí Sprint 2](../../sprint-2/acceptance.md) và [hồ sơ kiểm thử Sprint 2](../../sprint-2/test-results.md). Kết quả về quyền phát hành, phạm vi và xử lý trùng phản ánh hành vi demo. Các quyết định vẫn theo [Question Log Sprint 1](../../sprint-1/question-log.md) và [Question Log Sprint 2](../../sprint-2/question-log.md).

## Môi trường và tái chạy

- Windows, Git Bash, Docker Desktop ở chế độ Linux, MySQL 8.4.13 tạm riêng cho từng lượt, Python 3.13.11, Node 24.16.0, Playwright 1.65.1. Lượt trình duyệt qua bằng Chrome 158.0.8127.108, đặt `CHROMIUM_EXECUTABLE` tới Chrome. Thử đầu thiếu trình duyệt mặc định của Playwright, dừng sau khi API Sprint 1 qua.
- Dùng lại image `ancu:ci` có label OCI revision đúng SHA ứng dụng và ghi ID trong log. Bỏ qua build lại tại máy. Nếu chưa có image tương ứng, làm theo [hướng dẫn build](../../van-hanh/ci-cd.md#chạy-lại-trên-máy-có-docker). Từ gốc repo, chạy hai lệnh sau với Docker, OpenSSL, curl, Python 3, Node và Playwright đã chuẩn bị. Runner tự tạo tài khoản demo và dọn DB tạm. Đặt `PLAYWRIGHT_MODULE` nếu cài Playwright ngoài thư mục mặc định. Đặt `ANCU_SPRINT2_EVIDENCE` để lưu ảnh.

```bash
bash scripts/smoke-image.sh ancu:ci browser
bash scripts/smoke-image.sh ancu:ci api
```

- Lượt `browser` gồm 8 ca HTTP Sprint 1 và [kịch bản trình duyệt Sprint 2](../../../tests/api/sprint2-browser.mjs). Lượt `api` gồm 8 ca HTTP Sprint 1 và [smoke API Sprint 2](../../../tests/api/test_sprint2.py).

## Hồi quy Sprint 3

Chạy `payments-flow`, `payments-race` và `payments-browser` với `scripts/smoke-image.sh`. Mỗi lượt có DB MySQL riêng. Kiểm A101 thu một phần và thu đủ, quyền đọc/ghi, số tiền vượt nợ, mã yêu cầu lặp, hai phiên ghi cùng lúc và hai biên nhận. Xem [báo cáo Sprint 3](../../sprint-3/test-results.md).

## Việc rà theo sheet

| Mã | Đã đối chiếu | Việc còn lại |
| --- | --- | --- |
| HT.04 | Đã kiểm Dockerfile, quy trình smoke, lượt CI của `e806428` và chạy lại A101 từ image cùng SHA. | Công Minh cung cấp hai sơ đồ, runbook và log/ảnh của HT.04 để Nam đối chiếu nguồn, hướng dẫn cấp tài khoản, quyền truy cập và SHA. Chưa thấy các đầu ra này trên `main` hoặc trong danh sách PR đã kiểm. |
| HT.05 | Đã tìm thấy `tc204RepeatReturnsConflictAndKeepsOriginalRows` trong [ReceivableApiTest](../../../backend/src/test/java/com/example/backend/billing/ReceivableApiTest.java). Lượt MySQL địa phương cũng kiểm gọi lặp trả 409 và danh sách giữ nguyên. | Chấn cung cấp Test Plan, danh sách ca tích hợp, mã ca và log của PR HT.05. Nam rà cách đếm, môi trường và bằng chứng giữ nguyên dữ liệu. Maven riêng của HT.05 chưa chạy lại trong HT.07. |
| HT.10 | [Biên bản Sprint Review 2](../../sprint-2/sprint-review.md) còn là dự thảo. CI của `e806428` đã qua. [Ảnh HT.06](presentation-evidence.md) dùng mốc `1c86dc7` hoặc bản chạy có nguồn được giải thích trong hồ sơ. | Hiển chọn SHA demo chung và ghi link CI, ảnh/log, người tiếp nhận việc chuyển sprint. Nam đối chiếu các bằng chứng cùng SHA sau khi có biên bản cập nhật. |
| HT.11 | Đối chiếu mẫu một dòng của Nam tại [PR #3](https://github.com/chantrangcong0-boop/SE_Project/pull/3). Tài khoản `tnam107` đứng tên 5 commit trong PR, gồm 1 commit merge và 4 commit nội dung về frontend, tích hợp API và chạy kiểm tra local. | Hiển gửi bảng 8 người và quy ước đếm theo SHA chung. Nam rà mẫu vài dòng, kiểm PR/commit/Drive và công thức trước khi chốt. Chưa xác minh tab tổng hợp trên Google Sheets. |

HT.07 đã có checklist, test và minh chứng địa phương. Bước nộp cần commit, push và mở Draft PR bằng tài khoản của Nam, rồi dán link ở cột J của HT.07, HT.07.1 và HT.07.2, chuyển cột I sang **Chờ review** và giao Chấn rà.
