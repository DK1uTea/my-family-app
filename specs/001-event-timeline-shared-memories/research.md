# Ghi chú khảo sát – Màn Event Timeline

## Chọn thư viện cho đợt chuyển renderer

Tiêu chí chính là timeline ngang xen kẽ trên/dưới, timeline dọc, mốc custom và tương thích preset shadcn Radix Nova. Animation dùng một thư viện React độc lập với primitive timeline để dùng lại ở các màn khác.

| Ứng viên | Kết quả |
| --- | --- |
| **ReUI Timeline (Radix Nova)** | **Chọn làm primitive.** Registry public có một file, không kèm CSS global hoặc registry dependency, khai báo `radix-ui` và `cn`. Repo có Radix và helper `cn` nội bộ. Component có hướng ngang/dọc và marker/connector tuỳ chỉnh. Ngang xen kẽ cần điều chỉnh CSS. [Demo Radix](https://reui.io/components/timeline?base=radix) · [Registry item](https://reui.io/r/radix-nova/timeline.json) |
| **Motion for React** | **Chọn cho animation.** Hỗ trợ enter/exit, hover, layout và scroll. Cung cấp chế độ reduced motion. [Tài liệu](https://motion.dev/docs/react) |
| Shadcn.io Horizontal Scroll | Demo khớp trục ngang xen kẽ. Đây là một block ngang. Lần kiểm tra registry trả HTTP 401, nên dùng preview làm tham khảo. [Preview](https://www.shadcn.io/blocks/timeline-horizontal-scroll) |
| Pinfold Timeline | Registry mô tả ngang/dọc và xen kẽ, nhưng wrapper yêu cầu cả `@pinfold/react` và `@pinfold/css`. [Registry](https://shadcnregistry.com/pinfold/timeline) |
| Lifeline | Registry có intro và cuộn ngang theo wheel ở desktop, tự chuyển dọc trên mobile. Chế độ do breakpoint chọn nên cần điều chỉnh đáng kể để URL điều khiển hướng trên mọi thiết bị. [Lifeline](https://github.com/evilrabbit/lifeline) |
| `m2timeline-motion` | Gói chuyên timeline với `HorizontalTimeline cardPosition="alternate"` và `VerticalTimeline`. Registry npm xác nhận MIT, React 18/19 và không có runtime dependency ngoài React peers. Là phương án nếu cần bố cục ngang xen kẽ sẵn. Phiên bản khảo sát 0.1.1 cần thử tích hợp trước khi dùng. [Docs](https://www.m2toolkit.com/npm-packages/m2timeline-motion) · [npm metadata](https://registry.npmjs.org/m2timeline-motion/latest) |
| Ant Design Timeline 6 | Demo ngang xen kẽ đã được kiểm tra. Phương án cũ đưa theo một bộ UI và lớp CSS-in-JS riêng, nên chọn primitive registry sau khi người dùng làm rõ tiêu chí. [Demo](https://ant.design/components/timeline/#timeline-demo-horizontal) |

## Quyết định cho bản CSS đã triển khai

| Quyết định | Lý do và phương án đã cân nhắc |
| --- | --- |
| Dùng CSS Grid cho hai bố cục | Layout ngang xen kẽ trên/dưới là yêu cầu chính. Layout dọc dùng cùng markup. React Chrono có chế độ ngang và xen kẽ, nhưng tài liệu chưa xác nhận tổ hợp cần dùng, nên cần thử thêm nếu chọn gói này. [React Chrono](https://github.com/prabhuignoto/react-chrono/blob/master/PROPS-REFERENCE.md) |
| Cuộn ngang bằng trình duyệt | Khung cuộn là đủ cho các mốc trong một trang. Repo có Embla, phù hợp nếu thiết kế sau cần thao tác carousel theo từng slide. |
| Chuyển cảnh bằng CSS | Giai đoạn danh sách chỉ cần phản hồi nhẹ khi chuyển chế độ. Motion hữu ích nếu thiết kế sau yêu cầu animation đồng bộ theo vị trí cuộn hoặc chuyển động giữa nhiều mốc. [Motion for React](https://motion.dev/docs/react-use-scroll) |
| Đồng bộ bằng nuqs | Repo đã dùng nuqs cho `page` và `limit`. Literal parser giới hạn chế độ hợp lệ, và tuỳ chọn `clearOnDefault` giữ cả lựa chọn dọc tường minh trong URL. [Parsers](https://nuqs.dev/docs/parsers/built-in#string-literals) · [Options](https://nuqs.dev/docs/options) |
| Chế độ dọc làm fallback | Đây là mặc định đề xuất trong plan cho URL thiếu hoặc sai giá trị, phù hợp cách cuộn trên màn hình nhỏ. Lựa chọn hợp lệ trong URL có ưu tiên ở mọi kích thước. |

Thiết kế hình ảnh chi tiết sẽ căn theo UI tham khảo và token của repo trong vòng thiết kế sau. Các quyết định ở đây đủ để dựng cấu trúc, kiểm tra thao tác và tinh chỉnh giao diện độc lập.
