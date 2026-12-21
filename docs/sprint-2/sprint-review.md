# Biên bản Sprint Review 2

**Biên bản chốt phạm vi bàn giao Sprint 1–2 ngày 07/12/2026.** Các trạng thái bên dưới ghi nhận phần đã kiểm chứng trên bản demo và các quyết định nghiệp vụ còn mở. [Tracker Sprint 2](https://docs.google.com/spreadsheets/d/1nCfB7OQIdEKNLMDpVYHvNKt1qaHZ3PTEYN2xTS5Kr7Q/edit?gid=33674067#gid=33674067)

Sprint 1 đã hoàn thành theo phạm vi nhóm xác nhận. Với US-10/US-11, phần tạo hoặc sửa hồ sơ cư dân còn cần xác nhận phạm vi trước khi đưa vào nghiệm thu. [Truy vết Sprint 1](../sprint-1/traceability.md)

## Ca nghiệm thu chính

A101 kỳ 2026-10 dùng đơn giá 7.000 đ/m² và diện tích 70 m². Xem trước hiện **490.000 đ**. Phát hành lưu **490.000 đ**, `UNPAID` và thông tin tính tại thời điểm ghi. Tháng 10 có hai khoản, tổng **927.500 đ**. Gọi lại trả 409 và giữ số dòng. Kỳ khác vẫn được phát hành riêng. [Kết quả theo ca](test-results.md) · [Kịch bản demo](demo-script.md)

## Phiên bản dùng chung khi demo

- Dùng [commit `168e4fb`](https://github.com/chantrangcong0-boop/SE_Project/commit/168e4fb8acd5aba54a10ffc0119165bbf91514b4). [CI của commit này](https://github.com/chantrangcong0-boop/SE_Project/actions/runs/47763498680) chạy kiểm thử API, Chromium và MySQL, sau đó xuất gói demo. Mở mục **Artifacts** của chính lượt chạy này để lấy gói.
- Chuẩn bị MySQL và dữ liệu mẫu theo [runbook HT.04](../lich-su/closeout-sprint-1-2/demo-runbook.md), rồi làm theo [kịch bản demo](demo-script.md). Kiểm A101 từ xem trước tới phát hành, tải lại khi phạm vi kỳ bị sửa ở phiên khác và phát hành tháng 11 riêng với tháng 10. [Hồi quy HT.03](../lich-su/closeout-sprint-1-2/so-do-va-tai-lai-ky-thu-ht-03.md) · [Hồi quy HT.07](../lich-su/closeout-sprint-1-2/regression-checklist.md)
- Ảnh và sơ đồ đã có được lưu với mốc gốc trong [minh chứng UI](../lich-su/closeout-sprint-1-2/presentation-evidence.md), [danh mục wireframe](../lich-su/closeout-sprint-1-2/wireframe-index.md) và báo cáo HT.03. Lấy kết quả CI ở trên khi cần minh chứng về phiên bản demo đã chốt.

## Đối chiếu theo WBS

| WBS | Người phụ trách theo tracker | Kết quả và minh chứng | Việc cần quyết định |
| --- | --- | --- | --- |
| 2.1 | Nguyễn Đức Huy | Có bảng loại phí, công thức, hiệu lực, kỳ thu, vai trò và quy tắc phát hành lặp cho demo. [Phân tích của Huy](https://docs.google.com/document/d/1RLEqkRaEo1HOREkGm90Ds92pP5I_OwuW/edit) · [Đầu vào và ma trận demo](policy-input.md) | Xác nhận tên phí thật, đối tượng, ngày áp giá, làm tròn và quyền chính thức. [Question Log](question-log.md) |
| 2.2 | Trang Công Chấn | Hoàn thành 2.2.1–2.2.5. [Business Context](business-context.md) · [BR](business-rules.md) · [Use Case](use-cases.md) · [US và AC](acceptance.md) · [Truy vết](traceability.md) | Cập nhật quy tắc khi 2.1 có quyết định. |
| 2.3 | Lưu Thúy Dương | 2.3.1–2.3.4 có ERD và từ điển dữ liệu. Phần kỹ thuật của 2.3.5 đã kiểm migration, khóa ngoại và chặn trùng trên DB demo. [SDD](data-design.md) · [Rà migration](data-design.md#s2-migration-review) | 2.3.5 chờ xác nhận khóa nghiệp vụ theo hộ hay căn hộ. [Q-S2-07](question-log.md#q-s2-07) |
| 2.4 | Trần Thái Minh | Đã kiểm lưu và đọc lại danh mục phí, đơn giá, kỳ thu. BQL ghi cấu hình, Kế toán đọc. Đơn giá đã phát hành được bảo toàn. [PR #5](https://github.com/chantrangcong0-boop/SE_Project/pull/5) · [Hợp đồng cấu hình](receivables-api.md#api-cấu-hình) | Quyền nghiệp vụ ngoài phạm vi demo nằm trong Q-S2-04/Q-S2-06. |
| 2.5 | Trang Công Chấn | Hoàn thành 2.5.1–2.5.5. Hai công thức, A101, API phát hành và xử lý lặp/đồng thời đã có kết quả. [PR #4](https://github.com/chantrangcong0-boop/SE_Project/pull/4) · [TC-S2-01–05](test-results.md#kết-quả-theo-ca) | Dùng quy tắc demo cho đến khi chốt các điểm 2.1. |
| 2.6 | Nguyễn Văn Huấn | Đã kiểm chọn kỳ/phí, xem trước, xác nhận, tổng theo kỳ, chi tiết snapshot, lỗi mạng và phát hành lặp. [PR #5](https://github.com/chantrangcong0-boop/SE_Project/pull/5) · [Minh chứng UI](integration.md#đường-tích-hợp-và-nghiệm-thu) | — |
| 2.7 | Tạ Đức Hiển | Đã chạy đơn vị, API và trình duyệt với hai vai trò, gồm sai quyền, lỗi dữ liệu và kiểm trùng. [Kết quả kiểm thử](test-results.md) · [Workflow CI](https://github.com/chantrangcong0-boop/SE_Project/actions/workflows/ci-cd.yml) | Ca phụ thuộc chính sách chưa duyệt vẫn ghi Pending. |
| 2.8 | Đoàn Công Minh | Có migration, seed, cấp tài khoản mẫu, cách dựng lại và luồng UI → API → MySQL. Bộ kiểm thử dùng DB tạm cho từng lượt. [Hướng dẫn và kết quả](integration.md) | DB đã chạy Sprint 1 cần áp dụng migration theo hướng dẫn trước khi nâng backend. |
| 2.9 | Tạ Đức Hiển và Nguyễn Danh Tiến Nam | 2.9.1 có rà truy vết. 2.9.2 có kịch bản cùng ảnh dự phòng. 2.9.3 hồ sơ đã đồng bộ với bản demo. 2.9.4 có biên bản chốt hiện trạng, mốc demo và backlog đề xuất bên dưới. [Rà tài liệu](traceability.md#rà-soát-tài-liệu-và-ca-kiểm-thử) · [Kịch bản](demo-script.md) | 2.9.3 cập nhật BR, AC và tài liệu liên quan sau khi có quyết định nghiệp vụ. Duyệt increment và bộ nộp cuối theo WBS 3.3.3/3.3.4. |

## Hồ sơ đã kiểm tra

| Việc | Đầu ra | Minh chứng |
| --- | --- | --- |
| HT.01 | Bảng hiện trạng đủ 7 câu hỏi phí, phép tính A101 và đối chiếu phát hành trùng. | [PR #11](https://github.com/chantrangcong0-boop/SE_Project/pull/11) · [Bảng hiện trạng](../lich-su/closeout-sprint-1-2/quy-tac-sprint-2-ht-01.md) |
| HT.02 | Danh mục wireframe, Use Case và Activity kèm bản PDF. | [PR #16](https://github.com/chantrangcong0-boop/SE_Project/pull/16) · [Danh mục](../lich-su/closeout-sprint-1-2/wireframe-index.md) |
| HT.03 | Sequence, Class và ca tải lại sau khi kỳ thu bị sửa ở phiên khác. | [PR #10](https://github.com/chantrangcong0-boop/SE_Project/pull/10) · [Báo cáo](../lich-su/closeout-sprint-1-2/so-do-va-tai-lai-ky-thu-ht-03.md) |
| HT.04 | Component, Deployment và cách dựng demo theo từng bước. | [PR #13](https://github.com/chantrangcong0-boop/SE_Project/pull/13) · [Runbook](../lich-su/closeout-sprint-1-2/demo-runbook.md) |
| HT.05 | Test Plan, bộ ca tích hợp và kết quả kiểm toàn bộ dữ liệu sau khi yêu cầu bị từ chối. | [PR #14](https://github.com/chantrangcong0-boop/SE_Project/pull/14) · [Ca tích hợp](../lich-su/closeout-sprint-1-2/integration-cases.md) |
| HT.06 | Ảnh giao diện cho Sprint 1–2, tra cứu A101 và phát hành khoản phải thu. | [PR #9](https://github.com/chantrangcong0-boop/SE_Project/pull/9) · [Danh mục ảnh](../lich-su/closeout-sprint-1-2/presentation-evidence.md) |
| HT.07 | Checklist hồi quy, kiểm số tiền A101 và tách riêng hai kỳ thu. | [PR #12](https://github.com/chantrangcong0-boop/SE_Project/pull/12) · [Checklist hồi quy](../lich-su/closeout-sprint-1-2/regression-checklist.md) |
| HT.08 | Đối chiếu các Design Pattern đang dùng với mã nguồn. | [PR #15](https://github.com/chantrangcong0-boop/SE_Project/pull/15) · [Tài liệu](../final/design-patterns.md) |

## Đề xuất Sprint 3

| Ưu tiên | Việc đề xuất | Lý do và kết quả cần có | Người theo dõi dự kiến | Điều kiện bắt đầu |
| --- | --- | --- | --- | --- |
| P0 | Xác nhận đối tượng chịu phí, kỳ, khóa trùng và quyền phát hành | Chốt căn hộ hay hộ, danh sách căn, quyền duyệt/phát hành và điều kiện sửa hoặc đóng kỳ. Có quyết định gắn nguồn cho Q-S2-01, 04, 05, 06, 07. | Nguyễn Đức Huy, Lưu Thúy Dương và Tạ Đức Hiển | Có người xác nhận chính sách và dữ liệu đại diện. |
| P0 | Xác nhận thời điểm áp giá, diện tích và làm tròn | Đối chiếu ca đổi giá giữa tháng và ca A102 có phần lẻ. Cập nhật BR, AC và dữ liệu kiểm thử khi có quyết định cho Q-S2-02, 03. | Nguyễn Đức Huy, Lưu Thúy Dương, Trang Công Chấn | Có căn cứ về giá và diện tích dùng khi tính. |
| P1 | Ghi nhận thanh toán thủ công và tính số còn nợ | Kiểm hai vai trò, ghi thu một phần, chặn thu vượt số còn lại và giữ lịch sử. | Trang Công Chấn, Lưu Thúy Dương, Tạ Đức Hiển | Chốt chính sách ghi thu, sửa sai và mối liên hệ giữa khoản thu với khoản phải thu. |
| P2 | Tra cứu số dư và chuẩn bị biên nhận | Đối chiếu số phải thu, đã thu và còn nợ sau từng lần ghi nhận. | Nguyễn Văn Huấn, Trần Thái Minh | API thanh toán và quy tắc số dư đã qua kiểm thử. |

Thứ tự và người theo dõi trong bảng là đề xuất bàn giao. Dùng tracker Sprint 3 để chốt phân công thực thi. Ghi các quyết định áp dụng dữ liệu thật vào [Question Log](question-log.md). [Minh chứng đóng góp Sprint 1–2](../lich-su/closeout-sprint-1-2/contributions.md)
