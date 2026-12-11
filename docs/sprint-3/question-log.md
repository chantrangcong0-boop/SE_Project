# Question Log Sprint 3 · 3.1.1

Người tập hợp/theo dõi: **Nguyễn Đức Huy** · Mở ngày **09/12/2026** · Người duyệt phạm vi: **Tạ Đức Hiển**. Mốc repo đối chiếu: `4fde39d255ebb8559d3ca53ba94d984cb6b53f20`.

**Pending** nghĩa là chưa có bằng chứng xác nhận quyết định trong bản này. Sheet giao phạm vi để soạn demo, không phải biên bản duyệt từng quy tắc. Việc HT.01/PR #11 đã merge không đóng các câu chính sách. Hiển cần duyệt phạm vi demo trước tích hợp ghi tiền; Huy chỉ soạn và tập hợp quyết định.

[Quy tắc](business-rules.md) · [Ma trận quyền](business-rules.md#permission-matrix) · [4 User Stories](user-stories.md) · [3 Use Cases](use-cases.md)

## Câu hỏi và người xác nhận

Cột ngày/mốc ghi đúng thông tin đang có: tracker chưa ấn định ngày trả lời cụ thể, vì vậy dùng mốc công việc thay vì tự đặt hạn cho thành viên. Ngày cụ thể được bổ sung khi Hiển xác nhận. Các tên phối hợp bên dưới theo phân công 3.1.1/3.1.2/3.2.1/3.2.2/3.2.3 trên sheet.

| ID | Câu hỏi cần quyết định | Dự thảo demo và nguồn | Người theo dõi / xác nhận | Ngày/mốc cần trả lời | Ảnh hưởng / nơi nhận | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- |
| <a id="q-s2-06"></a>Q-S2-06 | Ma trận quyền chính thức và quyền phê duyệt/hủy/sửa đã được xác nhận đến đâu? Với Sprint 3, chấp thuận Kế toán ghi, BQL chỉ đọc cho demo chưa? | Giữ nội dung câu gốc tại [Question Log Sprint 2](../sprint-2/question-log.md#q-s2-06). [Tracker 3.1.1](business-rules.md#src-tracker) yêu cầu demo Kế toán ghi/hai vai trò đọc; thiếu/hết phiên 401, BQL ghi 403. Không sửa quyền phát hành phí Sprint 2. | Huy tập hợp; **Hiển duyệt** phạm vi; Chấn/Dương rà thuật ngữ dùng chung. | Trước Hiển duyệt PR 3.1.1 và tích hợp 3.1.2; ngày cụ thể chưa được ấn định. | [BR-S3-01](business-rules.md#br-s3-01); contract/matcher của Chấn, form Huấn, test quyền 3.1.4. | **Pending** · có yêu cầu demo từ sheet, chưa có link/ngày duyệt. |
| <a id="q-s2-07"></a>Q-S2-07 | Khóa nghiệp vụ cuối theo hộ hay căn hộ? Chấp thuận dùng khoản đã phát hành `receivableId` để gắn thanh toán trong demo chưa? | [Câu gốc](../sprint-2/question-log.md#q-s2-07), [HT.01](../closeout/HT-01-sprint2-policy-baseline.md#sprint3-311). Demo nhận ID khoản đã phát hành; không tạo định danh hộ mới. Chống trùng phát hành kỳ–phí–căn khác với chống trùng yêu cầu ghi tiền. | Huy tập hợp; **Hiển duyệt** phạm vi; Dương và Công Minh đối chiếu định danh/khóa; Chấn đối chiếu request. | Trước cố định FK/khóa migration 3.2.1 và tích hợp ghi; ngày cụ thể chưa được ấn định. | [BR-S3-02](business-rules.md#br-s3-02), [BR-S3-04](business-rules.md#br-s3-04); migration/API ghi và đọc. | **Pending** · không suy ra chính sách theo hộ từ ID kỹ thuật của demo. |
| <a id="q-s2-04"></a>Q-S2-04 | Nếu kỳ đã đóng sau phát hành thì có được ghi tiền cho khoản cũ không? Ai được đóng/mở lại kỳ? | [Câu gốc](../sprint-2/question-log.md#q-s2-04). Sprint 2 kiểm OPEN khi **phát hành**; sheet Sprint 3 chưa nêu điều kiện kỳ đóng cho **thanh toán**. Ca A101 dùng khoản đã phát hành của kỳ mẫu; chưa tự thêm điều kiện OPEN cho route ghi tiền. | Huy tập hợp; **Hiển xác nhận** phạm vi; Chấn đối chiếu contract. | Trước nghiệm thu ca kỳ đóng nếu đưa vào demo; ngày cụ thể chưa được ấn định. | Điều kiện [UC-S3-01](use-cases.md#uc-s3-01), contract 3.1.2; không chặn việc soạn ví dụ A101 hiện tại. | **Pending** · câu cũ tiếp tục theo dõi, không tự quyết bằng code. |
| <a id="q-s3-01"></a>Q-S3-01 | Hủy/sửa/hoàn lại một lần thu hợp lệ có nằm trong Sprint 3 demo không? Nếu có, ai thực hiện, lưu dấu vết và điều chỉnh số dư/biên nhận thế nào? | [Hướng dẫn 3.1.1.a](business-rules.md#src-guide) yêu cầu ghi hủy/sửa còn mở. Dự thảo chưa có thao tác hủy/sửa/hoàn; không xóa giao dịch hoặc sửa snapshot để mô phỏng sửa sai. | Huy theo dõi; **Hiển duyệt** phạm vi, Dương rà AC/biên nhận và Chấn rà khả năng hợp đồng khi được nhận vào phạm vi. | Trước khi đưa hủy/sửa vào triển khai; ngày cụ thể chưa được ấn định. | [BR-S3-05](business-rules.md#br-s3-05), số dư và lịch sử. Luồng A101 hai lần thu dương vẫn soạn được. | **Pending** · chưa đặt HTTP/route/quyền cho thao tác này. |
| <a id="q-s3-02"></a>Q-S3-02 | Contract v0 ghi thu chốt tên trường/mã lỗi, giới hạn số tiền, định dạng/độ dài mã yêu cầu và ghi chú thế nào? Mã của request thất bại được retry theo cách nào? | [Mẫu 3.1.2](business-rules.md#src-contract) đề xuất `amountVndExact`, `clientRequestId`, `note`, HTTP 201/400/401/403/404/409. Cùng `(receivableId, clientRequestId)` đã ghi thì gửi lại nhận 409, không tạo lần thu thứ hai; cùng mã nhưng đổi tiền cũng không được ghi lần hai. Định dạng, giới hạn và mã lỗi máy đọc chưa chốt. | Huy đối chiếu quy tắc; **Chấn chốt contract kỹ thuật** với Dương/Thái Minh; Hiển duyệt thay đổi phạm vi nếu có. | Trước nối API/UI và trước chốt bảng ca 3.1.4; ngày cụ thể chưa được ấn định. | [BR-S3-03](business-rules.md#br-s3-03), [BR-S3-04](business-rules.md#br-s3-04), [US-S3-01](user-stories.md#us-s3-01). | **Pending** · HTTP từ mẫu có căn cứ; chi tiết là dự thảo, chưa báo API đã thực hiện. |
| <a id="q-s3-03"></a>Q-S3-03 | Hợp đồng đọc/biên nhận cuối dùng các tên trường, mã biên nhận và cách biểu diễn thời điểm/người ghi nào? Liên kết AC của Dương với story của Huy thế nào? | [Mẫu 3.2.2/3.2.3](business-rules.md#src-contract): biên nhận từng thời điểm, `paidAfterVndExact`, `remainingAfterVndExact`, lịch sử `(recordedAt, paymentId)`. Bản này giữ hai biên nhận A101; AC trong User Stories là đề xuất để đối chiếu, chưa thay tài liệu nghiệm thu 3.2.2. | Huy rà; **Dương** phụ trách AC/biên nhận, **Thái Minh** phụ trách API đọc, phối hợp Chấn; **Hiển duyệt** phạm vi. | Trước ghép API đọc/form/panel và chốt truy vết; ngày cụ thể chưa được ấn định. | [BR-S3-05](business-rules.md#br-s3-05), [US-S3-02…04](user-stories.md#story-map), [UC-S3-02/03](use-cases.md#uc-s3-02), truy vết Nam. | **Pending** · chưa có contract/AC 3.2.2 đã duyệt tại mốc đối chiếu. |

## Phân biệt quyết định demo với chính sách thật

- Quyết định “được dùng cho demo” cần ghi rõ phạm vi, người duyệt, ngày và nguồn. Nó không tự đóng toàn bộ Q-S2-06 hoặc Q-S2-07 cho dữ liệu thật.
- Các câu phí cũ Q-S2-01/02/03/05 tiếp tục ở [Question Log Sprint 2](../sprint-2/question-log.md). Ghi thu dùng snapshot đã phát hành; không tự giải quyết danh mục phí, giá/diện tích hay làm tròn trong việc 3.1.1.
- Bộ mã câu dùng theo repo. Tài liệu Word đầu vào 14 câu có hệ đánh số khác, không ghép câu theo số thứ tự.
- Khi Hiển duyệt một phần, chỉ đổi trạng thái phần đó. Giữ lịch sử câu hỏi và link nguồn; việc còn mở phải có người theo dõi, không đổi toàn bộ bảng thành Confirmed theo việc PR được merge.

<a id="decision-record"></a>
## Nơi ghi quyết định khi có xác nhận

| Ngày xác nhận | ID / BR liên quan | Quyết định và phạm vi demo | Người xác nhận | Link PR review / biên bản | Phần vẫn còn mở |
| --- | --- | --- | --- | --- | --- |
| Chưa có | Chưa có quyết định được xác nhận trong bản soạn này | Chưa ghi nhận | Người duyệt theo tracker: Hiển | Chưa có link xác nhận | Các mục Pending ở trên |

## Bàn giao sau review

Huy bổ sung quyết định đã có căn cứ, rồi bàn giao link quy tắc cho Chấn, Dương, Huấn và Nam theo 3.1.1.c. Hợp đồng, UI và test chỉ dùng phần đã được Hiển duyệt cho demo; phần chưa duyệt tiếp tục Pending. Trạng thái hoàn thành việc soạn/nộp trên tracker tách biệt với trạng thái quyết định nghiệp vụ.
