# Product Vision · An Cư

Trang này trả lời ba câu hỏi: An Cư làm cho ai, giúp họ làm gì, và nhóm dừng ở đâu. Nội dung rút từ hồ sơ đề xuất ngày 25/10/2026 (`Nhom-ky-nay/01 - Tai lieu du an`, ngoài repo) và đối chiếu với bản 2.0.

## Tầm nhìn

> **Dành cho** Ban quản lý và Kế toán của một chung cư, **những người** đang ghi hồ sơ cư dân và thu phí trên nhiều sổ, nhiều file, **An Cư** là ứng dụng web nội bộ **giúp** quản lý hồ sơ căn hộ, phát hành khoản phải thu hằng tháng, ghi tiền đã nhận và biết chính xác căn nào còn nợ. **Khác với** bảng tính rời, An Cư không cho phát hành trùng, không cho thu vượt số nợ và giữ lại mọi lần thu, kể cả lần đã hủy.

Vấn đề trên là giả thuyết từ tài liệu tham khảo. Nhóm chưa khảo sát một chung cư thật.

## Ai dùng, làm được gì

| | Ban quản lý (BQL) | Kế toán |
| --- | --- | --- |
| Tôi chịu trách nhiệm | Hồ sơ và quy định thu | Tiền thu được |
| Chỉ tôi làm được | Tài khoản, căn hộ, cư dân, tạm trú, tạm vắng, xe; phí, đơn giá, kỳ thu, đóng kỳ; mở và kết thúc đợt đóng góp | Ghi thu, hủy lần thu ghi nhầm, ghi nhận đóng góp |

**Cả hai cùng làm:** nhập chỉ số điện nước, xem trước và phát hành khoản phải thu, xem công nợ, biên nhận, báo cáo và thống kê.

Cư dân là đối tượng được quản lý và không có tài khoản. Chỉ Kế toán được ghi tiền; BQL đặt mức thu nhưng không ghi tiền thay.

## Luồng chính

```mermaid
flowchart LR
  A["Hồ sơ<br/>Căn hộ, cư dân, xe"] --> B["Cấu hình thu<br/>Loại phí, đơn giá, kỳ thu"]
  B --> C["Phát hành<br/>Xem trước rồi xác nhận"]
  C --> D["Ghi thu<br/>Một phần hoặc đủ"]
  D --> E["Đối soát<br/>Công nợ, biên nhận, báo cáo"]
  classDef bql fill:#dbeafe,stroke:#1d4ed8,color:#0f172a
  classDef kt fill:#ffedd5,stroke:#c2410c,color:#0f172a
  classDef ca2 fill:#ecfdf5,stroke:#047857,color:#0f172a
  class A,B bql
  class D kt
  class C,E ca2
```

Xanh dương là việc của BQL, cam là việc của Kế toán, xanh lá là việc cả hai cùng làm.

Ví dụ xuyên suốt: căn A101 rộng 70 m², phí 7.000 đ/m² nên phải nộp 490.000 đ. Kế toán thu 300.000 đ, còn nợ 190.000 đ; thu tiếp 190.000 đ thì hết nợ. Hai lần thu có hai biên nhận.

## Mục tiêu và mức đạt

| Mục tiêu | Tình trạng ở bản 2.0 |
| --- | --- |
| Hai vai trò có quyền khác nhau, máy chủ kiểm từng API | Đạt, kiểm bằng `PermissionMatrixTest` |
| Không phát hành trùng, không thu vượt, không ghi hai lần | Đạt, kiểm trên MySQL |
| Đổi đơn giá không làm đổi khoản đã phát hành | Đạt, khoản thu lưu đơn giá lúc phát hành |
| Mỗi lần thu có biên nhận, hủy lần thu có lý do | Đạt |
| Thao tác chính phản hồi trong 2 giây với 20 căn | **Chưa đo** |

## Không làm

Cổng cho cư dân, thanh toán online, hoàn tiền, nhiều tòa nhà, ứng dụng di động, email nhắc phí, chatbot. Các giới hạn khác ở [Giới hạn đã biết](GIOI_HAN.md#ngoài-phạm-vi).

Đọc tiếp: [Product Backlog](BACKLOG.md) · [Sơ đồ use case](uml/README.md) · [SRS](SRS.md)
