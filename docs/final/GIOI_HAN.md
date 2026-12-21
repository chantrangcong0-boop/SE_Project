# Giới hạn đã biết · An Cư 2.0

Trang này gom những gì chưa làm, còn lỗi hoặc chưa được kiểm, tính đến `aa75a8f` cộng các bản sửa R-01 đến R-08 ngày 21/12/2026. Bản 2.0 đang hoàn thiện và chưa chốt.

## Ngoài phạm vi

Nhóm chủ động không làm: cổng cho cư dân, thanh toán online, hoàn tiền, mở lại kỳ đã đóng, bảng hộ gia đình tách khỏi căn hộ, nhiều tòa nhà, email nhắc phí, nhập và xuất Excel (XLSX), nhật ký thao tác chung, quản lý tầng. [Decision Log](../sprint-3/decision-log.md#ngoài-phạm-vi-bản-nộp)

## Lỗi còn mở

E-18 và E-19 đã sửa trong [#181](https://github.com/chantrangcong0-boop/SE_Project/pull/181) và [#182](https://github.com/chantrangcong0-boop/SE_Project/pull/182). Trang này hiện không còn lỗi nào khác được ghi nhận.

Tình trạng từng việc của bản 2.0 ở [CHANGELOG mục 6](../../CHANGELOG.md#6-chưa-làm-và-giới-hạn-đã-biết).

## Giới hạn nghiệp vụ

- **Không hủy được khoản đóng góp ghi nhầm.** Đây là lựa chọn của [QĐ-08](../sprint-3/decision-log.md#qd-08). Kế toán cần kiểm căn, số tiền và phương thức trước khi bấm ghi.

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
