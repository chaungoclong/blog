-- =============================================================================
-- GHI CHÉP BÊN HIÊN — SEED DATA
-- Matches the initial Minimalism & Ghibli editorial dataset
-- =============================================================================

-- 1. Roles
INSERT INTO roles (slug, name, permissions) VALUES
  ('admin',  'Quản trị viên', '["*"]'::jsonb),
  ('editor', 'Biên tập viên', '["posts.*", "pages.*", "media.*", "terms.*"]'::jsonb),
  ('author', 'Tác giả',       '["posts.own.*", "media.create"]'::jsonb)
ON CONFLICT (slug) DO NOTHING;

-- 2. Default Author User
INSERT INTO users (email, username, password_hash, display_name, bio, role_id, status)
SELECT
  'thu@ghichepbenhien.vn',
  'nguoigiutrang',
  '$2b$12$placeholder.bcrypt.hash.replace.before.production',
  'Người giữ trang',
  'Viết code, chụp ảnh & tản văn từ một góc nhỏ nhiều nắng.',
  r.id,
  'active'
FROM roles r WHERE r.slug = 'admin'
ON CONFLICT (email) DO NOTHING;

-- 3. Taxonomies
INSERT INTO taxonomies (slug, name, is_hierarchical) VALUES
  ('category',       'Chuyên mục bài viết', TRUE),
  ('tag',            'Thẻ bài viết',        FALSE),
  ('photo_category', 'Chủ đề Góc ảnh',      FALSE)
ON CONFLICT (slug) DO NOTHING;

-- 4. Terms (Categories, Tags, Photo Categories)
INSERT INTO terms (taxonomy_id, slug, name, description, sort_order)
SELECT t.id, v.slug, v.name, v.description, v.sort_order
FROM taxonomies t
JOIN (VALUES
  ('ky-thuat-chu-nghia', 'Kỹ thuật & Chữ nghĩa', 'Kiến trúc phần mềm tối giản, Rust, Markdown.', 1),
  ('du-lieu-ghi-chep',   'Dữ liệu & Ghi chép',   'Sổ tay cá nhân, SQLite và tìm kiếm tri thức.', 2),
  ('phat-trien-web',     'Phát triển Web',       'Typography, UI đọc sách và dịch vụ Go/TS.', 3),
  ('tan-van-sach',       'Tản văn & Sách',       'Mùi giấy cũ, nhịp đọc chậm và cảm nhận sách.', 4),
  ('song-toi-gian',      'Sống tối giản',        'Tinh giản công cụ để giữ chiều sâu tư duy.', 5)
) AS v(slug, name, description, sort_order) ON TRUE
WHERE t.slug = 'category'
ON CONFLICT (taxonomy_id, slug) DO NOTHING;

INSERT INTO terms (taxonomy_id, slug, name, sort_order)
SELECT t.id, v.slug, v.name, v.sort_order
FROM taxonomies t
JOIN (VALUES
  ('rust', 'Rust', 1),
  ('markdown', 'Markdown', 2),
  ('static-site', 'Static Site', 3),
  ('toi-gian', 'Tối giản', 4),
  ('python', 'Python', 5),
  ('sqlite', 'SQLite', 6),
  ('sql', 'SQL', 7),
  ('pkm', 'PKM', 8),
  ('typescript', 'TypeScript', 9),
  ('go', 'Go', 10),
  ('typography', 'Typography', 11),
  ('ui', 'UI', 12),
  ('giay-cu', 'Giấy cũ', 13),
  ('doc-cham', 'Đọc chậm', 14),
  ('tinh-lang', 'Tĩnh lặng', 15),
  ('toi-gian-so', 'Tối giản số', 16),
  ('shell', 'Shell', 17)
) AS v(slug, name, sort_order) ON TRUE
WHERE t.slug = 'tag'
ON CONFLICT (taxonomy_id, slug) DO NOTHING;

INSERT INTO terms (taxonomy_id, slug, name, sort_order)
SELECT t.id, v.slug, v.name, v.sort_order
FROM taxonomies t
JOIN (VALUES
  ('pho-phuong', 'Phố phường', 1),
  ('thien-nhien', 'Thiên nhiên', 2),
  ('anh-sang', 'Ánh sáng', 3),
  ('doi-thuong', 'Đời thường', 4)
) AS v(slug, name, sort_order) ON TRUE
WHERE t.slug = 'photo_category'
ON CONFLICT (taxonomy_id, slug) DO NOTHING;

-- 5. Media Assets (8 Gallery Photos)
INSERT INTO media_assets (
  file_name, mime_type, storage_driver, public_url, width, height,
  title, alt_text, caption, story, location, gallery_category, is_in_gallery, likes_count, exif_json
) VALUES
  (
    'ha-noi-nang-thu.jpg', 'image/jpeg', 'external_url',
    'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1200&h=800&q=85',
    1200, 800,
    'Nắng sớm xuyên qua hàng sấu già',
    'Nắng sớm xuyên qua hàng sấu già tại Hà Nội',
    'Nắng sớm trên phố Phan Đình Phùng',
    'Bảy giờ sáng cuối tuần, sau khi vừa đẩy xong một bản vá nhỏ lên Git, tôi xách máy đi bộ dọc vỉa hè lá rụng.',
    'Phố Phan Đình Phùng, Hà Nội', 'Ánh sáng', TRUE, 24,
    '{"camera":"Fujifilm X-T5","lens":"35mm","aperture":"f/1.4","shutter":"1/640s","iso":"ISO 200"}'::jsonb
  ),
  (
    'da-lat-suong-thong.jpg', 'image/jpeg', 'external_url',
    'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&h=1120&q=85',
    800, 1120,
    'Thung lũng thông trong sương sớm',
    'Thung lũng thông trong sương sớm Đà Lạt',
    'Sương sớm đồi chè Cầu Đất',
    'Đứng co ro trong chiếc áo khoác mỏng ở độ cao hơn một nghìn mét, chờ đúng năm phút khi mây mù tách ra.',
    'Đồi chè Cầu Đất, Đà Lạt', 'Thiên nhiên', TRUE, 31,
    '{"camera":"Sony A7IV","lens":"50mm","aperture":"f/2.0","shutter":"1/1000s","iso":"ISO 100"}'::jsonb
  ),
  (
    'hoi-an-den-long.jpg', 'image/jpeg', 'external_url',
    'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1200&h=820&q=85',
    1200, 820,
    'Chiều vàng bên mái ngói rêu phong',
    'Phố cổ Hội An lúc hoàng hôn',
    'Hoàng hôn phố cổ Hội An',
    'Ánh hoàng hôn phủ lên những bức tường vàng ươm và giàn hoa giấy.',
    'Phố cổ Hội An, Quảng Nam', 'Phố phường', TRUE, 19,
    '{"camera":"Leica Q2","lens":"28mm","aperture":"f/2.0","shutter":"1/250s","iso":"ISO 400"}'::jsonb
  ),
  (
    'goc-ca-phe-sach.jpg', 'image/jpeg', 'external_url',
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&h=1060&q=85',
    800, 1060,
    'Tách cà phê phin và cuốn sổ tay',
    'Tách cà phê sáng và sổ tay ghi chép',
    'Góc bàn gỗ nhiều nắng',
    'Mỗi khi cần vẽ sơ đồ kiến trúc hệ thống mới, tôi thường rời màn hình máy tính, tìm một góc bàn gỗ có nắng hắt vào.',
    'Quán nhỏ ngõ Tràng Tiền, Hà Nội', 'Đời thường', TRUE, 27,
    '{"camera":"Fujifilm X100VI","lens":"23mm","aperture":"f/2.0","shutter":"1/125s","iso":"ISO 320"}'::jsonb
  ),
  (
    'ninh-binh-song-nuoc.jpg', 'image/jpeg', 'external_url',
    'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&h=850&q=85',
    1200, 850,
    'Con đò nhỏ lướt qua vách núi đá',
    'Sông nước Tràng An Ninh Bình',
    'Mặt nước phẳng lặng như gương',
    'Mặt nước phẳng lặng như tấm gương phản chiếu những dãy núi trùng điệp.',
    'Tràng An, Ninh Bình', 'Thiên nhiên', TRUE, 22,
    '{"camera":"Sony A7IV","lens":"35mm","aperture":"f/2.8","shutter":"1/800s","iso":"ISO 160"}'::jsonb
  ),
  (
    'ga-tau-hoang-hon.jpg', 'image/jpeg', 'external_url',
    'https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1200&h=800&q=85',
    1200, 800,
    'Chuyến tàu chiều qua rặng cây xanh',
    'Đoàn tàu chạy qua đèo Hải Vân',
    'Chuyến tàu chiều ven biển',
    'Cảm giác ngồi chờ chuyến tàu lăn bánh qua khúc cua ven biển luôn mang lại sự bình yên lạ kỳ.',
    'Đèo Hải Vân, Đà Nẵng', 'Phố phường', TRUE, 35,
    '{"camera":"Fujifilm X-T5","lens":"56mm","aperture":"f/1.8","shutter":"1/1250s","iso":"ISO 200"}'::jsonb
  ),
  (
    'cua-so-nang-chieu.jpg', 'image/jpeg', 'external_url',
    'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&h=1080&q=85',
    800, 1080,
    'Vệt nắng nghiêng trên hiên gỗ cũ',
    'Ánh nắng chiều qua cửa sổ gỗ',
    'Ánh sáng màu mật ong lúc bốn giờ chiều',
    'Bốn giờ chiều, ánh sáng trở nên mềm mại và ấm màu mật ong.',
    'Bắc Hà, Lào Cai', 'Ánh sáng', TRUE, 18,
    '{"camera":"Leica Q2","lens":"28mm","aperture":"f/2.8","shutter":"1/400s","iso":"ISO 100"}'::jsonb
  ),
  (
    'cho-hoa-som.jpg', 'image/jpeg', 'external_url',
    'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=960&h=960&q=85',
    960, 960,
    'Gánh hoa cúc họa mi ngày chớm đông',
    'Chợ hoa sớm Quảng Bá',
    'Sắc hoa sớm mai',
    'Một buổi sáng dậy thật sớm để cảm nhận nhịp sống rộn ràng mà thân thương của những người bán hoa.',
    'Chợ hoa Quảng Bá, Hà Nội', 'Đời thường', TRUE, 29,
    '{"camera":"Fujifilm X-T5","lens":"35mm","aperture":"f/1.4","shutter":"1/320s","iso":"ISO 640"}'::jsonb
  );

-- 6. Sample Static Page (About) & Sample Post
INSERT INTO contents (
  type, slug, title, excerpt, content_blocks, status, reading_time_minutes, code_languages, meta_json, published_at
) VALUES
  (
    'page',
    'about',
    'Đôi dòng ngỏ cùng bạn đọc',
    'Người giữ trang · Viết code, chụp ảnh & tản văn từ một góc nhỏ nhiều nắng',
    '[
      {"type":"paragraph","dropCap":true,"text":"Xin chào, cảm ơn bạn đã ghé thăm góc nhỏ này. Tôi lập nên trang blog này với một mong muốn giản dị: có một nơi trên Internet không bị chi phối bởi thuật toán, nơi cả những dòng tản văn, những đoạn mã nguồn và những khung hình đời thường đều được trình bày sạch sẽ và ấm áp như những trang sách in xưa."},
      {"type":"paragraph","dropCap":false,"text":"Ban ngày tôi làm việc với các hệ thống phần mềm bằng Rust, Go và TypeScript; cuối tuần tôi thích mang máy ảnh đi dạo quanh phố cũ, tìm đọc những ấn bản văn học xưa và ghi chép lại những điều học được."},
      {"type":"ornament","symbol":"❦"}
    ]'::jsonb,
    'published',
    2,
    '[]'::jsonb,
    '{
      "subtitle":"Người giữ trang · Viết code, chụp ảnh & tản văn từ một góc nhỏ nhiều nắng",
      "avatarUrl":"https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=300&q=80",
      "bookshelf":[
        {"title":"The Elements of Typographic Style","author":"Robert Bringhurst","status":"Đang đọc"},
        {"title":"Designing Data-Intensive Applications","author":"Martin Kleppmann","status":"Tra cứu"},
        {"title":"Vang bóng một thời","author":"Nguyễn Tuân","status":"Đọc lại"}
      ]
    }'::jsonb,
    '2026-11-01T08:00:00+07:00'
  ),
  (
    'post',
    'kien-truc-blog-tinh-voi-rust-va-markdown',
    'Xây dựng bộ máy xuất bản blog tĩnh bằng Rust và tư duy tối giản',
    'Một trình biên dịch Markdown nhỏ gọn viết bằng Rust giúp biến những tệp văn bản thuần túy thành các trang sách điện tử tải tức thì trong vài mili-giây.',
    '[
      {"type":"paragraph","dropCap":true,"text":"Khi xây dựng một ngôi nhà cho những con chữ, tôi luôn tự hỏi: liệu chúng ta có thực sự cần hàng trăm megabyte thư viện JavaScript chỉ để hiển thị vài trang văn bản tĩnh?"},
      {"type":"figure","src":"https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=1000&q=80","alt":"Những cuốn sách mở trên bàn gỗ","caption":"Hình 1. Một cấu trúc dữ liệu sạch sẽ cũng giống như việc sắp xếp ngăn nắp những cuốn sách trên giá gỗ."},
      {"type":"blockquote","text":"“Mã nguồn đẹp là mã nguồn mà mười năm sau mở lại, ta vẫn có thể đọc hiểu như đang đọc một đoạn văn xuôi mạch lạc.”"},
      {"type":"ornament","symbol":"* * *"}
    ]'::jsonb,
    'published',
    7,
    '["Rust","TOML"]'::jsonb,
    '{}'::jsonb,
    '2026-11-24T09:00:00+07:00'
  );

-- 7. Navigation Menus
INSERT INTO menus (location, name, description) VALUES
  ('header', 'Điều hướng chính', 'Thanh điều hướng trên đầu trang blog'),
  ('footer', 'Liên kết chân trang', 'Các liên kết tiện ích ở cuối trang')
ON CONFLICT (location) DO NOTHING;

INSERT INTO menu_items (menu_id, label, item_type, url, icon_key, sort_order, is_visible)
SELECT m.id, v.label, v.item_type, v.url, v.icon_key, v.sort_order, TRUE
FROM menus m
JOIN (VALUES
  ('header', 'Bài viết',   'route', '#home',    '',       1),
  ('header', 'Góc ảnh',    'route', '#photos',  'camera', 2),
  ('header', 'Lưu trữ',    'route', '#archive', '',       3),
  ('header', 'Giới thiệu', 'page',  '#about',   '',       4)
) AS v(loc, label, item_type, url, icon_key, sort_order) ON m.location = v.loc;

-- 8. Site Settings
INSERT INTO site_settings (key, group_name, value_json, value_type, is_public) VALUES
  ('site.title',             'general',    '"Ghi chép bên hiên"'::jsonb, 'string', TRUE),
  ('site.tagline',           'general',    '"Nơi lưu giữ những tản văn về sách cũ, ghi chép kỹ thuật tối giản và những khoảng lặng bên hiên nhà."'::jsonb, 'string', TRUE),
  ('site.email',             'general',    '"thu@ghichepbenhien.vn"'::jsonb, 'string', TRUE),
  ('site.copyright',         'general',    '"© 2026 Ghi chép bên hiên · In trên nền giấy ấm."'::jsonb, 'string', TRUE),
  ('appearance.defaultTheme','appearance', '"antique"'::jsonb, 'string', TRUE),
  ('appearance.paperGrain',  'appearance', 'true'::jsonb, 'boolean', TRUE),
  ('appearance.readingBar',  'appearance', 'true'::jsonb, 'boolean', TRUE),
  ('seo.defaultTitle',       'seo',        '"Ghi Chép Bên Hiên — Blog Giấy Cổ Tối Giản"'::jsonb, 'string', TRUE),
  ('seo.defaultDescription', 'seo',        '"Blog cá nhân về sách cũ, kỹ thuật phần mềm tối giản và nhiếp ảnh đời thường."'::jsonb, 'string', TRUE)
ON CONFLICT (key) DO NOTHING;
