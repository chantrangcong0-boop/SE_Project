# Hướng dẫn sử dụng An Cư

Dành cho Ban quản lý (BQL) và Kế toán. Áp dụng cho bản 2.0 trên `release/v2.0`. Cách cài đặt và chạy hệ thống ở [Chạy local](../van-hanh/chay-local.md).

## 1. Đăng nhập và tài khoản

1. Mở địa chỉ ứng dụng, nhập **Tên đăng nhập** và **Mật khẩu** do BQL cấp.
2. Phiên đăng nhập hết hạn sau 30 phút. Khi hết hạn, hệ thống đưa về trang đăng nhập.
3. **Đăng xuất** ở menu tài khoản góc trên.
4. **Đổi mật khẩu:** menu tài khoản → **Đổi mật khẩu**, nhập mật khẩu hiện tại, mật khẩu mới (ít nhất 12 ký tự, khác mật khẩu cũ) và nhập lại. Đổi xong phải đăng nhập lại; mọi phiên cũ trên máy khác cũng bị thoát.

Menu bên trái chia theo nhóm: **Tổng quan**; hồ sơ (**Căn hộ**); thu phí (**Danh mục phí**, **Kỳ thu**, **Khoản phải thu**, **Quỹ đóng góp**); báo cáo (**Báo cáo kỳ thu**, **Thống kê**); và quản trị (**Tài khoản**, chỉ BQL thấy). Ô **Tìm nhanh** (Ctrl K) mở trang hoặc căn hộ theo mã.

Kế toán vẫn mở được các trang hồ sơ và cấu hình nhưng không thấy nút sửa. Nếu gọi thao tác không đủ quyền, hệ thống từ chối và dữ liệu giữ nguyên.

## 2. Việc của Ban quản lý

### 2.1. Căn hộ

- **Căn hộ** → **Thêm căn hộ**: nhập mã (tối đa 32 ký tự, lưu chữ hoa) và diện tích (m²).
- Mở một căn → **Sửa diện tích**. Mã căn không đổi được.
- Chỉ xóa được căn chưa có cư dân, xe, khoản đóng góp, lịch sử biến động và chưa thuộc kỳ thu nào. Thông báo lỗi chỉ rõ liên kết đang chặn.

### 2.2. Cư dân và nhân khẩu

Trong trang chi tiết căn hộ:

- **Thêm cư dân**: họ tên bắt buộc; có thể nhập số điện thoại, giới tính, ngày sinh, số CCCD 12 chữ số, quan hệ với chủ hộ, ngày chuyển đến. CCCD chỉ hiện 4 số cuối. Khi sửa hồ sơ, để trống ô CCCD nếu muốn giữ số cũ. Số điện thoại cần 8 đến 15 chữ số.
- **Sửa ngày chuyển đến** nếu trước đó nhập sai: mở form sửa cư dân, đổi **Ngày chuyển đến** rồi lưu. Ngày mới không được sau hôm nay, trước ngày sinh hoặc sau ngày bắt đầu của một khai báo tạm trú, tạm vắng.
- **Đặt chủ hộ** / **Bỏ chủ hộ**: bấm nút, xem lại tên cư dân rồi bấm **Xác nhận**. Mỗi căn chỉ có một chủ hộ đang ở. Muốn đổi chủ hộ thì bỏ chủ hộ cũ trước.
- **Đánh dấu chuyển đi**: ghi ngày chuyển đi, cư dân không còn tính là đang ở. Ngày chuyển đi không được sau hôm nay. Các khai báo tạm trú, tạm vắng còn mở tự kết thúc. Hồ sơ không bị xóa.
- **Tạm trú, tạm vắng** → **Khai báo mới**: chọn loại, ngày bắt đầu, lý do; ngày kết thúc có thể để trống. Ngày bắt đầu ở tương lai được chấp nhận và hiện **Sắp hiệu lực**. Kết thúc khai báo đang hiệu lực bằng **Kết thúc hôm nay**. Khai báo chưa tới ngày bắt đầu thì bấm **Hủy khai báo**.
- **Lịch sử biến động nhân khẩu** tự ghi mọi thay đổi trên, mới nhất ở trên cùng.

### 2.3. Phương tiện

- Mục **Phương tiện** → **Đăng ký xe**: chọn xe máy, ô tô hoặc xe đạp, nhập biển số (xe đạp không cần). Biển số không được trùng với xe đang gửi, kể cả khi viết khác dấu chấm hoặc gạch.
- **Thôi gửi xe** khi xe không gửi nữa, chọn ngày rồi bấm **Xác nhận**. Ngày đăng ký và ngày thôi gửi không được sau hôm nay. Số xe đang gửi dùng để tính phí gửi xe.

### 2.4. Danh mục phí và đơn giá

- **Danh mục phí** → **Thêm loại phí**: nhập mã, tên và cách tính:
  - Cố định: mỗi căn một mức.
  - Theo m²: diện tích × đơn giá.
  - Theo chỉ số: chỉ số tiêu thụ × đơn giá (điện, nước).
  - Theo xe máy, theo ô tô: số xe đang gửi × đơn giá.
- **Thêm đơn giá**: nhập số tiền và ngày hiệu lực. Ô tiền nhận `500000` hoặc `500.000`; các ô tiền khác cũng vậy. Giá cũ được giữ lại; khi phát hành, hệ thống dùng giá có hiệu lực tại ngày phát hành.
- **Ngừng áp dụng** loại phí không dùng nữa thay vì xóa.

### 2.5. Kỳ thu

- **Kỳ thu** → **Tạo kỳ thu**: chọn tháng (trong vòng 12 tháng tới), các loại phí và các căn áp dụng cho từng phí.
- **Sửa phạm vi** khi cần thêm hoặc bớt căn, chỉ khi kỳ còn mở và chưa phát hành khoản nào. Bỏ căn đã nhập chỉ số thì hệ thống hỏi xác nhận vì chỉ số đó sẽ bị xóa.
- **Đóng kỳ** khi đã phát hành xong. Hộp xác nhận liệt kê các phí chưa phát hành. Kỳ đã đóng không phát hành thêm và không sửa phạm vi, nhưng Kế toán vẫn ghi thu cho các khoản cũ.

### 2.6. Quỹ đóng góp

- **Quỹ đóng góp** → **Tạo đợt**: nhập tên, mô tả, ngày bắt đầu và ngày kết thúc nếu có. Kế toán chỉ ghi được đóng góp trong khoảng ngày này.
- **Kết thúc đợt** khi ngừng nhận. Đợt đã kết thúc không ghi nhận thêm.

### 2.7. Tài khoản

- **Tài khoản** → **Tạo tài khoản**: chọn vai trò BQL hoặc Kế toán và đặt mật khẩu ban đầu.
- **Đặt lại mật khẩu** khi người dùng quên mật khẩu.
- **Khóa** / **Mở khóa** tài khoản. Không xóa tài khoản, không tự khóa chính mình và không khóa được BQL hoạt động cuối cùng.

## 3. Việc của Kế toán

### 3.1. Nhập chỉ số điện nước

**Khoản phải thu** → chọn kỳ và loại phí tính theo chỉ số → nhập chỉ số từng căn (không âm, tối đa 2 chữ số thập phân) → **Lưu chỉ số**. Căn thiếu chỉ số thì chưa phát hành được; chỉ số 0 thì căn đó không phát sinh tiền. BQL cũng nhập được chỉ số. Phải lưu hoặc hoàn tác chỉ số đang sửa trước khi phát hành.

### 3.2. Phát hành khoản phải thu

1. **Khoản phải thu** → chọn kỳ và loại phí → **Xem trước**.
2. Đối chiếu số tiền từng căn và tổng. Căn không phát sinh tiền được liệt kê riêng.
3. **Xác nhận phát hành**. Hệ thống ghi tất cả hoặc không ghi khoản nào nếu có lỗi. Phát hành lại cùng kỳ, cùng phí sẽ bị từ chối.

BQL cũng có quyền xem trước và phát hành.

### 3.3. Ghi thu

1. Ở dòng khoản cần thu, bấm **Ghi thu**.
2. Nhập số tiền (đồng), chọn **Tiền mặt** hoặc **Chuyển khoản**, thêm ghi chú nếu cần, bấm **Xác nhận thu**.
3. Có thể thu nhiều lần đến khi đủ. Số tiền vượt số còn nợ sẽ bị từ chối.
4. Nếu mạng lỗi khi đang gửi, bấm gửi lại: hệ thống không ghi hai lần.

Ví dụ: A101 phải thu 490.000 đ. Thu 300.000 đ thì còn nợ 190.000 đ. Thu tiếp 200.000 đ bị từ chối. Thu 190.000 đ thì còn nợ 0 đ.

### 3.4. Lịch sử, biên nhận và hủy lần thu

- **Lịch sử** hiện từng lần thu. **Xem biên nhận** cho biết tiền lần thu và số còn nợ ngay sau lần đó. **In phiếu thu** để in hoặc lưu PDF.
- Ghi nhầm thì bấm **Hủy lần thu** và nhập lý do. Lần thu vẫn nằm trong lịch sử với nhãn đã hủy, biên nhận ghi **ĐÃ HỦY**, số đã thu giảm tương ứng.

### 3.5. Ghi nhận đóng góp

**Quỹ đóng góp** → **Xem chi tiết** đợt đang mở → phần **Ghi nhận đóng góp**: chọn căn, số tiền, phương thức, tên người đóng nếu có. Đợt chưa bắt đầu hoặc đã qua ngày kết thúc thì form bị khóa và ghi rõ lý do.

**Kiểm kỹ căn, số tiền và phương thức trước khi ghi.** Khoản đóng góp được giữ nguyên sau khi lưu.

## 4. Báo cáo và thống kê (cả hai vai trò)

- **Báo cáo kỳ thu**: chọn kỳ, lọc theo căn, loại phí, trạng thái. Báo cáo có tổng phải thu, đã thu, còn nợ và số khoản theo trạng thái. **Xuất CSV** tải đúng dữ liệu đang lọc; **Xuất PDF** mở hộp thoại in, chọn "Lưu dưới dạng PDF". Sau khi đổi bộ lọc, bấm **Áp dụng bộ lọc** và chờ kết quả trước khi xuất. **Tải lại** chỉ cập nhật dữ liệu theo bộ lọc đã áp dụng.
- Trang chi tiết căn hộ có mục **Công nợ** của căn qua các kỳ.
- **Thống kê**: nhân khẩu theo giới tính và nhóm tuổi, tạm trú/tạm vắng đang hiệu lực, xe đang gửi, tỷ lệ đã thu theo kỳ, tổng đóng góp theo đợt. Bấm **Tải lại** để cập nhật.

## 5. Thông báo lỗi thường gặp

| Tình huống | Nguyên nhân | Cách xử lý |
| --- | --- | --- |
| Phiên đăng nhập hết hạn | Quá 30 phút, đã đăng xuất hoặc đã đổi mật khẩu. | Đăng nhập lại. |
| Không có quyền | Vai trò hiện tại không được làm thao tác này. | Nhờ người có vai trò phù hợp. |
| Số tiền vượt số còn nợ | Nhập nhiều hơn số còn phải thu. | Nhập số nhỏ hơn hoặc bằng số còn nợ. |
| Khoản đã được phát hành | Kỳ–phí–căn này đã có khoản phải thu. | Tra cứu khoản đã có, không phát hành lại. |
| Thiếu chỉ số | Phí theo chỉ số chưa có chỉ số cho một số căn. | Nhập đủ chỉ số rồi xem trước lại. |
| Kỳ đã đóng | Thao tác sửa phạm vi hoặc phát hành trên kỳ đã đóng. | Tạo kỳ mới nếu cần thu thêm. |
| Dữ liệu đã được người khác thay đổi | Người khác đã lưu bản ghi này sau khi bạn mở form. | Nội dung đang nhập vẫn còn. Bấm **Tải lại dữ liệu mới**, kiểm tra rồi lưu lại. |
| Đăng nhập quá nhiều lần | Một tài khoản bị thử quá 30 lần trong một phút. | Đợi một phút rồi thử lại. |
| Đợt đóng góp chưa bắt đầu hoặc đã hết hạn | Hôm nay nằm ngoài thời gian của đợt. | Chờ đến ngày bắt đầu, hoặc nhờ BQL mở đợt mới. |
| CCCD hoặc biển số đã tồn tại | Trùng với cư dân đang ở hoặc xe đang gửi. | Kiểm tra lại hồ sơ đang có. |

## 6. Nhập CSV báo cáo vào Excel mà vẫn giữ nguyên mã và tiền

Giữ bản CSV gốc sau khi **Xuất CSV**. Nếu mở bằng cách nhấp đúp, Excel có thể bỏ số 0 đầu mã căn, hiểu mã phí như `1E05` là số hoặc làm tròn số tiền dài hơn 15 chữ số.

1. Mở sổ Excel trống. Trong **Data** (Dữ liệu), chọn **Get Data → From File → From Text/CSV** rồi chọn tệp vừa tải.
2. Chọn **File Origin** là **65001: Unicode (UTF-8)** và **Delimiter** là **Comma** (dấu phẩy). Kiểm tra bản xem trước có bảy cột và tiếng Việt hiển thị đúng.
3. Ở **Data Type Detection**, chọn **Do not detect data types** nếu có. Bấm **Transform Data**. Trong **Applied Steps**, xóa bước **Changed Type** tự động nếu có để lấy lại dữ liệu gốc trước khi đổi kiểu.
4. Chọn cả bảy cột từ **Kỳ** đến **Trạng thái**, đặt **Data Type → Text** (biểu tượng ABC). Chọn **Close & Load**. Lưu sổ thành tệp `.xlsx` riêng.

**Tự kiểm tra.** Có thể lưu hai dòng sau thành một tệp CSV UTF-8 để thử các bước trên.

```csv
Kỳ,Căn hộ,Loại phí,Phải thu,Đã thu,Còn nợ,Trạng thái
2026-10,00123,1E05,123456789012345678,1,123456789012345677,Thu một phần
```

Kiểm tra mã căn vẫn là `00123`, mã phí là `1E05` và **Còn nợ** là `123456789012345677`. Nếu đã mất chữ số, hãy nhập lại từ CSV gốc. Đổi ô sang Text sau khi Excel đã làm tròn sẽ không khôi phục được số cũ. Các cột tiền đang là văn bản để đối chiếu từng chữ số. Xem tổng tiền trên **Báo cáo kỳ thu**.

Xem thêm hướng dẫn của Microsoft về [giữ số 0 đầu và số dài](https://support.microsoft.com/en-us/excel/keeping-leading-zeros-and-large-numbers) và [nhập Text/CSV bằng Power Query](https://learn.microsoft.com/en-us/power-query/connectors/text-csv).
