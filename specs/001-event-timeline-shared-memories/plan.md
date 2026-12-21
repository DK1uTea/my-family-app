# Implementation Plan – Màn danh sách Event Timeline

**Spec:** [Phạm vi đợt hiện tại](./spec.md#phạm-vi-đợt-hiện-tại) | **Stack:** Next.js 16, React 19, Tailwind 4, shadcn Radix Nova, nuqs 2 và TanStack Query 5 | **Status:** Đã triển khai ReUI Timeline và Motion. QA có đăng nhập đang chờ tài khoản dev.

## Đợt dùng ReUI Timeline và Motion

**Lựa chọn:** dùng mã nguồn **ReUI Timeline** từ registry tương thích preset `radix-nova`, và dùng **Motion for React** làm thư viện animation. ReUI có primitive theo hai hướng, marker, trục và vùng nội dung. Mẫu ngang chuẩn cần thêm CSS xen kẽ trên/dưới. [ReUI Timeline (Radix)](https://reui.io/components/timeline?base=radix) · [Motion for React](https://motion.dev/docs/react)

| Kiểm tra trước thiết kế | Phương án |
| --- | --- |
| Phạm vi | Đổi engine hiển thị màn danh sách US-1 và US-2. |
| Hợp đồng | Hai giá trị `view`, thứ tự, phân trang, quyền và hành động từ danh sách theo hợp đồng hiện hành. |
| Tích hợp | Chỉ lấy source Timeline từ registry. Giữ preset, alias, token shadcn và Radix hiện có. Import Motion tại nơi có hiệu ứng. |
| QA | QA sở hữu các ca hồi quy mới. Hành vi trình duyệt phải được kiểm tra trước khi chốt renderer. |

1. **Kiểm tra và nhập một registry item.** Xem diff cho item `@reui/timeline` bản Radix Nova trước khi import. Bản registry khai báo `cn` và `radix-ui`; nối tới `@/lib/utils` và `radix-ui` hiện có. Đưa phần dùng cho timeline vào feature, bỏ logic stepper dư và chỉnh `useCallback` theo React Compiler. Tách phần trình bày theo giới hạn 200 dòng của repo, giữ ghi công nguồn MIT. [Registry Radix Nova](https://reui.io/r/radix-nova/timeline.json)
2. **Dựng hai hướng từ cùng component.** Nối `orientation` với `view` trong URL. Dùng các phần tử marker, separator và content của ReUI. Tái sử dụng CSS xen kẽ trên/dưới và khung cuộn ngang từ bản hiện tại, cùng nội dung mốc và hành động mở sự kiện. Chế độ dọc hẹp vẫn xếp nội dung về một bên. Giữ nguyên thứ tự dữ liệu đầu vào và test ID.
3. **Thêm animation bằng Motion.** Dùng `useAnimate` từ `motion/react-mini` trên phần tử track ổn định để chuyển độ mờ nhẹ khi người dùng đổi `view`. Giữ list và các mốc trong DOM với cùng key. Bỏ qua lần render đầu và dừng hiệu ứng cũ khi đổi liên tục. Đọc `prefers-reduced-motion` từ trình duyệt trước mỗi hiệu ứng và hủy hiệu ứng nếu người dùng bật cài đặt trong lúc chạy. Hiệu ứng theo cuộn và hover có thể dùng cùng package khi thiết kế UI cần. [useAnimate](https://motion.dev/docs/react-use-animate)
4. **Xác minh chuyển đổi.** Kiểm tra link trực tiếp, reload, phân trang và hai bố cục trên desktop/mobile ở hai locale và hai theme. Kiểm tra trục, thứ tự mốc, bàn phím, giảm chuyển động và trạng thái tải/rỗng/lỗi. Chạy lint, typecheck, unit, build và E2E của module theo quickstart.

### Ranh giới component và file

| File | Trách nhiệm |
| --- | --- |
| `event-timeline-main.tsx`, `timeline-views.ts` | Cung cấp `view` và trang hiện tại cho danh sách. Dùng `nuqs` và các callback hiện có. |
| `event-timeline-list.tsx` | Giữ truy xuất qua props, phân trang và các trạng thái. Chuyển danh sách đã kiểm tra sang track. |
| `event-timeline-track.tsx` (mới) | Ranh giới tích hợp ReUI tại feature, render `ol` có các phần tử `li` theo đúng thứ tự API. Track lấy `view` và giữ ref của Motion. |
| `event-timeline-milestone.tsx` và `event-timeline-list.module.css` | Dùng phần marker, trục và nội dung từ mẫu ReUI. Giữ nút mở sự kiện, ngày đã format, thứ tự focus và CSS đặt nội dung ngang xen kẽ. Dùng `_custom-scroll-x` cho khung cuộn. |
| `package.json` và `pnpm-lock.yaml` | Thêm `motion` làm dependency trực tiếp ở phiên bản ổn định đã xác minh khi triển khai. ReUI được đưa vào dưới dạng source. |

### Tiêu chí bàn giao

- URL có `view` hợp lệ hiển thị đúng chế độ ở cả desktop và mobile. Chuyển chế độ ở trang 2 giữ `page`/`limit`, ID và thứ tự sự kiện. Chuyển chế độ sau khi danh sách đã tải không tự phát request danh sách.
- Ngang có marker thẳng hàng và nội dung luân phiên trên/dưới. Tại 360 px, danh sách ngang cuộn trong khung và các mốc cuối vẫn thao tác được bằng bàn phím. Dọc ở màn hẹp đưa nội dung về một bên.
- Focus vẫn ở nút đổi chế độ sau khi kích hoạt bằng bàn phím. Reduced motion hiển thị ngay bố cục cuối. Tải trực tiếp, lúc rỗng và khi lỗi đều hiển thị nội dung hoặc trạng thái đúng, không có cảnh báo hydration.
- Lối vào mở sự kiện giữ `event-open-<id>`. Quyền tạo và các guard của route tiếp tục lấy từ luồng hiện tại. Hai locale và hai theme dùng token của repo.

### Constitution Check sau thiết kế

| Nguyên tắc | Thiết kế và bằng chứng cần thu |
| --- | --- |
| Phân quyền và tenant | Adapter chỉ đọc dữ liệu đã qua API và route guard. Kiểm tra lại redirect và thao tác theo quyền. |
| Dữ liệu và hợp đồng | Kiểu event, page và URL theo [data model](./data-model.md) và [hợp đồng URL](./contracts/timeline-view-url.md) hiện hành. |
| Khả năng phục hồi và accessibility | DOM dùng ordered list, nút hiện có và CSS cuộn. Đo focus, overflow, reduced motion và các trạng thái trên app thật. |
| Tác động dependency | Kiểm tra diff registry cho file, CSS và package. Đo chênh lệch JavaScript của route trước/sau và kiểm tra một màn lân cận để phát hiện ảnh hưởng style. |
| QA | QA cập nhật ca loading còn tìm `role="table"` và bổ sung hồi quy cho đổi chế độ. E2E có đăng nhập cần tài khoản dev đã cấu hình. |

**Thứ tự thực hiện:** nhập primitive → tích hợp hai bố cục → thêm Motion → xác minh. Giữ baseline CSS có thể chạy trong quá trình thử. Nếu primitive làm phát sinh CSS global, hydration lỗi hoặc cần thay hợp đồng URL, xử lý tích hợp trước khi bỏ renderer cũ. Backlog hiện tại ghi lịch sử đợt CSS tại [tasks.md](./tasks.md).

## Baseline đã triển khai bằng CSS

## Mục tiêu và phạm vi

Thay bảng bằng timeline ngang và dọc trên route `/[locale]/event-timeline`. Người dùng chuyển chế độ tại chỗ và khi mở lại cùng địa chỉ sẽ thấy đúng chế độ. Đợt này tập trung vào phần danh sách. Chi tiết sự kiện, form, toast Drive, đóng góp link và gallery thuộc các đợt sau.

## Constitution Check trước thiết kế

Repo hiện áp dụng các ràng buộc của `AGENTS.md`, `CLAUDE.md` và spec Event Timeline hiện hành. Chưa có constitution riêng của Bavaan.

| Ràng buộc | Điều kiện thiết kế |
| --- | --- |
| Phân quyền và tenant | Tiếp tục đi qua page guard và API danh sách hiện có. |
| Dữ liệu và hợp đồng | Giữ nguyên hợp đồng HTTP và thứ tự dữ liệu. Trạng thái chế độ thuộc URL. |
| UI và khả năng tiếp cận | Dùng semantic tokens, hỗ trợ bàn phím, trình đọc màn hình, giảm chuyển động và cả hai locale. |
| QA và xác minh | QA sở hữu test case. Kiểm tra UI bằng Playwright trong trình duyệt thật. |

## Kiến trúc

1. **URL và dữ liệu.** Trong `event-timeline-main.tsx`, thêm `view` vào `useQueryStates` cùng `page` và `limit`. Dùng `parseAsStringLiteral(['vertical', 'horizontal'] as const)`. Chọn dọc làm fallback cho URL thiếu hoặc sai giá trị. Khi người dùng chọn chế độ, giữ giá trị tường minh trong URL bằng `clearOnDefault: false`. Chuyển chế độ dùng history `replace`, phân trang tiếp tục dùng `push`. Cache key và tham số request danh sách chỉ lấy `page` và `limit`.
2. **Điều khiển chế độ.** Dùng hai `Button` trong một nhóm có tên, với nhãn dịch và `aria-pressed`. Điều khiển vẫn thao tác được khi danh sách tải, rỗng hoặc lỗi. Thêm khóa i18n cho cả tiếng Việt và tiếng Anh.
3. **Thân timeline.** Thay `EventTimelineTable` bằng danh sách có thứ tự và một component mốc dùng chung. CSS Grid bố trí trục ngang với các mốc xen kẽ trên/dưới. Giới hạn cuộn ngang trong khung timeline. Chế độ dọc xếp mốc theo trục dọc và đưa nội dung về một phía trên màn hẹp. Thứ tự DOM theo dữ liệu, từ trái sang phải ở chế độ ngang và từ trên xuống ở chế độ dọc.
4. **Nội dung và thao tác hiện có.** Mỗi mốc dùng tên và ngày làm nội dung chính, giữ người tham gia và mô tả dạng tóm tắt. Tái sử dụng hàm format ngày và guard dữ liệu mảng. Dùng cùng callback mở sự kiện từ danh sách và giữ định danh `event-open-<id>` cho thao tác này. Tái sử dụng `Pagination`, trạng thái tải, rỗng, lỗi và nút tạo theo quyền hiện hành.
5. **Chuyển động.** Dùng chuyển cảnh CSS nhẹ ở mức có thể tắt bằng `prefers-reduced-motion`. Giữ focus trên nút chuyển chế độ khi bố cục đổi. Vùng cuộn ngang dùng được bằng cảm ứng và cho phép bàn phím tiếp cận các mốc ngoài khung.

## Quyết định kỹ thuật

| Phần | Phương án |
| --- | --- |
| Bố cục | CSS Grid và semantic tokens để tuỳ biến theo thiết kế sau. |
| URL | `?view=vertical` hoặc `?view=horizontal`. Tham khảo [hợp đồng URL](./contracts/timeline-view-url.md). |
| Dữ liệu | Tái sử dụng `useEventTimeline(page, limit)` và thứ tự ngày giảm dần đã có. |
| Animation | CSS sẵn có của dự án. Xem [ghi chú khảo sát](./research.md). |
| Lưu trữ | Chế độ xem thuộc URL. Xem [mô hình dữ liệu](./data-model.md). |

## Thứ tự thực hiện

1. Kết nối query param và nút đổi chế độ, kiểm tra reload, URL trực tiếp và phân trang.
2. Dựng danh sách và mốc dùng chung rồi áp dụng hai bố cục. Nối lại thao tác sẵn có và các trạng thái tải, rỗng, lỗi.
3. Thêm chuyển cảnh, bản dịch và hành vi bàn phím. Cập nhật `docs/specs/event-timeline.md` và `src/features/event-timeline/CONTEXT.md` khi triển khai để mô tả màn danh sách mới.
4. QA xác minh luồng đổi chế độ và cập nhật các khẳng định phụ thuộc vào markup của bảng. Dev chạy các kiểm tra repo và xác minh trình duyệt theo [quickstart](./quickstart.md).

## Constitution Check sau thiết kế

| Ràng buộc | Thiết kế đáp ứng |
| --- | --- |
| Phân quyền và tenant | Route và request danh sách đi qua cùng lớp kiểm tra quyền. URL chứa chế độ và thông số phân trang. |
| Toàn vẹn dữ liệu | Hai bố cục lấy cùng trang, cùng thứ tự, cùng ID. Việc thay đổi chế độ là thao tác trình bày phía client. |
| Khả năng phục hồi | Giá trị URL lạ dùng fallback. Danh sách tải, rỗng và lỗi có hiển thị riêng. |
| Accessibility và i18n | Nhóm nút có trạng thái bằng aria, DOM theo trình tự thời gian, hỗ trợ giảm chuyển động và có bản dịch Việt/Anh. Kiểm tra thực tế ở bước QA. |
| Contracts và QA | Hợp đồng URL có ví dụ. API tham chiếu OpenAPI hiện hành. QA sở hữu các test mới và cập nhật test cũ nếu cần. |
| Quan sát lỗi | Tái sử dụng trạng thái lỗi và kiểm tra console hiện có trong browser harness. |

## Rủi ro

- Tiêu đề dài có thể đè lên trục. Cho phép xuống dòng trong mốc và kiểm tra cả tiếng Việt lẫn tiếng Anh.
- Bố cục ngang có thể làm tràn toàn trang. Kiểm tra khung cuộn riêng ở viewport 360–390 px và khi phóng to.
- Chuyển chế độ có thể vô tình kích hoạt fetch hoặc đổi trang. Xác minh query key độc lập với `view` và giữ `page`/`limit` khi cập nhật.
- Test cũ có thể phụ thuộc cấu trúc bảng. Giữ các test ID đang là hợp đồng của hành vi và chuyển các kỳ vọng về markup cho QA.
