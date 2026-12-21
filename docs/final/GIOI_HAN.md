# Giới hạn đã biết · An Cư 2.0

Trang này gom những gì chưa làm, còn lỗi hoặc chưa được kiểm, tính đến `b7e809b` ngày 21/12/2026. Bản 2.0 đang hoàn thiện và chưa chốt.

## Ngoài phạm vi

Nhóm chủ động không làm: cổng cho cư dân, thanh toán online, hoàn tiền, mở lại kỳ đã đóng, bảng hộ gia đình tách khỏi căn hộ, nhiều tòa nhà, email nhắc phí, nhập và xuất Excel (XLSX), nhật ký thao tác chung, quản lý tầng. [Decision Log](../sprint-3/decision-log.md#ngoài-phạm-vi-bản-nộp)

## Lỗi còn mở

Mã `E` là việc đã phân công. Mã `CX` là phát hiện của đợt kiểm thử tự động ngày 20/12/2026 chưa có việc sửa. Các lỗi dưới đây được đối chiếu lại với code, đoạn gây lỗi vẫn còn.

| Mã | Mức | Lỗi | Ảnh hưởng |
| --- | --- | --- | --- |
| E-18 | P2 | Tạo, tìm nhanh và lọc mã căn chuẩn hóa Unicode khác nhau | Mã có ký tự đặc biệt như `ß` tạo được qua API nhưng tìm lại không ra. Tìm nhanh `A10¹` lại mở A101. Mã thông thường không bị. |
| E-19 | P2 | Form xe lấy ngày lúc vẽ màn hình, dùng chung lỗi và trạng thái giữa hai form | Mở form qua nửa đêm thì ngày mới bị chặn. Thôi gửi một xe làm mất bản nháp đăng ký xe khác. Tải lỗi vẫn hiện "0 đang gửi". |
| CX-17-01 | P1 | **Tải lại** ở trang Khoản phải thu không đọc lại bảng chỉ số | Bảng hiện chỉ số cũ cạnh bản xem trước mới. Khoản phát hành vẫn tính theo số mới. |
| CX-18-01 | P2 | Phiếu thu in khổ dọc cắt tên đăng nhập người ghi quá dài | Hai tên dài gần giống nhau có thể in ra như nhau. |
| CX-21-01 | P2 | Phản hồi tạo căn đến muộn tự mở căn vừa tạo | Nếu đang sửa căn khác thì mất số đang nhập. Dữ liệu đã lưu không đổi. |
| CX-22-01 | P2 | Khai báo tạm trú/tạm vắng có ngày bắt đầu trùng ngày kết thúc | Được nhận hay bị từ chối tùy thứ tự nhập. |
| CX-22-02 | P2 | Kết thúc khai báo của một người đóng luôn form khai báo đang nhập | Mất bản nháp của người khác trong cùng căn. |

Tình trạng từng việc của bản 2.0 ở [CHANGELOG mục 6](../../CHANGELOG.md#6-chưa-làm-và-giới-hạn-đã-biết).

## Giới hạn kỹ thuật

- **Phiên nằm trong bộ nhớ.** Khởi động lại backend hoặc tải lại trang thì phải đăng nhập lại. Chưa chạy được nhiều bản backend song song.
- **Danh sách không phân trang.** Đủ cho dữ liệu demo 20 căn, chưa kiểm với dữ liệu lớn.
- **Kiểm phiên bản chưa phủ hết.** Áp dụng cho căn hộ, cư dân, loại phí, đơn giá và phạm vi kỳ. Tài khoản, chỉ số điện nước và đóng kỳ dùng cách kiểm riêng, nằm ngoài [QĐ-V2-07](../../CHANGELOG.md#3-quyết-định-nghiệp-vụ-mới).
- **Không có công cụ chạy migration.** Script SQL được chạy theo thứ tự bằng tay hoặc bằng script dựng demo.
- **Triển khai online làm tay.** CI chỉ dựng image, và chỉ phát hành image từ `main`.

## Kiểm thử còn thiếu

- Hiệu năng chưa đo. Mục tiêu tối đa 2 giây (NFR-09) chưa được khẳng định.
- Chưa có lượt nghiệm thu tay đủ trên 20 căn.
- Một số bộ kiểm chưa nằm trong CI, xem [Kiểm thử](KIEM_THU.md#chưa-được-ci-kiểm).

## Khác nhau giữa các bản đang tồn tại

| Nơi | Bản | Lưu ý |
| --- | --- | --- |
| Nhánh `release/v2.0` | 2.0 | Bản mới nhất, tài liệu này mô tả bản đó |
| Nhánh `main` | 1.0 (`cf37e28`) | Giữ nguyên làm bản nộp v1. CI cuối trên `main` đỏ vì một test trình duyệt dùng ngày cố định đã quá hạn; test đó đã sửa ở 2.0. |
| <https://ancu.vercel.app> | 1.0 (`8574e65`) theo [biên bản triển khai 14/12/2026](../van-hanh/trien-khai-online.md) | Ngày 21/12/2026, giao diện đang phục vụ vẫn là v1. Chưa có biên bản nào ghi việc đưa 2.0 lên |
