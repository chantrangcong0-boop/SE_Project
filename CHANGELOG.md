# Nhật ký thay đổi · bản 2.0

File này ghi lại bản 2.0 đã sửa những gì so với bản 1.0 và vì sao phải sửa.

- **Bản 1.0** là commit `cf37e28` trên nhánh `main`. Nhánh `main` giữ nguyên làm bản nộp v1, không sửa thêm.
- **Bản 2.0** được phát triển trên nhánh `release/v2.0`. Mọi thay đổi đi qua pull request, có test và CI.
- Số liệu đối chiếu GitHub ngày 21/12/2026, tại `release/v2.0` commit `03e1643`, sau [#165](https://github.com/chantrangcong0-boop/SE_Project/pull/165) (F-10). Chỉ tính các việc có mã đã merge ở mục 5; PR còn mở không tính. Bản 2.0 chưa chốt.

## 1. Tóm tắt

Mục 5 ghi nhận **90 việc có mã đã merge** qua các PR từ [#64](https://github.com/chantrangcong0-boop/SE_Project/pull/64) đến [#165](https://github.com/chantrangcong0-boop/SE_Project/pull/165): 59 việc từ đợt review chéo (mã `A`–`D`), 30 việc từ đợt kiểm thử tự động (mã `E`) và 1 việc đợt 3 (`F-10`). Mốc phân công đợt 3 có 89 việc A–E; F-10 đã merge sau mốc đó nên tổng tăng lên 90.

Ngoài tổng trên, mục 5 giữ 8 dòng không gắn mã: [#111](https://github.com/chantrangcong0-boop/SE_Project/pull/111) (tài liệu) và 7 PR sửa bổ sung [#158](https://github.com/chantrangcong0-boop/SE_Project/pull/158)–[#164](https://github.com/chantrangcong0-boop/SE_Project/pull/164). Các PR tổng hợp tài liệu như F-12 trong [#157](https://github.com/chantrangcong0-boop/SE_Project/pull/157) và việc kiểm lại F-11 không tính là lỗi đã sửa trong tổng này.

| Mức | Số việc | Ý nghĩa |
|---|---|---|
| P0 | 3 | Chặn demo, hỏng dữ liệu, sai tiền, lộ dữ liệu hoặc sai phân quyền |
| P1 | 18 | Chức năng chính chạy sai |
| P2 | 47 | Ca biên, thông báo sai, tài liệu lệch code |
| P3 | 19 | Lỗi nhỏ về giao diện hoặc hiển thị |
| Test | 2 | Bổ sung test, không sửa hành vi |
| Gợi ý | 1 | Cải thiện trải nghiệm do người review đề xuất |

Đợt review chéo không còn việc chưa merge. Đợt kiểm thử còn 2 việc E-18, E-19; đợt 3 còn 9 việc F-01 đến F-09 chưa merge, xem [mục 6](#6-chưa-làm-và-giới-hạn-đã-biết). F-11 còn cần bằng chứng chạy lại ca gốc; số việc đã merge không đồng nghĩa mọi lỗi CX đã được kiểm lại hoặc đã hết hoàn toàn.

## 2. Vì sao có bản 2.0

Sau khi nộp v1, nhóm 8 người review chéo toàn bộ repo tại commit `cf37e28`:

1. **Chia vùng và cặp.** Repo được chia thành 7 vùng (tài khoản, cư dân, phí, thu tiền, báo cáo, vận hành, giao diện). Mỗi vùng có 2 người kiểm độc lập rồi kiểm chéo kết quả của nhau.
2. **Ghi phát hiện.** Mỗi phát hiện có mã `V<vùng>-<người>-<số>` (ví dụ `V4-huan-01`), mức P0–P3, cách tái hiện và bằng chứng.
3. **Gộp thành việc.** Phát hiện trùng được gộp thành một việc có mã `A-xx`, `B-xx`, `C-xx` hoặc `D-xx` theo cặp phụ trách. Câu hỏi nghiệp vụ còn bỏ ngỏ được chốt thành quyết định `QĐ-V2-xx` ([mục 3](#3-quyết-định-nghiệp-vụ-mới)).
4. **Sửa theo luật chung.** Mỗi việc làm trên một nhánh riêng, có test tái hiện lỗi, mở PR vào `release/v2.0` và chỉ merge khi CI xanh.
   - CI chạy test backend, lint, test và build frontend, smoke test Docker với MySQL 8.4 và trình duyệt.
   - Image Docker vẫn chỉ phát hành từ `main`.

**Đợt 2 · kiểm thử tự động.** Sau khi merge phần lớn việc của đợt 1, một agent QA chạy lặp lại trên `release/v2.0`. Mỗi vòng chạy đủ test, dựng MySQL 8.4 riêng và trình duyệt, đóng vai BQL, Kế toán, tester và người đọc code. Agent chỉ ghi phát hiện, không sửa code.
- Phát hiện có mã `CX-<vòng>-<số>`. Nhóm kiểm lại, xếp lại mức theo thang chung và gộp theo nguyên nhân thành 32 việc `E-01` đến `E-32`.
- Việc đợt 2 làm theo cùng luật với đợt 1, thêm hai điểm: ghi mã `CX-…` gốc trong PR, và cập nhật file này trong cùng PR.

**Đợt 3 · xử lý lỗi còn lại.** Đối chiếu 23 vòng kiểm thử, nhóm giữ E-18, E-19 và giao F-01 đến F-10 để sửa các lỗi mới hoặc phần chưa hết của bản sửa trước. F-11 chạy lại ca gốc, F-12 đối chiếu CHANGELOG với GitHub. Tại mốc ở đầu file, mới F-10 đã merge; E-17 được ghi nhận theo phạm vi ba ô thực tế đã sửa.

Cột "Vì sao" ở [mục 5](#5-chi-tiết-từng-thay-đổi) mô tả lỗi ở v1. Mã trong ngoặc là phát hiện gốc trong báo cáo review hoặc báo cáo kiểm thử tự động.

## 3. Quyết định nghiệp vụ mới

| Mã | Nội dung | Áp dụng |
|---|---|---|
| QĐ-V2-01 | Luôn còn ít nhất một tài khoản BQL hoạt động. Server từ chối thao tác làm mất BQL cuối cùng (409) | A-06 |
| QĐ-V2-02 | Ô nhập tiền nhận chữ số liền (`500000`) hoặc dấu chấm nhóm nghìn đúng 3 chữ số (`500.000`). Dạng khác (`1.5`, `500000.00`, `30,5`) báo lỗi tại ô. Mọi form dùng chung một hàm phân tích | A-01, A-12, C-13 |
| QĐ-V2-03 | API đọc chỉ trả 4 số cuối CCCD. Form sửa để trống ô CCCD; để trống nghĩa là giữ nguyên | B-04 |
| QĐ-V2-04 | Chặn ngày sau hôm nay cho chuyển đến, chuyển đi, đăng ký xe và thôi gửi xe. Khai báo tạm trú/tạm vắng được bắt đầu ở tương lai, hiện "Sắp hiệu lực". Hiệu lực tính theo khoảng `[ngày bắt đầu, ngày kết thúc)` | B-02, B-03, B-05, B-06, D-01 |
| QĐ-V2-05 | Chốt mức lỗi: V3-01 là P1, V7-01 (trùng V4-huan-02) là P1 | C-02, A-02 |
| QĐ-V2-06 | Khi cư dân chuyển đi, các khai báo còn mở tự kết thúc tại ngày chuyển đi, mỗi khai báo có sự kiện kết thúc, trong cùng giao dịch | B-11, E-20 |
| QĐ-V2-07 | Hai người cùng sửa một bản ghi: căn hộ, cư dân (sửa, chuyển đi), loại phí và đơn giá, phạm vi kỳ có số phiên bản. Thao tác sửa gửi kèm phiên bản đã đọc; lệch thì server trả 409 `STALE_DATA`, giao diện giữ nội dung đang nhập và mời tải lại. Chốt ngày 20/12/2026 | E-05 (căn hộ, loại phí, đơn giá, phạm vi kỳ) [#150](https://github.com/chantrangcong0-boop/SE_Project/pull/150); E-06 (cư dân, chuyển đi) [#154](https://github.com/chantrangcong0-boop/SE_Project/pull/154) |
| QĐ-V2-08 | Không cho tạo khai báo tạm trú/tạm vắng có ngày kết thúc bằng hoặc trước ngày bắt đầu (trả 400 tại `endsOn`; chỉ một ngày thì chọn ngày kết thúc là hôm sau). Khai báo chưa tới ngày bắt đầu bị hủy khi chuyển đi vẫn lưu `ends_on = starts_on`, ghi sự kiện `"Hủy tạm trú/tạm vắng dự kiến từ DD/MM/YYYY"` và giao diện hiện "Đã hủy, chưa có hiệu lực" / "Dự kiến từ …". Chốt ngày 21/12/2026 | F-03 [#174](https://github.com/chantrangcong0-boop/SE_Project/pull/174) |
| QĐ-V2-09 | BQL hủy được khai báo tạm trú/tạm vắng chưa tới ngày bắt đầu. Khai báo vẫn được giữ lại với `ends_on = starts_on` và có sự kiện hủy trong lịch sử, giống QĐ-V2-08. Đề xuất 21/12/2026, **đã được nhóm xác nhận** | R-02 |
| QĐ-V2-10 | BQL sửa được ngày chuyển đến khi nhập sai. Ngày mới không sau hôm nay, không trước ngày sinh, không sau khai báo sớm nhất chưa hủy. Lịch sử ghi ngày cũ và ngày mới. Đề xuất 21/12/2026, **đã được nhóm xác nhận** | R-03 |
| QĐ-V2-11 | Chỉ tạo kỳ thu trong vòng 12 tháng tới, để tránh gõ nhầm năm. Đề xuất 21/12/2026, **đã được nhóm xác nhận** | R-08 |
| QĐ-V2-12 | Chỉ ghi đóng góp từ ngày bắt đầu đến hết ngày kết thúc của đợt, theo giờ Việt Nam. Đợt không có ngày kết thúc nhận đến khi BQL kết thúc. Đề xuất 21/12/2026, **đã được nhóm xác nhận** | R-04 |

## 4. Thay đổi cần biết khi nâng cấp từ v1

**CSDL:** chạy thêm ba migration sau 13, đều chạy lại an toàn:
- `database/15_v2_resident_event_detail.sql` nới cột `resident_events.detail` lên 500 ký tự (B-01).
- `database/16_v2_vehicle_plate_key.sql` thêm khóa biển chuẩn hóa và chỉ mục duy nhất cho xe đang gửi (B-07). Nếu dữ liệu cũ có hai xe đang gửi cùng khóa, migration dừng ở bước tạo chỉ mục và không sửa dữ liệu. Xử lý các hồ sơ trùng rồi chạy lại.
- `database/17_v2_row_version.sql` thêm cột `version INT NOT NULL DEFAULT 0` vào `apartments`, `residents`, `fee_types` và `billing_periods` (E-05, QĐ-V2-07). Chạy file này **trước** khi cập nhật ứng dụng, vì bản mới đọc cột `version`.
- `scripts/start-local.ps1` và `scripts/provision-docker-demo.sh` đã tự chạy ba file này. Hướng dẫn cài thủ công ở `docs/van-hanh/chay-local.md`, bảng thứ tự trong `agent.team/rules/database.md` và `docs/van-hanh/ci-cd.md` đã có file 15, 16 và 17.

**Docker demo và test:** tài khoản MySQL của ứng dụng trong Docker demo không còn quyền `DELETE` trên `residents`, chỉ áp dụng khi tạo DB mới (C-16). Smoke Sprint 1 chỉ nhận `AN_CU_API_URL` là địa chỉ loopback (C-18). Nạp lại seed 11 không gán lại chủ hộ đã bỏ; seed 14 bổ sung sự kiện tạm vắng mẫu của A102 (E-30).

**Tài liệu:** `docs/` được sắp lại ngày 21/12/2026. Bắt đầu đọc từ [docs/README.md](docs/README.md). Đường dẫn cũ tra ở [bảng đổi tên](docs/lich-su/README.md#bảng-đổi-tên).

**API thay đổi:**
- Các thao tác sửa bắt buộc gửi `version` đã đọc: `PATCH` căn hộ, `PATCH` cư dân, `POST` chuyển đi, `PATCH` loại phí, thêm hoặc sửa đơn giá (gửi `version` của loại phí) và `PATCH` phạm vi kỳ. Thiếu hoặc sai kiểu trả 400 tại trường `version`. Người khác đã lưu trước thì trả 409 `STALE_DATA`. `GET` căn hộ, cư dân, loại phí và kỳ trả thêm `version`; lưu đơn giá trả `feeVersion` (E-05, E-06).
- `GET` cư dân trả `idNumber` chỉ gồm 4 số cuối (B-04).
- `PATCH` cư dân bỏ trường `idNumber` thì giữ nguyên số đã lưu (B-04, B-09).
- `GET /api/v1/statistics/overview` bỏ các trường số `due`, `paid`, `total`; chỉ còn `dueVndExact`, `paidVndExact`, `totalVndExact` (D-03).
- Ngày chuyển đến, chuyển đi, đăng ký xe hoặc thôi gửi xe sau hôm nay trả 400 (B-05, B-06).
- Đăng ký xe có biển trùng khóa chuẩn hóa với một xe đang gửi trả 409 `PLATE_EXISTS`, dù viết khác (`29A-123.45` và `29a12345`). Biển trả về giữ dạng viết hoa, khoảng trắng bên trong đổi thành `-` (B-07).
- Thống kê khai báo không còn đếm khai báo có ngày kết thúc là hôm nay (D-01).
- `PATCH` hoặc `POST` cư dân với `idNumber` là chuỗi rỗng hoặc chỉ khoảng trắng trả 400; chỉ `null` mới xóa CCCD (E-09).
- Ngày chuyển đến trước ngày sinh, khai báo bắt đầu trước ngày chuyển đến, họ tên hoặc lý do chỉ gồm khoảng trắng Unicode trả 400 (E-22).
- Chuyển đi trước ngày đặt làm chủ hộ trả 400 (E-21). Khai báo mới được bắt đầu đúng ngày khai báo cũ kết thúc (E-20). Khi tạo khai báo, `endsOn` nếu có phải sau `startsOn`, bằng hoặc trước trả 400 tại `endsOn` (F-03, QĐ-V2-08).
- Khóa tài khoản làm mất BQL hoạt động cuối cùng trả 409 `LAST_ACTIVE_BQL` (A-06).
- Tạo loại phí thiếu `calculationMethod` trả 400 thay vì 500 (C-14).
- Ngày mở đợt đóng góp phải theo dạng `YYYY-MM-DD`, năm từ 1000 đến 9999, sai trả 400 thay vì 500 (E-27).
- Lý do hủy thu chỉ gồm khoảng trắng Unicode trả 400 (E-24).
- Hủy lần thu với ID không dương trả 400 thay vì 404 (E-25).
- `PATCH /api/v1/billing/periods/{p}/scope` bỏ căn đã có chỉ số thì trả 409 `READING_REMOVAL_CONFIRMATION_REQUIRED` kèm `readingRemovalCount`. Gửi lại với `confirmedReadingRemovalCount` bằng đúng số đó mới xóa; số lệch thì trả 409 với số mới (E-01).
- `POST /api/v1/billing/periods/{p}/close` nhận thêm body tùy chọn `{ unissuedFeeIds }` là các phí BQL vừa thấy chưa phát hành. Danh sách lệch với hiện tại thì trả 409 `PERIOD_CLOSE_PREVIEW_CHANGED`, kỳ vẫn mở. Không gửi body thì giữ cách cũ (E-10).
- `previewKey` tính cả các căn bị bỏ qua. Đổi phạm vi sau khi xem trước thì mã cũ trả 409 `PREVIEW_CHANGED` (C-05).
- Thêm `POST /api/v1/registrations/{id}/cancel` để hủy khai báo chưa bắt đầu (R-02, QĐ-V2-09).
- `PATCH` cư dân nhận thêm `movedInOn` (R-03, QĐ-V2-10). Số điện thoại phải có 8–15 chữ số; số cũ sai dạng vẫn giữ được nếu không sửa (R-06).
- Ghi đóng góp trước ngày bắt đầu trả 409 `CAMPAIGN_NOT_STARTED`, sau ngày kết thúc trả 409 `CAMPAIGN_ENDED` (R-04, QĐ-V2-12).
- Tạo kỳ thu quá 12 tháng tới trả 400 tại `periodCode` (R-08, QĐ-V2-11).
- Giới hạn đăng nhập tính theo tài khoản tại một địa chỉ (30 lần/phút), thêm mức chung 120 lần/phút cho địa chỉ qua `app.auth.login-max-per-minute-per-address` (R-05).

**Hành vi mới:**
- Cư dân chuyển đi thì các khai báo tạm trú/tạm vắng còn mở tự kết thúc (B-11).
- Ô tiền ở form đóng góp và form ghi thu nhận dạng `500.000` (A-01, A-12).
- Tự đổi mật khẩu xong thì về màn đăng nhập, kể cả khi trang khác nhận 401 trước (A-09, E-28).
- Ô đơn giá nhận dạng `30.000` (C-13).
- Lần ghi thu hoặc đóng góp chưa rõ kết quả giữ mã yêu cầu qua lần hết phiên và đăng nhập lại; mỗi tài khoản có mã riêng (E-02, E-03).
- Enter trong ô tìm căn của form kỳ thu chỉ để tìm, không lưu phạm vi. Đổi phạm vi làm mất chỉ số thì phải xác nhận số chỉ số bị xóa (E-01).
- Còn chỉ số điện nước chưa lưu thì không phát hành được (E-11).
- Hộp thoại đóng kỳ tải lại kỳ khi mở, chỉ cảnh báo phí đang áp dụng, có căn trong phạm vi và chưa phát hành (E-10).
- Nút In phiếu thu đọc lại biên nhận từ server trước, phiếu đã hủy có dấu hủy (E-07). Ctrl+P cũng đọc lại trước khi in; in từ menu trình duyệt chỉ hiện hướng dẫn (F-02).
- Bấm Tải lại ở trang khoản thu hoặc trong lịch sử đọc lại cả số còn nợ lẫn lịch sử, và bỏ thông báo ghi thu cũ (E-13).
- Nút Xuất PDF và phím tắt in đọc lại báo cáo theo bộ lọc đã áp dụng; tải lỗi thì không in. In từ menu trình duyệt chỉ hiện hướng dẫn dùng nút Xuất PDF (E-08).
- Tải lại báo cáo cập nhật cả danh sách loại phí của kỳ (E-15). Tìm nhanh tải lại công nợ và cập nhật danh sách căn hộ khi quay lại (E-14).

**Hiển thị:**
- Nhãn công nợ đổi thành "Chưa thu", "Thu một phần", "Đã thu đủ" trên màn hình, PDF và CSV (D-02).
- Giờ thu, giờ hủy, giờ đóng góp và ngày lập PDF hiện theo giờ Việt Nam thay vì UTC (D-05, D-06).
- Báo cáo in trên A4 dọc tự xuống dòng khi mã dài hoặc số tiền lớn, giữ đủ bảy cột (E-16).
- Hộp ghi thu và biên nhận hiện đủ mã căn, giữ nguyên khoảng trắng và xuống dòng khi dài (E-26).
- Hai cư dân trùng tên trong một căn hiện thêm ngày sinh, 4 số cuối CCCD hoặc `#id` ở danh sách chọn, bảng khai báo và lịch sử (E-23).

## 5. Chi tiết từng thay đổi

### 5.1. Tài khoản và đăng nhập

| Mã | Mức | Đã sửa | Vì sao (lỗi ở v1) | PR | Người làm |
|---|---|---|---|---|---|
| A-05 | P2 | Thông báo lỗi 400 theo từng trường của form cư dân | Mọi lỗi nhập cư dân đều báo "kiểm tra mã căn hộ hoặc ID", người dùng không biết sai ở đâu (V1-huan-02) | [#85](https://github.com/chantrangcong0-boop/SE_Project/pull/85) | Huy |
| A-06 | P2 | Server khóa các tài khoản BQL đang hoạt động trong cùng giao dịch trước khi kiểm, trả 409 `LAST_ACTIVE_BQL` nếu thao tác làm mất BQL cuối cùng (QĐ-V2-01) | Hai BQL cuối cùng khóa nhau cùng lúc thì cả hai đều thành công, hệ thống không còn ai quản trị (V1-huan-01) | [#118](https://github.com/chantrangcong0-boop/SE_Project/pull/118) | Huy |
| A-07 | P3 | Ô mật khẩu không cắt bớt ký tự; kiểm giới hạn 72 byte UTF-8 và báo lỗi tại ô | Ô mật khẩu đặt `maxLength`, mật khẩu dài bị cắt bớt mà người dùng không biết (V1-huan-03) | [#90](https://github.com/chantrangcong0-boop/SE_Project/pull/90) | Huy |
| A-08 | Test | Thêm test đăng xuất thiếu token, giới hạn 8 phiên mỗi tài khoản và 10.000 phiên toàn hệ thống | Các nhánh này của quản lý phiên chưa có test (gợi ý G1 vùng 1) | [#108](https://github.com/chantrangcong0-boop/SE_Project/pull/108) | Huy |
| A-09 | Gợi ý | Tự đổi mật khẩu thành công thì về ngay màn đăng nhập | Đổi mật khẩu thu hồi phiên, nhưng người dùng vẫn ở trang cũ, thao tác tiếp mới thấy báo hết phiên (gợi ý G2 vùng 1) | [#92](https://github.com/chantrangcong0-boop/SE_Project/pull/92) | Huy |
| D-13 | P3 | Xác nhận khóa hoặc mở khóa tài khoản dùng hộp thoại, Esc để hủy, trả tiêu điểm về nút | Vùng xác nhận nằm trong trang, không hủy được bằng bàn phím (V7-06) | [#101](https://github.com/chantrangcong0-boop/SE_Project/pull/101) | Tiến Nam |
| E-28 | P2 | Hiện xác nhận đổi mật khẩu thành công trên màn đăng nhập kể cả khi chuyển trang sớm | Yêu cầu của trang mới có thể nhận 401 trước phản hồi 204 nên người dùng chỉ thấy báo hết phiên (CX-15-01) | [#121](https://github.com/chantrangcong0-boop/SE_Project/pull/121) | Huy |
| E-29 | P3 | Tiêu đề khóa, mở khóa và đặt lại mật khẩu cho tên tài khoản dài xuống dòng để hiển thị đủ ở 375 px | Tên liền 64 ký tự vượt chiều rộng tiêu đề và bị che phần đuôi, khó phân biệt tài khoản trước thao tác (CX-10-02) | [#156](https://github.com/chantrangcong0-boop/SE_Project/pull/156) | Huy |
| — | P3 | Tên đăng nhập dài trong danh sách tài khoản xuống dòng ở màn hình rộng tối đa 640 px, hiện đủ phần đuôi và giữ nhãn tài khoản đang sử dụng | Bảng đã chuyển sang dạng thẻ nhưng tên vẫn không xuống dòng, vượt khỏi ô và gây cuộn ngang ở 375 px. Phát hiện bổ sung khi rà soát phần tài khoản | [#160](https://github.com/chantrangcong0-boop/SE_Project/pull/160) | Huy |
| — | P2 | BQL tự đặt lại mật khẩu thành công thì về đăng nhập với xác nhận dùng mật khẩu mới, giữ thông báo qua chuyển trang hoặc 401 đến trước và bảo toàn phiên đăng nhập mới | Trang Tài khoản tải lại danh sách bằng phiên vừa bị thu hồi, nhận 401 và làm mất thông báo đã đặt lại mật khẩu. Phát hiện bổ sung khi rà soát phần tài khoản | [#161](https://github.com/chantrangcong0-boop/SE_Project/pull/161) | Huy |
| — | P2 | Tạo tài khoản gặp lỗi mạng hoặc phản hồi chưa đáng tin cậy thì giữ bản nháp, báo kết quả chưa rõ và tải lại danh sách, chặn tạo tiếp khi đang tải hoặc đọc lỗi | Tài khoản có thể đã được tạo nhưng phản hồi bị mất, giao diện chỉ báo lỗi và danh sách vẫn thiếu tài khoản mới. Phát hiện bổ sung khi rà soát phần tài khoản | [#163](https://github.com/chantrangcong0-boop/SE_Project/pull/163) | Huy |
| — | P2 | Khi chưa rõ kết quả khóa hoặc mở khóa, đóng hộp thoại và tải lại danh sách. Nút Thử lại chỉ đọc trạng thái mới nhất | Máy chủ đã đổi trạng thái nhưng phản hồi bị mất, danh sách vẫn hiện trạng thái cũ và hộp thoại cho phép gửi lại. Phát hiện bổ sung khi rà soát phần tài khoản | [#175](https://github.com/chantrangcong0-boop/SE_Project/pull/175) | Huy |

### 5.2. Căn hộ, cư dân, tạm trú và tạm vắng

| Mã | Mức | Đã sửa | Vì sao (lỗi ở v1) | PR | Người làm |
|---|---|---|---|---|---|
| B-01 | P2 | Nới cột nhật ký `resident_events.detail` lên 500 ký tự (migration 15) | Lý do khai báo cho phép 500 ký tự nhưng cột nhật ký chỉ có 255, khai báo có lý do dài bị lỗi khi ghi (V6-chan-04, V2-thaiminh-07) | [#75](https://github.com/chantrangcong0-boop/SE_Project/pull/75) | Thái Minh |
| B-02 | P2 | Kết thúc khai báo hôm nay thì hiện "Đã kết thúc" và ẩn nút kết thúc | Vẫn hiện "Đang hiệu lực" và còn nút kết thúc sau khi đã kết thúc (V7-04, V2-thaiminh-04) | [#68](https://github.com/chantrangcong0-boop/SE_Project/pull/68) | Thái Minh |
| B-03 | P2 | Khai báo bắt đầu ở tương lai hiện "Sắp hiệu lực" (QĐ-V2-04) | Hiện "Đang hiệu lực" dù chưa tới ngày bắt đầu (V5-tiennam-01, V2-thaiminh-04) | [#79](https://github.com/chantrangcong0-boop/SE_Project/pull/79) | Thái Minh |
| B-04 | P1 | API chỉ trả 4 số cuối CCCD. Form sửa không điền sẵn số, để trống là giữ nguyên (QĐ-V2-03) | API trả đủ 12 số và form sửa điền sẵn số đầy đủ, lộ dữ liệu cá nhân cho mọi tài khoản xem được hồ sơ (V6-chan-13, V2-duong-01, V2-thaiminh-03) | [#76](https://github.com/chantrangcong0-boop/SE_Project/pull/76) | Thái Minh |
| B-05 | P2 | Chặn ngày chuyển đến, chuyển đi sau hôm nay ở form và server. Ô ngày sinh giới hạn từ 1900 đến hôm nay | Nhận ngày tương lai, làm sai số người đang ở và lịch sử biến động (V5-tiennam-04, V2-duong-02) | [#82](https://github.com/chantrangcong0-boop/SE_Project/pull/82) | Thái Minh |
| B-08 | P2 | Server từ chối mã căn chỉ gồm khoảng trắng Unicode (ví dụ U+00A0); giao diện và server hiểu khoảng trắng giống nhau | Server không coi U+00A0 là khoảng trắng nên tạo được căn có mã trông như trống (V2-thaiminh-06) | [#77](https://github.com/chantrangcong0-boop/SE_Project/pull/77) | Dương |
| B-09 | P2 | Form sửa cư dân chỉ gửi trường thực sự thay đổi; xóa trường thì gửi `null` | Form gửi lại mọi trường, có thể đè thay đổi người khác vừa lưu và sinh sự kiện "cập nhật hồ sơ" thừa (V2-thaiminh-09) | [#83](https://github.com/chantrangcong0-boop/SE_Project/pull/83) | Thái Minh |
| B-10 | P2 | Tạo và kết thúc khai báo đọc lại dữ liệu sau khi đã khóa căn và cư dân | Đọc dữ liệu trước khi khóa, hai thao tác cùng lúc có thể dựa trên dữ liệu cũ (V2-thaiminh-08) | [#81](https://github.com/chantrangcong0-boop/SE_Project/pull/81) | Thái Minh |
| B-11 | P2 | Chuyển đi thì tự kết thúc các khai báo còn mở, có sự kiện, cùng giao dịch (QĐ-V2-06) | Người đã chuyển đi vẫn còn khai báo tạm trú/tạm vắng "đang hiệu lực" (V2-thaiminh-04) | [#84](https://github.com/chantrangcong0-boop/SE_Project/pull/84) | Thái Minh |
| E-06 | P1 | Kiểm phiên bản theo QĐ-V2-07 cho `PATCH` cư dân (sửa hồ sơ, đặt/bỏ chủ hộ) và `POST` chuyển đi dùng cơ chế của E-05. Lệch phiên bản trả 409 `STALE_DATA`, lưu không đổi gì không tăng `version`; form giữ nội dung đang nhập, hiện nút "Tải lại dữ liệu mới" và chỉ nhận `version` mới khi tải lại | Hai phiên cùng chuyển đi có thể ghi hai lần hoặc form chủ hộ cũ đảo ngược thay đổi mới (CX-1-01, CX-7-04) | [#154](https://github.com/chantrangcong0-boop/SE_Project/pull/154) | Thái Minh |
| E-09 | P1 | `PATCH`/`POST` cư dân với `idNumber` là chuỗi rỗng hoặc chỉ khoảng trắng trả 400; chỉ `null` mới xóa CCCD (QĐ-V2-03), cập nhật `bluemoon-api.md` | `ResidentService.readProfile` coi chuỗi rỗng như `null` nên gọi API với chuỗi rỗng xóa mất CCCD đã lưu (CX-1-02) | [#122](https://github.com/chantrangcong0-boop/SE_Project/pull/122) | Thái Minh |
| E-20 | P2 | Khai báo chưa bắt đầu bị kết thúc khi chuyển đi (`endsOn <= startsOn`) hiển thị đúng "Đã kết thúc"; kiểm chồng lấn dùng khoảng nửa mở `[startsOn, endsOn)` nên cho phép tạo khai báo mới bắt đầu đúng ngày khai báo cũ kết thúc | Khai báo tương lai sau khi cư dân chuyển đi vẫn hiện "Sắp hiệu lực" và khai báo mới chạm đúng ngày kết thúc cũ bị từ chối 409 `REGISTRATION_OVERLAP` (CX-1-03, CX-1-05) | [#123](https://github.com/chantrangcong0-boop/SE_Project/pull/123) | Thái Minh |
| E-21 | P2 | Ghi sự kiện `HEAD_ASSIGNED` khi tạo mới theo `movedInOn` và chặn chuyển đi trước ngày đặt chủ hộ; nút "Kết thúc hôm nay" lấy ngày Việt Nam tại thời điểm bấm | Tạo chủ hộ với ngày chuyển đến lùi về quá khứ hoặc chuyển đi lùi có thể khiến sự kiện đặt chủ hộ nằm sau ngày chuyển đi; tab mở qua nửa đêm gửi ngày hôm qua khi bấm kết thúc (CX-14-01, CX-7-02) | [#125](https://github.com/chantrangcong0-boop/SE_Project/pull/125) | Thái Minh |
| E-22 | P2 | Chặn ngày chuyển đến trước ngày sinh (và sửa ngày sinh sau ngày chuyển đến), chặn khai báo tạm trú/tạm vắng bắt đầu trước ngày chuyển đến; từ chối họ tên và lý do chỉ gồm khoảng trắng Unicode (`U+00A0`, `U+3000`, `U+FEFF`) | Cho phép tạo mốc thời gian cư trú nghịch lý và lưu tên/lý do trống bằng khoảng trắng Unicode (CX-1-06, CX-1-04) | [#143](https://github.com/chantrangcong0-boop/SE_Project/pull/143) | Thái Minh |
| E-23 | P2 | Khi căn hộ có hai cư dân trùng tên, hiển thị thêm ngày sinh, 4 số cuối CCCD (hoặc `#id` nếu vẫn trùng) trong danh sách chọn khai báo, bảng tạm trú/tạm vắng và lịch sử biến động | Hai cư dân cùng họ tên không phân biệt được khi khai báo hoặc bấm kết thúc (CX-7-01) | [#144](https://github.com/chantrangcong0-boop/SE_Project/pull/144) | Thái Minh |
| F-01 | P1 | Bỏ `maxLength` cắt ngầm ở ô CCCD, họ tên, số điện thoại và quan hệ với chủ hộ trong form cư dân; dán CCCD 13 số báo lỗi và không gửi request, dán 12 số có khoảng trắng lưu đúng 12 số | Ô CCCD đặt `maxLength={12}` nên dán 13 số bị cắt lặng lẽ thành 12 số và lưu nhầm số CCCD sai (CX-4-02 phần cư dân) | [#173](https://github.com/chantrangcong0-boop/SE_Project/pull/173) | Thái Minh |
| F-03 | P2 | Áp QĐ-V2-08: từ chối tạo khai báo có `endsOn <= startsOn` (400 tại `endsOn`), giữ nguyên nút "Kết thúc hôm nay"; khai báo chưa tới ngày bắt đầu bị hủy khi chuyển đi ghi sự kiện `"Hủy tạm trú/tạm vắng dự kiến từ DD/MM/YYYY"`, bảng hiện `"Dự kiến từ …"` và `"Đã hủy, chưa có hiệu lực"` | Chuyển đi trước ngày khai báo bắt đầu làm lịch sử và bảng lệch ngày kết thúc; khai báo cùng ngày được nhận hay bị 409 tùy thứ tự nhập (CX-1-03, CX-22-01) | [#174](https://github.com/chantrangcong0-boop/SE_Project/pull/174) | Thái Minh |
| F-07 | P2 | Giữ bản nháp và lỗi riêng của biểu mẫu khi kết thúc khai báo khác | Thao tác kết thúc đóng biểu mẫu đang nhập hoặc hiện lỗi trong biểu mẫu đó (CX-22-02) | [#171](https://github.com/chantrangcong0-boop/SE_Project/pull/171) | Tiến Nam |
| F-14 | P2 | Nút Bỏ/Đặt chủ hộ đổi đúng theo tên nút, form hiện tên và mã cư dân thay cho ô chọn; tải lại sau 409 thì báo khi không còn gì để đổi | Bấm Bỏ chủ hộ rồi Xác nhận thì không đổi gì; sau khi tải lại còn đặt lại người vừa bị bỏ làm chủ hộ (phần còn lại của CX-7-04) | [#184](https://github.com/chantrangcong0-boop/SE_Project/pull/184) | Hiển |
| F-15 | P2 | Form Sửa cư dân tải lại sau 409 thì ô chưa sửa lấy giá trị mới, chỉ gửi ô người dùng đã sửa | Ô chưa sửa vẫn giữ giá trị cũ và bị gửi đi, xóa số điện thoại hoặc đặt lại chủ hộ mà người khác vừa đổi (phát hiện khi làm F-14) | [#185](https://github.com/chantrangcong0-boop/SE_Project/pull/185) | Hiển |

### 5.3. Phương tiện

| Mã | Mức | Đã sửa | Vì sao (lỗi ở v1) | PR | Người làm |
|---|---|---|---|---|---|
| B-06 | P0 | Chặn ngày đăng ký xe và ngày thôi gửi xe sau hôm nay ở form và server (QĐ-V2-04) | Nhận ngày tương lai khi đăng ký hoặc thôi gửi xe, làm sai số xe dùng để tính phí gửi xe (V5-tiennam-02, V2-thaiminh-02) | [#91](https://github.com/chantrangcong0-boop/SE_Project/pull/91) | Dương |
| B-07 | P0 | So trùng biển số theo khóa chỉ gồm chữ và số (viết hoa, bỏ gạch, chấm, khoảng trắng). Migration 16 thêm `plate_key`, `active_plate_key` và chỉ mục duy nhất cho xe đang gửi. Phí gửi xe đếm mỗi biển một lần | `29A-123.45` và `29a12345` cùng đăng ký được, kể cả hai request đồng thời, nên một xe bị tính phí gửi xe hai lần (V2-thaiminh-01) | [#145](https://github.com/chantrangcong0-boop/SE_Project/pull/145) | Dương |
| E-04 | P1 | Server yêu cầu phần số của biển có ít nhất một chữ số, từ chối biển chỉ có dấu chấm ở phần này | Mẫu kiểm cũ nhận cả `30K-.....` như biển hợp lệ (CX-7-03) | [#152](https://github.com/chantrangcong0-boop/SE_Project/pull/152) | Dương |

### 5.4. Cấu hình phí, kỳ thu và phát hành

| Mã | Mức | Đã sửa | Vì sao (lỗi ở v1) | PR | Người làm |
|---|---|---|---|---|---|
| C-02 | P1 | Lưu chỉ số điện nước chỉ gửi các căn đã sửa | Form gửi lại cả bảng, form mở từ trước đè chỉ số người khác vừa lưu (V3-01). Chưa chặn hai người cùng sửa một căn, xem mục 6 | [#67](https://github.com/chantrangcong0-boop/SE_Project/pull/67) | Công Minh |
| C-03 | P3 | Panel chỉ số chỉ báo số căn còn thiếu hoặc "đã đủ" sau khi tải xong; đang tải, lỗi tải và danh sách rỗng có thông báo riêng | Panel báo "đủ" khi dữ liệu còn đang tải (V3-08, V7-07) | [#109](https://github.com/chantrangcong0-boop/SE_Project/pull/109) | Công Minh |
| C-04 | P2 | Báo số tiền vượt giới hạn `DECIMAL(18,0)` ngay trong bản xem trước | Lỗi vượt giới hạn chỉ lộ ra khi phát hành (V3-03) | [#71](https://github.com/chantrangcong0-boop/SE_Project/pull/71) | Công Minh |
| C-05 | P2 | Mã xem trước (`previewKey`) tính cả các căn bị bỏ qua | Đổi phạm vi chỉ ở các căn không phát sinh tiền thì mã cũ vẫn phát hành được, dù bản xem trước người dùng đã thấy không còn đúng (V3-06) | [#110](https://github.com/chantrangcong0-boop/SE_Project/pull/110) | Công Minh |
| C-06 | P3 | Không cho xác nhận phát hành khi không có khoản nào | Cho phát hành một lần không tạo khoản nào (V3-07) | [#65](https://github.com/chantrangcong0-boop/SE_Project/pull/65) | Công Minh |
| C-13 | P2 | Ô đơn giá là ô văn bản, nhận `30000` hoặc `30.000` bằng hàm chung của A-01 (QĐ-V2-02), giới hạn 12 chữ số | Ô `type="number"` không nhận dấu chấm nhóm nghìn, khác các ô tiền khác (V3-02) | [#130](https://github.com/chantrangcong0-boop/SE_Project/pull/130) | Chấn |
| C-14 | P2 | Tạo loại phí thiếu `calculationMethod` trả 400 tại trường đó | Thiếu trường làm server lỗi 500 (V3-04) | [#131](https://github.com/chantrangcong0-boop/SE_Project/pull/131) | Chấn |
| C-15 | P2 | Sửa phạm vi kỳ đã đóng nhận `PERIOD_CLOSED` thì form chặn gửi lại và mời tải lại; tài liệu Sprint 2 ghi đúng mã 409 | Form không xử lý `PERIOD_CLOSED`, tài liệu ghi kỳ đã đóng trả `PERIOD_SCOPE_LOCKED` (V3-05) | [#132](https://github.com/chantrangcong0-boop/SE_Project/pull/132) | Chấn |
| D-12 | P3 | Nút "Tải lại" làm mới cả trạng thái kỳ và bỏ bản tính cũ | Chỉ tải lại danh sách khoản, trạng thái kỳ trên màn hình có thể đã cũ (V7-05) | [#100](https://github.com/chantrangcong0-boop/SE_Project/pull/100) | Tiến Nam |
| E-01 | P0 | Enter trong ô tìm căn không gửi form kỳ thu. Chỉ xóa chỉ số khi số phải xóa khớp số người dùng đã xác nhận | Tìm căn có thể vô tình lưu phạm vi và làm mất chỉ số (CX-5-02) | [#112](https://github.com/chantrangcong0-boop/SE_Project/pull/112) | Công Minh |
| E-05 | P1 | Kiểm phiên bản theo QĐ-V2-07 cho diện tích căn hộ, loại phí, đơn giá và phạm vi kỳ (migration 17). Lệch phiên bản trả 409 `STALE_DATA`; form giữ nội dung đang nhập và có nút "Tải lại dữ liệu mới". Thêm hoặc sửa đơn giá dùng phiên bản của loại phí | Tab mở từ trước ghi đè đơn giá vừa lưu (CX-5-01) và diện tích vừa sửa, kể cả khi không đổi gì (CX-11-01). Đơn giá thêm sau khi tab khác đổi cách tính bị lưu sai đơn vị (CX-12-01) | [#150](https://github.com/chantrangcong0-boop/SE_Project/pull/150) | Hiển |
| E-10 | P1 | Tải lại danh sách phí áp dụng chưa phát hành khi mở hộp thoại đóng kỳ. Nếu danh sách đổi, yêu cầu BQL xem lại và xác nhận | Hộp thoại dùng dữ liệu từ lần tải danh sách kỳ và có thể cảnh báo sai loại phí (CX-5-03) | [#147](https://github.com/chantrangcong0-boop/SE_Project/pull/147) | Công Minh |
| E-11 | P1 | Báo rõ chỉ số chưa lưu và chặn phát hành khi còn bản sửa | Thông báo lưu từ lượt trước còn hiển thị và có thể phát hành theo chỉ số cũ (CX-2-01) | [#114](https://github.com/chantrangcong0-boop/SE_Project/pull/114) | Công Minh |
| F-04 | P2 | Tải lại kỳ thu cập nhật bảng chỉ số và giữ chỉ số đang nhập dở | Phạm vi và bản xem trước có dữ liệu mới trong khi bảng chỉ số vẫn hiện dữ liệu cũ (CX-17-01) | [#169](https://github.com/chantrangcong0-boop/SE_Project/pull/169) | Công Minh |
| F-16 | P2 | Form Sửa loại phí tải lại sau 409 thì ô chưa sửa lấy giá trị mới, ô đang sửa giữ nguyên | Ô chưa sửa vẫn giữ giá trị cũ và bị gửi đi, bật lại loại phí mà người khác vừa ngừng (phát hiện ở F-11 lần 2) | [#186](https://github.com/chantrangcong0-boop/SE_Project/pull/186) | Hiển |
| F-17 | P2 | Form Sửa phạm vi kỳ tải lại sau 409 thì gộp thay đổi của hai bên theo từng căn và nêu căn người khác vừa đổi | Danh sách căn cũ được gửi đi nguyên vẹn, bỏ mất căn mà người khác vừa thêm (phát hiện ở F-11 lần 2) | [#186](https://github.com/chantrangcong0-boop/SE_Project/pull/186) | Hiển |

### 5.5. Ghi thu và quỹ đóng góp

| Mã | Mức | Đã sửa | Vì sao (lỗi ở v1) | PR | Người làm |
|---|---|---|---|---|---|
| A-01 | P1 | Form đóng góp kiểm định dạng tiền theo QĐ-V2-02 bằng hàm dùng chung `frontend/src/utils/vndInput.js` | Form bỏ mọi dấu chấm nên `500000.00` thành 50.000.000 đ (V4-huan-01, V7-03) | [#86](https://github.com/chantrangcong0-boop/SE_Project/pull/86) | Huy |
| A-02 | P1 | Giữ mã yêu cầu của lần gửi chưa rõ kết quả khi ghi xen kẽ khoản đóng góp khác | Ghi khoản khác xen giữa làm mất mã của lần gửi trước, gửi lại tạo bản ghi trùng (V4-huan-02, V7-01) | [#87](https://github.com/chantrangcong0-boop/SE_Project/pull/87) | Huy |
| A-03 | P2 | Tự tạo mã yêu cầu khi trình duyệt không có `crypto.randomUUID` | Mở app qua HTTP không bảo mật (ví dụ IP trong mạng LAN) thì không ghi được đóng góp (V4-huan-07) | [#88](https://github.com/chantrangcong0-boop/SE_Project/pull/88) | Huy |
| A-04 | P2 | Báo lỗi và cho tải lại khi không tải được danh sách căn ở form đóng góp | Form đóng góp biến mất khi tải danh sách căn lỗi (V4-huan-06) | [#89](https://github.com/chantrangcong0-boop/SE_Project/pull/89) | Huy |
| A-10 | P2 | Hộp thoại ghi thu nhớ lần gửi chưa rõ kết quả theo từng khoản phải thu | Đóng hộp thoại hoặc thu khoản khác làm mất mã, gửi lại có thể thu trùng (V4-huan-03) | [#78](https://github.com/chantrangcong0-boop/SE_Project/pull/78) | Huấn |
| A-11 | P2 | Cập nhật `receipt-contract.md`, `payment-api.md` cho hủy lần thu | Tài liệu ghi "không hủy" và thiếu các trường hủy trong khi code đã có chức năng hủy (V4-huan-04) | [#80](https://github.com/chantrangcong0-boop/SE_Project/pull/80) | Huấn |
| A-12 | P2 | Form ghi thu nhận dạng `190.000`, dùng chung hàm của A-01 | Mỗi form tiền nhận một kiểu viết khác nhau (QĐ-V2-02) | [#106](https://github.com/chantrangcong0-boop/SE_Project/pull/106) | Huấn |
| E-02 | P1 | Lần ghi thu chưa rõ kết quả giữ mã qua 401 và đăng nhập lại; mỗi người dùng có mã riêng | Lần thử lại sau khi hết phiên sinh mã mới, có thể thu trùng; đổi Kế toán trên cùng tab dùng lại mã cũ (CX-10-01, CX-6-01) | [#115](https://github.com/chantrangcong0-boop/SE_Project/pull/115) | Huấn |
| E-03 | P1 | Giữ mã yêu cầu đóng góp theo từng tài khoản trong cùng tab, kể cả khi gặp 401 rồi đăng nhập lại | Mất mã sau 401 có thể ghi trùng khoản đã lưu (CX-10-01). Đổi Kế toán có thể dùng nhầm mã của người trước và bỏ sót khoản mới (CX-6-01) | [#119](https://github.com/chantrangcong0-boop/SE_Project/pull/119) | Huy |
| E-12 | P2 | Chi tiết quỹ tính tổng tiền, số căn và số khoản từ cùng danh sách; đọc lại trạng thái đợt, chặn nhập khi tải hoặc tải lỗi, giữ bản nháp và cho tải lại | Chi tiết dùng tổng và trạng thái từ lần tải danh sách đợt trước đó nên có thể lệch bảng khoản đóng góp hoặc vẫn cho nhập khi đợt đã đóng (CX-3-01) | [#155](https://github.com/chantrangcong0-boop/SE_Project/pull/155) | Huy |
| E-07 | P1 | Đọc lại biên nhận từ server trước khi in; đọc lỗi thì không in | Phiếu đã bị hủy ở phiên khác vẫn in ra không có dấu hủy (CX-8-01) | [#116](https://github.com/chantrangcong0-boop/SE_Project/pull/116) | Huấn |
| F-02 | P1 | Ctrl+P đọc lại biên nhận trước khi in; in từ menu trình duyệt chỉ hiện hướng dẫn dùng nút In phiếu thu | Phiếu đã hủy ở phiên khác vẫn in ra không có dấu hủy khi dùng lệnh in của trình duyệt (CX-8-01) | [#167](https://github.com/chantrangcong0-boop/SE_Project/pull/167) | Huấn |
| E-13 | P2 | “Tải lại” ở trang khoản thu và trong lịch sử đọc lại cả số còn nợ lẫn lịch sử, và bỏ thông báo ghi thu cũ | Sau khi người khác hủy lần thu, thông báo vẫn ghi số còn nợ cũ, và bảng không khớp lịch sử vừa tải (CX-3-02, CX-13-01) | [#140](https://github.com/chantrangcong0-boop/SE_Project/pull/140) | Huấn |
| E-24 | P2 | Lý do hủy thu chỉ gồm khoảng trắng Unicode bị từ chối | API nhận lý do chỉ gồm khoảng trắng không ngắt, lần hủy không có lý do đọc được (CX-1-04) | [#117](https://github.com/chantrangcong0-boop/SE_Project/pull/117) | Huấn |
| E-25 | P3 | Hủy phiếu với ID không dương trả 400 tại trường `paymentId` | ID như `0` hoặc `-1` bị trả 404 như một phiếu không tìm thấy (CX-1-08) | [#141](https://github.com/chantrangcong0-boop/SE_Project/pull/141) | Huấn |
| E-26 | P2 | Hộp ghi thu và biên nhận giữ nguyên khoảng trắng trong mã căn và xuống dòng khi mã dài | Hai mã khác nhau ở số khoảng trắng hiện giống hệt nhau, mã dài tràn khỏi hộp (CX-4-03) | [#142](https://github.com/chantrangcong0-boop/SE_Project/pull/142) | Huấn |
| F-05 | P2 | Biên nhận cho tên người ghi và ghi chú dài xuống dòng | Tên dài bị cắt ở mép giấy, hai tài khoản khác ký tự cuối trông như một (CX-18-01) | [#168](https://github.com/chantrangcong0-boop/SE_Project/pull/168) | Huấn |
| E-27 | P2 | Khi mở đợt đóng góp, kiểm tra ngày bắt đầu và kết thúc theo dạng `YYYY-MM-DD` với năm từ 1000 đến 9999, trả 400 tại trường sai | Năm có dấu hoặc quá dài như `+10000` lọt qua bước đọc ngày và gây lỗi 500 khi ghi vào MySQL (CX-1-07) | [#120](https://github.com/chantrangcong0-boop/SE_Project/pull/120) | Huy |
| — | P2 | Tạo đợt gặp lỗi mạng hoặc 5xx thì tải lại danh sách, giữ bản nháp và báo kết quả chưa rõ. Tạm khóa nút tạo trong lúc tải lại và chỉ thử lại lần đọc khi cần | Server có thể đã tạo đợt nhưng phản hồi bị mất, giao diện chỉ báo lỗi và danh sách vẫn thiếu đợt mới. Phát hiện bổ sung khi rà soát phần quỹ | [#158](https://github.com/chantrangcong0-boop/SE_Project/pull/158) | Huy |
| — | P2 | Dòng đợt trong danh sách dùng cùng tổng tiền và trạng thái với chi tiết vừa tải thành công, giữ số tiền chính xác khi có lần đọc danh sách khác hoàn tất sau đó | Sau khi mở chi tiết, danh sách vẫn có thể ghi 500.000 đ trong khi chi tiết đã ghi 600.000 đ cho cùng đợt. Phát hiện bổ sung khi rà soát phần quỹ | [#159](https://github.com/chantrangcong0-boop/SE_Project/pull/159) | Huy |
| — | P2 | Kết thúc đợt gặp lỗi mạng hoặc 5xx thì báo kết quả chưa rõ và tải lại trạng thái cùng các khoản đóng góp, chặn kết thúc tiếp khi đang tải hoặc đọc lỗi, chỉ thử lại lần đọc khi cần | Server có thể đã kết thúc đợt nhưng phản hồi bị mất, danh sách vẫn ghi đang mở và nút kết thúc vẫn bật. Phát hiện bổ sung khi rà soát phần quỹ | [#162](https://github.com/chantrangcong0-boop/SE_Project/pull/162) | Huy |
| — | P3 | Tiêu đề chi tiết đợt cho mã và tên dài xuống dòng để hiển thị đầy đủ, giữ các nút tải lại và kết thúc đợt dùng được trên màn hình nhỏ | Mã liền 32 ký tự và tên liền 120 ký tự hợp lệ vượt chiều rộng khung chi tiết rồi bị cắt ở 375 px, khó phân biệt các đợt chỉ khác phần đuôi. Phát hiện bổ sung khi rà soát phần quỹ | [#164](https://github.com/chantrangcong0-boop/SE_Project/pull/164) | Huy |
| F-10 | P3 | Bổ sung đầu bảng cho năm API quỹ trong tài liệu, giữ nguyên chuỗi dán vào ô mã đợt để kiểm độ dài sau khi bỏ khoảng trắng | Bảng API quỹ hiện như đoạn chữ có dấu gạch đứng; ô mã đợt cắt ngầm chuỗi 32 ký tự có khoảng trắng, có thể tạo sai mã (CX-23-02, CX-4-02 phần mã đợt) | [#165](https://github.com/chantrangcong0-boop/SE_Project/pull/165) | Huy |
| — | P3 | Ô Tên đợt giữ nguyên nội dung dán và báo lỗi tại ô nếu tên vượt 120 ký tự sau khi bỏ khoảng trắng đầu cuối | Trình duyệt cắt mất ký tự cuối của tên hợp lệ có khoảng trắng ở đầu hoặc emoji, còn tên quá dài có thể bị lưu dưới dạng rút ngắn. Phát hiện bổ sung khi rà soát phần quỹ | [#178](https://github.com/chantrangcong0-boop/SE_Project/pull/178) | Huy |
| — | P1 | Khi quay lại đợt đang ghi đóng góp, chờ lần ghi đó hoàn tất rồi tải lại chi tiết và tổng tiền trước khi cho nhập tiếp | Chuyển A → B → A khi đang ghi tiền ở A có thể làm cả danh sách và chi tiết giữ số cũ, khiến Kế toán nhập lại khoản đã lưu. Phát hiện bổ sung khi rà soát phần quỹ | [#179](https://github.com/chantrangcong0-boop/SE_Project/pull/179) | Huy |
| — | P2 | Khi BQL quay lại đợt đang kết thúc, chờ yêu cầu hoàn tất rồi tải lại chi tiết và chặn gửi lặp. Khi đổi đợt, bỏ trạng thái chi tiết cũ để danh sách hiện đúng kết quả mới | Chuyển A → B → A khi đang kết thúc A có thể khiến A vẫn hiện Đang mở và cho bấm Kết thúc đợt lần nữa dù máy chủ đã đóng đợt. Phát hiện bổ sung khi rà soát phần quỹ | [#180](https://github.com/chantrangcong0-boop/SE_Project/pull/180) | Huy |

### 5.6. Báo cáo, thống kê và bản in

| Mã | Mức | Đã sửa | Vì sao (lỗi ở v1) | PR | Người làm |
|---|---|---|---|---|---|
| D-01 | P2 | Thống kê khai báo tính theo `[ngày bắt đầu, ngày kết thúc)` và ngày Việt Nam | Đếm cả khai báo kết thúc hôm nay, lệch với trạng thái trên màn hình (V5-hien-04) | [#102](https://github.com/chantrangcong0-boop/SE_Project/pull/102) | Tiến Nam |
| D-02 | P3 | Một bộ nhãn trạng thái công nợ cho màn hình, PDF và CSV | Màn hình ghi "Chưa thanh toán" trong khi CSV ghi "Chưa thu" (V5-hien-01) | [#93](https://github.com/chantrangcong0-boop/SE_Project/pull/93) | Tiến Nam |
| D-03 | P3 | API thống kê chỉ trả tiền dạng chuỗi chính xác | API trả kèm số JSON, số lớn có thể bị JavaScript làm tròn (V5-hien-02) | [#94](https://github.com/chantrangcong0-boop/SE_Project/pull/94) | Tiến Nam |
| D-04 | P3 | Làm tròn tỷ lệ đã thu đến 0,1% | Tỷ lệ bị cắt bỏ phần lẻ thay vì làm tròn (V5-hien-03) | [#95](https://github.com/chantrangcong0-boop/SE_Project/pull/95) | Tiến Nam |
| D-05 | P3 | Giờ thu, hủy và đóng góp hiện theo giờ Việt Nam | Hiện giờ UTC, lệch 7 giờ và có thể sai ngày (V5-hien-05) | [#96](https://github.com/chantrangcong0-boop/SE_Project/pull/96) | Tiến Nam |
| D-06 | P3 | "Ngày lập" trên PDF theo giờ Việt Nam | Ngày lập phụ thuộc múi giờ của máy in (V5-hien-06) | [#98](https://github.com/chantrangcong0-boop/SE_Project/pull/98) | Tiến Nam |
| D-07 | P3 | Bản in giữ viền dưới dòng cuối của bảng | Dòng cuối mất viền khi in (V5-hien-07) | [#97](https://github.com/chantrangcong0-boop/SE_Project/pull/97) | Tiến Nam |
| D-08 | P3 | In khổ A5 vẫn giữ dạng bảng | Khổ A5 hẹp nên bản in chuyển sang dạng thẻ của giao diện điện thoại (V5-tiennam-05) | [#103](https://github.com/chantrangcong0-boop/SE_Project/pull/103) | Tiến Nam |
| D-09 | P3 | Cảnh báo xuất CSV cũ tự xóa khi tải lại và không lọt vào bản in | Cảnh báo cũ vẫn còn sau khi tải lại và xuất hiện trên PDF (V5-tiennam-03) | [#104](https://github.com/chantrangcong0-boop/SE_Project/pull/104) | Tiến Nam |
| D-11 | Test | Thêm test biên cho thống kê: mốc tuổi 18 và 60, kỳ trống, phiếu đã hủy, tổng đóng góp vượt số nguyên an toàn của JavaScript | Thống kê thiếu test cho các ca biên (V5-hien-09) | [#105](https://github.com/chantrangcong0-boop/SE_Project/pull/105) | Tiến Nam |
| E-08 | P1 | Đọc lại báo cáo trước khi in hoặc xuất PDF | Bản in có thể dùng số liệu cũ sau khi người khác ghi thu (CX-8-02) | [#124](https://github.com/chantrangcong0-boop/SE_Project/pull/124) | Tiến Nam |
| E-15 | P2 | Cập nhật bộ lọc loại phí khi tải lại báo cáo | Danh sách phí cũ khiến người dùng không lọc được phí vừa thêm (CX-14-02) | [#127](https://github.com/chantrangcong0-boop/SE_Project/pull/127) | Tiến Nam |
| E-16 | P2 | Giữ đủ bảy cột trên PDF A4 dọc khi mã dài | Mã căn hoặc mã phí dài đẩy cột còn nợ và trạng thái ra ngoài trang (CX-9-01) | [#128](https://github.com/chantrangcong0-boop/SE_Project/pull/128) | Tiến Nam |

### 5.7. Giao diện chung

| Mã | Mức | Đã sửa | Vì sao (lỗi ở v1) | PR | Người làm |
|---|---|---|---|---|---|
| D-10 | P3 | Mỗi trang có khung bắt lỗi riêng, giữ menu và cho thử lại | Một trang lỗi hiển thị làm hỏng cả ứng dụng, mất luôn menu điều hướng (V5-hien-08) | [#99](https://github.com/chantrangcong0-boop/SE_Project/pull/99) | Tiến Nam |
| D-14 | P2 | Bảng thu phí giữ nguyên từng từ (mã, ngày, số tiền) và cuộn ngang trong khung khi không đủ chỗ ở mọi kích thước màn hình; danh sách phạm vi kỳ và khối chi tiết phát hành có chiều rộng tối thiểu | `overflow-wrap: anywhere` cho phép cột co còn một ký tự: ở 1024 và 768 px cột "Dữ liệu lúc phát hành" chỉ còn 37–73 px, chữ bị bẻ từng ký tự và dòng cao 112–361 px; ngày và mã kỳ ở bảng Kỳ thu bị bẻ đôi (V7-02) | [#151](https://github.com/chantrangcong0-boop/SE_Project/pull/151) | Hiển |
| E-14 | P2 | Làm mới công nợ và danh sách khi tìm nhanh căn hộ | Tìm lại cùng căn vẫn thấy số nợ cũ, quay về danh sách có thể thiếu căn vừa tìm (CX-4-01, CX-4-04) | [#126](https://github.com/chantrangcong0-boop/SE_Project/pull/126) | Tiến Nam |
| F-06 | P2 | Giữ nguyên căn đang xem và báo mã căn vừa tạo khi phản hồi về muộn | Tự mở căn vừa tạo làm mất diện tích đang nhập ở căn khác (CX-21-01) | [#172](https://github.com/chantrangcong0-boop/SE_Project/pull/172) | Tiến Nam |
| E-17 | P2 | Bỏ giới hạn cắt chuỗi ở ba ô: mã căn, tên đăng nhập và mã phí; server kiểm độ dài sau khi bỏ khoảng trắng. Phần còn lại tách sang F-01 (cư dân), E-18 (ô tìm căn), E-19 (biển xe) và F-10 (mã đợt, đã merge #165) | Giới hạn trên ô nhập cắt chuỗi trước khi chuẩn hóa, có thể lưu sai giá trị hợp lệ sau khi bỏ khoảng trắng; #153 chỉ sửa ba ô, chưa xử lý toàn bộ CX-4-02 | [#153](https://github.com/chantrangcong0-boop/SE_Project/pull/153) | Dương |
| E-18 | P2 | Tạo và tìm mã căn cùng uppercase Unicode, kiểm exact sau truy vấn DB; tìm nhanh và bộ lọc không đổi chữ số mũ, ô tìm kiểm độ dài sau chuẩn hóa | `ß` được uppercase khác nhau giữa tạo và tìm; collation có thể coi `A10¹` như `A101`; `maxLength` cắt chuỗi dán trước khi bỏ khoảng trắng (CX-4-05, CX-10-03, CX-4-02 phần ô tìm) | — | Dương |
| E-19 | P2 | Làm mới ngày xe khi qua ngày hoặc quay lại tab và ngay trước khi gửi; tách lỗi/đóng riêng hai form; chỉ đếm xe sau tải thành công; ô biển số không cắt chuỗi dán | Ngày bị cũ qua nửa đêm; thao tác thôi gửi làm mất bản nháp đăng ký; tải lỗi hiện 0 xe; `maxLength` cắt biển số trước chuẩn hóa (CX-16-01, CX-16-02, CX-7-05, CX-4-02 phần biển số) | — | Dương |

### 5.8. CSDL, script, CI và tài liệu

| Mã | Mức | Đã sửa | Vì sao (lỗi ở v1) | PR | Người làm |
|---|---|---|---|---|---|
| C-01 | P1 | Sửa test trình duyệt HT3.05 ghi cứng ngày; CI chạy cho PR và push vào `release/**` | CI trên `cf37e28` đỏ vì test ghi cứng ngày 2026-12-12, và nhánh ngoài `main` không có CI (V6-congminh-04) | [#64](https://github.com/chantrangcong0-boop/SE_Project/pull/64) | Hiển |
| C-07 | P1 | `scripts/verify-local.mjs` khớp dữ liệu demo, thêm chế độ `--ht3-demo-data` | Script kiểm tra trên Windows báo FAIL với dữ liệu demo hợp lệ (V6-chan-01) | [#70](https://github.com/chantrangcong0-boop/SE_Project/pull/70) | Công Minh |
| C-08 | P1 | README hướng dẫn cài đủ migration, vai trò, tài khoản demo và quyền MySQL runtime | Làm theo hướng dẫn cũ không dựng được CSDL chạy app (V6-chan-02, V6-chan-03) | [#66](https://github.com/chantrangcong0-boop/SE_Project/pull/66) | Công Minh |
| C-09 | P1 | Seed 14 chỉ bổ sung hồ sơ mẫu, không ghi đè hồ sơ nhập tay | Nạp lại seed điền đè thông tin mẫu vào hồ sơ cư dân người dùng đã nhập (V6-congminh-03) | [#69](https://github.com/chantrangcong0-boop/SE_Project/pull/69) | Công Minh |
| C-10 | P2 | Script probe Sprint 3 dựng đúng schema hiện tại | Probe dựng CSDL thiếu migration 10, 12 và 13 nên không khớp schema hiện tại (V6-chan-05, V6-congminh-06) | [#73](https://github.com/chantrangcong0-boop/SE_Project/pull/73) | Công Minh |
| C-11 | P2 | SQL đối soát mẫu loại lần thu đã hủy | SQL mẫu cộng cả lần thu đã hủy vào số đã thu (V6-chan-09) | [#74](https://github.com/chantrangcong0-boop/SE_Project/pull/74) | Công Minh |
| C-12 | P2 | SDD và SRS mô tả đúng cách khóa, trạng thái công nợ và kiểu lưu tiền `DECIMAL` | Tài liệu ghi tiền lưu `BIGINT` và cách khóa khác với code (V6-chan-11) | [#72](https://github.com/chantrangcong0-boop/SE_Project/pull/72) | Công Minh |
| C-16 | P2 | Tài khoản MySQL của Docker demo không còn quyền `DELETE` trên bảng `residents` | Quyền xóa cư dân là thừa, ứng dụng không có thao tác xóa cư dân (phần Docker của V6-chan-03) | [#133](https://github.com/chantrangcong0-boop/SE_Project/pull/133) | Chấn |
| C-17 | P2 | Lệnh Docker trong script dựng demo và kiểm thử chỉ nhận tên biến môi trường chứa mật khẩu qua `-e`, không nhận giá trị trong đối số | Mật khẩu trong đối số lệnh Docker có thể bị lộ khi xem danh sách tiến trình (V6-chan-06) | [#148](https://github.com/chantrangcong0-boop/SE_Project/pull/148) | Chấn |
| C-18 | P2 | Smoke Sprint 1 chỉ nhận `AN_CU_API_URL` là origin loopback, bỏ proxy và từ chối chuyển hướng; thêm `test_sprint1_guards.py` | Smoke có thể gửi mật khẩu demo tới bất kỳ địa chỉ nào đặt trong biến môi trường (V6-chan-07) | [#134](https://github.com/chantrangcong0-boop/SE_Project/pull/134) | Chấn |
| C-19 | P2 | Test đăng nhập sai thay ký tự đầu bằng ASCII khác để giữ mật khẩu thử trong giới hạn 72 byte UTF-8, kể cả đầu vào đúng 72 byte | Cách nối thêm ký tự có thể vượt giới hạn và bị 400 thay vì kiểm được nhánh sai mật khẩu trả 401 (V6-chan-08) | [#149](https://github.com/chantrangcong0-boop/SE_Project/pull/149) | Chấn |
| C-20 | P2 | `AGENTS.md` và `agent.team/rules/*.md` mô tả đúng phạm vi Sprint 3 và v2: quyền, API, cách tính phí, CI cho `release/**` | Hướng dẫn cho agent còn ghi các chức năng đã làm là "chưa có" (V6-chan-10, V1-huan-04) | [#135](https://github.com/chantrangcong0-boop/SE_Project/pull/135) | Chấn |
| C-21 | P2 | Hướng dẫn sử dụng: đổi bộ lọc thì bấm **Áp dụng bộ lọc** trước khi xuất, **Tải lại** chỉ cập nhật theo bộ lọc đã áp dụng | Hướng dẫn bảo bấm **Tải lại** sau khi đổi bộ lọc, làm theo sẽ xuất sai dữ liệu (V6-chan-12, V5-tiennam-06) | [#136](https://github.com/chantrangcong0-boop/SE_Project/pull/136) | Chấn |
| C-22 | P3 | Mục lục cuối kỳ ghi đúng commit bàn giao `8574e65`, bỏ việc đã xong khỏi danh sách còn mở | Mục lục ghi commit trước bản bàn giao và còn nhắc việc triển khai lại đã làm (V6-chan-14) | [#137](https://github.com/chantrangcong0-boop/SE_Project/pull/137) | Chấn |
| F-08, F-09 | P2 | Dẫn tới hướng dẫn cài bản 2.0 và kiểm thử mẫu JSON khoản phải thu bằng `parseBillingResponse` | Cài theo tài liệu cũ thiếu migration và tài khoản (CX-20-01). Mẫu JSON cũ thiếu trường bắt buộc (CX-23-01). | [#176](https://github.com/chantrangcong0-boop/SE_Project/pull/176) | Chấn |
| E-30 | P2 | Seed 11 tôn trọng việc bỏ chủ hộ. Seed 14 tạo hoặc bổ sung sự kiện tạm vắng mẫu của A102 | Nạp lại tự gán chủ hộ và khai báo mẫu thiếu lịch sử (CX-9-02, CX-9-03) | [#113](https://github.com/chantrangcong0-boop/SE_Project/pull/113) | Công Minh |
| F-13 | P2 | Seed 11 không tự đặt chủ hộ ở căn có người đã chuyển đi | Chủ hộ mẫu chuyển đi rồi nạp lại seed thì thành viên mới thành chủ hộ, không có lịch sử; E-30 mới xử lý trường hợp bỏ chủ hộ (phần còn lại của CX-9-02) | [#183](https://github.com/chantrangcong0-boop/SE_Project/pull/183) | Hiển |
| E-31 | P3 | Hướng dẫn nhập CSV vào Excel giữ nguyên mã và số tiền | Excel tự đổi kiểu khi mở CSV làm mất số 0 đầu mã và làm tròn tiền dài (CX-2-02) | [#129](https://github.com/chantrangcong0-boop/SE_Project/pull/129) | Tiến Nam |
| E-32 | P2 | Đối chiếu US-10 và US-11 với phạm vi và kết quả kiểm thử thực tế | Tài liệu Sprint 1 vừa ghi chưa có luồng ghi, vừa ghi đạt toàn bộ (CX-16-03) | [#138](https://github.com/chantrangcong0-boop/SE_Project/pull/138) | Tiến Nam |
| — | P2 | README và `agent.team/rules/database.md` liệt kê migration 15 trong thứ tự cài | Hướng dẫn cài thủ công dừng ở migration 13, làm theo sẽ thiếu cột 500 ký tự của B-01 (phát hiện khi soạn CHANGELOG) | [#111](https://github.com/chantrangcong0-boop/SE_Project/pull/111) | Hiển |

### 5.9. Rà soát theo hai vai trò

Đợt rà soát ngày 21/12/2026 đóng vai BQL và Kế toán trên bản dựng từ `345bba8`. Các dòng dưới chưa tính vào tổng ở mục 1.

| Mã | Mức | Đã sửa | Vì sao | PR | Người làm |
|---|---|---|---|---|---|
| R-01 | P1 | Nhập chỉ số và phát hành cùng khóa kỳ thu trước, loại phí sau | Hai thao tác khóa ngược thứ tự nên khi chạy cùng lúc MySQL báo deadlock, máy chủ trả 500 | [#187](https://github.com/chantrangcong0-boop/SE_Project/pull/187) | — |
| R-02 | P2 | Thêm nút **Hủy khai báo** cho khai báo chưa bắt đầu | Khai nhầm ngày tương lai thì phải đợi tới ngày đó mới kết thúc được | [#187](https://github.com/chantrangcong0-boop/SE_Project/pull/187) | — |
| R-03 | P2 | Sửa được **Ngày chuyển đến** trong form cư dân | Nhập sai ngày thì không có cách sửa | [#187](https://github.com/chantrangcong0-boop/SE_Project/pull/187) | — |
| R-04 | P2 | Chặn ghi đóng góp ngoài thời gian của đợt, form ghi rõ lý do | Ngày bắt đầu và kết thúc của đợt chỉ để hiển thị, không có tác dụng | [#187](https://github.com/chantrangcong0-boop/SE_Project/pull/187) | — |
| R-05 | P2 | Giới hạn đăng nhập theo tài khoản, thêm mức chung cho địa chỉ | Một người nhập sai nhiều lần làm cả văn phòng dùng chung mạng không đăng nhập được | [#187](https://github.com/chantrangcong0-boop/SE_Project/pull/187) | — |
| R-06 | P3 | Kiểm dạng số điện thoại khi thêm và sửa cư dân | Nhận cả chữ và ký hiệu | [#187](https://github.com/chantrangcong0-boop/SE_Project/pull/187) | — |
| R-07 | P3 | Đưa **Báo cáo kỳ thu** vào nhóm Báo cáo trên menu | Báo cáo nằm ở hai nhóm khác nhau, khó tìm | [#187](https://github.com/chantrangcong0-boop/SE_Project/pull/187) | — |
| R-08 | P3 | Chặn tạo kỳ thu quá 12 tháng tới | Gõ nhầm năm tạo được kỳ rất xa và không xóa được | [#187](https://github.com/chantrangcong0-boop/SE_Project/pull/187) | — |
| — | P2 | Vẽ lại use case, sơ đồ lớp nghiệp vụ và thành phần theo bản 2.0; thêm Product Vision và Product Backlog vào `docs/final` | Sơ đồ dừng ở Sprint 1–2, thiếu 11 trên 18 nhóm chức năng; Vision và Backlog chỉ có ngoài repo | — | — |

## 6. Chưa làm và giới hạn đã biết

**Đợt review chéo:** 59/59 việc đã merge, không còn việc chưa merge.

**Đợt kiểm thử tự động:** E-18 đã merge ở [#181](https://github.com/chantrangcong0-boop/SE_Project/pull/181), E-19 ở [#182](https://github.com/chantrangcong0-boop/SE_Project/pull/182). Không còn việc mã E chưa merge.

**Rà soát theo hai vai trò:** Nhóm đã xác nhận QĐ-V2-09 đến QĐ-V2-12.

**Kiểm lại F-11 (Hiển):** cần bằng chứng chạy đúng ca gốc cho 20 lỗi đã có bản sửa; lần 2 kiểm lại các lỗi còn lại sau khi các việc F và E đã merge. Việc đối chiếu CHANGELOG này không thay thế kết quả kiểm thử đó.

**Giới hạn đã biết:**
- **Phạm vi kiểm phiên bản (QĐ-V2-07):** Căn hộ, cư dân (sửa và chuyển đi), loại phí, đơn giá và phạm vi kỳ đã kiểm phiên bản (E-05, E-06). Tài khoản, chỉ số điện nước và đóng kỳ không nằm trong phạm vi QĐ-V2-07.
- **Kiểm thử tự động vẫn đang chạy.** Phát hiện mới sau ngày 20/12/2026 sẽ được xếp mức và giao thêm việc.
- **Một số bộ kiểm không chạy trong CI.** CI chưa chạy smoke `payments-db`, `ht3-db`, test trình duyệt báo cáo `sprint3-report-browser.mjs`, test đổi mật khẩu `ht306-password-browser.mjs` và `tests/db/verify-ht3-resident-seeds.sh`. Cần chạy tay khi sửa phần liên quan.

## 7. Cách cập nhật file này

Mỗi PR vào `release/v2.0` phải cập nhật file này trong cùng PR:
1. Thêm một dòng vào bảng đúng nhóm ở mục 5. Ghi rõ đã sửa gì, lỗi ở v1 là gì, mã phát hiện gốc và số PR.
2. Xóa việc đó khỏi mục 6.
3. Nếu thay đổi API, CSDL hoặc hành vi người dùng thấy được, thêm vào mục 4.
4. Theo phân công đợt 3, mỗi PR chỉ thêm một dòng của việc mình ở mục 5 và xóa dòng tương ứng ở mục 6; không sửa số đếm ở mục 1. Huy tổng hợp lại mục 1 theo GitHub trong F-12 và khi các việc còn lại đã merge, kiểm tổng theo mức, theo nhóm và số dòng có mã ở mục 5 phải khớp nhau. Dòng không gắn mã được giữ riêng, không cộng vào tổng việc có mã.

Khi chốt bản 2.0, ghi ngày phát hành và commit được gắn tag ở đầu file.
