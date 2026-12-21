# HT3.05 · Hợp đồng API quản lý cư dân

- Người thực hiện: Lưu Thùy Dương
- Người rà: Trần Thái Minh
- Baseline: 5eb9010
- Nguồn: Decision Log, BR-S3-10, US-S3-09, migration 10.
- Trạng thái tại baseline: Chờ review hợp đồng, chưa nghiệm thu API.
- Cập nhật 21/12/2026: API đã triển khai và có `ResidentApiTest`, `ResidentRecordsApiTest` kiểm. Các trường và mã lỗi thêm sau ở [bluemoon-api](bluemoon-api.md#nhân-khẩu-ht313).

## 1. Quyền truy cập

| Thao tác | BQL | Kế toán |
| --- | --- | --- |
| Xem cư dân | Có | Có |
| Thêm cư dân | Có | Không |
| Sửa cư dân | Có | Không |
| Đặt/bỏ chủ hộ | Có | Không |
| Đánh dấu chuyển đi | Có | Không |

Mọi API yêu cầu phiên đăng nhập hợp lệ.
Không cung cấp API xóa cư dân.

## 2. Dữ liệu cư dân

| Trường | Kiểu | Ý nghĩa |
| --- | --- | --- |
| id | integer | ID cư dân |
| apartmentId | integer | ID căn hộ |
| fullName | string | Họ tên, tối đa 120 ký tự |
| phone | string/null | Số điện thoại, tối đa 20 ký tự, 8–15 chữ số; cho phép `+` ở đầu, dấu cách, `.`, `-`, `( )` (R-06). Số cũ sai dạng được giữ nếu không sửa |
| isHead | boolean | Có phải chủ hộ |
| status | string | ACTIVE hoặc MOVED_OUT |
| movedOutOn | string/null | Ngày chuyển đi, YYYY-MM-DD |
| version | integer | Phiên bản bản ghi (số nguyên không âm, QĐ-V2-07 · E-06) |

Mỗi căn có tối đa một chủ hộ ACTIVE.
Chủ hộ đã chuyển đi có thể giữ cờ isHead để lưu lịch sử.

## 3. Đọc danh sách cư dân

GET /api/v1/apartments/{apartmentId}/residents

HTTP 200, trả danh sách gồm cả cư dân đang ở
và đã chuyển đi, sắp xếp tăng dần theo id.

```json
[
  {
    "id": 1001,
    "apartmentId": 101,
    "fullName": "Cư dân mẫu A101-01",
    "phone": null,
    "isHead": true,
    "status": "ACTIVE",
    "movedOutOn": null,
    "version": 0
  }
]
```

Căn tồn tại nhưng không có cư dân trả [].

## 4. Thêm cư dân

POST /api/v1/apartments/{apartmentId}/residents

Request:

```json
{
  "fullName": "Nguyễn Văn A",
  "phone": null,
  "isHead": false
}
```

Response: HTTP 201.

```json
{
  "id": 1004,
  "apartmentId": 101,
  "fullName": "Nguyễn Văn A",
  "phone": null,
  "isHead": false,
  "status": "ACTIVE",
  "movedOutOn": null,
  "version": 0
}
```

Cư dân mới mặc định ACTIVE.
Nếu isHead không được truyền thì mặc định false.
Không cho thêm chủ hộ thứ hai đang ở.

## 5. Sửa cư dân

PATCH /api/v1/residents/{residentId}

Request:

```json
{
  "fullName": "Nguyễn Văn An",
  "isHead": true,
  "version": 0
}
```

Response: HTTP 200, trả ResidentDto đã cập nhật (tăng `version` khi có trường thay đổi).

Bắt buộc gửi kèm `version` đã đọc (số nguyên không âm, QĐ-V2-07 · E-06); thiếu hoặc sai kiểu trả `400 VALIDATION_ERROR` tại `field: "version"`, lệch phiên bản trả `409 STALE_DATA` và không ghi dữ liệu.
Chỉ cập nhật trường được gửi.
phone=null dùng để xóa số điện thoại.
fullName không được null hoặc trống.
isHead phải là boolean nếu được gửi.

Muốn đổi chủ hộ, bỏ cờ chủ hộ cũ trước,
sau đó đặt chủ hộ mới.
Không tự động thay thế chủ hộ hiện tại.

Không thay apartmentId hoặc status qua PATCH.

## 6. Đánh dấu chuyển đi

POST /api/v1/residents/{residentId}/move-out

Request:

```json
{
  "movedOutOn": "2026-12-12",
  "version": 1
}
```

Response: HTTP 200.

```json
{
  "id": 1004,
  "apartmentId": 101,
  "fullName": "Nguyễn Văn An",
  "phone": null,
  "isHead": true,
  "status": "MOVED_OUT",
  "movedOutOn": "2026-12-12",
  "version": 2
}
```

Bắt buộc gửi kèm `version` đã đọc (QĐ-V2-07 · E-06); lệch phiên bản trả `409 STALE_DATA` để tránh ghi hai lần chuyển đi giữa hai phiên.
`movedOutOn` không được trước `movedInOn` của cư dân; nếu trước, API trả `400 VALIDATION_ERROR` với `field` là `movedOutOn`.
Không xóa cư dân.
Không sửa khoản phải thu của căn hộ.
Chủ hộ đã chuyển đi không chiếm vị trí
chủ hộ ACTIVE.

## 7. Mã lỗi

| HTTP | Code dự kiến | Điều kiện |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | ID hoặc dữ liệu không hợp lệ |
| 401 | UNAUTHENTICATED | Không có phiên hợp lệ |
| 403 | FORBIDDEN | Kế toán thực hiện thao tác ghi |
| 404 | APARTMENT_NOT_FOUND | Không tồn tại căn hộ |
| 404 | RESIDENT_NOT_FOUND | Không tồn tại cư dân |
| 409 | STALE_DATA | `version` gửi lên không khớp bản ghi hiện tại (người khác đã lưu trước) |
| 409 | ACTIVE_HEAD_EXISTS | Đã có chủ hộ đang ở |
| 409 | RESIDENT_ALREADY_MOVED_OUT | Cư dân đã chuyển đi |

Ví dụ:

```json
{
  "code": "ACTIVE_HEAD_EXISTS",
  "message": "Căn hộ đã có chủ hộ đang ở.",
  "field": "isHead"
}
```

Request bị từ chối không được thay đổi dữ liệu.

## 8. Phối hợp tích hợp

Các route ghi cần được Chấn bổ sung vào SecurityConfig:

- POST /api/v1/apartments/*/residents: BQL.
- PATCH /api/v1/residents/*: BQL.
- POST /api/v1/residents/*/move-out: BQL.

Route GET cư dân hiện có tiếp tục cho phép
BQL và ACCOUNTANT.

Schema sử dụng migration 10 của HT3.02.
Không tự sửa migration hoặc SecurityConfig.

Các ID và JSON trên là dữ liệu minh họa,
không phải kết quả kiểm thử thực tế.