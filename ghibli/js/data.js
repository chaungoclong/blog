/* =========================================================================
   HÀM BẢO MẬT & THOÁT KÝ TỰ HTML CHO GHIBLI BLOG
   ========================================================================= */
function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeImageUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  if (/^data:image\/(png|jpe?g|webp|gif|avif);base64,[a-zA-Z0-9+/=]+$/i.test(raw)) {
    return raw;
  }
  try {
    const parsed = new URL(raw, window.location.origin);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch (e) {
    return '';
  }
  return '';
}

/* =========================================================================
   TRỢ GIÚP RENDER ẢNH BƯU THIẾP & KHỐI MÃ NGUỒN
   ========================================================================= */
function renderFigure(src, fallbackText, caption) {
  const fallbackUrl = 'https://placehold.co/800x460/F3ECDD/5E6859?text=' + encodeURIComponent(fallbackText);
  return `
    <figure class="postcard-figure">
      <div class="postcard-frame">
        <img
          src="${src}"
          onerror="this.onerror=null; this.src='${fallbackUrl}';"
          alt="${caption}"
          loading="lazy"
        />
      </div>
      <figcaption class="postcard-caption">${caption}</figcaption>
    </figure>
  `;
}

function renderCodeBlock(langLabel, fileName, highlightedHtml) {
  const uid = 'code_' + Math.random().toString(36).slice(2, 9);
  return `
    <div class="code-wrapper">
      <div class="code-header">
        <div class="flex items-center gap-2 min-w-0">
          <span class="font-bold text-accent-green uppercase tracking-wider text-[10.5px] shrink-0">${langLabel}</span>
          ${fileName ? `<span class="opacity-40 shrink-0">·</span><span class="font-mono-code text-[11px] truncate">${fileName}</span>` : ''}
        </div>
        <button
          type="button"
          onclick="copyCodeBlock('${uid}', this)"
          class="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-soft-g bg-[var(--card-solid)] hover:text-primary-g transition-colors text-[11px] font-semibold"
          title="Sao chép đoạn mã"
        >
          <span>Sao chép</span>
        </button>
      </div>
      <pre id="${uid}"><code>${highlightedHtml}</code></pre>
    </div>
  `;
}

/* =========================================================================
   DỮ LIỆU 5 BÀI VIẾT GỐC (VĂN CHƯƠNG + MÃ NGUỒN ĐA NGÔN NGỮ)
   ========================================================================= */
const POSTS = [
  {
    id: 'kien-truc-blog-tinh-voi-rust-va-markdown',
    title: 'Xây dựng bộ máy xuất bản blog tĩnh bằng Rust và tư duy tối giản',
    excerpt: 'Một trình biên dịch Markdown nhỏ gọn viết bằng Rust giúp biến những tệp văn bản thuần túy thành các trang sách điện tử tải tức thì trong vài mili-giây.',
    date: '24 Th11, 2026',
    archiveDate: '24 Th11',
    year: '2026',
    category: 'Kỹ thuật & Chữ nghĩa',
    readTime: '7 phút đọc',
    tags: ['Rust', 'Markdown', 'Static Site', 'Tối giản'],
    languages: ['Rust', 'TOML'],
    content: `
      <p class="drop-cap">Khi xây dựng một ngôi nhà cho những con chữ, tôi luôn tự hỏi: liệu chúng ta có thực sự cần hàng trăm megabyte thư viện JavaScript chỉ để hiển thị vài trang văn bản tĩnh? Câu trả lời đưa tôi quay trở về với những công cụ biên dịch gọn nhẹ, nơi tốc độ và sự bền bỉ được đặt lên hàng đầu.</p>

      ${renderFigure(
        'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=1000&q=80',
        'Những cuốn sách mở trên bàn gỗ',
        'Hình 1. Một cấu trúc dữ liệu sạch sẽ cũng giống như việc sắp xếp ngăn nắp những cuốn sách trên giá gỗ.'
      )}

      <p>Ý tưởng cốt lõi rất giản đơn: mỗi bài viết là một tệp <code>.md</code> nằm trong thư mục lưu trữ. Trình biên dịch viết bằng <strong>Rust</strong> sẽ đọc phần siêu dữ liệu (Frontmatter), tính toán thời gian đọc dựa trên số từ tiếng Việt, rồi kết xuất thành HTML tĩnh.</p>

      ${renderCodeBlock(
        'Rust',
        'src/parser.rs',
`<span class="tok-kw">use</span> std::fs;
<span class="tok-kw">use</span> std::path::Path;

<span class="tok-cm">/// Cấu trúc đại diện cho một trang viết trên blog</span>
<span class="tok-kw">pub struct</span> <span class="tok-tp">Article</span> {
<span class="tok-kw">pub</span> title: <span class="tok-tp">String</span>,
<span class="tok-kw">pub</span> reading_minutes: <span class="tok-tp">usize</span>,
<span class="tok-kw">pub</span> body_html: <span class="tok-tp">String</span>,
}

<span class="tok-kw">pub fn</span> <span class="tok-fn">estimate_reading_time</span>(content: &amp;<span class="tok-tp">str</span>) -&gt; <span class="tok-tp">usize</span> {
<span class="tok-kw">let</span> word_count = content.split_whitespace().count();
<span class="tok-cm">// Tốc độ đọc trung bình khoảng 220 từ mỗi phút</span>
(word_count / <span class="tok-num">220</span>).max(<span class="tok-num">1</span>)
}`
      )}

      <blockquote>
        “Mã nguồn đẹp là mã nguồn mà mười năm sau mở lại, ta vẫn có thể đọc hiểu như đang đọc một đoạn văn xuôi mạch lạc.”
      </blockquote>

      <div class="leaf-ornament" aria-hidden="true">🌿 ✦ 🌿</div>

      <h2>Tách biệt nội dung khỏi hình thức trình bày</h2>
      <p>Nhờ lưu trữ toàn bộ bài viết dưới dạng văn bản thuần, bạn có thể dễ dàng sao lưu trên Git hoặc đổi sang bất kỳ giao diện nào trong tương lai mà không bao giờ lo mất dữ liệu.</p>

      ${renderCodeBlock(
        'TOML',
        'content/bai-viet-dau-tien.toml',
`<span class="tok-cm"># Siêu dữ liệu gọn nhẹ cho từng bài viết</span>
title = <span class="tok-str">"Mùi giấy cũ và thói quen đọc chậm"</span>
published_at = <span class="tok-str">"2026-11-22"</span>
paper_tone = <span class="tok-str">"meadow"</span>
tags = [<span class="tok-str">"Sách"</span>, <span class="tok-str">"Đọc chậm"</span>]`
      )}
    `
  },
  {
    id: 'tu-dong-hoa-ghi-chu-bang-python-va-sqlite',
    title: 'Gạn lọc tri thức từ sổ tay hằng ngày bằng Python và SQLite FTS5',
    excerpt: 'Kết hợp sức mạnh tìm kiếm toàn văn (Full-Text Search) của SQLite với vài chục dòng Python để biến kho ghi chú cá nhân thành một cuốn từ điển tra cứu tức thì.',
    date: '18 Th11, 2026',
    archiveDate: '18 Th11',
    year: '2026',
    category: 'Dữ liệu & Ghi chép',
    readTime: '6 phút đọc',
    tags: ['Python', 'SQLite', 'SQL', 'PKM'],
    languages: ['Python', 'SQL'],
    content: `
      <p class="drop-cap">Sau nhiều năm ghi chép lại những trích dẫn hay từ sách và những ý tưởng chợt đến bên tách trà sáng, thư mục ghi chú của tôi đã lên tới hơn hai nghìn tệp nhỏ. Vấn đề không còn là viết thêm nữa, mà là làm sao tìm lại đúng câu chữ mình từng tâm đắc chỉ trong chớp mắt.</p>

      ${renderFigure(
        'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1000&q=80',
        'Bàn viết với sổ tay và bút mực',
        'Hình 2. Những trang sổ tay viết tay được số hóa và lập chỉ mục để tra cứu xuyên suốt nhiều năm.'
      )}

      <p>Thay vì cài đặt những hệ quản trị cơ sở dữ liệu cồng kềnh, <strong>SQLite</strong> tích hợp sẵn bộ máy tìm kiếm toàn văn <code>FTS5</code> cho phép đánh chỉ mục hàng nghìn trang viết trong một tệp duy nhất nặng chưa tới vài megabyte.</p>

      ${renderCodeBlock(
        'SQL',
        'schema.sql',
`<span class="tok-cm">-- Tạo bảng ảo FTS5 hỗ trợ tìm kiếm toàn văn cực nhanh</span>
<span class="tok-kw">CREATE VIRTUAL TABLE IF NOT EXISTS</span> notes_index <span class="tok-kw">USING</span> fts5(
slug,
title,
content,
tokenize = <span class="tok-str">'unicode61 remove_diacritics 1'</span>
);

<span class="tok-cm">-- Truy vấn xếp hạng theo độ liên quan BM25</span>
<span class="tok-kw">SELECT</span> slug, title, snippet(notes_index, <span class="tok-num">2</span>, <span class="tok-str">'['</span>, <span class="tok-str">']'</span>, <span class="tok-str">'...'</span>, <span class="tok-num">18</span>)
<span class="tok-kw">FROM</span> notes_index
<span class="tok-kw">WHERE</span> notes_index <span class="tok-kw">MATCH</span> <span class="tok-str">'giấy cổ OR typography'</span>
<span class="tok-kw">ORDER BY</span> bm25(notes_index) <span class="tok-kw">LIMIT</span> <span class="tok-num">5</span>;`
      )}

      <p>Tiếp theo, một kịch bản <strong>Python</strong> nhỏ sẽ quét qua thư mục bài viết mỗi khi có thay đổi và cập nhật lại bảng chỉ mục này:</p>

      ${renderCodeBlock(
        'Python',
        'indexer.py',
`<span class="tok-kw">import</span> sqlite3
<span class="tok-kw">from</span> pathlib <span class="tok-kw">import</span> Path

<span class="tok-kw">def</span> <span class="tok-fn">sync_notes_to_sqlite</span>(notes_dir: <span class="tok-tp">str</span>, db_path: <span class="tok-tp">str</span>) -&gt; <span class="tok-kw">None</span>:
conn = sqlite3.connect(db_path)
<span class="tok-kw">with</span> conn:
    conn.execute(<span class="tok-str">"DELETE FROM notes_index"</span>)
    <span class="tok-kw">for</span> md_file <span class="tok-kw">in</span> Path(notes_dir).glob(<span class="tok-str">"*.md"</span>):
        text = md_file.read_text(encoding=<span class="tok-str">"utf-8"</span>)
        title = text.splitlines()[<span class="tok-num">0</span>].lstrip(<span class="tok-str">"# "</span>)
        conn.execute(
            <span class="tok-str">"INSERT INTO notes_index (slug, title, content) VALUES (?, ?, ?)"</span>,
            (md_file.stem, title, text),
        )
conn.close()`
      )}

      <div class="leaf-ornament" aria-hidden="true">🍃</div>
      <p>Chỉ với chưa đầy ba mươi dòng mã, kho lưu trữ cá nhân đã có khả năng tìm kiếm không dấu lẫn có dấu mượt mà như một cuốn mục lục thư viện cổ điển.</p>
    `
  },
  {
    id: 'xay-dung-api-doc-sach-voi-go-va-typescript',
    title: 'Thiết kế giao diện đọc sách bằng TypeScript và dịch vụ Go siêu nhẹ',
    excerpt: 'Cách kết hợp sự chặt chẽ của TypeScript ở tầng hiển thị và tính đồng thời gọn gàng của Go ở tầng máy chủ để phục vụ trải nghiệm đọc không độ trễ.',
    date: '11 Th11, 2026',
    archiveDate: '11 Th11',
    year: '2026',
    category: 'Phát triển Web',
    readTime: '6 phút đọc',
    tags: ['TypeScript', 'Go', 'Typography', 'UI'],
    languages: ['TypeScript', 'Go'],
    content: `
      <p class="drop-cap">Một giao diện blog mang hơi hướng sách in đòi hỏi sự chăm chút tỉ mỉ ở từng chi tiết nhỏ: từ việc ghi nhớ tông màu người đọc ưa thích, cho tới việc tải trước bài viết kế tiếp để thao tác lật trang diễn ra liền mạch.</p>

      ${renderFigure(
        'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1000&q=80',
        'Không gian thư viện cổ kính yên tĩnh',
        'Hình 3. Ánh sáng ấm và bố cục rõ ràng giúp đôi mắt thư giãn suốt hàng giờ đọc liên tục.'
      )}

      <p>Ở phía trình duyệt, chúng ta dùng <strong>TypeScript</strong> để định nghĩa rõ ràng các sắc độ thời gian và áp dụng biến CSS an toàn kiểu dữ liệu:</p>

      ${renderCodeBlock(
        'TypeScript',
        'themeManager.ts',
`<span class="tok-kw">export type</span> <span class="tok-tp">GhibliTheme</span> = <span class="tok-str">'meadow'</span> | <span class="tok-str">'sunset'</span> | <span class="tok-str">'starlight'</span>;

<span class="tok-kw">interface</span> <span class="tok-tp">ThemePalette</span> {
  paper: <span class="tok-tp">string</span>;
  ink: <span class="tok-tp">string</span>;
  accent: <span class="tok-tp">string</span>;
}

<span class="tok-kw">const</span> PALETTES: <span class="tok-tp">Record</span>&lt;<span class="tok-tp">GhibliTheme</span>, <span class="tok-tp">ThemePalette</span>&gt; = {
  meadow:    { paper: <span class="tok-str">'#FEFAF0'</span>, ink: <span class="tok-str">'#2F362C'</span>, accent: <span class="tok-str">'#4C7C59'</span> },
  sunset:    { paper: <span class="tok-str">'#FFF8EE'</span>, ink: <span class="tok-str">'#3A2A22'</span>, accent: <span class="tok-str">'#C2593F'</span> },
  starlight: { paper: <span class="tok-str">'#1E273B'</span>, ink: <span class="tok-str">'#EAE5D6'</span>, accent: <span class="tok-str">'#88C097'</span> },
};

<span class="tok-kw">export function</span> <span class="tok-fn">applyTheme</span>(theme: <span class="tok-tp">GhibliTheme</span>): <span class="tok-kw">void</span> {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(<span class="tok-str">'ghibli-blog-theme'</span>, theme);
}`
      )}

      <p>Trong khi đó, ở tầng máy chủ phân phối nội dung RSS và danh sách bài viết, một HTTP handler viết bằng <strong>Go</strong> chỉ tiêu tốn vài megabyte RAM:</p>

      ${renderCodeBlock(
        'Go',
        'cmd/server/main.go',
`<span class="tok-kw">package</span> main

<span class="tok-kw">import</span> (
\t<span class="tok-str">"encoding/json"</span>
\t<span class="tok-str">"net/http"</span>
)

<span class="tok-kw">type</span> <span class="tok-tp">PostMeta</span> <span class="tok-kw">struct</span> {
\tSlug     <span class="tok-tp">string</span> <span class="tok-str">&#96;json:"slug"&#96;</span>
\tTitle    <span class="tok-tp">string</span> <span class="tok-str">&#96;json:"title"&#96;</span>
\tReadTime <span class="tok-tp">int</span>    <span class="tok-str">&#96;json:"read_time"&#96;</span>
}

<span class="tok-kw">func</span> <span class="tok-fn">postsHandler</span>(w http.ResponseWriter, r *http.Request) {
\tw.Header().Set(<span class="tok-str">"Content-Type"</span>, <span class="tok-str">"application/json; charset=utf-8"</span>)
\tw.Header().Set(<span class="tok-str">"Cache-Control"</span>, <span class="tok-str">"public, max-age=3600"</span>)
\tjson.NewEncoder(w).Encode(loadPublishedPosts())
}`
      )}
    `
  },
  {
    id: 'mui-giay-cu-va-thoi-quen-doc-cham',
    title: 'Mùi giấy cũ và thói quen đọc chậm giữa những ngày vội vã',
    excerpt: 'Có những trang sách ngả màu vàng nâu không chỉ lưu giữ con chữ của tác giả, mà còn giữ lại cả nhịp thở khoan thai của một thời chưa có tiếng chuông thông báo.',
    date: '02 Th11, 2026',
    archiveDate: '02 Th11',
    year: '2026',
    category: 'Tản văn & Sách',
    readTime: '5 phút đọc',
    tags: ['Giấy cũ', 'Đọc chậm', 'Tĩnh lặng'],
    languages: [],
    content: `
      <p class="drop-cap">Mỗi lần mở một cuốn sách cũ được in từ vài thập kỷ trước, điều chạm tới ta đầu tiên không phải là nội dung của chương mở đầu, mà là sắc vàng ngà trầm ấm của mặt giấy cùng mùi thơm dịu của mực in đã đi qua năm tháng. Sắc giấy ấy không chói lòa như màn hình điện tử; nó dịu dàng nâng đỡ ánh nhìn, mời gọi người đọc chậm lại ngay từ dòng đầu tiên.</p>

      ${renderFigure(
        'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1000&q=80',
        'Chồng sách cũ ngả màu thời gian',
        'Hình 4. Sắc vàng ngà tự nhiên của những trang sách lâu năm mang lại cảm giác bình yên lạ kỳ.'
      )}

      <p>Đọc chậm không phải là đọc một cách uể oải. Đó là sự cho phép bản thân dừng lại ở cuối một đoạn văn đẹp, gấp nhẹ trang sách lại trên ngón tay trỏ, và nhìn ra ngoài hiên nhà vài phút để ý tưởng ấy kịp lắng xuống tầng sâu của ký ức.</p>
      <blockquote>
        “Chúng ta không đọc để đi tới trang cuối cùng; chúng ta đọc để những câu chữ trên đường đi kịp làm thay đổi cách ta nhìn thế giới.”
      </blockquote>
      <div class="leaf-ornament" aria-hidden="true">🌿</div>
      <h2>Giữ một góc tĩnh lặng trên không gian số</h2>
      <p>Một góc đọc lý tưởng chẳng cần kệ gỗ cầu kỳ hay ánh đèn đắt tiền. Đôi khi chỉ cần một trang giấy màu nắng dịu mắt, không có thông báo bật lên ở góc màn hình, và một khoảng thời gian ba mươi phút hoàn toàn thuộc về riêng bạn.</p>
    `
  },
  {
    id: 'it-cong-cu-hon-chieu-sau-nhieu-hon',
    title: 'Ít công cụ hơn, chiều sâu nhiều hơn',
    excerpt: 'Hành trình tinh giản bộ công cụ ghi chép hằng ngày để dành trọn năng lượng cho việc suy nghĩ và sáng tạo nội dung.',
    date: '14 Th12, 2025',
    archiveDate: '14 Th12',
    year: '2025',
    category: 'Sống tối giản',
    readTime: '4 phút đọc',
    tags: ['Tối giản số', 'Shell', 'Markdown'],
    languages: ['Bash'],
    content: `
      <p class="drop-cap">Có một giai đoạn tôi dành nhiều thời gian để sắp xếp các thư mục ghi chú và thử nghiệm ứng dụng mới hơn là thực sự ngồi xuống viết một bài hoàn chỉnh. Sự phức tạp của công cụ đôi khi tạo ra ảo giác rằng ta đang làm việc rất năng suất.</p>
      <p>Cuối cùng, tôi quay trở về với những tệp văn bản thuần túy và một dòng lệnh đơn giản để khởi tạo bản nháp mới mỗi sáng:</p>

      ${renderCodeBlock(
        'Bash',
        'new-note.sh',
`<span class="tok-cm">#!/usr/bin/env bash</span>
<span class="tok-cm"># Tạo nhanh một trang nháp mới kèm ngày tháng hiện tại</span>
SLUG=<span class="tok-str">"$1"</span>
DATE=$(date +%Y-%m-%d)
FILE=<span class="tok-str">"drafts/\${DATE}-\${SLUG}.md"</span>

<span class="tok-fn">printf</span> <span class="tok-str">"# Tiêu đề bài viết\\n\\nNgày viết: %s\\n\\n"</span> <span class="tok-str">"$DATE"</span> &gt; <span class="tok-str">"$FILE"</span>
<span class="tok-fn">echo</span> <span class="tok-str">"Đã mở trang giấy mới: $FILE"</span>`
      )}

      <p>Sự tối giản về mặt kỹ thuật hóa ra lại mở ra sự tự do lớn nhất cho tư duy.</p>
    `
  }
];

/* =========================================================================
   DỮ LIỆU MẪU "GÓC ẢNH" (8 BỨC ẢNH NGHỆ THUẬT KÈM EXIF & CÂU CHUYỆN)
   ========================================================================= */
const PHOTO_CATEGORIES = ['Tất cả', 'Phố phường', 'Thiên nhiên', 'Ánh sáng', 'Đời thường'];

const DEFAULT_PHOTOS = [
  {
    id: 'photo-ha-noi-nang-thu',
    title: 'Nắng sớm xuyên qua hàng sấu già',
    category: 'Ánh sáng',
    location: 'Phố Phan Đình Phùng, Hà Nội',
    date: '19 Th11, 2026',
    camera: 'Fujifilm X-T5',
    lens: '35mm',
    aperture: 'f/1.4',
    shutter: '1/640s',
    iso: 'ISO 200',
    likes: 24,
    washi: 'washi-green',
    src: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1200&h=800&q=85',
    story: 'Bảy giờ sáng cuối tuần, sau khi vừa đẩy xong một bản vá nhỏ lên Git, tôi xách máy đi bộ dọc vỉa hè lá rụng. Tia nắng đầu ngày xiên qua tán cây tạo nên những vệt sáng dịu như khung hình hoạt hình.'
  },
  {
    id: 'photo-da-lat-suong-thong',
    title: 'Thung lũng thông trong sương sớm',
    category: 'Thiên nhiên',
    location: 'Đồi chè Cầu Đất, Đà Lạt',
    date: '08 Th11, 2026',
    camera: 'Sony A7IV',
    lens: '50mm',
    aperture: 'f/2.0',
    shutter: '1/1000s',
    iso: 'ISO 100',
    likes: 31,
    washi: 'washi-gold',
    src: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&h=1120&q=85',
    story: 'Đứng co ro trong chiếc áo khoác mỏng ở độ cao hơn một nghìn mét, chờ đúng năm phút khi mây mù tách ra để lộ những tán thông xanh thẫm nối tiếp nhau.'
  },
  {
    id: 'photo-hoi-an-den-long',
    title: 'Chiều vàng bên mái ngói rêu phong',
    category: 'Phố phường',
    location: 'Phố cổ Hội An, Quảng Nam',
    date: '27 Th10, 2026',
    camera: 'Leica Q2',
    lens: '28mm',
    aperture: 'f/2.0',
    shutter: '1/250s',
    iso: 'ISO 400',
    likes: 19,
    washi: 'washi-warm',
    src: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1200&h=820&q=85',
    story: 'Ánh hoàng hôn phủ lên những bức tường vàng ươm và giàn hoa giấy. Khoảnh khắc phố vừa lên đèn mà bầu trời vẫn còn giữ chút xanh thẫm.'
  },
  {
    id: 'photo-goc-ca-phe-sach',
    title: 'Tách cà phê phin và cuốn sổ tay',
    category: 'Đời thường',
    location: 'Quán nhỏ ngõ Tràng Tiền, Hà Nội',
    date: '15 Th10, 2026',
    camera: 'Fujifilm X100VI',
    lens: '23mm',
    aperture: 'f/2.0',
    shutter: '1/125s',
    iso: 'ISO 320',
    likes: 27,
    washi: 'washi-gold',
    src: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&h=1060&q=85',
    story: 'Mỗi khi cần vẽ sơ đồ kiến trúc hệ thống mới, tôi thường rời màn hình máy tính, tìm một góc bàn gỗ có nắng hắt vào và nghe tiếng giọt cà phê rơi chậm.'
  },
  {
    id: 'photo-ninh-binh-song-nuoc',
    title: 'Con đò nhỏ lướt qua vách núi đá',
    category: 'Thiên nhiên',
    location: 'Tràng An, Ninh Bình',
    date: '02 Th10, 2026',
    camera: 'Sony A7IV',
    lens: '35mm',
    aperture: 'f/2.8',
    shutter: '1/800s',
    iso: 'ISO 160',
    likes: 22,
    washi: 'washi-green',
    src: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&h=850&q=85',
    story: 'Mặt nước phẳng lặng như tấm gương phản chiếu những dãy núi trùng điệp. Chỉ còn tiếng mái chèo khua nước đều đặn giữa không gian rộng lớn.'
  },
  {
    id: 'photo-ga-tau-hoang-hon',
    title: 'Chuyến tàu chiều qua rặng cây xanh',
    category: 'Phố phường',
    location: 'Đèo Hải Vân, Đà Nẵng',
    date: '19 Th09, 2026',
    camera: 'Fujifilm X-T5',
    lens: '56mm',
    aperture: 'f/1.8',
    shutter: '1/1250s',
    iso: 'ISO 200',
    likes: 35,
    washi: 'washi-warm',
    src: 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1200&h=800&q=85',
    story: 'Cảm giác ngồi chờ chuyến tàu lăn bánh qua khúc cua ven biển luôn mang lại sự háo hức lạ kỳ, giống hệt những cảnh tàu chạy trên biển trong Spirited Away.'
  },
  {
    id: 'photo-cua-so-nang-chieu',
    title: 'Vệt nắng nghiêng trên hiên gỗ cũ',
    category: 'Ánh sáng',
    location: 'Bắc Hà, Lào Cai',
    date: '04 Th09, 2026',
    camera: 'Leica Q2',
    lens: '28mm',
    aperture: 'f/2.8',
    shutter: '1/400s',
    iso: 'ISO 100',
    likes: 18,
    washi: 'washi-gold',
    src: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&h=1080&q=85',
    story: 'Bốn giờ chiều, ánh sáng trở nên mềm mại và ấm màu mật ong. Tôi thích chụp những góc nhỏ bình dị nơi thời gian dường như chậm lại vài nhịp.'
  },
  {
    id: 'photo-cho-hoa-som',
    title: 'Gánh hoa cúc họa mi ngày chớm đông',
    category: 'Đời thường',
    location: 'Chợ hoa Quảng Bá, Hà Nội',
    date: '22 Th08, 2026',
    camera: 'Fujifilm X-T5',
    lens: '35mm',
    aperture: 'f/1.4',
    shutter: '1/320s',
    iso: 'ISO 640',
    likes: 29,
    washi: 'washi-green',
    src: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=960&h=960&q=85',
    story: 'Một buổi sáng dậy thật sớm để cảm nhận nhịp sống rộn ràng mà thân thương của những người bán hoa, khi cả thành phố vẫn còn đang ngái ngủ.'
  }
];
