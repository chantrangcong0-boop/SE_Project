# An Cư · Business Context Sprint 2

## Mục tiêu và phạm vi

Nhân sự An Cư xem trước, phát hành và tra cứu khoản phải thu theo kỳ và loại phí. Mỗi khoản gắn với một căn hộ trong bản demo, lưu số tiền VNĐ và thông tin dùng để tính tại thời điểm phát hành. Phạm vi Sprint 2 còn gồm màn hình và API cấu hình danh mục phí, đơn giá và kỳ thu. Các màn hình và API cấu hình được đặc tả ở đây để các nhóm triển khai tiếp.

Thanh toán, biên nhận, xuất báo cáo và lịch phát hành tự động thuộc các phần sau của dự án. Ca chuẩn trong tracker là A101, 70 m² × 7.000 đ/m² = 490.000 đ.

## Vai trò

| Vai trò | Đầu vào và trách nhiệm |
| --- | --- |
| BQL (`BQL`) | Duy trì căn hộ và cấu hình danh mục, đơn giá. Trong bản demo, BQL được xem trước, phát hành và tra cứu. |
| Kế toán (`ACCOUNTANT`) | Đọc danh mục và dữ liệu căn hộ. Trong bản demo, Kế toán có thể lập kỳ, xem trước, phát hành và tra cứu theo đề xuất BR02/BR07. |
| Người xác nhận quy tắc | Nguyễn Đức Huy đối chiếu nguồn và đưa câu hỏi tới người có thẩm quyền. Tạ Đức Hiển chốt phạm vi demo và duyệt đầu ra Sprint 2. |

Quyền sửa kỳ, phê duyệt và hủy/reissue đang chờ xác nhận trong [Question Log](question-log.md).

## Thuật ngữ

| Khái niệm | Định nghĩa |
| --- | --- |
| Loại phí | Khoản thu có mã, tên, trạng thái, cách tính `fixed` hoặc `per_m2`. |
| Đơn giá | Mức VNĐ mỗi căn đối với phí cố định, hoặc VNĐ/m² đối với phí diện tích. Đơn giá có khoảng hiệu lực. |
| Kỳ thu | Đợt thu thủ công có mã tháng `YYYY-MM` và tập loại phí áp dụng. |
| Căn hộ áp dụng | Căn hộ có tên trong danh sách mục tiêu của đúng cặp kỳ–loại phí. |
| Khoản phải thu | Bản ghi được phát hành với mã căn, kỳ, phí, số phải thu, thời điểm, người phát hành và trạng thái `UNPAID`. |
| Snapshot tính phí | Cách tính, đơn giá và diện tích tại lúc phát hành. Tra cứu đọc các giá trị đã lưu. |

## Quy trình

| Bước | Ai làm | Cần dữ liệu gì | Đầu ra và tài liệu |
| --- | --- | --- | --- |
| Cấu hình loại phí, đơn giá | BQL | Mã, tên, cách tính, giá, khoảng hiệu lực | Phí hợp lệ để lập kỳ. [UC-S2-01](use-cases.md#uc-s2-01) · [UC-S2-02](use-cases.md#uc-s2-02) |
| Lập và chọn kỳ thu | BQL hoặc Kế toán theo quyền demo | Tháng, ngày, loại phí, danh sách căn hộ đã xác định | Kỳ và tập mục tiêu. Ví dụ kỳ 2026-10 có phí `DEMO-AREA`, gồm A101 và A102. [UC-S2-03](use-cases.md#uc-s2-03) |
| Xem trước | BQL hoặc Kế toán | Kỳ 2026-10, `DEMO-AREA`, diện tích A101 70 m², đơn giá hiệu lực 7.000 đ/m² | A101 ra 490.000 đ. Hệ thống cũng hiển thị A102, tổng và lỗi từng căn nếu có. [BR09](business-rules.md#br09) · [BR10](business-rules.md#br10) |
| Phát hành | BQL hoặc Kế toán | Kỳ, loại phí và người phát hành từ phiên đăng nhập | Lưu cả tập trong một giao dịch. Khóa căn hộ–kỳ–loại phí bảo toàn bản ghi gốc khi gọi lại hoặc gọi đồng thời. [UC-S2-04](use-cases.md#uc-s2-04) · [BR08](business-rules.md#br08) |
| Tra cứu | BQL hoặc Kế toán | Mã kỳ | Danh sách và snapshot theo kỳ. A101 vẫn là 490.000 đ sau khi sửa diện tích hoặc giá gốc. [UC-S2-05](use-cases.md#uc-s2-05) |

## Tài liệu liên quan

- [Danh mục quy tắc](business-rules.md) · [Nguồn chính sách và bảng minh họa](policy-input.md) · [Question Log](question-log.md)
- [Use Case](use-cases.md) · [User Story và tiêu chí nghiệm thu](acceptance.md) · [Bảng truy vết](traceability.md)
- [Thiết kế dữ liệu và migration](data-design.md) · [Hợp đồng API và cách chạy](receivables-api.md) · [Kết quả kiểm thử](test-results.md)

Nguồn đầu vào gồm tracker Sprint 2 và tab hướng dẫn, [Business Context Sprint 1](../sprint-1/business-context.md), và tài liệu đề xuất An Cư nêu trong [policy-input.md](policy-input.md).
