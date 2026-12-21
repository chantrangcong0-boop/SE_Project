# HT3.14 · Bàn giao của Nguyễn Đức Huy

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

Ngày kiểm: **13/12/2026**, UTC+7. Nhánh: `feature/ht3-14-huy`. Mốc nền: `d75d703800838cd210a6f2522dd14959ba0b7f00`, sau PR #43 (HT3.11) và #44 (HT3.13). Áp riêng commit bước 04 `b3a3121ef913160c53aae53b3b472ea5e1076be9` từ Gói D; giữ ghi nhận đồng tác giả theo hướng dẫn bàn giao.

Nguồn yêu cầu: [QĐ-06 và QĐ-09](../../sprint-3/decision-log.md#qd-06), [hợp đồng HT3.14](../../sprint-3/bluemoon-api.md). Tài liệu này ghi kết quả trên nhánh Huy, không thay biên bản cũ hoặc tự xác nhận đã merge.

## Phần đã triển khai

| Phần | Hành vi |
| --- | --- |
| Phương tiện | GET/POST `/api/v1/apartments/{id}/vehicles`; POST `/api/v1/vehicles/{id}/remove`. Xe máy, ô tô, xe đạp; chuẩn hóa biển số, chặn trùng xe đang gửi; xe đạp không bắt buộc biển. Thôi gửi ghi ngày và giữ bản gốc. |
| Quyền | BQL đăng ký/thôi gửi; cả hai vai trò được xem. Không phiên 401, Kế toán ghi 403, request bị chặn giữ dữ liệu. Không mở API xóa xe. |
| Tự đổi mật khẩu | POST `/api/v1/auth/password` với `currentPassword, newPassword`, thành công 204. Cả BQL và Kế toán được tự đổi; kiểm mật khẩu hiện tại và mật khẩu mới khác cũ; thu hồi mọi phiên sau commit, đăng nhập lại bằng mật khẩu mới. DTO che mật khẩu trong `toString()`. |
| Giao diện | Phương tiện trong chi tiết căn hộ ở API-mode; Đổi mật khẩu trong menu tài khoản. Có tải/lỗi/thử lại/rỗng, báo trùng và sai mật khẩu, xác nhận mật khẩu mới; chặn gửi lặp bằng ref, bỏ cập nhật khi component đã đóng. Bảng xe xếp dọc ở mobile, hỗ trợ dark theme. |
| Test quyền | Thêm 4 route × NONE/BQL/ACCOUNTANT = 12 ca vào `PermissionMatrixTest`; ca đổi mật khẩu của cả hai vai trò thực sự thành công 204. Ma trận hiện có tổng 132 ca đạt. |

Tính phí `per_motor/per_car` thuộc HT3.12 của Chấn. HT3.14 dùng bảng vehicles/migration 12–13 đã có, không sửa DB/script/CI hay triển khai online.

## Kết quả đã chạy

| Kiểm | Kết quả |
| --- | --- |
| `backend: .\mvnw.cmd -B verify`, JDK 25.0.5.0.3 | **278/278 đạt**, 0 lỗi, 0 skipped. `VehicleAndPasswordApiTest`: 5 ca đạt; `PermissionMatrixTest`: 132 ca đạt. |
| `frontend: npm.cmd ci` | Đạt. |
| `frontend: npm.cmd test` | **103/103 đạt**, 0 skipped. |
| `npm.cmd run lint -- --deny-warnings` | Đạt, 0 warning/error. |
| `VITE_APARTMENT_DATA_SOURCE=api`, `npm.cmd run build` | Đạt; browser dùng đúng build này. |
| MySQL 8.4.13 riêng + JAR thật, runtime user giới hạn quyền | **13 nhóm SQL/HTTP đạt**. Có kiểm cạnh tranh cùng biển số → 201/409; dữ liệu giữ nguyên khi bị từ chối; token cũ/mật khẩu cũ nhận 401 sau đổi. |
| Playwright/Chromium + frontend/API/MySQL thật | **10 ca đạt**: tạo/trùng/thôi gửi xe, gửi form hai lần chỉ có một POST, lỗi tải/thử lại, mobile/dark, mật khẩu nhập lại/sai hiện tại, đổi mật khẩu hai vai trò và phiên thứ hai bị chặn khi gọi API tiếp. |

[JUnit/frontend](../../sprint-3/evidence/HT3-14-verification-2026-12-13.json) · [MySQL/browser và hash nguồn](../../sprint-3/evidence/HT3-14-mysql-browser-2026-12-13.json).

MySQL dùng datadir và DB mới `an_cu_ht314`, loopback 13321; backend riêng 18088. Nạp 01/02/05/06/07/08/10/12/13 và tài khoản giả với mật khẩu mới riêng. Runtime chỉ có SELECT, UPDATE app_users/apartments (khóa hàng căn hộ), INSERT/UPDATE vehicles; không dùng root để chạy backend. Script nhóm đã có các quyền cần thiết. DB/backend thử đã dừng; không thay dịch vụ hay dữ liệu đang dùng chung.

Ca lỗi tải UI dùng response 503 giả lập một lần; thử lại và các thao tác nghiệp vụ gọi API thật. Trang có dữ liệu cache chưa tự hỏi lại máy chủ, nên ca thu hồi phiên chuyển sang màn Tài khoản để tạo request mới rồi xác nhận về đăng nhập. Các lượt kiểm trước có lỗi cấu hình grant của DB thử và kỳ vọng/selector trong probe; bằng chứng đính kèm là lượt cuối đã đạt. Probe điều phối nằm ngoài repo, không đưa dữ liệu đăng nhập vào PR.

Hash `sourceSha256` tính trên byte ở working tree Windows; `sourceLfSha256` chuẩn hóa CRLF/LF để đối chiếu blob Git. JSON không chứa mật khẩu, token hay BCrypt hash.

## Cách demo phần Huy

1. Đăng nhập BQL → Căn hộ → mở A101 → Phương tiện → Đăng ký xe. Nhập loại, biển số, ngày; Lưu, thấy xe đang gửi.
2. Thử đăng ký lại biển đang dùng: lỗi trùng. Chọn Thôi gửi hôm nay: xe vẫn trong lịch sử, trạng thái Đã thôi gửi.
3. Đăng nhập Kế toán ở phiên khác: xem được xe, không có nút đăng ký/thôi gửi; API ghi bị chặn 403.
4. Menu tài khoản → Đổi mật khẩu: thử sai mật khẩu hiện tại và xác nhận không khớp; sau đó đổi hợp lệ. Đăng nhập lại bằng mật khẩu mới. Phiên khác dùng token cũ nhận 401 ở request tiếp theo.

## Ảnh giao diện

![Phương tiện trên desktop](../../sprint-3/evidence/HT3-14-vehicles-desktop-2026-12-13.png)

![Phương tiện trên mobile dark](../../sprint-3/evidence/HT3-14-vehicles-mobile-dark-2026-12-13.png)

![Form đổi mật khẩu, chưa nhập dữ liệu](../../sprint-3/evidence/HT3-14-change-password-2026-12-13.png)

## Điểm cần thống nhất khi rà

`bluemoon-api.md` viết ngắn “12–72 byte”; validator tài khoản hiện có và bản bàn giao HT3.14 yêu cầu **ít nhất 12 ký tự, tối đa 72 byte UTF-8**, không trim. Nhánh này giữ validator hiện có; mật khẩu Unicode đủ 12 byte nhưng chưa đủ 12 ký tự vẫn nhận 400. Cần Hiển thống nhất cách ghi trong hợp đồng; không tự thay chính sách tài khoản trong bước này.

Hai ghi chú T6 riêng ở working tree được giữ nguyên và không đưa vào commit. PR HT3.14 chờ rà/gộp; không tự merge phần này.
