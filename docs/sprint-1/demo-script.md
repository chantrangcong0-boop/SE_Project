# Kịch bản demo Sprint 1

Mục tiêu demo là chứng minh hai vai trò tra cứu cùng một hồ sơ A101, dữ liệu cư dân được giới hạn theo căn và backend chặn ghi trái quyền. [Ngữ cảnh A101](business-context.md#s1-a101) · [Ma trận](traceability.md)

## Chuẩn bị

1. Dựng môi trường demo chuẩn theo [Tích hợp](integration.md#s1-run). Xác nhận web đang ở `api` và seed có đủ ba căn hộ.
2. Chuẩn bị hai tài khoản `demo_bql`, `demo_ketoan` với mật khẩu được cấp trong môi trường demo. Dùng cửa sổ trình duyệt riêng cho mỗi vai trò nếu muốn đối chiếu song song.
3. Chạy smoke API Sprint 1 trước buổi trình bày. Giá trị đối chứng A101 là `70 m²`, cư dân `1001` và `1002`. [Seed và fixture](data-design.md#s1-relations) · [Kết quả kiểm thử](test-results.md)

## Trình tự trình bày

| Bước | Thao tác và điều cần thấy | Truy vết |
| --- | --- | --- |
| 1 | Thử đăng nhập sai, thấy lỗi. Đăng nhập lại bằng BQL, workspace mở đúng vai trò. | [US-01](user-stories.md#us-01) · [TC-S1-01](test-results.md#tc-s1-01) |
| 2 | Vào Căn hộ, đọc A101/A102/B201. Mở Tìm nhanh, thử `Z999`, rồi nhập ` a101 ` và mở đúng A101. Nếu trình bày ô lọc bảng, dùng `A10` để thấy A101 và A102. | [UC-S1-04](use-cases.md#uc-s1-04) · [TC-S1-04](test-results.md#tc-s1-04) · [TC-S1-05](test-results.md#tc-s1-05) |
| 3 | Chỉ A101 có 70 m² và hai cư dân. Quay lại, mở A102 để xem trạng thái chưa có cư dân, rồi B201 để đối chiếu cư dân khác. | [UC-S1-05](use-cases.md#uc-s1-05) · [TC-S1-06](test-results.md#tc-s1-06) · [TC-S1-09](test-results.md#tc-s1-09) |
| 4 | Đăng nhập Kế toán. Mở lại A101 và quan sát chỉ có quyền đọc. Trình chiếu ca smoke PATCH trả `403` rồi GET A101 giữ nguyên. | [AC-02.4](acceptance-criteria.md#ac-02-4) · [AC-02.5](acceptance-criteria.md#ac-02-5) · [TC-S1-02](test-results.md#tc-s1-02) |
| 5 | Nếu trình bày thao tác ghi, dùng BQL tạo mã mới với diện tích `65.5`, sửa thành `71.25` và mở lại. Xóa chính căn thử đó nếu nó chưa gắn cư dân hoặc phí. | [UC-S1-06](use-cases.md#uc-s1-06) · [UC-S1-07](use-cases.md#uc-s1-07) · [TC-S1-07](test-results.md#tc-s1-07) · [TC-S1-08](test-results.md#tc-s1-08) |
| 6 | Chọn Đăng xuất, web về màn hình login. Khi cần chứng minh thu hồi, trình chiếu ca kiểm thử dùng lại token nhận `401`. | [AC-03.1](acceptance-criteria.md#ac-03-1) · [AC-03.2](acceptance-criteria.md#ac-03-2) · [TC-S1-03](test-results.md#tc-s1-03) |

## Bàn giao sang Sprint 2

Mở lại A101 với diện tích 70 m² trên fixture chuẩn. Sprint 2 dùng diện tích này để minh họa phép tính `70 × 7.000 = 490.000` đồng và giữ snapshot khi phát hành. [Kịch bản Sprint 2](../sprint-2/demo-script.md) · [Đầu nối dữ liệu](data-design.md#s1-to-s2)
