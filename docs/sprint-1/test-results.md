# Kết quả kiểm thử Sprint 1

Đối chiếu ngày 30/11/2026 trên bản chạy `64095b4`, với Spring Boot, MySQL 8.4 tạm và Chromium. Maven ghi **83/83** cho toàn backend, gồm **49** ca AuthFlow và **8** ca ApartmentApi. Frontend **38/38**, lint và build đạt. Smoke Sprint 1 chạy **8/8** ca HTTP, sau đó suite Chromium chạy trên cùng DB demo cô lập. Các số toàn repo có chứa ca Sprint 2. [Lệnh tái chạy](integration.md#s1-run)

## Bằng chứng theo ca

| TC | Đối chiếu kết quả và liên kết kiểm thử | Tiêu chí |
| --- | --- | --- |
| <a id="tc-s1-01"></a>TC-S1-01 · Đăng nhập | Cả hai tài khoản nhận đúng vai trò. Sai mật khẩu hoặc tên tài khoản nhận lỗi chung. Thiếu hoặc để trống trường nhận `400` và không có token. [AuthFlowTest](../../backend/src/test/java/com/example/backend/auth/AuthFlowTest.java#L70) · [Smoke HTTP](../../tests/api/test_sprint1.py#L63) | [AC-01.1–01.4](acceptance-criteria.md#us-01) |
| <a id="tc-s1-02"></a>TC-S1-02 · Quyền | Các API đọc và thao tác ghi căn hộ yêu cầu phiên. Hai vai trò đọc được. Kế toán PATCH A101 nhận `403`, dữ liệu căn hộ và cư dân giữ nguyên. Chromium bổ sung xác nhận không có nút Thêm, Sửa hoặc Xóa căn hộ cho Kế toán. [HTTP](../../tests/api/test_sprint1.py#L76) · [AuthFlowTest](../../backend/src/test/java/com/example/backend/auth/AuthFlowTest.java#L232) | [AC-02.1–02.5](acceptance-criteria.md#us-02) |
| <a id="tc-s1-03"></a>TC-S1-03 · Đăng xuất và hết hạn | Chromium về màn hình login, token vừa đăng xuất nhận `401`. MockMvc xác nhận token của phiên khác vẫn dùng được, kiểm thêm hết hạn và thay đổi trạng thái tài khoản. [Chromium](../../tests/api/sprint2-browser.mjs#L330) · [AuthFlowTest](../../backend/src/test/java/com/example/backend/auth/AuthFlowTest.java#L195) | [AC-03.1–03.2](acceptance-criteria.md#us-03) |
| <a id="tc-s1-04"></a>TC-S1-04 · Danh sách căn hộ | Cả hai vai trò thấy A101, A102, B201 trên seed chuẩn. Ca bổ sung trên MySQL tạm trống xác nhận API `200 []` và màn hình **Danh sách căn hộ đang trống**. [HTTP](../../tests/api/test_sprint1.py#L90) · [UI rỗng](../../frontend/src/pages/ApartmentListPage.jsx#L148) · [Cách kiểm lại](#s1-extra) | [AC-04.1–04.2](acceptance-criteria.md#us-04) |
| <a id="tc-s1-05"></a>TC-S1-05 · Tìm theo mã | HTTP xác nhận A101, khoảng trắng/hoa thường, mã trống, Z999 và A10. Chromium bổ sung cho Tìm nhanh xác nhận A10 không khớp và ` a101 ` mở đúng căn. Kịch bản browser chính kiểm tra **bộ lọc bảng** với A10 trả hai căn. [HTTP](../../tests/api/test_sprint1.py#L97) · [Chromium](../../tests/api/sprint2-browser.mjs#L82) · [Cách kiểm lại](#s1-extra) | [AC-05.1–05.5](acceptance-criteria.md#us-05) |
| <a id="tc-s1-06"></a>TC-S1-06 · Chi tiết căn hộ | A101 trả ID 101 và 70 m², ID 999 trả `404 APARTMENT_NOT_FOUND`. MockMvc kiểm tra thêm ID sai định dạng và ID không dương. [HTTP](../../tests/api/test_sprint1.py#L107) · [ApartmentApiTest](../../backend/src/test/java/com/example/backend/apartment/ApartmentApiTest.java#L102) | [AC-06.1–06.2](acceptance-criteria.md#us-06) |
| <a id="tc-s1-07"></a>TC-S1-07 · Tạo căn hộ | Ca Java tạo căn với mã chuẩn hóa và đọc lại, từ chối mã trùng. HTTP bổ sung xác nhận POST mã trắng, thiếu diện tích, diện tích 0 hoặc sai kiểu bị từ chối và không sinh hồ sơ đối chứng. [ApartmentApiTest](../../backend/src/test/java/com/example/backend/apartment/ApartmentApiTest.java#L127) · [Cách kiểm lại](#s1-extra) | [AC-07.1–07.4](acceptance-criteria.md#us-07) |
| <a id="tc-s1-08"></a>TC-S1-08 · Sửa diện tích | Ca Java đọc lại diện tích sau PATCH, từ chối diện tích thiếu/sai, đổi mã và giá trị ngoài giới hạn. HTTP bổ sung cập nhật A101 thành 71,25 m², đọc lại cùng mã/cư dân, kiểm tra A102 giữ nguyên, khôi phục A101 về 70 m² và kiểm PATCH ID 999 trả `404`. [ApartmentApiTest](../../backend/src/test/java/com/example/backend/apartment/ApartmentApiTest.java#L127) · [Cách kiểm lại](#s1-extra) | [AC-08.1–08.5](acceptance-criteria.md#us-08) |
| <a id="tc-s1-09"></a>TC-S1-09 · Cư dân theo căn | A101 có `1001`, `1002`, A102 trả `[]`, B201 chỉ có `1003`. Căn không tồn tại trả `404` ở endpoint cư dân. [HTTP](../../tests/api/test_sprint1.py#L114) · [ApartmentApiTest](../../backend/src/test/java/com/example/backend/apartment/ApartmentApiTest.java#L84) | [AC-09.1–09.3](acceptance-criteria.md#us-09) |
| <a id="tc-s1-10"></a>TC-S1-10 · Xóa có điều kiện | BQL xóa căn mới chưa có cư dân, căn đã có cư dân nhận `409`, Kế toán nhận `403`. Sau Sprint 2, căn thuộc phạm vi tính phí nhận `409 APARTMENT_HAS_BILLING_TARGETS`, UI hiển thị lý do. [ApartmentApiTest](../../backend/src/test/java/com/example/backend/apartment/ApartmentApiTest.java#L127) · [ReceivableApiTest](../../backend/src/test/java/com/example/backend/billing/ReceivableApiTest.java#L219) · [Chromium](../../tests/api/sprint2-browser.mjs#L330) | [UC-S1-07](use-cases.md#uc-s1-07) · [BR-S1-09](business-rules.md#br-s1-09) |
| <a id="tc-s1-11"></a>TC-S1-11 · Hồi quy UI | Adapter gửi đúng request và từ chối DTO sai, giữ lỗi API thay vì hiển thị mock. Chromium kiểm tra dữ liệu lỗi, tải lại sau sự cố, focus sau hủy biểu mẫu diện tích và Escape đóng Tìm nhanh. [Test adapter](../../frontend/src/api/apartmentApiAdapter.test.js#L70) · [Chromium](../../tests/api/sprint2-browser.mjs#L74) | [T8 tích hợp](integration.md#s1-implementation) |

<a id="s1-extra"></a>

## Tái hiện các kiểm tra bổ sung

Các kiểm tra bổ sung dùng DB demo tạm. Dùng [hợp đồng API](apartment-api.md) để lặp các request và đối chiếu status, payload cùng lần đọc lại.

- Đăng nhập Kế toán, mở A101 bằng Tìm nhanh và kiểm các nút quản lý căn hộ. Nhập `A10` vào Tìm nhanh để kiểm trạng thái không khớp, rồi thử ` a101 ` để mở đúng hồ sơ.
- Dựng schema demo có tài khoản nhưng chưa nạp hồ sơ căn hộ. Đăng nhập, mở Căn hộ và đối chiếu `200 []` với trạng thái danh sách trống.
- Trên bản demo chuẩn, thử POST mã trắng, thiếu diện tích, diện tích 0, rồi diện tích dạng chuỗi. Đọc lại theo mã thử để xác nhận hồ sơ chưa được tạo. Dùng PATCH ID `999` với diện tích hợp lệ để đối chiếu `404`.
- Đọc diện tích và cư dân A101 cùng hồ sơ A102 trước khi PATCH A101. Đọc lại cả ba khi PATCH thành công, sau đó khôi phục diện tích seed trong DB thử.

<a id="s1-us10-11"></a>

## US-10–11 · Kết quả Sprint 3 và đối chiếu v2

### Kiểm lại ngày 21/12/2026 tại `345bba8`

- Họ tên chỉ gồm U+00A0 trả 400 khi thêm và khi sửa (AC-10.2, AC-11.2, đã sửa ở E-22).
- Hai phiên cùng sửa một cư dân: phiên lưu sau nhận 409 `STALE_DATA`, hồ sơ giữ thay đổi của phiên trước (đã sửa ở E-06).

Phần dưới là kết quả của mốc trước, giữ để đối chiếu.

### Đối chiếu ngày 20/12/2026 trên `release/v2.0` tại `b5d104d` (E-32, CX-16-03)

- **US-10 đạt một phần theo các AC đã kiểm.** BQL thêm được cư dân vào căn tồn tại. AC-10.2 còn lọt họ tên chỉ gồm dấu cách không ngắt. Đây là kết luận đối chiếu AC tại mốc trên.
- **US-11 không đạt theo rà soát đợt 2.** Ngoài lỗi tương tự ở AC-11.2 (CX-1-04, E-22), thao tác sửa chưa kiểm tra phiên bản hồ sơ. Một phiên cũ có thể ghi đè thay đổi mới (CX-1-01, CX-7-04, E-06). Cần kiểm lại sau khi nhóm chốt QĐ-V2-07 và triển khai cơ chế xử lý.
- **Kiểm tra lại trên H2.** Trong thư mục `backend`, chạy `.\mvnw.cmd -B "-Dtest=ResidentApiTest,ResidentRecordsApiTest" test`. Cả 28 ca đạt, gồm `unauthenticatedWritesReturn401` và `accountantCannotWriteResidents`. Bộ kiểm thử này chưa bắt được hai trường hợp khoảng trắng dưới đây.

**Cách tái hiện CX-1-04** trên dữ liệu thử riêng của `ResidentApiTest`, dùng quyền BQL. Gửi `{"fullName":"\u00a0"}` cho từng yêu cầu. Kiểm tra cả mã phản hồi và họ tên trả về.

| Tiêu chí | Yêu cầu | Mong đợi | Quan sát bằng MockMvc và H2 |
| --- | --- | --- | --- |
| AC-10.2 | `POST /api/v1/apartments/101/residents` | 400, không thêm | 201, trả về tên chỉ có U+00A0 |
| AC-11.2 | `PATCH /api/v1/residents/1002` | 400, giữ tên cũ | 200, trả về tên chỉ có U+00A0 |

### Bằng chứng lịch sử của Sprint 3

US-10 và US-11 chờ quyết định Q-02 nên chưa làm trong Sprint 1. Chức năng được làm ở Sprint 3 qua HT3.05 ([PR #37](https://github.com/chantrangcong0-boop/SE_Project/pull/37)) và kiểm bằng [`ResidentApiTest`](../../backend/src/test/java/com/example/backend/apartment/ResidentApiTest.java). Các ca dưới đây đạt trên CI `main` tại `29df9fd` ([run 49246499697](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/49246499697)), trừ hai ca đánh dấu "mới" được thêm cùng bản cập nhật này và đạt khi chạy local ngày 14/12/2026 (14/14 ca của lớp).

| AC | Ca kiểm | Kết quả |
| --- | --- | --- |
| [AC-10.1](acceptance-criteria.md#ac-10-1) | `bqlCanCreateAndEditResident` | 201, hồ sơ mới gắn A101, số cư dân tăng đúng 1 |
| [AC-10.2](acceptance-criteria.md#ac-10-2) | `validatesResidentInput` | Họ tên rỗng hoặc chỉ có khoảng trắng trong dữ liệu thử trả 400 |
| [AC-10.3](acceptance-criteria.md#ac-10-3) | `missingResourcesReturn404` | Thêm vào căn 999 trả 404 |
| [AC-10.4](acceptance-criteria.md#ac-10-4) | `sameFullNameCreatesSeparateResidents` (mới) | Hai lần thêm trùng họ tên đều 201, A101 có 3 hồ sơ cùng tên |
| [AC-11.1](acceptance-criteria.md#ac-11-1) | `bqlCanCreateAndEditResident` | 200, họ tên mới được lưu, số điện thoại giữ nguyên |
| [AC-11.2](acceptance-criteria.md#ac-11-2) | `validatesResidentInput`, `patchRejectsExplicitNullNameAndHead` | Họ tên rỗng hoặc null trả 400, hồ sơ giữ nguyên |
| [AC-11.3](acceptance-criteria.md#ac-11-3) | `missingResourcesReturn404` | Sửa cư dân 9999 trả 404 |
| [AC-11.4](acceptance-criteria.md#ac-11-4) | `patchCannotChangeApartment` (mới) | Gửi `apartmentId` khi sửa trả 400, cư dân vẫn thuộc A101 |

<a id="s1-gaps"></a>

## Khoảng trống và bằng chứng lịch sử

- **AC-05.3/05.5** có bằng chứng tra cứu chính xác ở API. Tìm nhanh thực hiện khi có mã, còn bộ lọc dành cho bảng hỗ trợ mã một phần và dùng ô trống để xóa bộ lọc. [Q-08](question-log.md#q-08)
- **AC-10.1–10.4 và AC-11.1–11.4** không có kết quả trong Sprint 1 vì chờ [Q-02](question-log.md#q-02). Kết quả sau khi làm ở Sprint 3 ở [mục trên](#s1-us10-11).
- Kết quả lịch sử 16–17/11/2026 vẫn dùng để đối chiếu bàn giao. [T6 test](../lich-su/sprint-1/kiem-thu-dang-nhap-t6.md) · [T6 HTTP](../lich-su/evidence/t6-http-2026-11-16.json) · [T8 local API](../lich-su/evidence/t8-local-real-api-2026-11-17.json)
