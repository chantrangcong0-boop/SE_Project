# Bài toán, tác nhân và phạm vi Sprint 1

Sprint 1 của An Cư tập trung vào xác thực theo vai trò và tra cứu hồ sơ căn hộ, cư dân trong một chung cư. [Mục lục](README.md) · [Business Rules](business-rules.md) · [Ma trận truy vết](traceability.md)

## T1.1 — Business Problem

BQL cần tìm một căn hộ và đối chiếu cư dân đang gắn với căn đó. Dữ liệu phân tán giữa sổ sách hoặc bảng tính có thể làm chậm tra cứu và tăng nhầm lẫn. Đây là giả định đầu vào của T1. Luồng A101 sử dụng dữ liệu giả lập để kiểm chứng cách hồ sơ đi từ seed qua API tới màn hình. [UC-S1-04](use-cases.md#uc-s1-04) · [UC-S1-05](use-cases.md#uc-s1-05)

## T1.2 — Actors & Stakeholders

| Nhóm | Tham gia | Hành vi đã đối chiếu |
| --- | --- | --- |
| Ban quản lý (BQL) | Đăng nhập và sử dụng workspace. | Đọc căn hộ/cư dân, tạo căn hộ, sửa diện tích và xóa căn đủ điều kiện. |
| Kế toán | Đăng nhập để đối chiếu hồ sơ. | Đọc căn hộ/cư dân. Thao tác ghi hồ sơ căn hộ bị từ chối ở API. |
| Cư dân | Hồ sơ gắn với căn hộ. | BQL và Kế toán xem hồ sơ qua từng căn. Cổng cư dân nằm ngoài MVP. |
| Giảng viên và nhóm phát triển | Đánh giá, phân tích, triển khai, kiểm thử và trình bày. | Dùng kịch bản A101 và bằng chứng theo từng tiêu chí. |

[Quy tắc quyền](business-rules.md#br-s1-02) · [Q-01](question-log.md#q-01) · [Kiểm thử quyền](test-results.md#tc-s1-02)

<a id="s1-scope"></a>

## T1.3 — Phạm vi MVP và Sprint 1

| Mã T1 | Nội dung | Phân loại trong T1 | Điểm đối chiếu |
| --- | --- | --- | --- |
| <a id="auth-01"></a>AUTH-01 | Đăng nhập BQL/Kế toán | Sprint 1 | [US-01](user-stories.md#us-01) · [TC-S1-01](test-results.md#tc-s1-01) |
| <a id="auth-02"></a>AUTH-02 | Kiểm quyền backend | Sprint 1 | [US-02](user-stories.md#us-02) · [TC-S1-02](test-results.md#tc-s1-02) |
| <a id="auth-03"></a>AUTH-03 | Đăng xuất và quên mật khẩu | Chưa chốt | [US-03](user-stories.md#us-03) chỉ theo dõi đăng xuất. Bản hiện hành đã thu hồi phiên phía server. Khôi phục mật khẩu còn ở [Q-07](question-log.md#q-07). |
| <a id="apt-01"></a>APT-01 | Xem danh sách căn hộ | Sprint 1 | [US-04](user-stories.md#us-04) · [TC-S1-04](test-results.md#tc-s1-04) |
| <a id="apt-02"></a>APT-02 | Tìm theo mã căn hộ | Sprint 1 | [US-05](user-stories.md#us-05) · [TC-S1-05](test-results.md#tc-s1-05) |
| <a id="apt-03"></a>APT-03 | Xem chi tiết và diện tích | Sprint 1 | [US-06](user-stories.md#us-06) · [TC-S1-06](test-results.md#tc-s1-06) |
| <a id="apt-04"></a>APT-04 | Tạo căn hộ | Dự kiến Sprint 1 theo WBS 1.7–1.9 | [US-07](user-stories.md#us-07) · [TC-S1-07](test-results.md#tc-s1-07) |
| <a id="apt-05"></a>APT-05 | Cập nhật căn hộ | Dự kiến Sprint 1 theo WBS 1.7–1.8 | [US-08](user-stories.md#us-08) · [TC-S1-08](test-results.md#tc-s1-08) |
| <a id="apt-06"></a>APT-06 | Xóa hoặc ngừng hồ sơ căn hộ | Chưa chốt | Bản hiện hành có xóa theo điều kiện. Chính sách ngừng hồ sơ theo [Q-03](question-log.md#q-03). [UC-S1-07](use-cases.md#uc-s1-07) |
| <a id="res-01"></a>RES-01 | Xem cư dân thuộc căn hộ | Sprint 1 | [US-09](user-stories.md#us-09) · [TC-S1-09](test-results.md#tc-s1-09) |
| <a id="res-02"></a>RES-02 | Thêm hoặc sửa cư dân | Dự kiến, chờ quyết định phạm vi | [US-10](user-stories.md#us-10) · [US-11](user-stories.md#us-11) · [Q-02](question-log.md#q-02) |
| <a id="res-03"></a>RES-03 | Xóa hoặc chuyển cư dân | Chưa chốt | [Q-03](question-log.md#q-03) |

Kế hoạch tiếp theo gồm phí, kỳ thu và khoản phải thu ở [Sprint 2](../sprint-2/business-context.md), ghi nhận thanh toán ở Sprint 3 và báo cáo công nợ, CSV ở Sprint 4. Cổng cư dân, thanh toán trực tuyến, ứng dụng di động và nhiều tòa nằm ngoài MVP theo phạm vi T1.

<a id="s1-a101"></a>

## T1.4 — Tình huống nghiệp vụ A101

1. BQL đăng nhập và tìm `A101`. Hồ sơ trả diện tích `70 m²` cùng cư dân `1001`, `1002`. Dùng A102 để đối chứng căn tồn tại nhưng chưa có cư dân.
2. Kế toán đăng nhập và mở cùng hồ sơ. Chỉ BQL có thao tác ghi căn hộ. Request PATCH từ Kế toán trả `403`, đọc lại A101 và cư dân giữ nguyên.
3. Thử mã `Z999` để minh họa không khớp và ID `999` để minh họa hồ sơ không tồn tại. Dùng căn mới trong môi trường thử khi trình bày thao tác ghi.

[Dữ liệu A101](data-design.md#s1-relations) · [Kịch bản demo](demo-script.md) · [Kết quả và ca ngoại lệ](test-results.md)

## Nguồn và bàn giao

- Nguồn T1 của Nguyễn Văn Huấn, bản phân tích v0.1 ngày 15/11/2026, tài liệu `AnCu_Business_Analysis_T1_Nguyen_Van_Huan_Roboto_BW_Fixed.docx`.
- Nguồn kế hoạch T1 gồm sheet Sprint 1 của `Nhập môn CNPM.xlsx` và sheet Agile Project Plan của `An_Cu_Ke_Hoach_Agile_Chi_Doi_Responsible.xlsx`. Mốc và đề xuất gốc được giữ qua mã AUTH/APT/RES.
- Đầu ra tiếp theo nằm ở [User Stories](user-stories.md), [tiêu chí T2](acceptance-criteria.md), [câu hỏi nghiệp vụ](question-log.md) và [đối chiếu đầu việc T1–T9](sprint-review.md#s1-deliverables).
