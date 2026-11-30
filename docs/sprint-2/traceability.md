# Truy vết BR → UC → US → AC → TC

Các dòng có test trỏ tới ca đã chạy trong [kết quả kiểm thử](test-results.md). Các dòng thiếu test ghi người phụ trách theo tracker. Duyệt ngược từ TC về hàng cùng ID để tìm AC, US, bước UC và BR.

| BR | UC hoặc bước có áp dụng | US | AC | TC hoặc khoảng trống |
| --- | --- | --- | --- | --- |
| [BR01](business-rules.md#br01) | Điều kiện chung của [UC-S2-01–05](use-cases.md) | [US-S2-04](acceptance.md#us-s2-04) | [AC-S2-04.4](acceptance.md#ac-s2-04-4) | [TC-S2-06](test-results.md#tc-s2-06) cho phát hành và [TC-S2-14](integration.md#kết-quả) cho cấu hình. |
| [BR02](business-rules.md#br02) · [BR06](business-rules.md#br06) | [UC-S2-01](use-cases.md#uc-s2-01), bước 1–3 | [US-S2-01](acceptance.md#us-s2-01) | [AC-S2-01.1](acceptance.md#ac-s2-01-1), [AC-S2-01.2](acceptance.md#ac-s2-01-2) | [TC-S2-11/14](integration.md#kết-quả), tạo/sửa/đọc lại và kiểm sai quyền. |
| [BR02](business-rules.md#br02) · [BR06](business-rules.md#br06) · [BR09](business-rules.md#br09) | [UC-S2-02](use-cases.md#uc-s2-02), bước 1–3 | [US-S2-02](acceptance.md#us-s2-02) | [AC-S2-02.1](acceptance.md#ac-s2-02-1), [AC-S2-02.2](acceptance.md#ac-s2-02-2) | [TC-S2-12/14](integration.md#kết-quả), dữ liệu hợp lệ, sai trường, chồng lấn và sai quyền. |
| [BR09](business-rules.md#br09) | [UC-S2-02](use-cases.md#uc-s2-02), bước 3 | [US-S2-02](acceptance.md#us-s2-02) | [AC-S2-02.3](acceptance.md#ac-s2-02-3) | [TC-S2-12](integration.md#kết-quả) và [TC-S2-19](test-results.md#tc-s2-19), khóa giá đã dùng, nối hiệu lực và giữ snapshot. |
| [BR02](business-rules.md#br02) · [BR04](business-rules.md#br04) · [BR07](business-rules.md#br07) · [BR08](business-rules.md#br08) · [BR18](business-rules.md#br18) · [BR19](business-rules.md#br19) | [UC-S2-03](use-cases.md#uc-s2-03), bước 1–2 | [US-S2-03](acceptance.md#us-s2-03) | [AC-S2-03.1](acceptance.md#ac-s2-03-1), [AC-S2-03.2](acceptance.md#ac-s2-03-2) | [TC-S2-13/14](integration.md#kết-quả). DB có [unique và FK](data-design.md#s2-periods). |
| [BR02](business-rules.md#br02) · [BR18](business-rules.md#br18) · [BR19](business-rules.md#br19) | [UC-S2-03](use-cases.md#uc-s2-03), bước 3 | [US-S2-03](acceptance.md#us-s2-03) | [AC-S2-03.3](acceptance.md#ac-s2-03-3) | [TC-S2-18](test-results.md#tc-s2-18), quyền sửa phạm vi và tranh chấp khi phát hành. |
| [BR06](business-rules.md#br06) · [BR10](business-rules.md#br10) | [UC-S2-04](use-cases.md#uc-s2-04), bước 2 | [US-S2-04](acceptance.md#us-s2-04) | [AC-S2-04.1](acceptance.md#ac-s2-04-1), [AC-S2-04.2](acceptance.md#ac-s2-04-2) | [TC-S2-01](test-results.md#tc-s2-01), [TC-S2-02](test-results.md#tc-s2-02), [TC-S2-03](test-results.md#tc-s2-03) |
| [BR07](business-rules.md#br07) · [BR09](business-rules.md#br09) · [BR20](business-rules.md#br20) | [UC-S2-04](use-cases.md#uc-s2-04), bước 2–3 và 5 | [US-S2-04](acceptance.md#us-s2-04) | [AC-S2-04.2](acceptance.md#ac-s2-04-2) | [TC-S2-03](test-results.md#tc-s2-03) |
| [BR08](business-rules.md#br08) | [UC-S2-04](use-cases.md#uc-s2-04), bước 4 | [US-S2-04](acceptance.md#us-s2-04) | [AC-S2-04.3](acceptance.md#ac-s2-04-3) | [TC-S2-04](test-results.md#tc-s2-04), [TC-S2-05](test-results.md#tc-s2-05) |
| [BR02](business-rules.md#br02) | [UC-S2-04](use-cases.md#uc-s2-04), bước 1 và 4 | [US-S2-04](acceptance.md#us-s2-04) | [AC-S2-04.4](acceptance.md#ac-s2-04-4) | [TC-S2-06](test-results.md#tc-s2-06) |
| [BR04](business-rules.md#br04) · [BR07](business-rules.md#br07) · [BR09](business-rules.md#br09) · [BR10](business-rules.md#br10) · [BR18](business-rules.md#br18) · [BR19](business-rules.md#br19) | [UC-S2-04](use-cases.md#uc-s2-04), bước 1–4 | [US-S2-04](acceptance.md#us-s2-04) | [AC-S2-04.5](acceptance.md#ac-s2-04-5) | [TC-S2-07](test-results.md#tc-s2-07), [TC-S2-08](test-results.md#tc-s2-08), [TC-S2-09](test-results.md#tc-s2-09) |
| [BR07](business-rules.md#br07) · [BR09](business-rules.md#br09) | [UC-S2-04](use-cases.md#uc-s2-04), bước 3 | [US-S2-04](acceptance.md#us-s2-04) | [AC-S2-04.6](acceptance.md#ac-s2-04-6) | [TC-S2-15](integration.md#kết-quả) kiểm xác nhận bản tính cũ và tính lại. |
| [BR02](business-rules.md#br02) · [BR05](business-rules.md#br05) · [BR09](business-rules.md#br09) · [BR20](business-rules.md#br20) · [BR21](business-rules.md#br21) | [UC-S2-05](use-cases.md#uc-s2-05), bước 1–3 | [US-S2-05](acceptance.md#us-s2-05) | [AC-S2-05.1](acceptance.md#ac-s2-05-1) | [TC-S2-03](test-results.md#tc-s2-03) kiểm snapshot. [TC-S2-16/17](integration.md#kết-quả) kiểm UI, tổng, chi tiết và hai kỳ. |
| [BR05](business-rules.md#br05) | [UC-S2-04](use-cases.md#uc-s2-04), bước 5 | [US-S2-05](acceptance.md#us-s2-05) | [AC-S2-05.2](acceptance.md#ac-s2-05-2) | [TC-S2-10](test-results.md#tc-s2-10) |

## Rà soát tài liệu và ca kiểm thử

Đã kiểm tra đường dẫn và anchor nội bộ trong bộ Markdown Sprint 2, đối chiếu tên UC giữa [Business Context](business-context.md), [SRS](use-cases.md), [tiêu chí nghiệm thu](acceptance.md), [SDD](data-design.md) và [kết quả kiểm thử](test-results.md). Lần xuôi ca A101 theo BR09/BR10 → UC-S2-04 → US-S2-04 → AC-S2-04.2 → TC-S2-03. Lần ngược TC-S2-05 về AC-S2-04.3 và BR08 để kiểm ca phát hành đồng thời.

| Điểm rà | Vị trí và kết quả kiểm lại | Người xử lý tiếp theo |
| --- | --- | --- |
| Tên thao tác từ đề xuất và tên UC | [Bảng tên cũ/mới](use-cases.md) đã đối chiếu. Tài liệu Sprint 2 trỏ tới ID UC ổn định. | Trang Công Chấn |
| Khóa hộ trong đề xuất và khóa căn hộ hiện hành | [BR08](business-rules.md#br08) và [SDD](data-design.md#s2-migration-review) cùng ghi căn hộ cho demo. [Q-S2-07](question-log.md#q-s2-07) còn Pending cho chính sách cuối. | Nguyễn Đức Huy và Lưu Thúy Dương |
| Quyền BQL/Kế toán và bước phê duyệt | [BR02](business-rules.md#br02) đã khớp quyền của API phát hành demo. Hành động còn chờ được ghi trong [Q-S2-06](question-log.md#q-s2-06) và [bảng test](test-results.md#kiểm-tra-theo-vai-trò). | Nguyễn Đức Huy và Tạ Đức Hiển |
| AC cấu hình và tra cứu cần ghép minh chứng | [AC danh mục](acceptance.md#us-s2-01), [đơn giá](acceptance.md#us-s2-02), [kỳ](acceptance.md#us-s2-03) và [tra cứu](acceptance.md#us-s2-05) đã gắn ca [UI/API/MySQL](integration.md#kết-quả). | Trang Công Chấn/Lưu Thúy Dương rà khi duyệt tài liệu 2.9.3. |

### Đồng bộ bản chốt demo ngày 30/11/2026

Kiểm lại 385 liên kết tương đối trong bộ Sprint 2 và xác nhận 16 tiêu chí AC đều có dòng truy vết.

| Tài liệu | Điểm đã đối chiếu | Người duyệt theo tracker |
| --- | --- | --- |
| [Business Context](business-context.md), [BR](business-rules.md), [UC](use-cases.md), [AC](acceptance.md) | Tên thao tác, quyền hai vai trò, ngày áp giá và giới hạn sửa kỳ/đơn giá khớp với API và kịch bản. | Trang Công Chấn |
| [ERD và SDD](data-design.md), [API](receivables-api.md) | Bảng và khóa của migration 05, trạng thái tài khoản trong migration 07, ràng buộc khi ghi phí. | Lưu Thúy Dương |
| [Kết quả test](test-results.md), [kịch bản](demo-script.md), [biên bản](sprint-review.md) | A101, lỗi trùng, quyền demo, link ảnh và cách tái chạy trên DB biệt lập. | Tạ Đức Hiển |

Các quyết định về dữ liệu thật giữ trạng thái từ [Question Log](question-log.md). Bảng ghi người duyệt theo tracker để nhóm xác nhận sau khi đối chiếu.
