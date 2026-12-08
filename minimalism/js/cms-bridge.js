/* =========================================================================
   MINIMALISM CMS BRIDGE — SHARED STORE, COMPILER & HELPERS
   Used by both the public Minimalism Blog (../index.html) and Admin CMS
   ========================================================================= */

const CMS_STORAGE_KEY = 'minimalism-cms-store-v1';

/**
 * Thoát ký tự HTML đặc biệt để chống XSS.
 */
function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Chỉ cho phép URL ảnh hợp lệ (http/https hoặc data:image/*).
 */
function sanitizeImageUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  if (/^data:image\/(png|jpe?g|webp|gif|avif);base64,[a-zA-Z0-9+/=]+$/i.test(raw)) {
    return raw;
  }
  try {
    const base = typeof window !== 'undefined' && window.location ? window.location.origin : 'https://example.com';
    const parsed = new URL(raw, base);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch (e) {
    return '';
  }
  return '';
}

/**
 * Chuyển tiêu đề tiếng Việt có dấu thành slug URL sạch sẽ.
 */
function slugifyVietnamese(text) {
  return String(text || '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

/**
 * Định dạng inline Markdown an toàn: `code`, **bold**, *italic*, [label](https://...).
 */
function renderInlineMarkdown(text) {
  let safe = escapeHtml(text || '');

  // Inline code: `...`
  safe = safe.replace(/`([^`\n]+)`/g, (_, code) => `<code>${code}</code>`);

  // Links: [text](https://...)
  safe = safe.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) => {
    return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="underline underline-offset-4 decoration-stone-500/40 hover:text-accent-book transition-colors">${label}</a>`;
  });

  // Bold: **...**
  safe = safe.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');

  // Italic: *...*
  safe = safe.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

  return safe;
}

/**
 * Bộ tô sáng cú pháp nhẹ không phụ thuộc thư viện ngoài, đồng bộ token màu giấy cổ.
 */
function highlightCode(rawCode, langLabel) {
  const code = String(rawCode || '');
  const lang = String(langLabel || '').toLowerCase();

  const keywordsByLang = {
    rust: ['use', 'pub', 'struct', 'fn', 'let', 'mut', 'impl', 'enum', 'match', 'if', 'else', 'return', 'for', 'in', 'mod', 'crate', 'const', 'type', 'where', 'async', 'await'],
    python: ['import', 'from', 'def', 'class', 'with', 'as', 'for', 'in', 'if', 'elif', 'else', 'return', 'None', 'True', 'False', 'try', 'except', 'async', 'await', 'yield'],
    sql: ['CREATE', 'VIRTUAL', 'TABLE', 'IF', 'NOT', 'EXISTS', 'USING', 'SELECT', 'FROM', 'WHERE', 'MATCH', 'ORDER', 'BY', 'LIMIT', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'DELETE', 'JOIN', 'ON', 'AND', 'OR', 'AS'],
    typescript: ['export', 'import', 'from', 'type', 'interface', 'const', 'let', 'var', 'function', 'return', 'if', 'else', 'void', 'async', 'await', 'class', 'extends', 'implements'],
    javascript: ['export', 'import', 'from', 'const', 'let', 'var', 'function', 'return', 'if', 'else', 'async', 'await', 'class', 'new', 'try', 'catch'],
    go: ['package', 'import', 'type', 'struct', 'interface', 'func', 'return', 'if', 'else', 'for', 'range', 'var', 'const', 'go', 'defer', 'select', 'case'],
    bash: ['if', 'then', 'else', 'fi', 'for', 'do', 'done', 'case', 'esac', 'function', 'export', 'local', 'return'],
    toml: ['true', 'false'],
    json: ['true', 'false', 'null']
  };

  const types = new Set(['String', 'usize', 'str', 'Option', 'Result', 'Record', 'PostMeta', 'PaperTheme', 'ThemePalette', 'Article', 'int', 'string', 'bool', 'None', 'Path']);
  const kws = new Set(keywordsByLang[lang] || []);

  // Tokenize comments, strings, numbers, words safely
  const tokenRegex = /(#[^\n]*|\/\/[^\n]*|--[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`[^`]*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

  let out = '';
  let lastIdx = 0;
  let match;

  while ((match = tokenRegex.exec(code)) !== null) {
    if (match.index > lastIdx) {
      out += escapeHtml(code.slice(lastIdx, match.index));
    }
    const tok = match[0];

    if (tok.startsWith('//') || tok.startsWith('--') || tok.startsWith('/*') || (tok.startsWith('#') && !tok.startsWith('#!'))) {
      out += `<span class="tok-cm">${escapeHtml(tok)}</span>`;
    } else if (tok.startsWith('#!')) {
      out += `<span class="tok-cm">${escapeHtml(tok)}</span>`;
    } else if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith('`')) {
      out += `<span class="tok-str">${escapeHtml(tok)}</span>`;
    } else if (/^\d/.test(tok)) {
      out += `<span class="tok-num">${escapeHtml(tok)}</span>`;
    } else if (kws.has(tok) || (lang === 'sql' && kws.has(tok.toUpperCase()))) {
      out += `<span class="tok-kw">${escapeHtml(tok)}</span>`;
    } else if (types.has(tok)) {
      out += `<span class="tok-tp">${escapeHtml(tok)}</span>`;
    } else {
      // Check if followed by '(' -> function call/declaration
      const nextChar = code[tokenRegex.lastIndex];
      if (nextChar === '(') {
        out += `<span class="tok-fn">${escapeHtml(tok)}</span>`;
      } else {
        out += escapeHtml(tok);
      }
    }
    lastIdx = tokenRegex.lastIndex;
  }

  if (lastIdx < code.length) {
    out += escapeHtml(code.slice(lastIdx));
  }
  return out;
}

/**
 * Tạo khối ảnh minh họa sách in có khung viền giấy và chú thích in nghiêng.
 */
function renderFigure(src, fallbackText, caption) {
  const fallbackUrl =
    'https://placehold.co/800x460/E6DCC8/5E5142?text=' + encodeURIComponent(fallbackText || 'Minh họa');
  const safeSrc = sanitizeImageUrl(src) || fallbackUrl;
  return `
    <figure class="book-figure">
      <div class="book-figure-frame">
        <img
          src="${safeSrc}"
          onerror="this.onerror=null; this.src='${fallbackUrl}';"
          alt="${escapeHtml(caption || fallbackText || '')}"
          loading="lazy"
        />
      </div>
      ${caption ? `<figcaption class="book-figcaption">${escapeHtml(caption)}</figcaption>` : ''}
    </figure>
  `;
}

/**
 * Tạo khung code block đa ngôn ngữ với thanh tiêu đề & nút sao chép.
 */
function renderCodeBlock(langLabel, fileName, highlightedHtml, allowCopy = true) {
  const uid = 'code_' + Math.random().toString(36).slice(2, 9);
  return `
    <div class="code-wrapper">
      <div class="code-header">
        <div class="flex items-center gap-2 min-w-0">
          <span class="font-medium text-accent-book uppercase tracking-wider text-[10.5px] shrink-0">${escapeHtml(langLabel || 'Code')}</span>
          ${fileName ? `<span class="opacity-40 shrink-0">·</span><span class="font-mono-code text-[11px] truncate">${escapeHtml(fileName)}</span>` : ''}
        </div>
        ${
          allowCopy
            ? `
              <button
                type="button"
                onclick="copyCodeBlock('${uid}', this)"
                class="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded border border-hairline bg-[var(--bg-paper)] hover:text-primary-book transition-colors text-[11px] font-medium"
                title="Sao chép đoạn mã"
              >
                <svg class="w-3 h-3 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                <span>Sao chép</span>
              </button>
            `
            : ''
        }
      </div>
      <pre id="${uid}"><code>${highlightedHtml}</code></pre>
    </div>
  `;
}

/**
 * Biên dịch mảng blocks có cấu trúc thành HTML chuẩn sách in (.prose-book).
 */
function compileBlocksToHtml(blocks, options = {}) {
  const list = Array.isArray(blocks) ? blocks : [];
  const allowCopy = options.allowCopy !== false;

  return list
    .map(block => {
      if (!block || !block.type) return '';

      if (block.type === 'paragraph') {
        const cls = block.dropCap ? ' class="drop-cap"' : '';
        return `<p${cls}>${renderInlineMarkdown(block.text || '')}</p>`;
      }

      if (block.type === 'heading') {
        const level = block.level === 3 ? 'h3' : 'h2';
        return `<${level}>${escapeHtml(block.text || '')}</${level}>`;
      }

      if (block.type === 'figure') {
        return renderFigure(block.src || '', block.alt || block.caption || 'Hình minh họa', block.caption || '');
      }

      if (block.type === 'code') {
        const highlighted = highlightCode(block.code || '', block.language || '');
        return renderCodeBlock(block.language || 'Text', block.filename || '', highlighted, allowCopy);
      }

      if (block.type === 'blockquote') {
        return `<blockquote>${renderInlineMarkdown(block.text || '')}</blockquote>`;
      }

      if (block.type === 'ornament') {
        const sym = escapeHtml(block.symbol || '❦');
        return `<div class="book-ornament" aria-hidden="true">${sym}</div>`;
      }

      return '';
    })
    .join('\n');
}

/**
 * Tính thời gian đọc ước lượng (220 từ/phút).
 */
function estimateReadingMinutes(blocks) {
  const list = Array.isArray(blocks) ? blocks : [];
  let words = 0;
  list.forEach(b => {
    const txt = [b.text, b.caption, b.code].filter(Boolean).join(' ');
    words += txt.trim() ? txt.trim().split(/\s+/).length : 0;
  });
  return Math.max(1, Math.round(words / 220));
}

/**
 * Trích xuất danh sách ngôn ngữ lập trình từ các code block.
 */
function extractCodeLanguages(blocks) {
  const langs = [];
  (Array.isArray(blocks) ? blocks : []).forEach(b => {
    if (b && b.type === 'code' && b.language) {
      const clean = b.language.trim();
      if (clean && !langs.includes(clean)) langs.push(clean);
    }
  });
  return langs;
}

/**
 * Định dạng chuỗi thông số EXIF gọn gàng.
 */
function formatExifLine(photo) {
  return [photo.camera, photo.lens, photo.aperture, photo.shutter, photo.iso]
    .filter(Boolean)
    .join(' · ');
}

/* =========================================================================
   KHỞI TẠO DỮ LIỆU CMS MẶC ĐỊNH
   ========================================================================= */
function createDefaultCmsState() {
  const posts = [
    {
      id: 'kien-truc-blog-tinh-voi-rust-va-markdown',
      slug: 'kien-truc-blog-tinh-voi-rust-va-markdown',
      title: 'Xây dựng bộ máy xuất bản blog tĩnh bằng Rust và tư duy tối giản',
      excerpt: 'Một trình biên dịch Markdown nhỏ gọn viết bằng Rust giúp biến những tệp văn bản thuần túy thành các trang sách điện tử tải tức thì trong vài mili-giây.',
      date: '24 Th11, 2026',
      archiveDate: '24 Th11',
      year: '2026',
      publishedAt: '2026-11-24',
      category: 'Kỹ thuật & Chữ nghĩa',
      readTime: '7 phút đọc',
      tags: ['Rust', 'Markdown', 'Static Site', 'Tối giản'],
      languages: ['Rust', 'TOML'],
      status: 'published',
      featuredImage: 'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=1000&q=80',
      seoTitle: '',
      seoDescription: '',
      revisions: [],
      blocks: [
        {
          type: 'paragraph',
          dropCap: true,
          text: 'Khi xây dựng một ngôi nhà cho những con chữ, tôi luôn tự hỏi: liệu chúng ta có thực sự cần hàng trăm megabyte thư viện JavaScript chỉ để hiển thị vài trang văn bản tĩnh? Câu trả lời đưa tôi quay trở về với những công cụ biên dịch gọn nhẹ, nơi tốc độ và sự bền bỉ được đặt lên hàng đầu.'
        },
        {
          type: 'figure',
          src: 'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=1000&q=80',
          alt: 'Những cuốn sách mở trên bàn gỗ',
          caption: 'Hình 1. Một cấu trúc dữ liệu sạch sẽ cũng giống như việc sắp xếp ngăn nắp những cuốn sách trên giá gỗ.'
        },
        {
          type: 'paragraph',
          dropCap: false,
          text: 'Ý tưởng cốt lõi rất giản đơn: mỗi bài viết là một tệp `.md` nằm trong thư mục lưu trữ. Trình biên dịch viết bằng **Rust** sẽ đọc phần siêu dữ liệu (Frontmatter), tính toán thời gian đọc dựa trên số từ tiếng Việt, rồi kết xuất thành HTML tĩnh.'
        },
        {
          type: 'code',
          language: 'Rust',
          filename: 'src/parser.rs',
          code: `use std::fs;\nuse std::path::Path;\n\n/// Cấu trúc đại diện cho một trang viết trên blog\npub struct Article {\n    pub title: String,\n    pub reading_minutes: usize,\n    pub body_html: String,\n}\n\npub fn estimate_reading_time(content: &str) -> usize {\n    let word_count = content.split_whitespace().count();\n    // Tốc độ đọc trung bình khoảng 220 từ mỗi phút\n    (word_count / 220).max(1)\n}`
        },
        {
          type: 'blockquote',
          text: '“Mã nguồn đẹp là mã nguồn mà mười năm sau mở lại, ta vẫn có thể đọc hiểu như đang đọc một đoạn văn xuôi mạch lạc.”'
        },
        {
          type: 'ornament',
          symbol: '* * *'
        },
        {
          type: 'heading',
          level: 2,
          text: 'Tách biệt nội dung khỏi hình thức trình bày'
        },
        {
          type: 'paragraph',
          dropCap: false,
          text: 'Nhờ lưu trữ toàn bộ bài viết dưới dạng văn bản thuần, bạn có thể dễ dàng sao lưu trên Git hoặc đổi sang bất kỳ giao diện nào trong tương lai mà không bao giờ lo mất dữ liệu.'
        },
        {
          type: 'code',
          language: 'TOML',
          filename: 'content/bai-viet-dau-tien.toml',
          code: `# Siêu dữ liệu gọn nhẹ cho từng bài viết\ntitle = "Mùi giấy cũ và thói quen đọc chậm"\npublished_at = "2026-11-22"\npaper_tone = "antique"\ntags = ["Sách", "Đọc chậm"]`
        }
      ]
    },
    {
      id: 'tu-dong-hoa-ghi-chu-bang-python-va-sqlite',
      slug: 'tu-dong-hoa-ghi-chu-bang-python-va-sqlite',
      title: 'Gạn lọc tri thức từ sổ tay hằng ngày bằng Python và SQLite FTS5',
      excerpt: 'Kết hợp sức mạnh tìm kiếm toàn văn (Full-Text Search) của SQLite với vài chục dòng Python để biến kho ghi chú cá nhân thành một cuốn từ điển tra cứu tức thì.',
      date: '18 Th11, 2026',
      archiveDate: '18 Th11',
      year: '2026',
      publishedAt: '2026-11-18',
      category: 'Dữ liệu & Ghi chép',
      readTime: '6 phút đọc',
      tags: ['Python', 'SQLite', 'SQL', 'PKM'],
      languages: ['Python', 'SQL'],
      status: 'published',
      featuredImage: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1000&q=80',
      seoTitle: '',
      seoDescription: '',
      revisions: [],
      blocks: [
        {
          type: 'paragraph',
          dropCap: true,
          text: 'Sau nhiều năm ghi chép lại những trích dẫn hay từ sách và những ý tưởng chợt đến bên tách trà sáng, thư mục ghi chú của tôi đã lên tới hơn hai nghìn tệp nhỏ. Vấn đề không còn là viết thêm nữa, mà là làm sao tìm lại đúng câu chữ mình từng tâm đắc chỉ trong chớp mắt.'
        },
        {
          type: 'figure',
          src: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1000&q=80',
          alt: 'Bàn viết với sổ tay và bút mực',
          caption: 'Hình 2. Những trang sổ tay viết tay được số hóa và lập chỉ mục để tra cứu xuyên suốt nhiều năm.'
        },
        {
          type: 'paragraph',
          dropCap: false,
          text: 'Thay vì cài đặt những hệ quản trị cơ sở dữ liệu cồng kềnh, **SQLite** tích hợp sẵn bộ máy tìm kiếm toàn văn `FTS5` cho phép đánh chỉ mục hàng nghìn trang viết trong một tệp duy nhất nặng chưa tới vài megabyte.'
        },
        {
          type: 'code',
          language: 'SQL',
          filename: 'schema.sql',
          code: `-- Tạo bảng ảo FTS5 hỗ trợ tìm kiếm toàn văn cực nhanh\nCREATE VIRTUAL TABLE IF NOT EXISTS notes_index USING fts5(\n    slug,\n    title,\n    content,\n    tokenize = 'unicode61 remove_diacritics 1'\n);\n\n-- Truy vấn xếp hạng theo độ liên quan BM25\nSELECT slug, title, snippet(notes_index, 2, '[', ']', '...', 18)\nFROM notes_index\nWHERE notes_index MATCH 'giấy cổ OR typography'\nORDER BY bm25(notes_index) LIMIT 5;`
        },
        {
          type: 'paragraph',
          dropCap: false,
          text: 'Tiếp theo, một kịch bản **Python** nhỏ sẽ quét qua thư mục bài viết mỗi khi có thay đổi và cập nhật lại bảng chỉ mục này:'
        },
        {
          type: 'code',
          language: 'Python',
          filename: 'indexer.py',
          code: `import sqlite3\nfrom pathlib import Path\n\ndef sync_notes_to_sqlite(notes_dir: str, db_path: str) -> None:\n    conn = sqlite3.connect(db_path)\n    with conn:\n        conn.execute("DELETE FROM notes_index")\n        for md_file in Path(notes_dir).glob("*.md"):\n            text = md_file.read_text(encoding="utf-8")\n            title = text.splitlines()[0].lstrip("# ")\n            conn.execute(\n                "INSERT INTO notes_index (slug, title, content) VALUES (?, ?, ?)",\n                (md_file.stem, title, text),\n            )\n    conn.close()`
        },
        {
          type: 'ornament',
          symbol: '❦'
        },
        {
          type: 'paragraph',
          dropCap: false,
          text: 'Chỉ với chưa đầy ba mươi dòng mã, kho lưu trữ cá nhân đã có khả năng tìm kiếm không dấu lẫn có dấu mượt mà như một cuốn mục lục thư viện cổ điển.'
        }
      ]
    },
    {
      id: 'xay-dung-api-doc-sach-voi-go-va-typescript',
      slug: 'xay-dung-api-doc-sach-voi-go-va-typescript',
      title: 'Thiết kế giao diện đọc sách bằng TypeScript và dịch vụ Go siêu nhẹ',
      excerpt: 'Cách kết hợp sự chặt chẽ của TypeScript ở tầng hiển thị và tính đồng thời gọn gàng của Go ở tầng máy chủ để phục vụ trải nghiệm đọc không độ trễ.',
      date: '11 Th11, 2026',
      archiveDate: '11 Th11',
      year: '2026',
      publishedAt: '2026-11-11',
      category: 'Phát triển Web',
      readTime: '6 phút đọc',
      tags: ['TypeScript', 'Go', 'Typography', 'UI'],
      languages: ['TypeScript', 'Go'],
      status: 'published',
      featuredImage: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1000&q=80',
      seoTitle: '',
      seoDescription: '',
      revisions: [],
      blocks: [
        {
          type: 'paragraph',
          dropCap: true,
          text: 'Một giao diện blog mang hơi hướng sách in đòi hỏi sự chăm chút tỉ mỉ ở từng chi tiết nhỏ: từ việc ghi nhớ tông màu giấy người đọc ưa thích, cho tới việc tải trước bài viết kế tiếp để thao tác lật trang diễn ra liền mạch.'
        },
        {
          type: 'figure',
          src: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1000&q=80',
          alt: 'Không gian thư viện cổ kính yên tĩnh',
          caption: 'Hình 3. Ánh sáng ấm và bố cục rõ ràng giúp đôi mắt thư giãn suốt hàng giờ đọc liên tục.'
        },
        {
          type: 'paragraph',
          dropCap: false,
          text: 'Ở phía trình duyệt, chúng ta dùng **TypeScript** để định nghĩa rõ ràng các sắc độ giấy và áp dụng biến CSS một cách an toàn kiểu dữ liệu:'
        },
        {
          type: 'code',
          language: 'TypeScript',
          filename: 'themeManager.ts',
          code: `export type PaperTheme = 'antique' | 'ivory' | 'dark';\n\ninterface ThemePalette {\n  paper: string;\n  ink: string;\n  accent: string;\n}\n\nconst PALETTES: Record<PaperTheme, ThemePalette> = {\n  antique: { paper: '#EFE6D5', ink: '#2A2118', accent: '#8B3A2B' },\n  ivory:   { paper: '#FAF9F6', ink: '#1C1B18', accent: '#8B3A2B' },\n  dark:    { paper: '#181715', ink: '#E8E3DA', accent: '#D4856C' },\n};\n\nexport function applyPaperTheme(theme: PaperTheme): void {\n  document.documentElement.dataset.theme = theme;\n  localStorage.setItem('minimalism-blog-theme', theme);\n}`
        },
        {
          type: 'paragraph',
          dropCap: false,
          text: 'Trong khi đó, ở tầng máy chủ phân phối nội dung RSS và danh sách bài viết, một HTTP handler viết bằng **Go** chỉ tiêu tốn vài megabyte RAM:'
        },
        {
          type: 'code',
          language: 'Go',
          filename: 'cmd/server/main.go',
          code: `package main\n\nimport (\n\t"encoding/json"\n\t"net/http"\n)\n\ntype PostMeta struct {\n\tSlug     string \`json:"slug"\`\n\tTitle    string \`json:"title"\`\n\tReadTime int    \`json:"read_time"\`\n}\n\nfunc postsHandler(w http.ResponseWriter, r *http.Request) {\n\tw.Header().Set("Content-Type", "application/json; charset=utf-8")\n\tw.Header().Set("Cache-Control", "public, max-age=3600")\n\tjson.NewEncoder(w).Encode(loadPublishedPosts())\n}`
        }
      ]
    },
    {
      id: 'mui-giay-cu-va-thoi-quen-doc-cham',
      slug: 'mui-giay-cu-va-thoi-quen-doc-cham',
      title: 'Mùi giấy cũ và thói quen đọc chậm giữa những ngày vội vã',
      excerpt: 'Có những trang sách ngả màu vàng nâu không chỉ lưu giữ con chữ của tác giả, mà còn giữ lại cả nhịp thở khoan thai của một thời chưa có tiếng chuông thông báo.',
      date: '02 Th11, 2026',
      archiveDate: '02 Th11',
      year: '2026',
      publishedAt: '2026-11-02',
      category: 'Tản văn & Sách',
      readTime: '5 phút đọc',
      tags: ['Giấy cũ', 'Đọc chậm', 'Tĩnh lặng'],
      languages: [],
      status: 'published',
      featuredImage: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1000&q=80',
      seoTitle: '',
      seoDescription: '',
      revisions: [],
      blocks: [
        {
          type: 'paragraph',
          dropCap: true,
          text: 'Mỗi lần mở một cuốn sách cũ được in từ vài thập kỷ trước, điều chạm tới ta đầu tiên không phải là nội dung của chương mở đầu, mà là sắc vàng ngà trầm ấm của mặt giấy cùng mùi thơm dịu của mực in đã đi qua năm tháng. Sắc giấy ấy không chói lòa như màn hình điện tử; nó dịu dàng nâng đỡ ánh nhìn, mời gọi người đọc chậm lại ngay từ dòng đầu tiên.'
        },
        {
          type: 'figure',
          src: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1000&q=80',
          alt: 'Chồng sách cũ ngả màu thời gian',
          caption: 'Hình 4. Sắc vàng ngà tự nhiên của những trang sách lâu năm mang lại cảm giác bình yên lạ kỳ.'
        },
        {
          type: 'paragraph',
          dropCap: false,
          text: 'Đọc chậm không phải là đọc một cách uể oải. Đó là sự cho phép bản thân dừng lại ở cuối một đoạn văn đẹp, gấp nhẹ trang sách lại trên ngón tay trỏ, và nhìn ra ngoài hiên nhà vài phút để ý tưởng ấy kịp lắng xuống tầng sâu của ký ức.'
        },
        {
          type: 'blockquote',
          text: '“Chúng ta không đọc để đi tới trang cuối cùng; chúng ta đọc để những câu chữ trên đường đi kịp làm thay đổi cách ta nhìn thế giới.”'
        },
        {
          type: 'ornament',
          symbol: '❦'
        },
        {
          type: 'heading',
          level: 2,
          text: 'Giữ một góc tĩnh lặng trên không gian số'
        },
        {
          type: 'paragraph',
          dropCap: false,
          text: 'Một góc đọc lý tưởng chẳng cần kệ gỗ cầu kỳ hay ánh đèn đắt tiền. Đôi khi chỉ cần một trang giấy màu ngà cổ dịu mắt, không có thông báo bật lên ở góc màn hình, và một khoảng thời gian ba mươi phút hoàn toàn thuộc về riêng bạn.'
        }
      ]
    },
    {
      id: 'it-cong-cu-hon-chieu-sau-nhieu-hon',
      slug: 'it-cong-cu-hon-chieu-sau-nhieu-hon',
      title: 'Ít công cụ hơn, chiều sâu nhiều hơn',
      excerpt: 'Hành trình tinh giản bộ công cụ ghi chép hằng ngày để dành trọn năng lượng cho việc suy nghĩ và sáng tạo nội dung.',
      date: '14 Th12, 2025',
      archiveDate: '14 Th12',
      year: '2025',
      publishedAt: '2025-12-14',
      category: 'Sống tối giản',
      readTime: '4 phút đọc',
      tags: ['Tối giản số', 'Shell', 'Markdown'],
      languages: ['Bash'],
      status: 'published',
      featuredImage: '',
      seoTitle: '',
      seoDescription: '',
      revisions: [],
      blocks: [
        {
          type: 'paragraph',
          dropCap: true,
          text: 'Có một giai đoạn tôi dành nhiều thời gian để sắp xếp các thư mục ghi chú và thử nghiệm ứng dụng mới hơn là thực sự ngồi xuống viết một bài hoàn chỉnh. Sự phức tạp của công cụ đôi khi tạo ra ảo giác rằng ta đang làm việc rất năng suất.'
        },
        {
          type: 'paragraph',
          dropCap: false,
          text: 'Cuối cùng, tôi quay trở về với những tệp văn bản thuần túy và một dòng lệnh đơn giản để khởi tạo bản nháp mới mỗi sáng:'
        },
        {
          type: 'code',
          language: 'Bash',
          filename: 'new-note.sh',
          code: `#!/usr/bin/env bash\n# Tạo nhanh một trang nháp mới kèm ngày tháng hiện tại\nSLUG="$1"\nDATE=$(date +%Y-%m-%d)\nFILE="drafts/\${DATE}-\${SLUG}.md"\n\nprintf "# Tiêu đề bài viết\\n\\nNgày viết: %s\\n\\n" "$DATE" > "$FILE"\necho "Đã mở trang giấy mới: $FILE"`
        },
        {
          type: 'paragraph',
          dropCap: false,
          text: 'Sự tối giản về mặt kỹ thuật hóa ra lại mở ra sự tự do lớn nhất cho tư duy.'
        }
      ]
    }
  ];

  const pages = [
    {
      id: 'about',
      slug: 'about',
      title: 'Đôi dòng ngỏ cùng bạn đọc',
      subtitle: 'Người giữ trang · Viết code, chụp ảnh & tản văn từ một góc nhỏ nhiều nắng',
      avatarUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=300&q=80',
      status: 'published',
      updatedAt: '2026-11-20',
      bookshelf: [
        { title: 'The Elements of Typographic Style', author: 'Robert Bringhurst', status: 'Đang đọc' },
        { title: 'Designing Data-Intensive Applications', author: 'Martin Kleppmann', status: 'Tra cứu' },
        { title: 'Vang bóng một thời', author: 'Nguyễn Tuân', status: 'Đọc lại' }
      ],
      blocks: [
        {
          type: 'paragraph',
          dropCap: true,
          text: 'Xin chào, cảm ơn bạn đã ghé thăm góc nhỏ này. Tôi lập nên trang blog này với một mong muốn giản dị: có một nơi trên Internet không bị chi phối bởi thuật toán, nơi cả những dòng tản văn, những đoạn mã nguồn và những khung hình đời thường đều được trình bày sạch sẽ và ấm áp như những trang sách in xưa.'
        },
        {
          type: 'paragraph',
          dropCap: false,
          text: 'Ban ngày tôi làm việc với các hệ thống phần mềm bằng Rust, Go và TypeScript; cuối tuần tôi thích mang máy ảnh đi dạo quanh phố cũ, tìm đọc những ấn bản văn học xưa và ghi chép lại những điều học được.'
        },
        {
          type: 'ornament',
          symbol: '❦'
        },
        {
          type: 'heading',
          level: 2,
          text: 'Ghi chú xuất bản (Colophon)'
        },
        {
          type: 'paragraph',
          dropCap: false,
          text: 'Trang viết được xếp chữ bằng bộ đôi serif *Newsreader* & *Lora*, kết hợp *Inter* cho chỉ mục và *JetBrains Mono* cho mã nguồn cùng thông số ảnh EXIF. Ba sắc độ giấy — Giấy cổ, Giấy ngà và Đêm — được cân chỉnh độ tương phản để bạn đọc thoải mái trong nhiều giờ liền.'
        }
      ]
    }
  ];

  const media = [
    {
      id: 'photo-ha-noi-nang-thu',
      title: 'Nắng sớm xuyên qua hàng sấu già',
      alt: 'Nắng sớm xuyên qua hàng sấu già trên phố Phan Đình Phùng',
      caption: 'Nắng sớm Hà Nội',
      category: 'Ánh sáng',
      location: 'Phố Phan Đình Phùng, Hà Nội',
      date: '19 Th11, 2026',
      camera: 'Fujifilm X-T5',
      lens: '35mm',
      aperture: 'f/1.4',
      shutter: '1/640s',
      iso: 'ISO 200',
      likes: 24,
      inGallery: true,
      src: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1200&h=800&q=85',
      story: 'Bảy giờ sáng cuối tuần, sau khi vừa đẩy xong một bản vá nhỏ lên Git, tôi xách máy đi bộ dọc vỉa hè lá rụng. Tia nắng đầu ngày xiên qua tán cây tạo nên những vệt sáng dịu nhẹ như một khung ảnh phim cũ.'
    },
    {
      id: 'photo-da-lat-suong-thong',
      title: 'Thung lũng thông trong sương sớm',
      alt: 'Rừng thông trong sương sớm Đà Lạt',
      caption: 'Sương sớm Cầu Đất',
      category: 'Thiên nhiên',
      location: 'Đồi chè Cầu Đất, Đà Lạt',
      date: '08 Th11, 2026',
      camera: 'Sony A7IV',
      lens: '50mm',
      aperture: 'f/2.0',
      shutter: '1/1000s',
      iso: 'ISO 100',
      likes: 31,
      inGallery: true,
      src: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&h=1120&q=85',
      story: 'Đứng co ro trong chiếc áo khoác mỏng ở độ cao hơn một nghìn mét, chờ đúng năm phút khi mây mù tách ra để lộ những tán thông xanh thẫm nối tiếp nhau.'
    },
    {
      id: 'photo-hoi-an-den-long',
      title: 'Chiều vàng bên mái ngói rêu phong',
      alt: 'Phố cổ Hội An lúc chiều vàng',
      caption: 'Mái ngói rêu phong Hội An',
      category: 'Phố phường',
      location: 'Phố cổ Hội An, Quảng Nam',
      date: '27 Th10, 2026',
      camera: 'Leica Q2',
      lens: '28mm',
      aperture: 'f/2.0',
      shutter: '1/250s',
      iso: 'ISO 400',
      likes: 19,
      inGallery: true,
      src: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1200&h=820&q=85',
      story: 'Ánh hoàng hôn phủ lên những bức tường vàng ươm và giàn hoa giấy. Khoảnh khắc phố vừa lên đèn mà bầu trời vẫn còn giữ chút xanh thẫm.'
    },
    {
      id: 'photo-goc-ca-phe-sach',
      title: 'Tách cà phê phin và cuốn sổ tay',
      alt: 'Tách cà phê và sổ tay bên bàn gỗ',
      caption: 'Góc bàn gỗ nhiều nắng',
      category: 'Đời thường',
      location: 'Quán nhỏ ngõ Tràng Tiền, Hà Nội',
      date: '15 Th10, 2026',
      camera: 'Fujifilm X100VI',
      lens: '23mm',
      aperture: 'f/2.0',
      shutter: '1/125s',
      iso: 'ISO 320',
      likes: 27,
      inGallery: true,
      src: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&h=1060&q=85',
      story: 'Mỗi khi cần vẽ sơ đồ kiến trúc hệ thống mới, tôi thường rời màn hình máy tính, tìm một góc bàn gỗ có nắng hắt vào và nghe tiếng giọt cà phê rơi chậm.'
    },
    {
      id: 'photo-ninh-binh-song-nuoc',
      title: 'Con đò nhỏ lướt qua vách núi đá',
      alt: 'Sông nước Tràng An Ninh Bình',
      caption: 'Sông nước Tràng An',
      category: 'Thiên nhiên',
      location: 'Tràng An, Ninh Bình',
      date: '02 Th10, 2026',
      camera: 'Sony A7IV',
      lens: '35mm',
      aperture: 'f/2.8',
      shutter: '1/800s',
      iso: 'ISO 160',
      likes: 22,
      inGallery: true,
      src: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&h=850&q=85',
      story: 'Mặt nước phẳng lặng như tấm gương phản chiếu những dãy núi trùng điệp. Chỉ còn tiếng mái chèo khua nước đều đặn giữa không gian rộng lớn.'
    },
    {
      id: 'photo-ga-tau-hoang-hon',
      title: 'Chuyến tàu chiều qua rặng cây xanh',
      alt: 'Đoàn tàu chạy qua đèo Hải Vân',
      caption: 'Đèo Hải Vân chiều muộn',
      category: 'Phố phường',
      location: 'Đèo Hải Vân, Đà Nẵng',
      date: '19 Th09, 2026',
      camera: 'Fujifilm X-T5',
      lens: '56mm',
      aperture: 'f/1.8',
      shutter: '1/1250s',
      iso: 'ISO 200',
      likes: 35,
      inGallery: true,
      src: 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1200&h=800&q=85',
      story: 'Cảm giác ngồi chờ chuyến tàu lăn bánh qua khúc cua ven biển luôn mang lại sự bình yên lạ kỳ, nơi tiếng ray sắt hòa cùng gió biển chiều muộn.'
    },
    {
      id: 'photo-cua-so-nang-chieu',
      title: 'Vệt nắng nghiêng trên hiên gỗ cũ',
      alt: 'Vệt nắng nghiêng trên hiên gỗ cũ',
      caption: 'Nắng mật ong bốn giờ chiều',
      category: 'Ánh sáng',
      location: 'Bắc Hà, Lào Cai',
      date: '04 Th09, 2026',
      camera: 'Leica Q2',
      lens: '28mm',
      aperture: 'f/2.8',
      shutter: '1/400s',
      iso: 'ISO 100',
      likes: 18,
      inGallery: true,
      src: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&h=1080&q=85',
      story: 'Bốn giờ chiều, ánh sáng trở nên mềm mại và ấm màu mật ong. Tôi thích chụp những góc nhỏ bình dị nơi thời gian dường như chậm lại vài nhịp.'
    },
    {
      id: 'photo-cho-hoa-som',
      title: 'Gánh hoa cúc họa mi ngày chớm đông',
      alt: 'Gánh hoa cúc họa mi chợ Quảng Bá',
      caption: 'Chợ hoa sớm Quảng Bá',
      category: 'Đời thường',
      location: 'Chợ hoa Quảng Bá, Hà Nội',
      date: '22 Th08, 2026',
      camera: 'Fujifilm X-T5',
      lens: '35mm',
      aperture: 'f/1.4',
      shutter: '1/320s',
      iso: 'ISO 640',
      likes: 29,
      inGallery: true,
      src: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=960&h=960&q=85',
      story: 'Một buổi sáng dậy thật sớm để cảm nhận nhịp sống rộn ràng mà thân thương của những người bán hoa, khi cả thành phố vẫn còn đang ngái ngủ.'
    },
    {
      id: 'media-books-wood',
      title: 'Những cuốn sách mở trên bàn gỗ',
      alt: 'Những cuốn sách mở trên bàn gỗ',
      caption: 'Hình 1. Sắp xếp sách trên bàn gỗ.',
      category: 'Đời thường',
      location: 'Thư phòng nhỏ',
      date: '24 Th11, 2026',
      camera: 'Fujifilm X-T5',
      lens: '35mm',
      aperture: 'f/2.8',
      shutter: '1/160s',
      iso: 'ISO 200',
      likes: 0,
      inGallery: false,
      src: 'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=1000&q=80',
      story: 'Ảnh minh họa cho bài viết kiến trúc blog tĩnh bằng Rust.'
    },
    {
      id: 'media-notebook-pen',
      title: 'Bàn viết với sổ tay và bút mực',
      alt: 'Bàn viết với sổ tay và bút mực',
      caption: 'Hình 2. Sổ tay viết tay và bút mực.',
      category: 'Đời thường',
      location: 'Bàn làm việc',
      date: '18 Th11, 2026',
      camera: 'Fujifilm X100VI',
      lens: '23mm',
      aperture: 'f/2.0',
      shutter: '1/125s',
      iso: 'ISO 400',
      likes: 0,
      inGallery: false,
      src: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1000&q=80',
      story: 'Ảnh minh họa cho bài viết ghi chú Python và SQLite FTS5.'
    },
    {
      id: 'media-library-warm',
      title: 'Không gian thư viện cổ kính yên tĩnh',
      alt: 'Không gian thư viện cổ kính yên tĩnh',
      caption: 'Hình 3. Ánh sáng ấm trong thư viện.',
      category: 'Ánh sáng',
      location: 'Thư viện cũ',
      date: '11 Th11, 2026',
      camera: 'Leica Q2',
      lens: '28mm',
      aperture: 'f/2.8',
      shutter: '1/100s',
      iso: 'ISO 400',
      likes: 0,
      inGallery: false,
      src: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1000&q=80',
      story: 'Ảnh minh họa cho bài viết giao diện đọc sách.'
    },
    {
      id: 'media-old-books',
      title: 'Chồng sách cũ ngả màu thời gian',
      alt: 'Chồng sách cũ ngả màu thời gian',
      caption: 'Hình 4. Sắc vàng ngà của sách lâu năm.',
      category: 'Đời thường',
      location: 'Góc đọc sách',
      date: '02 Th11, 2026',
      camera: 'Sony A7IV',
      lens: '50mm',
      aperture: 'f/2.0',
      shutter: '1/200s',
      iso: 'ISO 200',
      likes: 0,
      inGallery: false,
      src: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1000&q=80',
      story: 'Ảnh minh họa cho bài tản văn Mùi giấy cũ.'
    }
  ];

  const categories = [
    { id: 'cat-1', name: 'Kỹ thuật & Chữ nghĩa', slug: 'ky-thuat-chu-nghia', parentId: null, description: 'Kiến trúc phần mềm tối giản, Rust, Markdown.' },
    { id: 'cat-2', name: 'Dữ liệu & Ghi chép', slug: 'du-lieu-ghi-chep', parentId: null, description: 'Sổ tay cá nhân, SQLite và tìm kiếm tri thức.' },
    { id: 'cat-3', name: 'Phát triển Web', slug: 'phat-trien-web', parentId: null, description: 'Typography, UI đọc sách và dịch vụ Go/TS.' },
    { id: 'cat-4', name: 'Tản văn & Sách', slug: 'tan-van-sach', parentId: null, description: 'Mùi giấy cũ, nhịp đọc chậm và cảm nhận sách.' },
    { id: 'cat-5', name: 'Sống tối giản', slug: 'song-toi-gian', parentId: null, description: 'Tinh giản công cụ để giữ chiều sâu tư duy.' }
  ];

  const tags = [
    'Rust', 'Markdown', 'Static Site', 'Tối giản',
    'Python', 'SQLite', 'SQL', 'PKM',
    'TypeScript', 'Go', 'Typography', 'UI',
    'Giấy cũ', 'Đọc chậm', 'Tĩnh lặng',
    'Tối giản số', 'Shell'
  ].map((name, idx) => ({
    id: 'tag-' + (idx + 1),
    name,
    slug: slugifyVietnamese(name)
  }));

  const menus = {
    header: [
      { id: 'm-h1', label: 'Bài viết', itemType: 'route', view: 'home', url: '#home', icon: '', visible: true, newTab: false },
      { id: 'm-h2', label: 'Góc ảnh', itemType: 'route', view: 'photos', url: '#photos', icon: 'camera', visible: true, newTab: false },
      { id: 'm-h3', label: 'Lưu trữ', itemType: 'route', view: 'archive', url: '#archive', icon: '', visible: true, newTab: false },
      { id: 'm-h4', label: 'Giới thiệu', itemType: 'page', view: 'about', url: '#about', icon: '', visible: true, newTab: false }
    ],
    footer: [
      { id: 'm-f1', label: 'RSS', itemType: 'rss', view: '', url: '#rss', icon: '', visible: true, newTab: false },
      { id: 'm-f2', label: 'Thư tín', itemType: 'email', view: '', url: '#email', icon: '', visible: true, newTab: false }
    ]
  };

  const settings = {
    general: {
      siteTitle: 'Ghi chép bên hiên',
      siteSubtitle: 'Blog Giấy Cổ Tối Giản',
      tagline: 'Nơi lưu giữ những tản văn về sách cũ, ghi chép kỹ thuật tối giản và những khoảng lặng bên hiên nhà.',
      email: 'thu@ghichepbenhien.vn',
      copyright: '© 2026 Ghi chép bên hiên · In trên nền giấy ấm.'
    },
    appearance: {
      defaultTheme: 'antique',
      showPaperGrain: true,
      showReadingProgress: true,
      colophonNotes: [
        'Triện mực: Chữ xếp bằng Newsreader & Lora, giãn dòng 1.82 để mắt nghỉ ngơi.',
        'Ấn bản giấy cổ (#EFE6D5) — lấy cảm hứng từ những trang sách in nửa thế kỷ trước.',
        'Mẹo nhỏ: trong Góc ảnh bạn có thể dùng phím ← → hoặc Esc để duyệt nhanh khung hình.'
      ]
    },
    seo: {
      defaultTitle: 'Ghi Chép Bên Hiên — Blog Giấy Cổ Tối Giản',
      defaultDescription: 'Blog cá nhân về sách cũ, kỹ thuật phần mềm tối giản và nhiếp ảnh đời thường.'
    }
  };

  return {
    version: 1,
    posts,
    pages,
    media,
    categories,
    tags,
    menus,
    settings
  };
}

function loadCmsState() {
  try {
    const raw = localStorage.getItem(CMS_STORAGE_KEY);
    if (!raw) return createDefaultCmsState();
    const parsed = JSON.parse(raw);
    const def = createDefaultCmsState();
    return {
      version: 1,
      posts: Array.isArray(parsed.posts) ? parsed.posts : def.posts,
      pages: Array.isArray(parsed.pages) && parsed.pages.length ? parsed.pages : def.pages,
      media: Array.isArray(parsed.media) ? parsed.media : def.media,
      categories: Array.isArray(parsed.categories) ? parsed.categories : def.categories,
      tags: Array.isArray(parsed.tags) ? parsed.tags : def.tags,
      menus: parsed.menus && parsed.menus.header ? parsed.menus : def.menus,
      settings: parsed.settings && parsed.settings.general ? parsed.settings : def.settings
    };
  } catch (e) {
    return createDefaultCmsState();
  }
}

function saveCmsState(state) {
  try {
    localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    return false;
  }
}

function resetCmsState() {
  const def = createDefaultCmsState();
  saveCmsState(def);
  return def;
}
