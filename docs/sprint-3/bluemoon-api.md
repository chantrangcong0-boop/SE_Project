# Hợp đồng API nhóm chức năng bổ sung · HT3.10

Áp dụng từ migration 12–13. Mọi API cần phiên đăng nhập (`Authorization: Bearer …`), thiếu hoặc hết phiên trả **401**, sai vai trò trả **403**. Thân yêu cầu là JSON; trường lạ bị từ chối với 400. Lỗi theo dạng chung `{ "code", "message", "field" }`. Ngày theo dạng `YYYY-MM-DD`, giờ Việt Nam; thời điểm theo UTC. Tiền là chuỗi số nguyên đồng ở các trường `…VndExact`. Quyết định nghiệp vụ ở [Decision Log](decision-log.md#qd-03).

## Nhân khẩu (HT3.13)

| Phương thức, đường dẫn | Vai trò | Ghi chú |
| --- | --- | --- |
| `POST /api/v1/apartments/{id}/residents` | BQL | Thêm các trường không bắt buộc `gender`, `dateOfBirth`, `idNumber` (12 chữ số hoặc `null`; chuỗi rỗng/chỉ khoảng trắng trả 400), `relationship`, `movedInOn`. |
| `PATCH /api/v1/residents/{id}` | BQL | Bắt buộc gửi kèm `version` đã đọc (QĐ-V2-07 · E-06). Sửa được `fullName`, `phone`, `isHead`, `gender`, `dateOfBirth`, `idNumber` (bỏ qua trường để giữ nguyên CCCD cũ, gửi 12 chữ số để đổi, chỉ gửi `null` mới xóa; chuỗi rỗng hoặc chỉ có khoảng trắng trả 400), `relationship`, `movedInOn` (QĐ-V2-10 · R-03; không nhận `null`, không sau hôm nay, không trước ngày sinh, không sau ngày bắt đầu của khai báo sớm nhất chưa hủy; sai trả 400 tại `movedInOn`; lịch sử ghi `"Sửa ngày chuyển đến từ DD/MM/YYYY thành DD/MM/YYYY"`). Lệch `version` trả `409 STALE_DATA`; lưu không đổi gì không tăng `version`. |
| `POST /api/v1/residents/{id}/move-out` | BQL | `{ movedOutOn, version }` → 200. Bắt buộc gửi `version` đã đọc (QĐ-V2-07 · E-06); lệch `version` trả `409 STALE_DATA`. Thành công tự kết thúc các khai báo đang mở và tăng `version`. Với khai báo chưa tới ngày bắt đầu (QĐ-V2-08 · F-03), lưu `endsOn = startsOn` và ghi sự kiện `REGISTRATION_ENDED` ngày `movedOutOn` với nội dung `"Hủy tạm trú/tạm vắng dự kiến từ DD/MM/YYYY"`. |
| `GET /api/v1/apartments/{id}/residents` | Cả hai | Mỗi cư dân trả thêm 5 trường nhân khẩu (null khi chưa khai) và `version` (số nguyên không âm). Riêng `idNumber` trong mọi phản hồi `ResidentDto` chỉ trả **4 số cuối** (hoặc `null`) theo QĐ-03 / QĐ-V2-03, không trả đủ 12 số. |
| `GET /api/v1/apartments/{id}/resident-events` | Cả hai | Lịch sử biến động: `id, residentId, residentName, eventType, occurredOn, detail, recordedAt`. |
| `GET /api/v1/apartments/{id}/registrations` | Cả hai | Danh sách tạm trú/tạm vắng của căn. |
| `POST /api/v1/residents/{id}/registrations` | BQL | `{ kind, startsOn, endsOn?, address?, reason }` → 201. `kind` là `TEMP_RESIDENCE` hoặc `TEMP_ABSENCE`. Theo QĐ-V2-08 (F-03), `endsOn` nếu có phải **sau** `startsOn` (bằng hoặc trước trả `400 VALIDATION_ERROR` tại `field: "endsOn"`; khai báo một ngày chọn `endsOn` là ngày hôm sau). |
| `POST /api/v1/registrations/{id}/end` | BQL | `{ endedOn }` → 200. |
| `POST /api/v1/registrations/{id}/cancel` | BQL | Không cần body → 200 (QĐ-V2-09 · R-02). Chỉ dùng khi chưa tới ngày bắt đầu. Lưu `endsOn = startsOn`, ghi sự kiện `REGISTRATION_ENDED` ngày hôm nay với nội dung `"Hủy tạm trú/tạm vắng dự kiến từ DD/MM/YYYY"`. |

Mã lỗi: 400 sai dữ liệu (thiếu hoặc sai kiểu `version` trả `field: "version"`); 404 `RESIDENT_NOT_FOUND`, `REGISTRATION_NOT_FOUND`; 409 `STALE_DATA`, `ID_NUMBER_EXISTS`, `RESIDENT_ALREADY_MOVED_OUT`, `REGISTRATION_OVERLAP`, `REGISTRATION_ALREADY_ENDED`, `REGISTRATION_ALREADY_STARTED` (hủy khai báo đã bắt đầu).

## Phương tiện và mật khẩu (HT3.14)

| Phương thức, đường dẫn | Vai trò | Ghi chú |
| --- | --- | --- |
| `GET /api/v1/apartments/{id}/vehicles` | Cả hai | `id, apartmentId, vehicleType, plateNumber, description, status, registeredOn, removedOn`. |
| `POST /api/v1/apartments/{id}/vehicles` | BQL | `{ vehicleType, plateNumber?, description?, registeredOn? }` → 201. Xe đạp không cần biển. `registeredOn` không được sau ngày hiện tại theo giờ Việt Nam. |
| `POST /api/v1/vehicles/{id}/remove` | BQL | `{ removedOn }` → 200, trạng thái `REMOVED`. `removedOn` không được sau ngày hiện tại theo giờ Việt Nam. |
| `POST /api/v1/auth/password` | Mọi người đã đăng nhập | `{ currentPassword, newPassword }` → 204. Mật khẩu mới có ít nhất 12 ký tự và tối đa 72 byte UTF-8, không cắt khoảng trắng, phải khác mật khẩu hiện tại (cùng quy tắc với quản trị tài khoản). Thành công thì mọi phiên bị thu hồi. |

Biển số trong phản hồi giữ dạng hiển thị sau khi bỏ khoảng trắng hai đầu, viết hoa và
đổi nhóm khoảng trắng bên trong thành `-`. Để thực thi tính duy nhất theo QĐ-06, backend
và CSDL dùng thêm khóa kỹ thuật chỉ gồm phần chữ và số (bỏ `-`, `.` và khoảng trắng),
không coi đây là quy tắc định dạng biển số nghiệp vụ mới. Vì vậy `29A-123.45` và
`29a12345` cùng khóa; lần đăng ký đang gửi thứ hai trả 409 `PLATE_EXISTS`.

Mã lỗi: 400 sai dữ liệu hoặc sai mật khẩu hiện tại (`field: currentPassword`); 404 `APARTMENT_NOT_FOUND`, `VEHICLE_NOT_FOUND`; 409 `PLATE_EXISTS`, `VEHICLE_ALREADY_REMOVED`.

## Phí theo số lượng và quỹ đóng góp (HT3.12)

Loại phí nhận thêm `calculationMethod` = `per_unit`, `per_motor`, `per_car`. Bản xem trước (`POST /api/v1/receivables/preview`) có thêm `items[].quantity` và danh sách `skipped[]` gồm `apartmentId, apartmentCode, reason` cho căn không phát sinh tiền. Phát hành khi không căn nào phát sinh tiền trả 409 `NOTHING_TO_ISSUE`. Khoản phải thu trả thêm `quantity`.

Mã `previewKey` đối chiếu cả danh sách ID của các căn bị bỏ qua. Nếu danh sách này
thay đổi sau khi xem trước, phát hành bằng mã cũ trả 409 `PREVIEW_CHANGED` dù số tiền
của các căn phát sinh giữ nguyên.

| Phương thức, đường dẫn | Vai trò | Ghi chú |
| --- | --- | --- |
| `GET /api/v1/billing/periods/{p}/fees/{f}/readings` | Cả hai | Mỗi căn trong phạm vi: `apartmentId, apartmentCode, quantity` (chuỗi số hoặc null). |
| `POST /api/v1/billing/periods/{p}/fees/{f}/readings` | Cả hai | `{ readings: [{ apartmentId, quantity }] }`, `quantity` là chuỗi số không âm, tối đa 2 chữ số thập phân. Trả lại danh sách đã lưu. |

Yêu cầu sửa phạm vi gửi kèm `version` của kỳ (v2 · E-05 · QĐ-V2-07). `version` cũ trả `409 STALE_DATA`,
xem [kiểm phiên bản](../sprint-2/receivables-api.md#s2-row-version).

Khi `PATCH /api/v1/billing/periods/{p}/scope` sẽ bỏ một căn đã có chỉ số khỏi loại phí,
server trả 409 `READING_REMOVAL_CONFIRMATION_REQUIRED` kèm `readingRemovalCount`
và giữ nguyên phạm vi lẫn chỉ số. Sau khi người dùng xác nhận xóa, gửi lại phạm vi
với `confirmedReadingRemovalCount` bằng số vừa được cảnh báo. Nếu số cần xóa thay đổi,
server trả lại 409 với số mới để người dùng xác nhận lại.
Các chỉ số thuộc phạm vi giữ lại vẫn được bảo toàn.

Giao diện chỉ gửi các căn có chỉ số thay đổi. Những căn không có trong yêu cầu giữ
nguyên chỉ số đã lưu.
Giao diện yêu cầu lưu hoặc hoàn tác thay đổi chỉ số trước khi phát hành. Bản xem trước
dùng chỉ số đã lưu. Xóa trống ô đã có số không xóa chỉ số đã lưu.

**Quỹ đóng góp**

| Phương thức, đường dẫn | Vai trò | Ghi chú |
| --- | --- | --- |
| `GET /api/v1/donations/campaigns` | Cả hai | `id, code, name, description, startsOn, endsOn, status, donationCount, apartmentCount, totalVndExact`. |
| `POST /api/v1/donations/campaigns` | BQL | `{ code, name, description?, startsOn, endsOn? }` → 201. |
| `POST /api/v1/donations/campaigns/{id}/close` | BQL | → 200, trạng thái `CLOSED`. |
| `GET /api/v1/donations/campaigns/{id}/donations` | Cả hai | `id, campaignId, apartmentId, apartmentCode, amountVndExact, paymentMethod, contributorName, note, recordedAt`. |
| `POST /api/v1/donations/campaigns/{id}/donations` | Kế toán | `{ apartmentId, amountVndExact, paymentMethod, contributorName?, note?, clientRequestId }` → 201. Chỉ nhận từ `startsOn` đến hết `endsOn` theo giờ Việt Nam (QĐ-V2-12 · R-04). Gửi lại mã đã ghi vẫn trả `DUPLICATE_REQUEST`. |

Mã lỗi: 404 `PERIOD_FEE_NOT_FOUND`, `CAMPAIGN_NOT_FOUND`, `APARTMENT_NOT_FOUND`; 409 `NOT_METERED_FEE`, `ALREADY_ISSUED`, `PERIOD_CLOSED`, `CAMPAIGN_CODE_EXISTS`, `CAMPAIGN_CLOSED`, `CAMPAIGN_NOT_STARTED`, `CAMPAIGN_ENDED`, `DUPLICATE_REQUEST`.

E-12 (CX-3-01) cập nhật màn chi tiết quỹ bằng các API hiện có. Khi mở chi tiết hoặc bấm
**Tải lại**, giao diện đọc lại trạng thái đợt và danh sách khoản đóng góp, chỉ hiển thị
kết quả khi cả hai lần đọc thành công. Tổng tiền, số khoản và số căn được tính từ đúng
danh sách đang hiển thị, cộng tiền bằng `BigInt`. Trong lúc tải hoặc khi đọc lỗi, form
không cho ghi tiếp và giữ nội dung đang nhập. Đợt đã đóng ẩn form. Sau khi ghi thành
công, nhận `DUPLICATE_REQUEST`, chưa rõ kết quả hoặc nhận `CAMPAIGN_CLOSED`, giao diện
tải lại chi tiết. Server vẫn kiểm tra trạng thái khi ghi vì đợt có thể đóng sau lần đọc.

Khi chi tiết tải thành công, dòng đợt tương ứng trong danh sách dùng cùng tổng tiền,
số khoản, số căn và trạng thái với chi tiết. Một lần tải danh sách riêng hoàn tất sau
đó vẫn giữ dòng đang chọn theo dữ liệu chi tiết đang hiển thị. Chỉ cập nhật sau khi
cả trạng thái đợt và các khoản đóng góp đều đọc thành công. Phản hồi của chi tiết đã
bị hủy khi chuyển đợt được bỏ qua.

Khi Kế toán chuyển từ đợt A sang B trong lúc ghi đóng góp ở A, yêu cầu ghi vẫn tiếp
tục. Nếu quay lại A trước khi nhận phản hồi, giao diện chờ yêu cầu đó hoàn tất rồi
đọc lại trạng thái và các khoản đóng góp của A trước khi cho nhập tiếp. Nếu đọc lỗi,
**Thử lại** chỉ gửi yêu cầu đọc. Nếu vẫn ở B, phản hồi của A không đổi đợt đang xem
hay xóa nội dung đang nhập ở B.

Khi tạo đợt gặp lỗi mạng hoặc phản hồi 5xx, giao diện giữ nội dung nhập và thông báo
chưa rõ đợt đã được tạo hay chưa, đồng thời tải lại danh sách để người dùng kiểm tra.
Trong lúc tải lại, nút tạo và các ô nhập tạm khóa. Tải danh sách lỗi thì có thể thử lại
lần đọc. Giao diện không tự gửi lại yêu cầu tạo và không coi lần đọc danh sách là xác
nhận tạo thành công. Lỗi 4xx vẫn hiển thị theo phản hồi của API.

Khi kết thúc đợt gặp lỗi mạng hoặc phản hồi 5xx, giao diện báo kết quả yêu cầu chưa
rõ và tải lại cả trạng thái đợt lẫn danh sách khoản đóng góp. Trong lúc tải hoặc khi
đọc lỗi, không cho kết thúc tiếp; có thể thử lại lần đọc mà không gửi lại POST. Khi
đọc được trạng thái `CLOSED`, danh sách và chi tiết cùng hiện đã kết thúc, ẩn nút kết
thúc và thông báo chưa rõ kết quả. Nếu vẫn là `OPEN`, giữ cảnh báo để người dùng kiểm
tra trước khi chủ động thử lại. Phản hồi lỗi không tự được coi là kết thúc thành công.

Nếu BQL chuyển từ A sang B trong lúc kết thúc đợt A, B vẫn dùng được. Khi quay lại A,
giao diện chờ yêu cầu kết thúc A hoàn tất rồi đọc lại trạng thái và các khoản đóng góp.
Trong lúc chờ, BQL không thể gửi thêm yêu cầu kết thúc A. Nếu chi tiết tải lỗi, dòng A
vẫn hiển thị trạng thái từ danh sách vừa tải thành công. Phản hồi muộn của A không
chuyển người dùng khỏi B hoặc hiện cảnh báo của A trong chi tiết B.

## Thống kê (HT3.15)

`GET /api/v1/statistics/overview`, cả hai vai trò. Trả `asOf, apartmentCount, occupiedApartmentCount, residentCount`, các bảng đếm `residentsByGender` (`MALE, FEMALE, OTHER, UNKNOWN`), `residentsByAge` (`UNDER_18, FROM_18_TO_59, FROM_60, UNKNOWN`), `activeRegistrations` (chỉ cư dân `ACTIVE`, `startsOn <= asOf` và `endsOn` trống hoặc sau `asOf`, theo giờ Việt Nam), `activeVehicles`, danh sách `collection[]` (`periodId, periodCode, status, receivableCount, dueVndExact, paidVndExact`, không tính phiếu đã hủy) và `donations[]` (`campaignId, code, name, status, donationCount, totalVndExact`).
