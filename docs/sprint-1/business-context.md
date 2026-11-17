# Bài toán, tác nhân và phạm vi Sprint 1

Nguồn: `Sprint 1/AnCu_Business_Analysis_T1_Nguyen_Van_Huan_Roboto_BW_Fixed.docx`.

**TÀI LIỆU PHÂN TÍCH YÊU CẦU  /  BẢN DỰ THẢO V0.1**

Dự án An Cư – Hệ thống quản lý chung cư

| PHỤ TRÁCH  Nguyễn Văn Huấn | PHIÊN BẢN  v0.1 • 15/11/2026 |
| --- | --- |
| CÔNG VIỆC  T1.1–T1.4 / WBS 1.1 | TRẠNG THÁI  Dự thảo, chờ xác nhận |

## T1.1 — Business Problem

Ban quản lý chung cư cần tra cứu nhanh thông tin căn hộ và những cư dân gắn với từng căn để phục vụ công việc quản lý hằng ngày. Nếu thông tin phân tán giữa nhiều sổ sách hoặc bảng tính, thao tác tìm một căn hộ và đối chiếu người đang cư trú có thể mất thời gian, dễ gây nhầm lẫn; đây là giả định nghiệp vụ cần kiểm chứng, không phải kết quả khảo sát thực tế. Trong Sprint 1, An Cư tập trung xây dựng luồng đăng nhập theo vai trò và tra cứu, quản lý thông tin cơ bản về căn hộ, cư dân trong phạm vi một chung cư. Tình huống căn A101 với dữ liệu giả lập được sử dụng để kiểm tra tính nhất quán giữa yêu cầu, giao diện và bản demo.

**PHÁT BIỂU NGẮN CHO SLIDE**

“An Cư giúp BQL tra cứu một căn hộ và danh sách cư dân liên quan từ một hệ thống tập trung, đồng thời phân biệt quyền truy cập giữa BQL và Kế toán. Sprint 1 ưu tiên luồng đăng nhập, tìm kiếm và xem hồ sơ căn hộ A101.”

## T1.2 — Actors & Stakeholders

Phân biệt actor thực sự đăng nhập với người chỉ được quản lý bằng dữ liệu hoặc tham gia đánh giá dự án.

| Vai trò / nhóm | Đăng nhập? | Mục đích / phạm vi |
| --- | --- | --- |
| Ban quản lý (BQL) | Có – tài khoản demo | Tra cứu căn hộ/cư dân; quản lý dữ liệu gốc theo quyền được cấp. |
| Kế toán | Có – tài khoản demo | Tra cứu hồ sơ phục vụ đối chiếu nghiệp vụ; Sprint 1 không tự suy ra quyền chỉnh sửa. |
| Cư dân | Chưa dự kiến | Là đối tượng được quản lý trong hồ sơ căn hộ; cổng cư dân nằm ngoài MVP. |
| Giảng viên hướng dẫn | Không (trong demo) | Stakeholder đánh giá mục tiêu và sản phẩm môn học. |
| Nhóm phát triển | Không (vai trò nghiệp vụ) | Phân tích, triển khai, kiểm thử và trình bày hệ thống. |

Lưu ý  Theo Agile Plan, hai vai trò demo là BQL/Kế toán; quyền BQL quản trị dữ liệu gốc, Kế toán chỉ xem hồ sơ là hướng dự kiến. Ma trận quyền T4.2 do Công Minh xác nhận trước khi dùng trong thiết kế và kiểm thử.

## T1.3 — Phạm vi MVP và Sprint 1

Phạm vi tổng thể: một chung cư, hai vai trò BQL/Kế toán; dự án có các giai đoạn tiếp theo về phí, công nợ và báo cáo. Bảng dưới đây phân biệt rõ thao tác đã nằm trong kế hoạch Sprint 1 với các quyết định còn chờ xác nhận ở mức User Story/Acceptance Criteria.

**A. ĐĂNG NHẬP VÀ PHÂN QUYỀN**

| Mã | Thao tác | Phân loại | Ghi chú |
| --- | --- | --- | --- |
| AUTH-01 | Đăng nhập tài khoản BQL/Kế toán | Sprint 1 | Có hai tài khoản demo; theo T6/WBS 1.6. |
| AUTH-02 | Kiểm tra quyền tại backend | Sprint 1 | Từ chối thao tác trái quyền; dựa ma trận T4.2. |
| AUTH-03 | Đăng xuất / quên mật khẩu | Chưa chốt | Chưa có tiêu chí riêng trong phần T1. |

**B. QUẢN LÝ CĂN HỘ**

| Mã | Thao tác | Phân loại | Ghi chú |
| --- | --- | --- | --- |
| APT-01 | Xem danh sách căn hộ | Sprint 1 | Theo T8 và WBS 1.8. |
| APT-02 | Tìm căn hộ theo mã A101 | Sprint 1 | Luồng trọng tâm của demo. |
| APT-03 | Xem chi tiết và diện tích căn hộ | Sprint 1 | Dùng thông tin seed giả lập. |
| APT-04 | Tạo căn hộ | Sprint 1* | Có trong WBS 1.7–1.9; chờ US/AC. |
| APT-05 | Sửa căn hộ | Sprint 1* | Có trong WBS 1.7–1.8; chờ ma trận quyền. |
| APT-06 | Xóa/ngừng hồ sơ căn hộ | Chưa chốt | Phải xác định quy tắc, không tự gộp vào CRUD. |

**C. QUẢN LÝ CƯ DÂN**

| Mã | Thao tác | Phân loại | Ghi chú |
| --- | --- | --- | --- |
| RES-01 | Xem cư dân gắn với căn hộ | Sprint 1 | Cần thể hiện được dưới hồ sơ A101. |
| RES-02 | Thêm / sửa thông tin cư dân | Sprint 1* | Có hướng API cơ bản trong WBS 1.7; AC chờ Dương. |
| RES-03 | Xóa/chuyển cư dân sang căn khác | Chưa chốt | Cần quy tắc dữ liệu, lịch sử và quyền. |

**D. CÁC CHỨC NĂNG ĐỂ SAU**

| Giai đoạn | Ngoài Sprint 1 | Lý do |
| --- | --- | --- |
| Sprint 2 | Danh mục phí, kỳ thu, tính và phát hành khoản phải thu | Theo WBS 2.1–2.9. |
| Sprint 3 | Ghi nhận thanh toán từng phần và công nợ | Theo WBS 3.1–3.3. |
| Sprint 4 | Báo cáo công nợ, xuất CSV, nghiệm thu E2E | Theo WBS 4.1–4.3. |
| Ngoài MVP | Cổng cư dân, thanh toán online, ứng dụng di động, nhiều tòa | Theo Scope Statement của Agile Plan. |

Lưu ý  Dấu *: công việc đã được dự kiến trong Agile Plan nhưng chi tiết thao tác vẫn phải được Dương xác nhận qua User Stories/AC. Không coi các mục “chưa chốt” là yêu cầu lập trình đã phê duyệt.

## T1.4 — Tình huống nghiệp vụ A101

Mục tiêu: dùng cùng một kịch bản đơn giản cho slide, seed, API, giao diện và kiểm thử; minh họa được khác biệt quyền BQL/Kế toán, không sử dụng dữ liệu cá nhân thật.

**DỮ LIỆU ĐẦU VÀO MINH HỌA**

| Đối tượng | Dữ liệu giả lập / điều kiện |
| --- | --- |
| Căn hộ | Mã A101; diện tích 70 m² (giá trị ví dụ dùng tiếp ở Sprint 2); các trường khác theo schema T4. |
| Cư dân | Ít nhất một bản ghi cư dân giả lập liên kết với A101; tên/mã cụ thể theo seed do Công Minh cung cấp. |
| Tài khoản | Một tài khoản BQL và một tài khoản Kế toán; quyền phải khớp ma trận T4.2. |

**LUỒNG CHÍNH ĐỀ XUẤT**

| Bước | Người thực hiện | Hành động / kết quả mong đợi |
| --- | --- | --- |
| 01 | BQL | Đăng nhập thành công bằng tài khoản demo. |
| 02 | BQL | Mở chức năng Căn hộ, tìm theo mã “A101”. |
| 03 | Hệ thống | Trả về đúng căn A101 và các thông tin cơ bản, gồm diện tích. |
| 04 | BQL | Mở chi tiết A101 để xem danh sách cư dân liên kết. |
| 05 | BQL | Thực hiện thao tác chỉnh sửa được phân quyền, nếu nằm trong AC cuối cùng. |
| 06 | Kế toán | Đăng nhập bằng tài khoản thứ hai; tìm và xem A101. |
| 07 | Kế toán | Thử thao tác chỉnh sửa mà ma trận T4.2 không cho phép; hệ thống từ chối cả ở API. |

**LUỒNG NGOẠI LỆ CẦN KIỂM THỬ**
- Tìm mã không tồn tại → thông báo không có kết quả, không hiển thị dữ liệu căn hộ khác.
- Đăng nhập sai → không vào được màn hình quản lý.
- Kế toán gửi yêu cầu chỉnh sửa trái quyền → backend từ chối; dữ liệu A101 không thay đổi.

Lưu ý  Bước 05 và 07 là minh họa đề xuất theo WBS 1.6, chưa phải bằng chứng chức năng đã chạy. Công Minh xác nhận với ma trận quyền T4.2; Hiển chỉ dùng làm test sau khi có bản build.

## Các điểm cần nhóm xác nhận

Các câu hỏi sau được ghi để chuyển sang Question Log của Dương (T2.1), không được hiểu là quyết định đã chốt.

| Mã | Vấn đề mở | Người cần xác nhận |
| --- | --- | --- |
| Q-01 | BQL được phép thêm/sửa những trường nào? Kế toán chỉ xem tất cả hồ sơ hay có ngoại lệ? | Dương + Công Minh |
| Q-02 | Sprint 1 có bắt buộc thêm/sửa cư dân, hay chỉ yêu cầu hiển thị danh sách trên A101? | Dương + nhóm |
| Q-03 | Chính sách xóa/ngừng hồ sơ căn hộ, xóa/chuyển cư dân và bảo toàn lịch sử là gì? | Dương + Công Minh |
| Q-04 | Các trường dữ liệu bắt buộc và định dạng mã căn hộ được thống nhất thế nào? | Dương + Công Minh |
| Q-05 | WBS 1.7 giao Huấn trong Agile Plan nhưng T7 giao Thái Minh trong bảng Sprint 1: ai làm API? | Hiển + Thái Minh + Huấn |

## Bàn giao và cách sử dụng

| Người nhận | Nội dung cần dùng | Đầu việc liên quan |
| --- | --- | --- |
| Lưu Thùy Dương | Business Problem, phạm vi và danh sách câu hỏi mở | T2: User Stories / AC / Question Log |
| Đoàn Công Minh | Bảng Actors, Scope và tình huống A101 | T4: ma trận quyền, DB/seed, backlog |
| Trần Thái Minh | Đoạn tóm tắt bài toán, 2 actor và demo A101 | T3: Slide Sprint 1 |
| Tạ Đức Hiển | Luồng A101 và ba trường hợp ngoại lệ | T9: test case và demo |

## Tài liệu làm căn cứ

**Nguồn nội bộ của An Cư (ưu tiên):**
- “Nhập môn CNPM.xlsx”, sheet Sprint 1, T1.1–T1.4 (dòng 28–31), T4.2 (ma trận quyền).
- “An_Cu_Ke_Hoach_Agile_Chi_Doi_Responsible.xlsx”, sheet Agile Project Plan: Scope Statement, WBS 1.1, 1.6–1.9, 2.1–2.9.

**Tài liệu tham khảo cấu trúc (không dùng làm yêu cầu chính thức của An Cư):**
- BlueMoon Web – Tuyên ngôn dự án, Elicitation Plan và SRS (Nhóm 02, trên Drive của môn học).

Ranh giới sử dụng: thông tin về vai trò, quy trình nghiệp vụ, công nghệ hoặc số liệu của BlueMoon chỉ là ví dụ để tham khảo cách viết; không chuyển nguyên sang sản phẩm An Cư.
