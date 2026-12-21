# Đối chiếu Sprint Review 1

Hồ sơ tổng hợp theo đầu ra T1–T9. Mốc xác minh của bản hiện hành được ghi trong [Kết quả kiểm thử](test-results.md). Bằng chứng T6/T8 ngày 16–17/11/2026 vẫn tham chiếu theo tài liệu bàn giao.

## Kết quả để trình bày

- Hai vai trò đăng nhập và đọc cùng nguồn MySQL. A101 có `70 m²` và đúng hai cư dân. Kế toán bị từ chối ghi hồ sơ căn hộ. [Kịch bản demo](demo-script.md) · [TC-S1-01](test-results.md#tc-s1-01) · [TC-S1-02](test-results.md#tc-s1-02) · [TC-S1-09](test-results.md#tc-s1-09)
- BQL tạo căn, sửa diện tích và xóa căn khi đủ điều kiện. Các ca kiểm thử xác nhận mã và liên kết cư dân được bảo toàn khi chỉnh sửa. [TC-S1-07](test-results.md#tc-s1-07) · [TC-S1-08](test-results.md#tc-s1-08) · [TC-S1-10](test-results.md#tc-s1-10)
- Hành vi thu hồi token và bảo vệ hồ sơ đã gắn kỳ thu thuộc bản cập nhật sau tích hợp T8. [TC-S1-03](test-results.md#tc-s1-03) · [Liên kết Sprint 2](data-design.md#s1-to-s2)

<a id="s1-deliverables"></a>

## Đối chiếu theo đầu việc

| Đầu việc | Đầu ra để đối chiếu | Tình trạng bằng chứng |
| --- | --- | --- |
| T1 · Phân tích | [Bối cảnh](business-context.md) · [Business Rules](business-rules.md) · [Use Cases](use-cases.md) | Đã liên kết phạm vi, tác nhân và luồng với AC. |
| T2 · Story và tiêu chí | [11 User Stories](user-stories.md) · [40 AC](acceptance-criteria.md) · [Question Log](question-log.md) | Giữ mã T2, ghi rõ các tiêu chí đã chạy và các quyết định còn mở. |
| T3 · Trình bày | [Kịch bản demo](demo-script.md) · [Chuẩn bị trình bày](demo-readiness.md) | Kịch bản và nguồn minh chứng có trong repo. Slide chung theo kế hoạch cần đối chiếu với bộ môn học. |
| T4 · Quyền, thiết kế và fixture | [Thiết kế dữ liệu](data-design.md) · [Quy tắc quyền](business-rules.md#br-s1-02) | Có ERD, seed đối chứng và kiểm thử quyền. |
| T5 · Dựng môi trường | [Tích hợp](integration.md#s1-run) · [Chạy local T8](../lich-su/sprint-1/chay-local-t8.md) | Chạy được với MySQL demo tạm trong bài kiểm thử. |
| T6 · Đăng nhập và phân quyền | [Hợp đồng T6](../lich-su/sprint-1/api-dang-nhap-t6.md) · [Bàn giao T6](../lich-su/sprint-1/ban-giao-dang-nhap-t6.md) · [Kết quả T6](../lich-su/sprint-1/kiem-thu-dang-nhap-t6.md) | Bằng chứng lịch sử và ca chạy hiện hành cùng được dẫn. |
| T7 · API hồ sơ | [Bàn giao T7](../lich-su/sprint-1/ban-giao-can-ho-cu-dan-t7.md) · [Hợp đồng API Sprint 1](apartment-api.md) | Có đường dẫn từ endpoint tới controller, service và ca kiểm thử. |
| T8 · Tích hợp web | [Bàn giao T8](../lich-su/sprint-1/tich-hop-frontend-t8.md) · [Luồng thực thi](integration.md#s1-implementation) | API mode, vai trò, tìm kiếm, căn hộ và cư dân đã đối chiếu. |
| T9 · Kiểm thử và demo | [Smoke HTTP](../../tests/api/test_sprint1.py) · [Kết quả theo TC](test-results.md) · [Kịch bản demo](demo-script.md) | Đã chạy kiểm thử trên DB tạm. Buổi trình bày cần tập dượt trên máy dùng để demo. |

## Điểm còn mở và bàn giao

- Phạm vi thêm, sửa, chuyển hoặc nhận diện trùng cư dân. [Q-02](question-log.md#q-02) · [Q-03](question-log.md#q-03) · [Q-09](question-log.md#q-09)
- Cách áp dụng AC tìm đúng mã và mã rỗng lên bộ lọc danh sách hiện hành. [Q-08](question-log.md#q-08)
- Sprint 2 dùng lại dữ liệu căn hộ và quyền đã kiểm thử để xây dựng danh mục phí, kỳ thu và khoản phải thu. [Thiết kế Sprint 2](../sprint-2/data-design.md#s2-schema-review) · [Truy vết Sprint 2](../sprint-2/traceability.md)
