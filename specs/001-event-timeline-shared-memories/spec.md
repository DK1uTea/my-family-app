# Spec: Event Timeline và kỷ niệm chung

**Feature ID:** 001-event-timeline-shared-memories | **Status:** Phạm vi màn danh sách đã xác nhận. Lộ trình đóng góp và media còn ở bản nháp. | **Owner:** Chưa chỉ định | **Date:** 2026-12-21

## 1. Summary

Thành viên gia đình cần một nơi nhìn lại các sự kiện theo thời gian và cùng đóng góp ảnh, video. Event Timeline cho phép xem các mốc ở hai chế độ, đóng góp link Google Drive và hướng tới xem media tập trung ngay trong ứng dụng. Câu hỏi cần xác nhận: gia đình sẽ quản lý nội dung và quyền xem ra sao khi một link được chia sẻ rộng hơn trong ứng dụng?

## Clarifications

### Session 2026-12-21

- Q: Ai được xem ảnh và video của một sự kiện trong app? → A: Chỉ participant được chọn trong sự kiện.
- Q: Ai được xóa link đã đóng góp khỏi sự kiện? → A: Người đóng góp link và người có quyền sửa sự kiện.
- Q: Xóa link khỏi sự kiện ảnh hưởng thế nào tới media gốc? → A: Chỉ gỡ link và nội dung liên quan khỏi sự kiện; ảnh và video gốc vẫn nằm trên Drive.
- Q: Phạm vi đợt hiện tại và cách ghi nhớ chế độ xem là gì? → A: Chỉ phát triển màn danh sách timeline. Chế độ ngang/dọc đi theo địa chỉ trang và được khôi phục khi mở lại địa chỉ đó.

## Phạm vi đợt hiện tại

- Thay bảng sự kiện bằng timeline ngang và dọc, với nút chuyển chế độ ngay trên màn danh sách.
- Khi chuyển chế độ, người xem vẫn ở cùng trang dữ liệu và thấy các mốc theo cùng thứ tự. Danh sách dùng thứ tự hiện hành của sản phẩm: ngày mới nhất trước.
- Khi mở lại địa chỉ đã lưu hoặc được chia sẻ, trang khôi phục chế độ từ địa chỉ đó. Chế độ hiển thị là trạng thái của địa chỉ trang.
- Các mốc hiển thị tên và ngày. Trạng thái tải, rỗng, lỗi, phân trang và lối vào các thao tác sẵn có tiếp tục phục vụ người dùng theo quyền hiện hành.
- Đợt này áp dụng phần danh sách của US-1 và US-2. Toast Drive, các thay đổi ở chi tiết sự kiện, đóng góp, quản lý link và xem ảnh/video thuộc lộ trình sau. Các câu hỏi ở §9 dành cho lộ trình đó.

## 2. Personas & Context

- **Người xem sự kiện:** thành viên có quyền xem, muốn tìm và mở một kỷ niệm.
- **Người tham gia:** thành viên được chọn vào sự kiện, muốn đóng góp và xem kỷ niệm chung.
- **Người quản lý sự kiện:** thành viên có quyền tạo hoặc sửa sự kiện theo phân quyền hiện hành.

Hiện danh sách là bảng; khi tạo sự kiện có thể lưu link thumbnail và album. Chi tiết hiển thị các link, chưa gom hay hiển thị media trong ứng dụng. Link album hiện không sửa được sau khi tạo.

## 3. User Stories

### US-1 — Chuyển chế độ timeline

Là người xem, tôi muốn chuyển giữa timeline ngang và dọc để xem sự kiện theo cách phù hợp với thiết bị.

- Given danh sách sự kiện đã tải, When chọn chế độ ngang hoặc dọc, Then các sự kiện được trình bày theo chế độ đã chọn và giữ cùng thứ tự, nội dung và quyền truy cập.
- Given đang ở chế độ ngang, When xem các mốc, Then các mốc nằm theo trục ngang, xen kẽ trên và dưới; có thể tiếp cận các mốc ngoài vùng nhìn.
- Given đang ở chế độ dọc, When xem các mốc, Then các mốc nằm theo trục dọc; nội dung vẫn đọc và thao tác được trên màn hình nhỏ.
- Given người xem mở lại hoặc chia sẻ địa chỉ trang có chế độ đã chọn, When trang được mở, Then chế độ đó được khôi phục.

### US-2 — Xem và mở sự kiện từ timeline

Là người xem, tôi muốn mở một mốc để xem chi tiết sự kiện và kỷ niệm liên quan.

- Given có sự kiện, When xem timeline, Then mỗi mốc hiển thị ít nhất tên và ngày sự kiện.
- Given tôi có quyền xem, When chọn một mốc, Then chi tiết của đúng sự kiện được mở.
- Given dữ liệu đang tải, rỗng hoặc không tải được, When xem trang, Then trạng thái tương ứng được thông báo; người có quyền tạo được đề nghị tạo sự kiện khi danh sách rỗng.
- Given danh sách có nhiều sự kiện hơn phần đang hiển thị, When người xem điều hướng để xem thêm, Then các sự kiện tiếp theo có thể được tiếp cận.

### US-3 — Nhận hướng dẫn chia sẻ link

Là người đóng góp, tôi muốn biết cách chia sẻ link để người khác có thể xem nội dung tôi đóng góp.

- Given ô nhập link album đang hiển thị, When người dùng đọc hướng dẫn, Then thấy yêu cầu đặt quyền xem thành “Bất kỳ ai có đường liên kết” hoặc công khai.
- Given người dùng thêm link album, When [NEEDS CLARIFICATION: thời điểm hiển thị toast là khi nhập link hay khi lưu?], Then thông báo nhắc cùng yêu cầu chia sẻ được hiển thị.
- Given một link đã được lưu, When xem trạng thái link, Then ứng dụng không khẳng định link truy cập được nếu chưa xác minh.

### US-4 — Đóng góp link sau khi tạo sự kiện

Là người tham gia, tôi muốn đóng góp link Drive vào sự kiện để những người tham gia khác cùng tiếp cận kỷ niệm.

- Given tôi là participant được phép đóng góp, When thêm link hợp lệ vào sự kiện, Then link xuất hiện cùng danh tính người đóng góp.
- Given link không đúng định dạng được hỗ trợ, When gửi link, Then link không được lưu và người dùng nhận được thông báo để sửa.
- Given một link đã tồn tại trong sự kiện, When có người gửi lại link đó, Then [NEEDS CLARIFICATION: từ chối, bỏ qua hay cho phép đóng góp trùng?].
- Given người dùng không được phép đóng góp hoặc thuộc gia đình khác, When cố thêm link, Then thao tác bị từ chối và dữ liệu không thay đổi.

### US-5 — Quản lý link đóng góp

Là người được phép quản lý link, tôi muốn xóa link khỏi sự kiện để danh sách chỉ còn những đóng góp phù hợp.

- Given người dùng là người đóng góp link hoặc có quyền sửa sự kiện, When xóa link đó, Then link không còn trong danh sách của sự kiện.
- Given link đã được xóa khỏi sự kiện, When xem khu vực media, Then nội dung từ đóng góp đó không còn được hiển thị qua link đã xóa và ảnh/video gốc trên Drive không bị xóa.
- Given người dùng không thuộc nhóm được phép xóa, When cố xóa link, Then thao tác bị từ chối và link vẫn còn.

### US-6 — Xem media tập trung

Là người tham gia, tôi muốn xem ảnh và video từ các link đóng góp trong cùng một nơi để không phải mở từng link.

- Given các link được hỗ trợ và nội dung có thể truy cập, When mở khu vực media của sự kiện, Then người xem thấy ảnh và video từ các link đó trong ứng dụng.
- Given ảnh hoặc video được hiển thị, When chọn ảnh hoặc phát video, Then nội dung tương ứng được xem hoặc phát trong ứng dụng.
- Given một link không thể truy cập hoặc một file không được hỗ trợ, When tải media, Then người xem được thông báo về phần không thể hiển thị và vẫn có thể xem nội dung hợp lệ còn lại.
- Given một sự kiện có nhiều media, When xem khu vực media, Then người dùng có thể tiếp cận các mục chưa hiển thị ban đầu.
- [NEEDS CLARIFICATION: loại link Drive và loại file ảnh/video cụ thể nào được hỗ trợ trong phiên bản đầu?]
- Given người xem không phải participant của sự kiện, When cố xem media trong ứng dụng, Then quyền truy cập bị từ chối.

## 4. Functional Requirements

- FR-1: Hệ thống MUST cung cấp chế độ ngang và dọc, cùng thao tác chuyển chế độ và khôi phục chế độ từ địa chỉ trang.
- FR-2: Hệ thống MUST hiển thị tên và ngày từng sự kiện, hỗ trợ mở chi tiết và tiếp cận toàn bộ danh sách theo phân trang hoặc thao tác xem thêm.
- FR-3: Hệ thống MUST giữ quy tắc quyền xem, tạo và sửa hiện hành; người đóng góp link và người có quyền sửa sự kiện được xóa link đó. Quyền đóng góp cần được xác nhận.
- FR-4: Hệ thống MUST hiển thị hướng dẫn quyền chia sẻ link và toast theo thời điểm được xác nhận; không tuyên bố đã xác minh khi chưa xác minh.
- FR-5: Participant được phép MUST có thể đóng góp link hợp lệ sau khi sự kiện được tạo; danh sách MUST gắn link với người đóng góp.
- FR-6: Chỉ participant của sự kiện MUST có thể xem ảnh và video được hỗ trợ từ các link truy cập được tại cùng một khu vực trong ứng dụng.
- FR-7: Hệ thống MUST thông báo khi nội dung không truy cập được hoặc không được hỗ trợ, không che mất nội dung hợp lệ khác.
- FR-8: Việc tạo và sửa metadata sự kiện MUST tiếp tục bảo toàn các link album hiện có.
- FR-9: Xóa link MUST chỉ gỡ đóng góp và nội dung hiển thị qua link đó khỏi sự kiện; MUST giữ nguyên ảnh/video gốc trên Drive.

## 5. Non-Functional Requirements

- Ranh giới gia đình: người dùng MUST chỉ truy cập sự kiện và dữ liệu liên quan trong tenant của mình theo quyền được cấp.
- Quyền riêng tư: hướng dẫn MUST cho biết link công khai hoặc bất kỳ ai có link có thể được người ngoài ứng dụng truy cập; [NEEDS CLARIFICATION: thông báo quyền riêng tư và thời hạn lưu thông tin đóng góp cần được quy định thế nào?].
- Khả năng tiếp cận: mọi thao tác MUST dùng được bằng bàn phím và có tên phù hợp cho trình đọc màn hình; MUST tôn trọng lựa chọn giảm chuyển động của thiết bị.
- Ngôn ngữ: các thông báo và điều khiển mới MUST có tiếng Việt và tiếng Anh.
- Chỉ tiêu hiệu năng và tính sẵn sàng: [NEEDS CLARIFICATION: mục tiêu đo được và điều kiện đo là gì?]

## 6. Edge Cases & Failure Modes

- Link sai định dạng, trùng, bị thu hồi quyền hoặc không còn tồn tại; không kết luận quyền truy cập chỉ từ định dạng.
- Link chứa nội dung không hỗ trợ, không có media, hoặc có số lượng lớn; nội dung còn truy cập được vẫn xem được.
- Người dùng mất quyền, không thuộc sự kiện hoặc khác tenant; các thao tác bị từ chối.
- [NEEDS CLARIFICATION: khi một participant bị xóa khỏi sự kiện, các link họ từng đóng góp có còn hiển thị không?]
- [NEEDS CLARIFICATION: khi nhiều người cùng đóng góp hoặc xóa cùng một link, kết quả và thông báo mong muốn là gì?]
- Khi nguồn Drive không phản hồi, người xem được thông báo; không báo thành công đối với media chưa tải được.
- Cảnh báo chia sẻ rộng có thể làm lộ ảnh gia đình ra ngoài nhóm; người đóng góp phải nhìn thấy hướng dẫn trước hoặc trong lúc lưu theo thời điểm đã chốt.

## 7. Out of Scope

- Upload trực tiếp ảnh/video từ thiết bị trong phạm vi này; đóng góp hiện được mô tả qua link.
- Tự động thay đổi quyền chia sẻ hoặc đồng bộ quyền Drive của participant; chưa có quyết định sản phẩm cho việc này.
- Chỉnh sửa file media gốc; mục tiêu hiện tại là xem và quản lý link đóng góp.
- Thiết kế UI chi tiết và lựa chọn thư viện; sẽ được làm rõ ở bước thiết kế và plan.

## 8. Success Metrics

- Đo số sự kiện có ít nhất một link đóng góp sau khi tạo và số participant đóng góp theo sự kiện.
- Đo số phiên mở khu vực media và số phiên xem thành công ít nhất một ảnh hoặc video; ghi nhận riêng lỗi tải nội dung.
- [NEEDS CLARIFICATION: baseline, mục tiêu định lượng, khoảng thời gian đo và cách thu thập phù hợp quyền riêng tư?]
- Chưa có bằng chứng nghiên cứu người dùng hoặc baseline trong nguồn đã đọc. Nếu sáng kiến dự kiến dài hơn hai tuần, nên chạy `/bavaan-research` trước khi chốt mục tiêu.

## 9. Open Questions cho các đợt sau

1. [NEEDS CLARIFICATION: toast hiện khi bắt đầu nhập link hay khi lưu?]
2. [NEEDS CLARIFICATION: xử lý link trùng như thế nào?]
3. [NEEDS CLARIFICATION: hỗ trợ cụ thể loại link và file media nào?]
4. [NEEDS CLARIFICATION: khi participant bị xóa, link họ đóng góp được xử lý thế nào?]
5. [NEEDS CLARIFICATION: xử lý thao tác đồng thời lên cùng link thế nào?]
6. [NEEDS CLARIFICATION: yêu cầu thông báo quyền riêng tư, lưu giữ dữ liệu và quyền đối với dữ liệu cá nhân là gì?]
7. [NEEDS CLARIFICATION: mục tiêu hiệu năng, tính sẵn sàng, KPI, baseline và phương pháp đo cho phần đóng góp và media là gì?]

## Sources

- Cuộc trao đổi và soft plan trong phiên làm việc này.
- `docs/specs/event-timeline.md`
- `src/features/event-timeline/CONTEXT.md`
- `docs/00-VISION-AND-CONCEPT.md`
- `docs/specs/README.md`
- Không tìm thấy `.bavaan/memory/constitution.md`; áp dụng các ràng buộc tenant, phân quyền và accessibility đã được ghi trong hướng dẫn repo và spec hiện hành.

## Review Checklist

- [x] Tập trung vào hành vi và giá trị; không quy định framework, endpoint hoặc schema.
- [ ] Mỗi story đủ nhỏ cho một sprint hai tuần — cần xác nhận sau khi làm rõ phạm vi media.
- [x] Có tiêu chí Given/When/Then và các trường hợp lỗi; các quyết định còn thiếu được đánh dấu.
- [x] Ghi ranh giới tenant, phân quyền, quyền riêng tư và khả năng tiếp cận.
- [ ] Các câu hỏi mở và chỉ tiêu đo được đã được Product Owner xác nhận.

> Bản nháp về quyền riêng tư; cần người có chuyên môn pháp lý phù hợp xem xét trước khi dựa vào các quyết định liên quan dữ liệu cá nhân.
