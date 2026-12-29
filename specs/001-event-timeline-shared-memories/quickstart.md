# Xác minh màn Event Timeline

Sau khi triển khai, chạy `pnpm dev` và đăng nhập bằng tài khoản dev có quyền xem Event Timeline. Dùng dữ liệu dev đã có sự kiện và đủ mục để đổi trang.

1. Mở `/vi/event-timeline?view=horizontal&page=2`. Xác minh timeline ngang, mốc xen kẽ và nội dung thuộc trang 2.
2. Chọn Dọc. Kiểm tra URL có `view=vertical`, vẫn giữ `page=2`, cùng thứ tự và ID các mốc. Tải lại hoặc mở địa chỉ đó trong một tab đang có phiên đăng nhập để kiểm tra khôi phục chế độ.
3. Đổi trang. Kiểm tra URL giữ chế độ. Dùng nút Back sau một lần phân trang để kiểm tra route trở lại đúng trang và chế độ của entry trước.
4. Mở trang với `view` thiếu hoặc sai, kiểm tra fallback dọc. Kiểm tra loading, rỗng và lỗi bằng QA harness phù hợp.
5. Kiểm tra ở viewport desktop và điện thoại, cả hai locale và theme. Dùng Tab/Enter để đổi chế độ và đi tới các mốc ngoài vùng nhìn. Bật reduced motion và kiểm tra trạng thái focus, tràn ngang và console.
6. Kiểm tra các lối vào tạo và mở sự kiện sẵn có qua quyền tương ứng. Đây là kiểm tra hồi quy từ màn danh sách.

Lệnh kiểm tra khi có implementation: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:e2e event-timeline`. QA sở hữu test case mới và cập nhật các test bị ảnh hưởng.

Với đợt dùng ReUI Timeline và Motion:

1. Preview nguồn bằng `pnpm dlx shadcn@latest add https://reui.io/r/radix-nova/timeline.json --dry-run`. Đối chiếu source, dependency và file được ghi trước khi đưa vào feature.
2. Mở trực tiếp URL ở 1440 px và 360 px. Kiểm tra trục ngang, nội dung xen kẽ, khung cuộn và chế độ dọc một bên trên màn hẹp. Dùng Tab để đi tới mốc cuối, rồi đổi chế độ bằng Enter và kiểm tra focus.
3. Trên trang có sự kiện, đợi danh sách tải xong rồi bật theo dõi Network. Đổi chế độ và kiểm tra thứ tự mốc, URL và các request. Tải lại, sau đó bật reduced motion và đổi chế độ vài lần để kiểm tra nội dung luôn đọc được.
4. Chạy `pnpm build`, kiểm tra console khi mở route trực tiếp và ghi chênh lệch JavaScript so với bản CSS. Kiểm tra style của một route khác để phát hiện thay đổi theme hoặc CSS ngoài feature.

Lần xác minh trước chỉ chạy được E2E chưa đăng nhập. Để kiểm tra dữ liệu thật trong hai chế độ, dùng tài khoản dev được cấu hình qua `E2E_USER_EMAIL` và `E2E_USER_PASSWORD` trong `.env.local`.
