# Dữ liệu – Màn Event Timeline

| Dữ liệu | Nguồn và vòng đời |
| --- | --- |
| `view` | Query param phía client. Hai giá trị `vertical` và `horizontal`. Khôi phục theo URL được mở. |
| `page`, `limit` | Query param phân trang hiện có, truyền vào hook danh sách. |
| Sự kiện và người tham gia | Đọc từ `TimelineEventPage` qua hook danh sách. Giữ `eventDate` là ngày lịch và mapping hiện có. |
| Thứ tự | API trả ngày sự kiện mới nhất trước và ID tăng dần khi trùng ngày. UI dùng đúng thứ tự này trong cả hai chế độ. |

Chế độ xem tồn tại trong lớp trình bày, tách khỏi event payload, bộ nhớ đệm dữ liệu và database. Đợt này dùng schema hiện hành.
