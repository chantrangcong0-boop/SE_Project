# Sơ đồ UML · An Cư 2.0

Muốn hiểu hệ thống nhanh, xem lần lượt ba sơ đồ dưới đây: ai làm được gì, dữ liệu liên quan thế nào, mã nguồn chia ra sao.

## 1. Use case · Ai làm được gì

![Use case tổng quan theo vai trò](use-case-tong-quan.svg)

Đường xanh là quyền của Ban quản lý, đường cam là quyền của Kế toán. Use case có cả hai đường thì cả hai vai trò đều làm được. Mọi use case trừ đăng nhập đều cần phiên đăng nhập còn hạn.

Nhóm Thu phí có nhiều bước nhất nên được vẽ riêng:

![Use case nhóm Thu phí](use-case-thu-phi.svg)

`«include»` là bước luôn phải qua. `«extend»` là việc làm thêm khi cần. Riêng **Hủy lần thu ghi nhầm** chỉ Kế toán làm được, dù BQL cũng xem được lịch sử.

File sửa: [use-case.drawio](use-case.drawio) (hai trang). Bản chữ của sơ đồ tổng quan: [use-case.mmd](use-case.mmd).

## 2. Lớp nghiệp vụ · Dữ liệu liên quan thế nào

![Sơ đồ lớp nghiệp vụ](class-nghiep-vu.svg)

Căn hộ là trung tâm: cư dân, xe, khoản phải thu và khoản đóng góp đều gắn với một căn. Khoản phải thu lưu lại đơn giá lúc phát hành, nên đổi giá sau đó không làm đổi khoản cũ.

File sửa: [class-nghiep-vu.mmd](class-nghiep-vu.mmd). Cột và ràng buộc đầy đủ: [SDD mục 4](../SDD.md#4-thiết-kế-dữ-liệu).

## 3. Thành phần · Mã nguồn chia ra sao

![Sơ đồ thành phần](component.svg)

File sửa: [component.mmd](component.mmd). Bản ký pháp UML: [component.puml](component.puml).

## Kiểm tra tệp nguồn

Ngày 21/12/2026, đã xuất cả hai trang `use-case.drawio` sang PNG bằng draw.io Desktop 33.0.6 và kiểm tra hình; `component.puml` đã qua kiểm tra cú pháp và xuất SVG, PNG bằng PlantUML 1.2026.10. Cả ba hình hiển thị được đầy đủ.

## Sơ đồ chi tiết

| Sơ đồ | Nội dung | Phạm vi |
| --- | --- | --- |
| [class.mmd](class.mmd) | Các lớp Java của phần phát hành khoản phải thu | Sprint 2 |
| [sequence.mmd](sequence.mmd) | Xem trước và phát hành khoản phải thu | Sprint 2 |
| [activity.mmd](activity.mmd), [.drawio](activity.drawio) | Từ tra cứu căn A101 đến phát hành | Sprint 1–2 |
| [deployment.mmd](deployment.mmd), [.puml](deployment.puml) | Chạy local, CI, Vercel và Railway | Đến Sprint 3 |
| [Sprint 3](../../sprint-3/uml) | Ghi thu, công nợ, biên nhận | Sprint 3 |

Các sơ đồ chi tiết giữ theo mốc sprint đã ghi. Khi khác ba sơ đồ ở trên, lấy ba sơ đồ ở trên làm chuẩn.
