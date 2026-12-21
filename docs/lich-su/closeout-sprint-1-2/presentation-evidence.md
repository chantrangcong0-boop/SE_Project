# HT.06 · Minh chứng giao diện Sprint 1–2

> **Hồ sơ lịch sử.** Nội dung giữ nguyên tại thời điểm viết. Bản hiện hành: [docs/README](../../README.md).

Phụ trách: Nguyễn Văn Huấn. Người rà: Trần Thái Minh. Ngày lập: 05/12/2026, cập nhật 06/12/2026.

**Trạng thái: chờ rà.** Đã có đủ ảnh đăng nhập, tra căn hộ, cư dân và khoản phải thu,
cùng một ảnh đối chiếu quyền (7 ảnh), đã tải lên [thư mục Drive `evidence`](https://drive.google.com/drive/folders/1vhxwN5f2X53EtFmRq0PwdBThWcMOZXG-).

## Nguồn và phạm vi

| Nhóm ảnh | Nguồn | Môi trường |
| --- | --- | --- |
| `04`–`06` (khoản phải thu) | Artifact `sprint-2-demo` của [CI run 46608622142](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/46608622142), chạy ngày 01/12/2026, kết quả thành công. Commit `1c86dc742b59d8e68eb8170fad620cb0d744a0bb` | GitHub Actions: image build từ commit trên, MySQL 8.4 tạm, Chromium chạy [kịch bản trình duyệt](../../../tests/api/sprint2-browser.mjs). Ảnh chụp toàn trang |
| `01`–`03`, `07` (đăng nhập, căn hộ, cư dân) | Người phụ trách chụp thủ công ngày 06/12/2026 | MySQL 8.4 tạm trong Docker trên máy cá nhân, nạp seed `02`, `06`, `07`; backend chạy file build ngày 01/12/2026 từ `c87b648`; giao diện chạy `npm run dev` ở chế độ `api` trên nhánh dựa trên `1c86dc7`. Hai commit không khác nhau ở `backend/`, `frontend/`, `database/`, chỉ khác tài liệu và rule |

Dữ liệu là dữ liệu giả từ seed `02` và `06`. Artifact `sprint-2-demo` trên GitHub hết hạn
ngày 15/12/2026.

## Danh sách ảnh

| Ảnh | Màn hình | Vai trò | Thao tác | Kết quả đã thấy | Mã ca | Commit | Link Drive |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `HT-06_A101_01` | Đăng nhập | BQL | Mở ứng dụng, nhập `demo_bql` và mật khẩu, chụp trước khi bấm **Đăng nhập** | Ô Tài khoản có `demo_bql`; mật khẩu được che bằng dấu chấm. Vai trò hiện ở ảnh `02` | [TC-S1-01](../../sprint-1/test-results.md#tc-s1-01) | `1c86dc7` (xem nhóm `01`–`03`) | [Mở ảnh](https://drive.google.com/file/d/19bElMLjUGKv_lp1Ux9nURCuIrLgnj-xm/view?usp=drivesdk) |
| `HT-06_A101_02` | Tra căn hộ | BQL | Mở **Căn hộ**, nhập `A101`, bấm **Tìm kiếm** | "1 kết quả cho “A101”": A101, 70 m², mã hồ sơ #101. Góc phải là `demo_bql`, Ban quản lý | [TC-S1-05](../../sprint-1/test-results.md#tc-s1-05) | `1c86dc7` (xem nhóm `01`–`03`) | [Mở ảnh](https://drive.google.com/file/d/1tEUwe2gFI1jwZBeTAFZ0GQNsrS0gdCP8/view?usp=drivesdk) |
| `HT-06_A101_03` | Chi tiết A101 và cư dân | Kế toán | Đăng nhập `demo_ketoan`, mở chi tiết A101 | A101, 70 m², 2 người. Danh sách có `Cư dân mẫu A101-01` (#1001) và `Cư dân mẫu A101-02` (#1002). Góc phải là `demo_ketoan`, Kế toán. Không có nút **Sửa diện tích** và **Xóa căn hộ** | [TC-S1-02](../../sprint-1/test-results.md#tc-s1-02), [TC-S1-06](../../sprint-1/test-results.md#tc-s1-06), [TC-S1-09](../../sprint-1/test-results.md#tc-s1-09) | `1c86dc7` (xem nhóm `01`–`03`) | [Mở ảnh](https://drive.google.com/file/d/1zRZ06ISLpt0kG_Ah1QFaoqLkMyv1q-qI/view?usp=drivesdk) |
| `HT-06_A101_04` | Bản tính trước | Kế toán | **Khoản phải thu**, chọn kỳ `2026-10` và phí `DEMO-AREA`, bấm **Xem trước** | 7.000 đ/m², ngày áp giá 01/12/2026; A101 70 m² là 490.000 đ; A102 62,5 m² là 437.500 đ; tổng 927.500 đ; kỳ chưa có khoản đã phát hành | [TC-S2-03](../../sprint-2/test-results.md#tc-s2-03) | `1c86dc7` | [Mở ảnh](https://drive.google.com/file/d/1DUv_WZMTEmNsUcoTsCtScVzllGPPVFKY/view?usp=drivesdk) |
| `HT-06_A101_05` | Khoản phải thu đã phát hành, có chú thích | Kế toán | Bấm **Phát hành khoản phải thu**, xác nhận, mở **Chi tiết A101** | 2 khoản, tổng 927.500 đ; A101 490.000 đ, chưa thanh toán; số liệu lưu lúc phát hành | [TC-S2-03](../../sprint-2/test-results.md#tc-s2-03), [TC-S2-16](../../sprint-2/integration.md#kết-quả) | `1c86dc7` | [Mở ảnh](https://drive.google.com/file/d/1XXtIKbTw7hAyYigUotDOp2OQT_mxs3ZO/view?usp=drivesdk) · [ảnh gốc](https://drive.google.com/file/d/14VLW5oB3JUc9dlvK0Qg32D35X8jsCuK-/view?usp=drivesdk) |
| `HT-06_A101_06` | Phát hành lặp | BQL | Xác nhận phát hành từ bản tính còn mở sau khi Kế toán đã phát hành | Thông báo khoản phải thu đã được phát hành; danh sách vẫn có 2 khoản, tổng 927.500 đ | [TC-S2-05](../../sprint-2/test-results.md#tc-s2-05), [TC-S2-16](../../sprint-2/integration.md#kết-quả) | `1c86dc7` | [Mở ảnh](https://drive.google.com/file/d/1P8wfTSVn9XX3fh9aEhyT9-0tm4C-J4uc/view?usp=drivesdk) |
| `HT-06_A101_07` | Chi tiết A101 (đối chiếu quyền với ảnh `03`) | BQL | Đăng nhập `demo_bql`, mở chi tiết A101 | Cùng dữ liệu với ảnh `03` (70 m², 2 cư dân). Góc phải là `demo_bql`, Ban quản lý. Có nút **Sửa diện tích**, **Xóa căn hộ** và dòng "Chỉ có thể xóa căn hộ chưa có cư dân." | [TC-S1-02](../../sprint-1/test-results.md#tc-s1-02) | `1c86dc7` (xem nhóm `01`–`03`) | [Mở ảnh](https://drive.google.com/file/d/184PPr9dM1D4jyj0YOVNJNUbigMAfdxdO/view?usp=drivesdk) |

Ảnh `01`–`03` và `07` có thanh trình duyệt, nên chụp thấy địa chỉ `localhost:5173`. Ảnh `01`
cho thấy trang đăng nhập của chế độ `api`, không phải chế độ mô phỏng (mock).

## Chú thích ảnh `HT-06_A101_05`

Khung đỏ và số được vẽ thêm sau khi chụp, nội dung giao diện giữ nguyên. Ảnh gốc là
`HT-06_A101_05_goc`.

| Số | Vùng khoanh | Ý nghĩa |
| --- | --- | --- |
| 1 | 490.000 đ | Số phải thu riêng của A101: 70 m² × 7.000 đ/m² |
| 2 | Tổng phải thu của kỳ: 927.500 đ | Tổng cả kỳ: A101 490.000 đ + A102 437.500 đ. Lúc chụp, kỳ `2026-10` mới phát hành phí `DEMO-AREA` |
| 3 | Dữ liệu lúc phát hành | Theo diện tích, 70 m², 7.000 đ/m², phát hành lúc 15:39 ngày 01/12/2026, tài khoản #2 (`demo_ketoan` trong tài khoản mẫu). Việc giữ nguyên số liệu khi diện tích hoặc giá đổi về sau được kiểm ở [TC-S2-03](../../sprint-2/test-results.md#tc-s2-03), không thể hiện trong ảnh |

## Chỗ người xem có thể hiểu nhầm

| Màn hình | Hiện tượng | Cách gặp lại |
| --- | --- | --- |
| Chi tiết khoản phải thu | "Người phát hành" chỉ hiện `Tài khoản #2`, không hiện tên hay vai trò | Phát hành rồi mở **Chi tiết A101** |
| Danh sách khoản phải thu | "Tổng phải thu của kỳ" cộng mọi loại phí đã phát hành và không đổi theo bộ lọc. Nếu phát hành thêm `DEMO-FIXED` cho A101 (120.000 đ), tổng sẽ là 1.047.500 đ | Phát hành hai loại phí trong cùng kỳ, rồi lọc danh sách |
| Phát hành lặp (`HT-06_A101_06`) | Thông báo vẫn ghi "Hệ thống đang tải lại danh sách kỳ" dù danh sách bên dưới đã hiện | Xem trước ở hai phiên, một phiên phát hành, phiên còn lại xác nhận |
| Ảnh `05` và `06` | Phía trên thanh menu trái có một mảng trống. Có thể do chụp toàn trang khi trang đã cuộn; chưa kiểm lại trên trình duyệt | Chưa xác định |

## Việc còn lại

- [x] Chụp `HT-06_A101_01`, `02`, `03` và `07` trên bản chạy chế độ `api`.
- [x] Tải 7 ảnh PNG và ảnh gốc `HT-06_A101_05_goc` lên Drive, điền cột Link Drive.
- [ ] Mở PR `HT.06 · Minh chứng UI Sprint 1–2` và gửi Trần Thái Minh rà.
- [ ] Trần Thái Minh mở từng link và đối chiếu: số tiền A101, tổng kỳ, dữ liệu lúc phát hành.
- [ ] Nếu HT.10 chọn mã commit demo khác `1c86dc7`, chụp lại cả bộ trên commit đó.
