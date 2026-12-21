# Kết quả kiểm thử Sprint 2

Lượt kiểm lại ngày **30/11/2026** qua **83 test backend**, **38 test frontend**, lint và build API. Bộ nhanh chạy trên H2, smoke test HTTP và Chromium chạy image thật với MySQL 8.4 riêng cho từng lượt. [Kết quả tích hợp](integration.md#kết-quả) · [Workflow phát hành](https://github.com/chantrangcong0-boop/SE_Project/actions/workflows/ci-cd.yml)

## Kết quả theo ca

| Ca | Dữ liệu và bước chạy | Mong đợi | Thực tế |
| --- | --- | --- | --- |
| <a id="tc-s2-01"></a>TC-S2-01 | Gọi công thức `fixed` với 120.000, 93.000, thiếu giá, giá 0. Phát hành phí cố định cho A101 trên MySQL. | Hai giá hợp lệ cho đúng số tiền. Thiếu/sai bị từ chối. | **Pass.** A101 lưu 120.000, diện tích null. [Unit test](../../backend/src/test/java/com/example/backend/billing/FeeCalculationTest.java) |
| <a id="tc-s2-02"></a>TC-S2-02 | Gọi công thức `per_m2` với 70 × 7.000 và 62,50 × 4.000, thiếu/0 diện tích, số lẻ VNĐ. | 490.000, 250.000. Lỗi chỉ đúng trường. | **Pass.** [Unit test](../../backend/src/test/java/com/example/backend/billing/FeeCalculationTest.java) |
| <a id="tc-s2-03"></a>TC-S2-03 | Preview rồi phát hành kỳ 2026-10 phí diện tích. Tra cứu hai kỳ. Sửa diện tích/giá gốc trong ca H2. | A101 490.000 ở preview, API và DB. Snapshot cũ giữ nguyên. Kỳ 2 rỗng trước khi phát hành riêng. | **Pass.** Preview tổng 927.500, DB lưu hai khoản diện tích, A101 70,00 × 7.000 = 490.000, `UNPAID`. |
| <a id="tc-s2-04"></a>TC-S2-04 | Gọi phát hành lần hai cùng kỳ–phí, rồi phát hành cặp của một kỳ khác. | 409 và bản ghi gốc nguyên vẹn, kỳ khác có thể ghi. | **Pass** trên H2 và MySQL. |
| <a id="tc-s2-05"></a>TC-S2-05 | Đồng bộ hai phiên BQL/Kế toán để gọi cùng lúc. Thử chèn lại chính dòng A101 qua SQL MySQL. | Chỉ một yêu cầu thành công và DB từ chối khóa trùng. | **Pass.** HTTP 201/409, MySQL trả 1062 cho `uq_receivables_target`, hai dòng gốc giữ nguyên. |
| <a id="tc-s2-06"></a>TC-S2-06 | Gọi phát hành với BQL/Kế toán, không có phiên và vai trò thử `OTHER` trong H2. | Hai vai trò demo có quyền, phiên thiếu/sai quyền trả 401/403. | **Pass.** Hai tài khoản demo đăng nhập/phát hành qua HTTP thật. Vai trò `OTHER` được kiểm thử trong bộ tự động. Quyền ghi cấu hình thuộc 2.4.4. |
| <a id="tc-s2-07"></a>TC-S2-07 | Gửi kỳ 0, thiếu loại phí, cặp chưa cấu hình, kỳ đóng, phí ngừng, cặp không có căn hộ và truy vấn kỳ không tồn tại. | 400/404/409 phù hợp, không lưu. | **Pass** trên H2. HTTP thật cũng xác nhận kỳ 0 trả 400 và không ghi dữ liệu. |
| <a id="tc-s2-08"></a>TC-S2-08 | Kết thúc hiệu lực giá demo trước ngày phát hành, rồi thêm hai giá đang hiệu lực. | 409 `RATE_NOT_EFFECTIVE` hoặc `RATE_AMBIGUOUS`, không lưu. | **Pass** trên H2. |
| <a id="tc-s2-09"></a>TC-S2-09 | Đặt 7.001 đ/m² để A101 hợp lệ nhưng A102 có lẻ VNĐ. Xem trước, sau đó gọi phát hành. | Lỗi gắn A102, phát hành dừng cả tập. | **Pass.** Preview chỉ rõ A102, issue 409 và 0 khoản mới trên H2. |
| <a id="tc-s2-10"></a>TC-S2-10 | Xóa A101 đang có liên kết tính phí. | 409 và giữ lại hồ sơ. | **Pass** trên H2. |

TC-S2-03–10 có các ca trong [ReceivableApiTest](../../backend/src/test/java/com/example/backend/billing/ReceivableApiTest.java). [TC-S2-11–17](integration.md#kết-quả) bổ sung cấu hình, quyền và luồng UI → API → MySQL.

| Ca | Dữ liệu và bước chạy | Thực tế |
| --- | --- | --- |
| <a id="tc-s2-18"></a>TC-S2-18 | Sửa phạm vi bằng BQL, thử bằng Kế toán, dùng phiên bản cũ, cạnh tranh với phát hành và thử sửa sau khi đã phát hành một loại phí. | **Pass.** BQL sửa được khi đủ điều kiện. Kế toán nhận 403. Phiên bản cũ và các kỳ khóa trả 409. Sau khi phạm vi đổi, bản tính trước đã cũ bị từ chối. |
| <a id="tc-s2-19"></a>TC-S2-19 | Sửa giá đã phát hành và thử mốc kết thúc trước ngày áp giá, sau đó dùng mốc hợp lệ với giá mới. | **Pass.** Thay giá và mốc sai bị chặn. Mốc hợp lệ và giá mới được lưu. A101 giữ snapshot 490.000 đ của lần phát hành cũ. |
| <a id="tc-s2-20"></a>TC-S2-20 | BQL thử xóa A102 thuộc kỳ thu. Đưa phản hồi khoản phải thu sai định dạng vào trình duyệt, rồi thử tải lại. Đăng xuất và gọi API bằng token cũ. | **Pass.** UI báo đúng lỗi xung đột, hiển thị lỗi dữ liệu có thể thử lại, và API trả 401 cho token đã thu hồi. [Kịch bản Chromium](../../tests/api/sprint2-browser.mjs) |

## Kiểm tra theo vai trò

| Hành động | BQL mong đợi / thực tế | Kế toán mong đợi / thực tế | Minh chứng hoặc vướng mắc |
| --- | --- | --- | --- |
| Đọc khoản phải thu theo kỳ | Cho phép / HTTP 200 | Cho phép / HTTP 200 | [TC-S2-03](#tc-s2-03) |
| Xem trước và phát hành | Cho phép trong demo / HTTP 200, 201 trong các lần thử | Cho phép trong demo / HTTP 200, 201 trong các lần thử | [TC-S2-05](#tc-s2-05) · [TC-S2-06](#tc-s2-06) |
| Ghi danh mục và đơn giá | Cho phép / UI lưu và đọc lại, API 201/200 | Từ chối / UI không hiện nút ghi, API 403 | [TC-S2-11/12/14](integration.md#kết-quả). Dữ liệu cấu hình giữ nguyên khi Kế toán gọi ghi. |
| Tạo kỳ | Cho phép / UI tạo và đọc lại, API 201 | Từ chối / UI không hiện nút tạo, API 403 | [TC-S2-13/14](integration.md#kết-quả). |
| Sửa phạm vi kỳ mở trước lần phát hành đầu tiên | Cho phép trong demo / API 200 | Từ chối / API 403 | [TC-S2-18](#tc-s2-18). |
| Phê duyệt, đóng hoặc mở lại kỳ, hủy và phát hành lại | Pending / Blocked | Pending / Blocked | Chờ [Q-S2-04](question-log.md#q-s2-04) và [Q-S2-06](question-log.md#q-s2-06). |

Các quyền ngoài phạm vi demo được ghi trong Question Log. [Bảng truy vết](traceability.md)

## Dữ liệu MySQL kiểm tra trực tiếp

| Kỳ | Phí | Căn hộ | Diện tích m² | Đơn giá VNĐ | Phải thu VNĐ | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-10 | DEMO-AREA | A101 | 70,00 | 7.000 | 490.000 | UNPAID |
| 2026-10 | DEMO-AREA | A102 | 62,50 | 7.000 | 437.500 | UNPAID |
| 2026-10 | DEMO-FIXED | A101 | — | 120.000 | 120.000 | UNPAID |
| 2026-11 | DEMO-AREA | A101 | 70,00 | 7.000 | 490.000 | UNPAID |

Migration 05 và seed 06 chạy sau 01/02 trên MySQL. Kiểm tra `information_schema.table_constraints` thấy ba FK, hai CHECK, PK và unique nghiệp vụ trên `receivables`. Gửi lại cùng dòng A101 bằng SQL bị chặn, số dòng phí diện tích của kỳ 2026-10 vẫn là 2.

## Tái chạy

1. Chạy `mvnw.cmd -B verify` từ thư mục `backend` để nhận báo cáo Surefire.
2. Build image theo [hướng dẫn CI/CD](../van-hanh/ci-cd.md#chạy-lại-trên-máy-có-docker).
3. Tại gốc repo chạy `bash scripts/smoke-image.sh ancu:ci`. Runner tạo DB riêng, chạy smoke test trên loopback và dọn container cùng dữ liệu phát hành mẫu sau khi kết thúc.
