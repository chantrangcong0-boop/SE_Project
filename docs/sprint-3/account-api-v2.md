# API tài khoản v2.0 · Bảo vệ BQL cuối cùng

A-06 (V1-huan-01) bổ sung [QĐ-V2-01](../../CHANGELOG.md#3-quyết-định-nghiệp-vụ-mới) vào [hợp đồng quản lý tài khoản](account-api.md).

Khi nhận `PATCH /api/v1/users/{id}` với `{"active":false}` cho một BQL, máy chủ khóa các hàng BQL đang hoạt động theo thứ tự ID trong cùng giao dịch. Nếu tài khoản đích là BQL hoạt động cuối cùng, máy chủ trả **409 Conflict** và giữ nguyên trạng thái, phiên bản tài khoản và các phiên của tài khoản đích.

```json
{
  "code": "LAST_ACTIVE_BQL",
  "message": "Phải giữ lại ít nhất một tài khoản Ban quản lý đang hoạt động.",
  "field": "active"
}
```

- Nếu hai BQL cuối cùng đã qua xác thực và đồng thời khóa nhau, một yêu cầu thành công (200), yêu cầu còn lại nhận 409 `LAST_ACTIVE_BQL`. Phiên của người bị khóa nhận 401 ở lần gọi tiếp theo.
- Tự khóa vẫn trả 409 `SELF_LOCK_FORBIDDEN`. Gửi lại yêu cầu khóa tài khoản đã bị khóa vẫn trả 200 và giữ nguyên phiên bản tài khoản.
- Mở khóa không khôi phục phiên cũ. Quyền của Kế toán và cấu trúc dữ liệu không đổi.

[UserAdminApiTest](../../backend/src/test/java/com/example/backend/auth/UserAdminApiTest.java) kiểm tra hai yêu cầu đồng thời sau xác thực, số BQL còn hoạt động, hiệu lực của hai phiên và trường hợp khóa lặp.
