# Ca kiểm thử nhóm chức năng bổ sung · HT3.17

Người phụ trách: **Nguyễn Danh Tiến Nam**. Phạm vi: nhân khẩu, tạm trú/tạm vắng, phương tiện, đổi mật khẩu, phí theo số lượng, quỹ đóng góp, thống kê, hủy phiếu thu, đóng kỳ và in phiếu thu. Quy tắc nghiệp vụ ở [Decision Log](decision-log.md#qd-03), hợp đồng API ở [bluemoon-api.md](bluemoon-api.md).

Cột **Kiểm tự động** dẫn tới test API hiện có chạy qua Maven trong CI. Cột **Kết quả trên trình duyệt** do người kiểm ghi sau khi tự thao tác trên bản dựng đã ghép (dữ liệu demo `ht3`), kèm ngày và SHA. Ô còn trống nghĩa là chưa kiểm, không được ghi PASS khi chưa có chứng cứ.

## Chuẩn bị

- Dựng DB demo bằng `scripts/start-local.ps1 -Ht3DemoData` hoặc `scripts/provision-docker-demo.sh IMAGE CONTAINER ht3`. Migration 12–13 tạo bảng và cột mới, seed 14 nạp dữ liệu giả: xe máy A101–A110, ô tô B202–B210, phí GUI-XE-MAY, GUI-OTO, DIEN, NUOC và đợt QUY-TU-THIEN-2026.
- Dùng hai phiên riêng: một BQL, một Kế toán. Chỉ dùng dữ liệu giả.

## Ca kiểm

| TC-BM | Điều kiện, thao tác | Kết quả mong đợi | Kiểm tự động | Kết quả trên trình duyệt |
| --- | --- | --- | --- | --- |
| 01 | BQL thêm cư dân vào A101 với giới tính, ngày sinh, CCCD 12 số, quan hệ với chủ hộ | Lưu được, thẻ cư dân hiện thông tin, CCCD chỉ hiện 4 số cuối. Lịch sử có dòng "Chuyển đến" | `ResidentRecordsApiTest.createStoresProfileAndMovedInEvent` | |
| 02 | Nhập CCCD 11 số, ngày sinh tương lai, giới tính sai; nhập CCCD trùng một người đang ở | 400 với trường lỗi tương ứng; CCCD trùng trả 409 `ID_NUMBER_EXISTS` | `ResidentRecordsApiTest.validatesProfileFieldsAndUniqueIdNumber` | |
| 03 | Đổi chủ hộ, sửa hồ sơ, cho một cư dân chuyển đi | Lịch sử ghi đủ "Được đặt làm chủ hộ", "Cập nhật hồ sơ", "Chuyển đi" | `ResidentRecordsApiTest.headChangeProfileUpdateAndMoveOutAreRecorded` | |
| 04 | BQL khai báo tạm vắng cho cư dân A102, rồi bấm "Kết thúc hôm nay" | Bảng hiện "Đang hiệu lực" rồi "Đã kết thúc". Khai báo trùng thời gian trả 409 `REGISTRATION_OVERLAP` | `ResidentRecordsApiTest.temporaryAbsenceLifecycle` | |
| 05 | Kế toán thử khai báo tạm trú; BQL gửi thiếu lý do | Kế toán 403; thiếu lý do 400 | `ResidentRecordsApiTest.registrationRequiresReasonKindAndBqlRole` | |
| 06 | BQL đăng ký xe máy biển `29x1 12345` cho A101, rồi đăng ký cùng biển cho A102 | Biển được chuẩn hóa `29X1-12345`; lần hai trả 409 `PLATE_EXISTS`. Sau khi thôi gửi, đăng ký lại được | `VehicleAndPasswordApiTest.registerListAndRemoveVehicle` | |
| 07 | Đăng ký xe loại sai, ô tô thiếu biển, Kế toán đăng ký xe; đăng ký hoặc thôi gửi xe bằng ngày mai | Các yêu cầu sai trả 400 hoặc 403 tương ứng và không đổi dữ liệu; ngày hôm nay vẫn được chấp nhận nếu thỏa các quy tắc khác | `VehicleAndPasswordApiTest.validatesVehicleInputAndRole`, `VehicleAndPasswordApiTest.rejectsFutureVehicleDatesWithoutChangingDataAndAcceptsToday` | |
| 08 | Người dùng bấm "Đổi mật khẩu": nhập sai mật khẩu hiện tại, nhập mật khẩu mới dưới 12 ký tự, rồi nhập đúng | Hai lần đầu báo lỗi đúng ô. Lần cuối thành công, phải đăng nhập lại; mật khẩu cũ không đăng nhập được | `VehicleAndPasswordApiTest.userChangesOwnPasswordAndOldSessionsEnd` | |
| 09 | Xem trước phí GUI-XE-MAY trong kỳ có A101 (2 xe máy), A102 (xe đã thôi gửi), A103 (không xe) | A101 = 2 × 70.000 = 140.000 đ; A102 và A103 nằm trong mục "căn không phát sinh tiền". Phát hành chỉ tạo 1 khoản, lưu số lượng 2 | `BlueMoonBillingApiTest.parkingFeesCountActiveVehiclesAndSkipApartmentsWithout` | |
| 10 | Phí DIEN (per_unit): chưa nhập đủ chỉ số rồi xem trước; nhập đủ rồi phát hành; sửa chỉ số sau phát hành | Thiếu chỉ số thì không phát hành được (409 `INVALID_RECEIVABLES`). 100,25 × 3.500 = 350.875 đ. Sau phát hành không sửa chỉ số được (409 `ALREADY_ISSUED`) | `BlueMoonBillingApiTest.meteredFeeNeedsReadingsAndLocksThemAfterIssue` | |
| 11 | Nhập chỉ số âm, 3 chữ số thập phân, căn ngoài phạm vi; sửa phạm vi kỳ bỏ một căn đã có chỉ số | Ba lần đầu 400. Căn còn trong phạm vi giữ nguyên chỉ số, căn bị bỏ mất chỉ số | `BlueMoonBillingApiTest.readingValidationAndScopeEditsKeepReadings` | |
| 12 | BQL tạo đợt đóng góp, Kế toán ghi nhận 2 khoản, gửi lại cùng yêu cầu, BQL kết thúc đợt rồi Kế toán ghi tiếp | Mã đợt viết hoa; gửi lại trả 409 `DUPLICATE_REQUEST`; tổng 1.000.000 đ từ 2 căn; sau khi kết thúc trả 409 `CAMPAIGN_CLOSED` | `BlueMoonBillingApiTest.donationCampaignLifecycle` | |
| 13 | Mở **Báo cáo → Thống kê** bằng mỗi vai trò, bấm **Tải lại** | Hiện số căn, nhân khẩu theo giới tính và nhóm tuổi, tạm trú/tạm vắng, xe đang gửi, tỷ lệ đã thu theo kỳ (không tính phiếu đã hủy) và tổng đóng góp. Thanh tỷ lệ thu dùng thang 0–100%. Hiện trạng thái đang tải, rồi cập nhật số liệu | `StatisticsApiTest.overviewAggregatesEveryArea` | |
| 14 | Kế toán mở lịch sử A101, bấm "Hủy lần thu", nhập lý do | Lịch sử hiện "Đã hủy"; số đã thu giảm; biên nhận vẫn mở được và ghi **ĐÃ HỦY** | `PaymentWriteApiTest.closedPeriodBlocksIssuanceButStillAllowsVoidAndRecollection`, `PermissionMatrixTest` (PAYMENT-VOID) | |
| 15 | BQL bấm "Đóng kỳ" ở kỳ đang mở | Kỳ chuyển "Đã đóng", không còn nút sửa phạm vi; Xem trước báo kỳ đã đóng | `PaymentWriteApiTest.closedPeriodBlocksIssuanceButStillAllowsVoidAndRecollection`, `PermissionMatrixTest` (PERIOD-CLOSE) | |
| 16 | Mở biên nhận, bấm "In phiếu thu" | Bản in chỉ có nội dung biên nhận, không có nút | Không có (kiểm bằng mắt) | |
| 17 | Gọi mọi API mới bằng BQL, Kế toán và khi chưa đăng nhập | Đúng ma trận quyền; bị từ chối thì dữ liệu giữ nguyên | `PermissionMatrixTest` (nhóm residentRecords, readingsAndDonations, vehiclesAndPassword) và `StatisticsApiTest` (thống kê) | |
| 18 | Đăng ký `29A-123.45` rồi đăng ký `29a12345`, kể cả hai request đồng thời; đăng ký hai xe đạp không biển; thôi gửi rồi dùng lại biển | Hai dạng biển dùng chung khóa kỹ thuật: chỉ một xe đang gửi được tạo, lượt còn lại 409 `PLATE_EXISTS`. Xe đạp không biển không xung đột. Hồ sơ đã thôi gửi giữ nguyên và không chặn lần đăng ký mới. Phí xe đếm một lần cho các dòng legacy cùng khóa trong một căn | `VehicleAndPasswordApiTest.canonicalPlateKeyRejectsEquivalentFormsButAllowsDifferentPlatesAndBicycles`, `VehicleAndPasswordApiTest.concurrentEquivalentRegistrationsCreateOnlyOneVehicle`, `BlueMoonBillingApiTest.parkingFeeCountsEquivalentLegacyPlateRowsOnce` | |
