# Thiết kế Cơ sở Dữ liệu CMS — Ghi Chép Bên Hiên

Tài liệu mô tả kiến trúc cơ sở dữ liệu quan hệ trong [`schema.sql`](schema.sql) và dữ liệu mẫu [`seed.sql`](seed.sql), được thiết kế để đáp ứng toàn bộ UI/UX của blog Minimalism & Ghibli đồng thời mở rộng dễ dàng khi phát triển thành CMS hoàn chỉnh.

---

## 1. Sơ đồ Quan hệ Thực thể (ERD)

```mermaid
erDiagram
  roles ||--o{ users : "assigns"
  users ||--o{ contents : "authors"
  users ||--o{ media_assets : "uploads"
  users ||--o{ content_revisions : "edits"
  users ||--o{ audit_logs : "performs"

  contents ||--o{ content_revisions : "has versions"
  contents ||--o{ content_terms : "tagged with"
  terms ||--o{ content_terms : "links"
  taxonomies ||--o{ terms : "groups"
  terms ||--o{ terms : "parent_id"

  media_assets ||--o{ contents : "featured / og"
  media_assets ||--o{ media_likes : "receives"

  menus ||--o{ menu_items : "contains"
  menu_items ||--o{ menu_items : "parent_id"
```

---

## 2. Ánh xạ Bảng dữ liệu ↔ Giao diện UI/UX

| Bảng | Vai trò | Thành phần UI tương ứng |
|---|---|---|
| `roles`, `users` | Phân quyền RBAC (`admin`, `editor`, `author`) & hồ sơ tác giả | Trang Giới thiệu, thanh tác giả, phân quyền Admin CMS |
| `contents` | Lưu thống nhất **Bài viết (`post`)**, **Trang tĩnh (`page`)** và các loại nội dung mở rộng tương lai | Trang chủ, Chi tiết bài viết (`.prose-book`), Lưu trữ theo năm, Trang Giới thiệu |
| `content_revisions` | Lưu lịch sử các phiên bản chỉnh sửa bài viết/trang | Khôi phục phiên bản trong Trình soạn thảo Admin CMS |
| `media_assets`, `media_likes` | Kho Media dùng chung cho cả **ảnh minh họa bài viết** và **Góc ảnh** (kèm EXIF JSON, vị trí, câu chuyện, lượt thích) | Góc ảnh Masonry, Lightbox EXIF, Media Picker trong Editor |
| `taxonomies`, `terms`, `content_terms` | Hệ thống phân loại linh hoạt: Chuyên mục phân cấp (`category`), Thẻ (`tag`), Chủ đề ảnh (`photo_category`) | Lọc thẻ trong Lưu trữ, lọc chủ đề Góc ảnh, Quản lý Danh mục/Thẻ |
| `menus`, `menu_items` | Cấu hình điều hướng `header` và `footer` động, hỗ trợ menu lồng nhau | Thanh điều hướng Header & Footer trên Blog, Menu Builder |
| `site_settings` | Kho cấu hình key-value JSON theo nhóm (`general`, `appearance`, `seo`) | Tên blog, lời tựa, chế độ giấy mặc định, vân giấy, thanh tiến trình đọc, Colophon |
| `audit_logs` | Nhật ký thao tác quản trị (ai sửa/xóa gì, lúc nào) | Theo dõi an toàn vận hành CMS |

---

## 3. Khả năng Mở rộng (Extensibility)

1. **Nội dung dạng Block có cấu trúc (`content_blocks` JSONB + `content_html` cache)**:
   - Mỗi bài viết lưu danh sách block (`paragraph` kèm `dropCap`, `heading`, `figure`, `code` kèm ngôn ngữ, `blockquote`, `ornament`) trong `content_blocks`.
   - Có thể bổ sung block mới (ví dụ `callout`, `footnote`, `audio`, `gallery_embed`) mà không cần thay đổi cấu trúc bảng.
   - `content_html` và `content_plain` được biên dịch sẵn để trang đọc tải tức thì và phục vụ tìm kiếm toàn văn (`search_vector` GIN trên PostgreSQL hoặc `FTS5` trên SQLite).
2. **Custom Post Types thông qua `contents.type` & `meta_json`**:
   - Dùng chung 1 bảng `contents` cho `post`, `page`, và các loại mới như `book_note` (ghi chú sách) hay `newsletter` chỉ bằng cách đặt giá trị `type` mới và lưu trường riêng trong `meta_json` (ví dụ `bookshelf` của trang `about`).
3. **Đa phong cách (Minimalism / Ghibli) trên cùng 1 Database**:
   - Dữ liệu nội dung tách rời hoàn toàn khỏi lớp trình bày (`template`, `site_settings`), nên cùng một cơ sở dữ liệu có thể xuất bản đồng thời giao diện Minimalism hoặc Studio Ghibli.
