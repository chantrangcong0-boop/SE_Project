# Sprint 2 · Cấu hình phí, kỳ thu và phát hành khoản phải thu

Sprint 2 cho BQL cấu hình phí, đơn giá và kỳ thu. BQL hoặc Kế toán xem trước rồi phát hành khoản phải thu cho từng căn. Bản tổng hợp hiện hành ở [SRS](../final/SRS.md) và [SDD](../final/SDD.md).

| Muốn xem | Tài liệu |
| --- | --- |
| Bài toán, phạm vi, đầu vào nghiệp vụ | [Bối cảnh](business-context.md) · [Đầu vào nghiệp vụ](policy-input.md) |
| Quy tắc và luồng sử dụng | [Business Rules](business-rules.md) · [Use Cases](use-cases.md) |
| User story và tiêu chí nghiệm thu | [Story và AC](acceptance.md) |
| Dữ liệu và API | [Thiết kế dữ liệu](data-design.md) · [API phí, kỳ thu và khoản phải thu](receivables-api.md) |
| Truy từ quy tắc đến ca kiểm | [Ma trận truy vết](traceability.md) |
| Kết quả kiểm thử tại thời điểm Sprint 2 | [Kết quả theo ca](test-results.md) · [Bản tích hợp](integration.md) |
| Câu hỏi nghiệp vụ | [Question Log](question-log.md), đã chốt trong [Decision Log](../sprint-3/decision-log.md) |
| Demo và review | [Kịch bản demo](demo-script.md) · [Sprint Review 2](sprint-review.md) |

**Ví dụ truy vết A101.** Căn A101 rộng 70 m², đơn giá 7.000 đ/m², phải thu 490.000 đ. [BR08](business-rules.md#br08) không cho phát hành trùng → [UC-S2-04](use-cases.md#uc-s2-04) mô tả luồng phát hành → [US-S2-04](acceptance.md#us-s2-04) → [AC-S2-04.3](acceptance.md#ac-s2-04-3) → [TC-S2-04](test-results.md#tc-s2-04).

Trước đó: [Sprint 1](../sprint-1/README.md). Tiếp theo: [Sprint 3](../sprint-3/README.md).
