# HT.08 · Đối chiếu Design Pattern trong mã Sprint 1–2

Phụ trách: Trang Công Chấn. Người rà: Trần Thái Minh.

Phạm vi: mã hiện có trên nền `e806428` (06/12/2026). Bảng này mô tả bằng chứng
trong implementation, không đề xuất thay đổi kiến trúc.

| Mẫu | Bằng chứng trong repo | Cách hoạt động và nhận định |
| --- | --- | --- |
| MVC | [ApartmentController](../../backend/src/main/java/com/example/backend/apartment/ApartmentController.java#L21), [ApartmentService](../../backend/src/main/java/com/example/backend/apartment/ApartmentService.java#L13), [ApartmentRepository](../../backend/src/main/java/com/example/backend/apartment/ApartmentRepository.java#L9). | Có dạng Spring MVC REST theo lớp: controller nhận request/đưa response, gọi service xử lý nghiệp vụ, repository truy cập dữ liệu. Đây không phải ứng dụng MVC server-rendered view; React đảm nhiệm giao diện. |
| Repository | [ApartmentRepository](../../backend/src/main/java/com/example/backend/apartment/ApartmentRepository.java#L9), [ResidentRepository](../../backend/src/main/java/com/example/backend/apartment/ResidentRepository.java#L6), [AppUserRepository](../../backend/src/main/java/com/example/backend/auth/AppUserRepository.java#L6). | Interface kế thừa `JpaRepository` gom thao tác lưu/tra cứu và truy vấn theo tên phương thức, giúp service không tự viết SQL cho các entity này. Billing hiện dùng `JdbcTemplate` và SQL tường minh, không có repository abstraction tương ứng. |
| Singleton | [ApartmentService](../../backend/src/main/java/com/example/backend/apartment/ApartmentService.java#L13), [ReceivableService](../../backend/src/main/java/com/example/backend/billing/ReceivableService.java#L25), [ReceivableController](../../backend/src/main/java/com/example/backend/billing/ReceivableController.java#L17). | Các lớp `@Service`/`@RestController` được Spring quản lý; scope mặc định của bean là singleton trong mỗi application context, và dependency được truyền qua constructor. Đây là vòng đời bean do container quản lý, không phải lớp tự cài GoF Singleton với instance tĩnh/private constructor. `FeeCalculation` có private constructor nhưng chỉ là tiện ích static, không phải Singleton. |
| Strategy | [FeeCalculation](../../backend/src/main/java/com/example/backend/billing/FeeCalculation.java#L10). | Chưa thấy bằng chứng Strategy được cài thành các đối tượng có thể thay thế: `amount` dùng `switch` trên `fixed`/`per_m2` trong cùng hàm. Có nhiều công thức, nhưng hiện chưa có interface/strategy implementations được inject hoặc chọn để thay thế nhau. |
| Observer | [authSession](../../frontend/src/auth/authSession.js#L7), [authSession tests](../../frontend/src/auth/authSession.test.js#L10). | Có Observer/publisher-subscriber ở trạng thái phiên UI: `subscribe` thêm listener vào `Set`, `publish` duyệt thông báo và hàm unsubscribe gỡ listener. Test xác nhận subscriber nhận các chuyển trạng thái đăng nhập/đăng xuất. Đây là quan sát state của auth UI; không phải event bus backend. |

Các kết luận “chưa thấy” chỉ nói về cấu trúc hiện tại trong phạm vi repo, không phải
đề xuất phải bổ sung pattern. Thay đổi kiến trúc (đặc biệt Strategy cho tính phí)
cần yêu cầu riêng; quy tắc tính phí hiện hành còn liên quan các câu hỏi Pending trong
[Question Log Sprint 2](../sprint-2/question-log.md).

## Sprint 3 · Strategy tính phí (3.1.2.d)

Trong bản thay đổi 3.1.2.d, [FeeCalculation](../../backend/src/main/java/com/example/backend/billing/FeeCalculation.java)
chọn một `CalculationStrategy` từ bảng `STRATEGIES` theo phương thức của loại
phí. `fixed` trả đơn giá, ví dụ 120.000 đ. `per_m2` nhân diện tích dương với
đơn giá, ví dụ 70 m² × 7.000 đ/m² = 490.000 đ. Cả hai đi qua cùng bước kiểm
VNĐ nguyên và trả lỗi `amountVnd` nếu kết quả có phần lẻ. Điểm gọi tính phí
tiếp tục là `FeeCalculation.amount`.

[FeeCalculationTest](../../backend/src/test/java/com/example/backend/billing/FeeCalculationTest.java)
bao phủ hai công thức, đơn giá/diện tích sai, phương thức thiếu hoặc không hỗ trợ
và kết quả lẻ VNĐ. [ReceivableApiTest](../../backend/src/test/java/com/example/backend/billing/ReceivableApiTest.java)
bao phủ các luồng preview và phát hành sử dụng tính phí.

Kiểm tra ngày 09/12/2026 trên thay đổi cục bộ thuộc nhánh
`codex/s3-312-strategy`, nền `4fde39d`, Java 25.0.5 và H2.
Lệnh `.\mvnw.cmd -o -B verify` trong `backend` chạy đạt 85 test, gồm
4 test tính phí và 16 test API khoản phải thu. Bước đóng gói sau test
thất bại vì môi trường Maven offline thiếu lớp Plexus Archiver cho
`maven-jar-plugin:3.4.2`.

Chạy lại `.\mvnw.cmd -B verify` cùng ngày sau khi Maven tải phụ thuộc.
**BUILD SUCCESS**. Cả 85 test đạt, không bỏ qua ca nào. Spring Boot đóng
gói thành công JAR tại `backend/target/backend-0.0.1-SNAPSHOT.jar`.
