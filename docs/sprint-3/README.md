# Sprint 3 · Thu tiền, công nợ, báo cáo và phần mở rộng

Sprint 3 thêm ghi thu từng phần, biên nhận, hủy lần thu, công nợ và báo cáo. Phần mở rộng gồm nhân khẩu, tạm trú/tạm vắng, phương tiện, phí theo chỉ số, quỹ đóng góp, thống kê và quản lý tài khoản. Bản tổng hợp hiện hành ở [SRS](../final/SRS.md) và [SDD](../final/SDD.md).

| Muốn xem | Tài liệu |
| --- | --- |
| Quyết định nghiệp vụ và phạm vi | [Decision Log](decision-log.md) · [Question Log](question-log.md) |
| Quy tắc, ma trận quyền, luồng sử dụng | [Business Rules](business-rules.md) · [Ma trận quyền](business-rules.md#permission-matrix-final) · [Use Cases](use-cases.md) |
| User story và tiêu chí nghiệm thu | [User Stories](user-stories.md) · [Acceptance Criteria](acceptance.md) |
| Dữ liệu và sơ đồ | [Thiết kế dữ liệu](data-design.md) · [UML](uml) · [Wireframe](wireframe/wireframe.drawio) |
| Truy từ quy tắc đến ca kiểm | [Ma trận truy vết](traceability.md) |

## Hợp đồng API

| Nhóm | Tài liệu |
| --- | --- |
| Ghi thu, hủy lần thu, đóng kỳ | [payment-api](payment-api.md) |
| Công nợ, lịch sử, biên nhận | [payment-read-api](payment-read-api.md) · [receipt-contract](receipt-contract.md) |
| Báo cáo kỳ, CSV | [report-api](report-api.md) |
| Cư dân | [resident-api](resident-api.md) |
| Tài khoản | [account-api](account-api.md) · [bổ sung ở bản 2.0](account-api-v2.md) |
| Nhân khẩu mở rộng, xe, đổi mật khẩu, chỉ số, quỹ, thống kê | [bluemoon-api](bluemoon-api.md) |

## Kiểm thử và bàn giao

| Nội dung | Tài liệu |
| --- | --- |
| Kế hoạch và kết quả tại thời điểm Sprint 3 | [Test Plan](test-plan.md) · [Kết quả](test-results.md) · [Ca kiểm quyền](payment-permission-cases.md) · [Ca kiểm phần mở rộng](bluemoon-test-cases.md) |
| Demo và review | [Kịch bản](demo-script.md) · [Phạm vi demo](demo-scope-review.md) · [Danh mục ảnh](presentation-evidence.md) · [Sprint Review 3](sprint-review.md) |
| Bàn giao và đóng góp | [Bàn giao](handover.md) · [Đóng góp](contributions.md) |
| Biên bản kiểm thử của từng thành viên | [Lịch sử · Sprint 3](../lich-su/README.md#sprint-3) |

**Ví dụ A101.** Phải thu 490.000 đ. Thu 300.000 đ thì còn 190.000 đ. Thu tiếp 200.000 đ bị từ chối. Thu 190.000 đ thì hết nợ. Kết quả chạy ở [test-results](test-results.md).

Trước đó: [Sprint 2](../sprint-2/README.md). Các thay đổi sau Sprint 3: [CHANGELOG](../../CHANGELOG.md).
