# Đặc tả yêu cầu phần mềm (SRS) · An Cư

Bản tổng hợp của An Cư 2.0, đối chiếu với `aa75a8f` cộng các bản sửa R-01 đến R-08 ngày 21/12/2026. Tài liệu gom các yêu cầu đã chốt qua 3 sprint và các quyết định của bản 2.0. Chi tiết từng tiêu chí và ca kiểm nằm trong hồ sơ sprint được dẫn ở từng mục.

## 1. Giới thiệu

### 1.1. Mục đích

Mô tả đầy đủ chức năng và ràng buộc của An Cư, hệ thống web quản lý một chung cư cho hai vai trò Ban quản lý (BQL) và Kế toán. Người đọc là giảng viên chấm, thành viên nhóm và người tiếp nhận mã nguồn.

### 1.2. Phạm vi

An Cư quản lý hồ sơ căn hộ, cư dân, nhân khẩu và phương tiện; cấu hình phí, phát hành khoản phải thu theo kỳ; ghi thu từng phần có biên nhận; theo dõi công nợ, quỹ đóng góp, báo cáo và thống kê.

**Ngoài phạm vi bản nộp:** cổng cho cư dân, thanh toán online, hoàn tiền cho cư dân, mở lại kỳ đã đóng, bảng hộ gia đình tách khỏi căn hộ, nhiều tòa nhà, gửi email nhắc phí, nhập/xuất Excel (XLSX), nhật ký thao tác chung cho mọi màn hình, quản lý tầng. [Decision Log](../sprint-3/decision-log.md#ngoài-phạm-vi-bản-nộp) · [Giới hạn đã biết](GIOI_HAN.md)

### 1.3. Thuật ngữ

| Thuật ngữ | Nghĩa |
| --- | --- |
| BQL | Ban quản lý chung cư, vai trò `BQL`. |
| Kế toán | Vai trò `ACCOUNTANT`. |
| Kỳ thu | Một tháng lịch, mã `YYYY-MM`, trạng thái mở hoặc đã đóng. |
| Phạm vi kỳ–phí | Danh sách căn hộ được tính cho một loại phí trong một kỳ. |
| Khoản phải thu | Số tiền một căn phải nộp cho một loại phí trong một kỳ, lưu kèm snapshot đơn giá và căn cứ tính. |
| Lần thu | Một lần Kế toán ghi nhận tiền cho một khoản phải thu, có một biên nhận. |
| Hủy lần thu | Đánh dấu một lần thu ghi nhầm, có lý do; bản ghi gốc vẫn giữ. |

### 1.4. Tài liệu tham chiếu

- [Product Vision](VISION.md) và [Product Backlog](BACKLOG.md).
- Hồ sơ đề xuất: `Nhom-ky-nay/01 - Tai lieu du an` (Charter, WBS, rủi ro, backlog ban đầu).
- Bản 2.0: [CHANGELOG](../../CHANGELOG.md), gồm quyết định QĐ-V2-01 đến QĐ-V2-12 và từng việc sửa.
- Sprint 1: [user-stories](../sprint-1/user-stories.md), [acceptance-criteria](../sprint-1/acceptance-criteria.md), [business-rules](../sprint-1/business-rules.md), [use-cases](../sprint-1/use-cases.md).
- Sprint 2: [acceptance](../sprint-2/acceptance.md), [business-rules](../sprint-2/business-rules.md), [use-cases](../sprint-2/use-cases.md).
- Sprint 3: [user-stories](../sprint-3/user-stories.md), [acceptance](../sprint-3/acceptance.md), [business-rules](../sprint-3/business-rules.md), [use-cases](../sprint-3/use-cases.md), [decision-log](../sprint-3/decision-log.md), [question-log](../sprint-3/question-log.md).

## 2. Mô tả tổng quan

### 2.1. Bối cảnh

Trước khi có hệ thống, BQL ghi hồ sơ căn hộ và cư dân trên sổ và bảng tính rời. Kế toán tự tính tiền theo diện tích, số xe, chỉ số điện nước; thu nhiều lần và đối soát thủ công. Sai sót thường gặp là tính sai, phát hành trùng, mất dấu lần thu và khó tra công nợ từng căn. [Bối cảnh Sprint 1](../sprint-1/business-context.md) · [Bối cảnh Sprint 2](../sprint-2/business-context.md)

### 2.2. Tác nhân

| Tác nhân | Mô tả | Quyền chính |
| --- | --- | --- |
| BQL | Quản lý hồ sơ và cấu hình thu. | Ghi căn hộ, cư dân, nhân khẩu, tạm trú/tạm vắng, xe; ghi danh mục phí, đơn giá, kỳ thu; đóng kỳ; mở và kết thúc quỹ; quản trị tài khoản. |
| Kế toán | Thu tiền và đối soát. | Ghi thu, hủy lần thu, ghi nhận đóng góp; đọc hồ sơ và cấu hình. |
| Cả hai | | Xem trước và phát hành khoản phải thu; nhập chỉ số điện nước; xem công nợ, biên nhận, báo cáo, thống kê; tự đổi mật khẩu. |

Người chưa đăng nhập chỉ mở được trang đăng nhập. Mọi API khác trả `401`. Gọi sai vai trò trả `403` và dữ liệu không đổi.

### 2.3. Ràng buộc

- Một chung cư; dữ liệu demo 20 căn giả lập, không dùng dữ liệu người thật.
- Tiền là số nguyên VNĐ; không có số lẻ đồng trong dữ liệu lưu.
- Trình duyệt hiện đại (Chromium, Firefox, Edge); giao diện tiếng Việt.
- Stack: React 19 + Vite, Spring Boot 4 / Java 25, MySQL 8.4.

### 2.4. Giả định

Các chính sách nghiệp vụ (cách tính phí, khóa chống trùng, xử lý ghi nhầm) là quyết định của nhóm khi chưa có chung cư thật xác nhận. Mỗi quyết định có mã Q-S2, Q-S3 hoặc QĐ trong [Decision Log](../sprint-3/decision-log.md). Quyết định QĐ-V2 nằm trong [CHANGELOG](../../CHANGELOG.md#3-quyết-định-nghiệp-vụ-mới).

## 3. Yêu cầu chức năng

Tổng cộng 27 user story qua 3 sprint (11 + 5 + 11), 7 quyết định mở rộng QĐ-03 đến QĐ-09 và 12 quyết định của bản 2.0 QĐ-V2-01 đến QĐ-V2-12. Nhóm đã xác nhận cả bốn quy tắc QĐ-V2-09 đến QĐ-V2-12.

Sơ đồ use case theo vai trò: [UML](uml/README.md).

### 3.1. Tài khoản và phân quyền

| Mã | Yêu cầu | Nguồn |
| --- | --- | --- |
| US-01 | Đăng nhập bằng tài khoản được cấp; sai thông tin không lộ tài khoản nào tồn tại. | [S1](../sprint-1/user-stories.md) |
| US-02 | Kiểm soát quyền theo vai trò ở phía máy chủ. | [S1](../sprint-1/user-stories.md) |
| US-03 | Đăng xuất; token cũ bị thu hồi. | [S1](../sprint-1/user-stories.md) |
| US-S3-10 | BQL tạo tài khoản (BQL hoặc Kế toán), đặt lại mật khẩu, khóa và mở khóa. Không xóa tài khoản, không tự khóa chính mình. | [S3](../sprint-3/user-stories.md), QĐ-02 |
| QĐ-V2-01 | Luôn còn ít nhất một tài khoản BQL hoạt động. Thao tác khóa làm mất BQL cuối cùng trả `409 LAST_ACTIVE_BQL`. | [account-api-v2](../sprint-3/account-api-v2.md) |
| QĐ-09 | Người dùng tự đổi mật khẩu khi biết mật khẩu hiện tại. Mật khẩu mới ít nhất 12 ký tự, tối đa 72 byte UTF-8, khác mật khẩu cũ. Đổi xong mọi phiên bị thu hồi. | [bluemoon-api](../sprint-3/bluemoon-api.md) |

### 3.2. Hồ sơ căn hộ, cư dân và phương tiện

| Mã | Yêu cầu | Nguồn |
| --- | --- | --- |
| US-04–06 | Xem danh sách, tìm theo mã, xem chi tiết căn hộ (mã, diện tích). | [S1](../sprint-1/user-stories.md) |
| US-07–08 | BQL thêm căn hộ và sửa diện tích; mã không đổi sau khi tạo. | [S1](../sprint-1/user-stories.md) |
| BR-S1-09 | BQL xóa căn chỉ khi chưa có cư dân, xe, khoản đóng góp, lịch sử biến động và chưa thuộc phạm vi kỳ thu. Lỗi chỉ rõ liên kết đang chặn. | [BR S1](../sprint-1/business-rules.md) |
| US-09–11, US-S3-09 | Xem cư dân của căn; BQL thêm, sửa, đánh dấu chủ hộ, đánh dấu chuyển đi. Mỗi căn tối đa một chủ hộ đang ở. | [S3](../sprint-3/user-stories.md) |
| QĐ-03 | Nhân khẩu có giới tính, ngày sinh, CCCD 12 số (duy nhất trong cư dân đang ở), quan hệ với chủ hộ, ngày chuyển đến. | [Decision Log](../sprint-3/decision-log.md#qd-03) |
| QĐ-V2-03 | API chỉ trả 4 số cuối CCCD. Khi sửa hồ sơ, để trống ô CCCD nghĩa là giữ nguyên số cũ. | [bluemoon-api](../sprint-3/bluemoon-api.md#nhân-khẩu-ht313) |
| QĐ-04 | Lịch sử biến động nhân khẩu tự ghi, chỉ thêm, không sửa, không xóa. | [Decision Log](../sprint-3/decision-log.md#qd-04) |
| QĐ-05 | BQL khai báo tạm trú/tạm vắng cho cư dân đang ở; hai khai báo cùng loại không trùng thời gian; kết thúc bằng ngày kết thúc. | [Decision Log](../sprint-3/decision-log.md#qd-05) |
| QĐ-V2-04 | Ngày chuyển đến, chuyển đi, đăng ký xe và thôi gửi xe không được sau hôm nay. Khai báo tạm trú/tạm vắng được bắt đầu ở tương lai và hiện "Sắp hiệu lực". Hiệu lực tính theo khoảng `[bắt đầu, kết thúc)`. | [CHANGELOG](../../CHANGELOG.md#3-quyết-định-nghiệp-vụ-mới) |
| QĐ-V2-06 | Khi cư dân chuyển đi, các khai báo còn mở tự kết thúc tại ngày đó, trong cùng giao dịch. | [CHANGELOG](../../CHANGELOG.md#3-quyết-định-nghiệp-vụ-mới) |
| QĐ-V2-08 | Ngày kết thúc khai báo phải sau ngày bắt đầu. Khai báo chưa có hiệu lực bị hủy khi chuyển đi vẫn được giữ lại và hiện "Đã hủy, chưa có hiệu lực". | [CHANGELOG](../../CHANGELOG.md#3-quyết-định-nghiệp-vụ-mới) |
| QĐ-V2-09 | BQL hủy được khai báo chưa tới ngày bắt đầu. Khai báo đã bắt đầu thì dùng Kết thúc. | [CHANGELOG](../../CHANGELOG.md#3-quyết-định-nghiệp-vụ-mới) |
| QĐ-V2-10 | BQL sửa được ngày chuyển đến khi nhập sai. Ngày mới không sau hôm nay, không trước ngày sinh và không sau khai báo sớm nhất. Lịch sử ghi ngày cũ và ngày mới. | [CHANGELOG](../../CHANGELOG.md#3-quyết-định-nghiệp-vụ-mới) |
| QĐ-06 | BQL đăng ký xe máy, ô tô, xe đạp theo căn; biển số duy nhất trong xe đang gửi, so theo phần chữ và số nên `29A-123.45` trùng với `29a12345`; thôi gửi ghi ngày, không xóa. | [Decision Log](../sprint-3/decision-log.md#qd-06) |

### 3.3. Cấu hình phí và kỳ thu

| Mã | Yêu cầu | Nguồn |
| --- | --- | --- |
| US-S2-01 | BQL quản lý danh mục phí. Năm cách tính: `fixed`, `per_m2`, `per_unit` (chỉ số), `per_motor`, `per_car`. | [S2](../sprint-2/acceptance.md), QĐ-06, QĐ-07 |
| US-S2-02 | BQL đặt đơn giá có ngày hiệu lực, giữ lịch sử giá cũ. | [S2](../sprint-2/acceptance.md) |
| US-S2-03 | Người lập kỳ chọn tháng, loại phí và căn áp dụng. | [S2](../sprint-2/acceptance.md) |
| QĐ-V2-11 | Chỉ tạo được kỳ thu trong vòng 12 tháng tới. | [CHANGELOG](../../CHANGELOG.md#3-quyết-định-nghiệp-vụ-mới) |
| QĐ-07 | Với phí theo chỉ số, BQL hoặc Kế toán nhập chỉ số từng căn trước khi phát hành; thiếu chỉ số thì không phát hành; sau phát hành chỉ số bị khóa. | [Decision Log](../sprint-3/decision-log.md#qd-07) |
| US-S3-06 | BQL đóng kỳ đang mở. Kỳ đã đóng không phát hành thêm, không sửa phạm vi, vẫn ghi thu và hủy lần thu cho khoản cũ. Trước khi đóng, giao diện báo các phí chưa phát hành. | [S3](../sprint-3/user-stories.md) |

### 3.4. Phát hành khoản phải thu

| Mã | Yêu cầu | Nguồn |
| --- | --- | --- |
| US-S2-04 | BQL hoặc Kế toán xem trước số tiền từng căn rồi mới phát hành. Phát hành là all-or-nothing. | [S2](../sprint-2/acceptance.md) |
| BR08, Q-S2-07 | Khóa duy nhất căn hộ–kỳ–phí; phát hành lặp trả `409`, không tạo trùng. | [BR S2](../sprint-2/business-rules.md) |
| BR09, BR20 | Dùng đơn giá có hiệu lực tại ngày phát hành; lưu snapshot đơn giá, diện tích hoặc số lượng, trạng thái `UNPAID`, người và thời điểm phát hành. | [BR S2](../sprint-2/business-rules.md) |
| US-S3-11 | Số tiền lẻ đồng làm tròn HALF_UP về đồng. | [S3](../sprint-3/user-stories.md) |
| US-S2-05 | Tra cứu khoản đã phát hành theo kỳ, kèm căn cứ tính tại thời điểm phát hành. | [S2](../sprint-2/acceptance.md) |

### 3.5. Thu tiền và công nợ

| Mã | Yêu cầu | Nguồn |
| --- | --- | --- |
| US-S3-01 | Chỉ Kế toán ghi thu từng phần, có phương thức `CASH` (tiền mặt) hoặc `TRANSFER` (chuyển khoản). Số tiền là số nguyên dương, không vượt số còn nợ. Mỗi yêu cầu có mã `clientRequestId`; gửi lại cùng mã không ghi hai lần. | [S3](../sprint-3/user-stories.md), [payment-api](../sprint-3/payment-api.md) |
| US-S3-02 | Xem công nợ: phải thu, đã thu, còn nợ, trạng thái `UNPAID` / `PARTIALLY_PAID` / `PAID`. | [S3](../sprint-3/user-stories.md) |
| US-S3-03–04 | Xem lịch sử lần thu và biên nhận từng lần; biên nhận giữ số dư tại thời điểm thu; in phiếu thu. | [receipt-contract](../sprint-3/receipt-contract.md) |
| US-S3-05 | Kế toán hủy lần thu ghi nhầm, lý do bắt buộc; số đã thu giảm; biên nhận hiện ĐÃ HỦY. | [S3](../sprint-3/user-stories.md), Q-S3-01 |
| US-S3-08 | Xem công nợ của một căn qua các kỳ. | [S3](../sprint-3/user-stories.md) |

### 3.6. Quỹ đóng góp

| Mã | Yêu cầu | Nguồn |
| --- | --- | --- |
| QĐ-08 | Tách khỏi phí bắt buộc. BQL mở và kết thúc đợt; Kế toán ghi nhận đóng góp theo căn, có mã yêu cầu chống ghi hai lần. Đợt đã kết thúc không nhận thêm. Khoản đã ghi không hủy được. | [Decision Log](../sprint-3/decision-log.md#qd-08) |
| QĐ-V2-12 | Chỉ ghi nhận đóng góp từ ngày bắt đầu đến hết ngày kết thúc của đợt. | [CHANGELOG](../../CHANGELOG.md#3-quyết-định-nghiệp-vụ-mới) |

### 3.7. Báo cáo và thống kê

| Mã | Yêu cầu | Nguồn |
| --- | --- | --- |
| US-S3-07 | Báo cáo kỳ: tổng phải thu, đã thu, còn nợ, số khoản theo trạng thái; lọc theo căn, loại phí, trạng thái; xuất CSV đúng bộ lọc; lưu PDF qua hộp thoại in. | [report-api](../sprint-3/report-api.md) |
| QĐ-09 | Thống kê cho cả hai vai trò: nhân khẩu theo giới tính và nhóm tuổi, tạm trú/tạm vắng đang hiệu lực, xe đang gửi, tỷ lệ đã thu theo kỳ (bỏ lần thu đã hủy), tổng đóng góp theo đợt. | [Decision Log](../sprint-3/decision-log.md#qd-09) |

### 3.8. Quy tắc nhập liệu và sửa đồng thời (bản 2.0)

| Mã | Yêu cầu | Nguồn |
| --- | --- | --- |
| QĐ-V2-02 | Ô tiền nhận chữ số liền (`500000`) hoặc chấm nhóm nghìn đúng ba chữ số (`500.000`). Dạng khác báo lỗi tại ô. | [CHANGELOG](../../CHANGELOG.md#3-quyết-định-nghiệp-vụ-mới) |
| QĐ-V2-07 | Sửa căn hộ, cư dân, loại phí, đơn giá hoặc phạm vi kỳ phải gửi phiên bản đã đọc. Nếu người khác đã lưu trước, máy chủ trả `409 STALE_DATA`, giao diện giữ nội dung đang nhập và mời tải lại. | [CHANGELOG](../../CHANGELOG.md#3-quyết-định-nghiệp-vụ-mới) |

## 4. Yêu cầu phi chức năng

| Mã | Nhóm | Yêu cầu | Cách đáp ứng ở bản 2.0 |
| --- | --- | --- | --- |
| NFR-01 | Bảo mật | Mọi API trừ đăng nhập cần Bearer hợp lệ; quyền kiểm ở máy chủ. | `SecurityConfig` liệt kê từng endpoint, mặc định `denyAll`. `PermissionMatrixTest` gọi từng API bằng khách, BQL, Kế toán. |
| NFR-02 | Bảo mật | Không lưu mật khẩu và token dạng rõ. | Mật khẩu băm BCrypt. Token ngẫu nhiên, máy chủ chỉ giữ SHA-256, hết hạn sau 30 phút (mặc định). Đăng nhập giới hạn 30 lần/phút cho mỗi tài khoản tại một địa chỉ mạng và 120 lần/phút cho mỗi địa chỉ. |
| NFR-03 | Toàn vẹn | Không mất hoặc ghi trùng tiền khi gửi lặp hay thao tác đồng thời. | Khóa duy nhất, `SELECT … FOR UPDATE`, `clientRequestId`. Ca hai luồng ghi thu đồng thời được chạy trên MySQL trong CI. |
| NFR-04 | Toàn vẹn | Lịch sử tài chính và biến động không bị sửa, xóa. | Lần thu, lần hủy, biến động nhân khẩu chỉ thêm. Không xóa cascade khoản thu. |
| NFR-05 | Chính xác | Tiền không sai do số thực. | MySQL lưu tiền bằng `DECIMAL` với scale 0. Giao diện dùng `BigInt` khi cộng trừ. |
| NFR-06 | Khả dụng | Dùng được trên máy tính và điện thoại, có chế độ tối. | Bố cục co giãn; ảnh minh chứng desktop, mobile và chế độ tối trong `docs/sprint-3/evidence`. |
| NFR-07 | Bảo trì | Mỗi thay đổi đi qua PR và kiểm thử tự động. | CI chạy test backend, lint/test/build frontend, smoke Docker với MySQL và trình duyệt. |
| NFR-08 | Triển khai | Dựng lại được từ đầu. | Migration chạy theo thứ tự đến file 17, image Docker từ CI, [hướng dẫn chạy local](../van-hanh/chay-local.md). |
| NFR-09 | Hiệu năng | Mục tiêu ≤ 2 giây cho thao tác chính trên 20 căn. | **Chưa đo.** Không khẳng định đạt (rủi ro R09). |

## 5. Giao diện ngoài

- **Giao diện người dùng:** 11 trang (Đăng nhập, Tổng quan, Căn hộ, Chi tiết căn hộ, Danh mục phí, Kỳ thu, Khoản phải thu, Báo cáo kỳ thu, Quỹ đóng góp, Thống kê, Tài khoản). Wireframe: [danh mục](../lich-su/closeout-sprint-1-2/wireframe-index.md), [wireframe Sprint 3](../sprint-3/wireframe/wireframe.drawio).
- **API:** REST JSON dưới `/api/v1`, 54 endpoint nghiệp vụ. Danh sách đầy đủ ở [mục lục API](API.md).
- **Lỗi:** thân lỗi thống nhất `{ code, message, field }` (`field` có khi lỗi gắn với một trường); mã HTTP 400, 401, 403, 404, 409 và 429 khi đăng nhập quá nhiều lần.

## 6. Truy vết

| Mức | Tài liệu |
| --- | --- |
| Story → AC → ca kiểm Sprint 1 | [traceability S1](../sprint-1/traceability.md) |
| Story → AC → ca kiểm Sprint 2 | [traceability S2](../sprint-2/traceability.md) |
| BR → UC → US → AC → TC Sprint 3 | [traceability S3](../sprint-3/traceability.md) |
| QĐ-03 đến QĐ-09 → ca kiểm | [bluemoon-test-cases](../sprint-3/bluemoon-test-cases.md) (TC-BM-01 đến TC-BM-18) |
| QĐ-V2 và mã việc A–F, R → PR | [CHANGELOG](../../CHANGELOG.md#5-chi-tiết-từng-thay-đổi) |
