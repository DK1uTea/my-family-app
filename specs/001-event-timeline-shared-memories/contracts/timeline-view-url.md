# Hợp đồng URL – Event Timeline

**Phiên bản:** 1

**Route:** `/[locale]/event-timeline`

| Query key | Giá trị | Hành vi |
| --- | --- | --- |
| `view` | `vertical` hoặc `horizontal` | Khôi phục chính xác chế độ hợp lệ. Thiếu hoặc không hợp lệ dùng dọc. |
| `page` | Số nguyên | Dùng hành vi phân trang hiện có, mặc định 1. |
| `limit` | Số nguyên | Dùng giới hạn hiện có, mặc định 10. |

Ví dụ `/vi/event-timeline?view=horizontal&page=2` mở trang dữ liệu thứ hai ở chế độ ngang. Chọn chế độ dọc tạo URL tương ứng với `view=vertical` và giữ `page=2`. Sang trang kế tiếp giữ chế độ đã chọn. Mở thẳng URL vẫn phải qua quyền `event-timeline.read` như route hiện hành.

Ranh giới HTTP là `GET /api/event-timeline/events` với `page` và `limit`. Hợp đồng hiện hành nằm tại [OpenAPI contracts](../../../src/server/openapi/contracts.ts). `view` chỉ điều khiển hiển thị.
