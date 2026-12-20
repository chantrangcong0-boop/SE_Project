# Ma trận truy vết Sprint 1

Đi từ **BR → UC → US → AC → TC → mã nguồn**. Mỗi AC có liên kết đến bằng chứng hoặc lý do chưa nghiệm thu. Đi ngược từ TC qua cột tiêu chí trong [Kết quả kiểm thử](test-results.md), rồi dùng dòng tương ứng bên dưới để quay lại quy tắc, luồng và hợp đồng.

| Business Rule | Use Case | User Story | Acceptance Criteria | Test Case | Hợp đồng và triển khai |
| --- | --- | --- | --- | --- | --- |
| [BR-S1-01](business-rules.md#br-s1-01) | [UC-S1-01](use-cases.md#uc-s1-01) | [US-01](user-stories.md#us-01) | [AC-01.1–01.4](acceptance-criteria.md#us-01) | [TC-S1-01](test-results.md#tc-s1-01) | [Auth API](apartment-api.md#s1-api-auth) · [LoginPage](../../frontend/src/pages/LoginPage.jsx) · [AuthService](../../backend/src/main/java/com/example/backend/auth/AuthService.java) |
| [BR-S1-02](business-rules.md#br-s1-02) | [UC-S1-02](use-cases.md#uc-s1-02) | [US-02](user-stories.md#us-02) | [AC-02.1–02.5](acceptance-criteria.md#us-02) | [TC-S1-02](test-results.md#tc-s1-02) | [Mã lỗi API](apartment-api.md#s1-api-errors) · [SecurityConfig](../../backend/src/main/java/com/example/backend/security/SecurityConfig.java) |
| [BR-S1-08](business-rules.md#br-s1-08) | [UC-S1-03](use-cases.md#uc-s1-03) | [US-03](user-stories.md#us-03) | [AC-03.1–03.2](acceptance-criteria.md#us-03) | [TC-S1-03](test-results.md#tc-s1-03) | [Logout API](apartment-api.md#s1-api-auth) · [authSession](../../frontend/src/auth/authSession.js) · [TokenStore](../../backend/src/main/java/com/example/backend/security/TokenStore.java) |
| [BR-S1-03](business-rules.md#br-s1-03) | [UC-S1-04](use-cases.md#uc-s1-04) | [US-04](user-stories.md#us-04) | [AC-04.1–04.2](acceptance-criteria.md#us-04) | [TC-S1-04](test-results.md#tc-s1-04) | [API danh sách](apartment-api.md#s1-api-read) · [ApartmentListPage](../../frontend/src/pages/ApartmentListPage.jsx) |
| [BR-S1-03](business-rules.md#br-s1-03) | [UC-S1-04](use-cases.md#uc-s1-04) | [US-05](user-stories.md#us-05) | [AC-05.1–05.5](acceptance-criteria.md#us-05) | [TC-S1-05](test-results.md#tc-s1-05) · [Q-08](question-log.md#q-08) | [API tra mã](apartment-api.md#s1-api-read) · [WorkspaceSearch](../../frontend/src/components/WorkspaceSearch.jsx) · [ApartmentRepository](../../backend/src/main/java/com/example/backend/apartment/ApartmentRepository.java) |
| [BR-S1-04](business-rules.md#br-s1-04) | [UC-S1-05](use-cases.md#uc-s1-05) | [US-06](user-stories.md#us-06) | [AC-06.1–06.2](acceptance-criteria.md#us-06) | [TC-S1-06](test-results.md#tc-s1-06) | [API chi tiết](apartment-api.md#s1-api-read) · [ApartmentDetailPage](../../frontend/src/pages/ApartmentDetailPage.jsx) |
| [BR-S1-02](business-rules.md#br-s1-02) · [BR-S1-06](business-rules.md#br-s1-06) | [UC-S1-06](use-cases.md#uc-s1-06) | [US-07](user-stories.md#us-07) | [AC-07.1–07.4](acceptance-criteria.md#us-07) | [TC-S1-07](test-results.md#tc-s1-07) | [POST API](apartment-api.md#s1-api-write) · [ApartmentForm](../../frontend/src/components/ApartmentForm.jsx) · [Schema](../../database/01_schema.sql) |
| [BR-S1-02](business-rules.md#br-s1-02) · [BR-S1-07](business-rules.md#br-s1-07) | [UC-S1-06](use-cases.md#uc-s1-06) | [US-08](user-stories.md#us-08) | [AC-08.1–08.5](acceptance-criteria.md#us-08) | [TC-S1-08](test-results.md#tc-s1-08) | [PATCH API](apartment-api.md#s1-api-write) · [ApartmentService](../../backend/src/main/java/com/example/backend/apartment/ApartmentService.java) |
| [BR-S1-05](business-rules.md#br-s1-05) | [UC-S1-05](use-cases.md#uc-s1-05) | [US-09](user-stories.md#us-09) | [AC-09.1–09.3](acceptance-criteria.md#us-09) | [TC-S1-09](test-results.md#tc-s1-09) | [API cư dân](apartment-api.md#s1-api-read) · [ResidentRepository](../../backend/src/main/java/com/example/backend/apartment/ResidentRepository.java) · [Khóa ngoại](data-design.md#s1-relations) |
| [BR-S1-10](business-rules.md#br-s1-10) | [UC-S1-08](use-cases.md#uc-s1-08) | [US-10](user-stories.md#us-10) | [AC-10.1–10.4](acceptance-criteria.md#us-10) | [Kết quả Sprint 3 và giới hạn v2](test-results.md#s1-us10-11) | [Q-02](question-log.md#q-02) · [Q-09](question-log.md#q-09) |
| [BR-S1-10](business-rules.md#br-s1-10) | [UC-S1-08](use-cases.md#uc-s1-08) | [US-11](user-stories.md#us-11) | [AC-11.1–11.4](acceptance-criteria.md#us-11) | [Kết quả Sprint 3 và giới hạn v2](test-results.md#s1-us10-11) | [Q-02](question-log.md#q-02) · [Q-03](question-log.md#q-03) · [Q-09](question-log.md#q-09) |
| [BR-S1-09](business-rules.md#br-s1-09) | [UC-S1-07](use-cases.md#uc-s1-07) | [APT-06](business-context.md#s1-scope) | T2 chưa cấp mã AC cho xóa căn hộ | [TC-S1-10](test-results.md#tc-s1-10) | [DELETE API](apartment-api.md#s1-api-write) · [Ràng buộc Sprint 2](data-design.md#s1-to-s2) |

## Đi ngược từ mã nguồn

| File đang xem | Lần ngược về |
| --- | --- |
| [test_sprint1.py](../../tests/api/test_sprint1.py) | Tên `test_ac_*` chứa mã AC gốc T2. [TC-S1-01/02/04/05/06/09](test-results.md#tc-s1-01) đối chiếu từng nhóm. |
| [ApartmentApiTest.java](../../backend/src/test/java/com/example/backend/apartment/ApartmentApiTest.java) | [TC-S1-04](test-results.md#tc-s1-04) đến [TC-S1-10](test-results.md#tc-s1-10), gồm ca CRUD căn thử và bảo toàn cư dân. |
| [sprint2-browser.mjs](../../tests/api/sprint2-browser.mjs) | [TC-S1-03](test-results.md#tc-s1-03), [TC-S1-05](test-results.md#tc-s1-05), [TC-S1-10](test-results.md#tc-s1-10) và [TC-S1-11](test-results.md#tc-s1-11) ghi các hồi quy Sprint 1 được chạy chung. |
| [02_seed_demo.sql](../../database/02_seed_demo.sql) | [Fixture T4/T5](data-design.md#s1-relations) → [demo A101](demo-script.md) → [TC-S1-09](test-results.md#tc-s1-09). |

Giữ mã gốc khi sửa yêu cầu. Nếu hành vi hoặc bằng chứng thay đổi, cập nhật dòng AC, dòng TC và ma trận trong cùng thay đổi. [Mục lục Sprint 1](README.md)
