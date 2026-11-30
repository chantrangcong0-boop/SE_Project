# Sprint 1 · Đăng nhập, căn hộ và cư dân

Sprint 1 đưa luồng tra cứu hồ sơ A101 lên web có xác thực. Hồ sơ này giữ mã yêu cầu T1/T2 và đối chiếu với bản web hiện hành. Các thay đổi sau Sprint 1 và các quyết định nghiệp vụ còn mở được ghi trong [Sprint Review](sprint-review.md) và [Question Log](question-log.md).

| Muốn xem | Tài liệu |
| --- | --- |
| Mục tiêu, tác nhân, phạm vi và kịch bản A101 | [Bối cảnh nghiệp vụ](business-context.md) · [Business Rules](business-rules.md) |
| Luồng chính, nhánh lỗi, nhu cầu người dùng | [Use Cases](use-cases.md) · [User Stories](user-stories.md) |
| Given / When / Then và bằng chứng theo từng AC | [Tiêu chí nghiệm thu](acceptance-criteria.md) · [Kết quả kiểm thử](test-results.md) |
| Schema, seed, quyền và hợp đồng triển khai | [Thiết kế dữ liệu](data-design.md) · [API Sprint 1](apartment-api.md) · [Tích hợp](integration.md) |
| Truy từ yêu cầu đến nơi triển khai hoặc quay ngược từ test | [Ma trận truy vết](traceability.md) |
| Demo và bàn giao | [Kịch bản demo](demo-script.md) · [Mức độ sẵn sàng](demo-readiness.md) · [Sprint Review](sprint-review.md) |

**Ví dụ truy vết A101.** [BR-S1-05](business-rules.md#br-s1-05) quy định cư dân phải thuộc đúng căn hộ → [UC-S1-05](use-cases.md#uc-s1-05) mô tả mở A101 → [US-09](user-stories.md#us-09) diễn giải nhu cầu → [AC-09.1](acceptance-criteria.md#ac-09-1) nêu kết quả cần thấy → [TC-S1-09](test-results.md#tc-s1-09) dẫn tới ca HTTP → [API cư dân](apartment-api.md#s1-api-read) → [khóa ngoại và seed](data-design.md#s1-relations).

Tiếp theo là [Sprint 2](../sprint-2/business-context.md), dùng lại hồ sơ căn hộ và diện tích làm đầu vào tính phí. [Điểm nối dữ liệu](data-design.md#s1-to-s2)
