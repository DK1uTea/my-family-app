# Sprint backlog – Màn danh sách Event Timeline

**Sprint 1:** Chuyển được giữa timeline ngang và dọc và mở lại đúng chế độ từ URL. Ước tính 8 điểm trong một sprint hai tuần.

- [ ] T010 [bavaan-qa] Ghi nhận coverage cho mở lại URL, phân trang, hai bố cục và các quyền sẵn có (US-1, US-2). 2 điểm. QA chạy trên baseline và xác minh sau triển khai. Nhánh QA chạy song song với dev theo AGENTS.md.
- [x] T020 [bavaan-nextjs-engineer] Kết nối `view` qua nuqs, nút đổi chế độ và bản dịch (US-1). 2 điểm. Đổi chế độ giữ nguyên trang và thành phần truy vấn dữ liệu.
- [x] T030 [bavaan-nextjs-engineer] Dựng timeline ngang/dọc và giữ các trạng thái, phân trang, thao tác từ danh sách (US-1, US-2). 3 điểm. Sau T020.
- [ ] T040 [bavaan-ui-ux-designer] Cập nhật spec/context và kiểm tra trình duyệt, tiếng Việt/Anh, bàn phím, reduced motion (US-1, US-2). 1 điểm. Sau T030.

QA cần cập nhật ca loading đang tìm `role="table"` để kiểm tra trạng thái của danh sách timeline. E2E xác nhận redirect khi chưa đăng nhập. Hai ca có đăng nhập và việc duyệt giao diện bằng tài khoản thật đang chờ `E2E_USER_EMAIL` và `E2E_USER_PASSWORD` cho môi trường dev.

Kết quả dev: lint, typecheck và production build pass. Unit test có 274 ca pass và một ca còn phụ thuộc bảng. Chromium kiểm tra CSS với markup mẫu cho timeline ngang cuộn trong khung, timeline dọc ở hai kích thước và chế độ giảm chuyển động. Kiểm tra trên app sau đăng nhập vẫn đang chờ tài khoản E2E.

## Sprint 2 – ReUI Timeline và Motion

- [x] T110 [bavaan-nextjs-engineer] Tích hợp các primitive Timeline từ ReUI Radix Nova vào feature (US-1, US-2). 2 điểm. Giữ bố cục và hợp đồng URL hiện hành. Tái sử dụng Radix và `cn` nội bộ.
- [x] T120 [bavaan-nextjs-engineer] Dùng Motion 15.0.3 khi đổi chế độ, giữ focus và tôn trọng reduced motion (US-1). 2 điểm. Sau T110.
- [ ] T130 [bavaan-qa] Cập nhật ca loading và kiểm tra lại hai chế độ với tài khoản dev (US-1, US-2). 2 điểm. Xác minh sau T120. Chuẩn bị coverage song song theo AGENTS.md.

Baseline trước T110: 11/12 test Event Timeline pass. Ca lỗi tìm `role="table"` từ bản trước.

Chromium kiểm tra với component thật mốc ngang xen kẽ tại 390 px, timeline dọc tại 1440 px, cuộn trong khung, giữ DOM và focus khi đổi chế độ, và giảm chuyển động lúc mở trang lẫn khi đang chạy hiệu ứng. Bộ E2E của module có một ca redirect pass. Hai ca có đăng nhập dừng ở bước đọc thông tin tài khoản dev. Full unit suite có 274 ca pass và ca loading dùng `role="table"` vẫn cần QA cập nhật.
