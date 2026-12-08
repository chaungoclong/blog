/* =========================================================================
   MINIMALISM ADMIN CMS — BLOCK EDITORIAL WORKSPACE
   Supports full Minimalism blog fidelity: Drop Cap, Headings, Book Figures,
   Multi-language Code Blocks, Blockquotes, Ornaments, Bookshelf & Revisions
   ========================================================================= */

let editorDocType = 'post'; // 'post' | 'page'
let editorDraft = null;
let editorMode = 'split'; // 'edit' | 'split' | 'preview'
let editorSlugLocked = false;
let editorDirty = false;

const CODE_LANGUAGE_OPTIONS = ['Rust', 'TOML', 'Python', 'SQL', 'TypeScript', 'JavaScript', 'Go', 'Bash', 'HTML', 'CSS', 'JSON'];

function openEditor(docType, idOrNew) {
  const state = getAdminState();
  editorDocType = docType === 'page' ? 'page' : 'post';
  editorDirty = false;

  if (idOrNew === 'new') {
    editorSlugLocked = false;
    if (editorDocType === 'post') {
      const defaultCat = state.categories[0] ? state.categories[0].name : 'Tản văn & Sách';
      const today = new Date().toISOString().slice(0, 10);
      editorDraft = {
        id: 'post-' + Date.now(),
        slug: '',
        title: '',
        excerpt: '',
        date: formatVietnameseDate(today),
        archiveDate: formatArchiveDate(today),
        year: today.slice(0, 4),
        publishedAt: today,
        category: defaultCat,
        readTime: '1 phút đọc',
        tags: [],
        languages: [],
        status: 'draft',
        featuredImage: '',
        seoTitle: '',
        seoDescription: '',
        revisions: [],
        blocks: [
          { type: 'paragraph', dropCap: true, text: '' }
        ]
      };
    } else {
      editorDraft = {
        id: 'page-' + Date.now(),
        slug: '',
        title: '',
        subtitle: '',
        avatarUrl: '',
        status: 'draft',
        updatedAt: new Date().toISOString().slice(0, 10),
        bookshelf: [],
        blocks: [
          { type: 'paragraph', dropCap: true, text: '' }
        ]
      };
    }
  } else {
    const collection = editorDocType === 'post' ? state.posts : state.pages;
    const found = collection.find(item => item.id === idOrNew || item.slug === idOrNew);
    if (!found) {
      showAdminToast('Không tìm thấy nội dung cần chỉnh sửa');
      navigateAdmin(editorDocType === 'post' ? 'posts' : 'pages');
      return;
    }
    editorDraft = JSON.parse(JSON.stringify(found));
    if (!Array.isArray(editorDraft.blocks) || editorDraft.blocks.length === 0) {
      editorDraft.blocks = [{ type: 'paragraph', dropCap: true, text: '' }];
    }
    if (!Array.isArray(editorDraft.revisions)) editorDraft.revisions = [];
    if (!Array.isArray(editorDraft.tags)) editorDraft.tags = [];
    if (!Array.isArray(editorDraft.bookshelf)) editorDraft.bookshelf = [];
    editorSlugLocked = true;
  }

  renderAdmin();
}

function formatVietnameseDate(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '24 Th11, 2026';
  const [y, m, d] = isoDate.split('-');
  return `${d} Th${m}, ${y}`;
}

function formatArchiveDate(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '24 Th11';
  const [, m, d] = isoDate.split('-');
  return `${d} Th${m}`;
}

function setEditorMode(mode) {
  editorMode = mode;
  renderAdmin();
}

function updateDraftField(field, value) {
  if (!editorDraft) return;
  editorDraft[field] = value;
  editorDirty = true;

  if (field === 'title' && !editorSlugLocked && editorDraft.slug !== 'about') {
    editorDraft.slug = slugifyVietnamese(value);
    const slugEl = document.getElementById('ed-slug-input');
    if (slugEl) slugEl.value = editorDraft.slug;
  }

  if (field === 'publishedAt') {
    editorDraft.date = formatVietnameseDate(value);
    editorDraft.archiveDate = formatArchiveDate(value);
    editorDraft.year = (value || '2026').slice(0, 4);
  }

  refreshLivePreview();
}

function onSlugManualInput(value) {
  editorSlugLocked = true;
  if (editorDraft && editorDraft.slug !== 'about') {
    editorDraft.slug = slugifyVietnamese(value);
  }
  editorDirty = true;
}

function updateBlockField(index, field, value) {
  if (!editorDraft || !editorDraft.blocks[index]) return;
  editorDraft.blocks[index][field] = value;
  editorDirty = true;
  refreshLivePreview();
}

function addEditorBlock(blockType, afterIndex = null) {
  if (!editorDraft) return;
  let newBlock;
  if (blockType === 'paragraph') {
    newBlock = { type: 'paragraph', dropCap: editorDraft.blocks.length === 0, text: '' };
  } else if (blockType === 'heading') {
    newBlock = { type: 'heading', level: 2, text: '' };
  } else if (blockType === 'figure') {
    newBlock = { type: 'figure', src: '', alt: '', caption: '' };
  } else if (blockType === 'code') {
    newBlock = { type: 'code', language: 'Rust', filename: 'src/main.rs', code: '' };
  } else if (blockType === 'blockquote') {
    newBlock = { type: 'blockquote', text: '' };
  } else {
    newBlock = { type: 'ornament', symbol: '❦' };
  }

  if (afterIndex === null || afterIndex < 0 || afterIndex >= editorDraft.blocks.length) {
    editorDraft.blocks.push(newBlock);
  } else {
    editorDraft.blocks.splice(afterIndex + 1, 0, newBlock);
  }
  editorDirty = true;
  renderAdmin();
}

function moveEditorBlock(index, dir) {
  if (!editorDraft) return;
  const target = index + dir;
  if (target < 0 || target >= editorDraft.blocks.length) return;
  const [item] = editorDraft.blocks.splice(index, 1);
  editorDraft.blocks.splice(target, 0, item);
  editorDirty = true;
  renderAdmin();
}

function duplicateEditorBlock(index) {
  if (!editorDraft || !editorDraft.blocks[index]) return;
  const copy = JSON.parse(JSON.stringify(editorDraft.blocks[index]));
  if (copy.type === 'paragraph') copy.dropCap = false;
  editorDraft.blocks.splice(index + 1, 0, copy);
  editorDirty = true;
  renderAdmin();
}

function deleteEditorBlock(index) {
  if (!editorDraft) return;
  if (editorDraft.blocks.length <= 1) {
    showAdminToast('Bài viết cần giữ lại ít nhất 1 khối nội dung');
    return;
  }
  editorDraft.blocks.splice(index, 1);
  editorDirty = true;
  renderAdmin();
}

function applyInlineFormat(index, formatType) {
  const ta = document.getElementById(`block-text-${index}`);
  if (!ta || !editorDraft.blocks[index]) return;
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const val = ta.value;
  const selected = val.slice(start, end) || (formatType === 'link' ? 'liên kết' : 'văn bản');

  let replacement = selected;
  if (formatType === 'bold') replacement = `**${selected}**`;
  else if (formatType === 'italic') replacement = `*${selected}*`;
  else if (formatType === 'code') replacement = `\`${selected}\``;
  else if (formatType === 'link') replacement = `[${selected}](https://example.com)`;

  ta.value = val.slice(0, start) + replacement + val.slice(end);
  ta.focus();
  ta.setSelectionRange(start, start + replacement.length);
  updateBlockField(index, 'text', ta.value);
}

function handleCodeTab(event, index) {
  if (event.key !== 'Tab') return;
  event.preventDefault();
  const ta = event.target;
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  ta.value = ta.value.slice(0, start) + '  ' + ta.value.slice(end);
  ta.selectionStart = ta.selectionEnd = start + 2;
  updateBlockField(index, 'code', ta.value);
}

function pickMediaForBlock(index) {
  openMediaPicker(asset => {
    if (!editorDraft || !editorDraft.blocks[index]) return;
    editorDraft.blocks[index].src = asset.src;
    if (!editorDraft.blocks[index].alt) editorDraft.blocks[index].alt = asset.alt || asset.title;
    if (!editorDraft.blocks[index].caption) editorDraft.blocks[index].caption = asset.caption || asset.title;
    editorDirty = true;
    renderAdmin();
  });
}

function pickMediaForFeatured() {
  openMediaPicker(asset => {
    if (!editorDraft) return;
    if (editorDocType === 'page') editorDraft.avatarUrl = asset.src;
    else editorDraft.featuredImage = asset.src;
    editorDirty = true;
    renderAdmin();
  });
}

function addPostTagFromInput() {
  const input = document.getElementById('ed-tag-input');
  if (!input || !editorDraft) return;
  const tag = input.value.trim().replace(/^#/, '');
  if (!tag) return;
  if (!editorDraft.tags.includes(tag)) {
    editorDraft.tags.push(tag);
    // Sync into global tags list if new
    const state = getAdminState();
    if (!state.tags.some(t => t.name.toLowerCase() === tag.toLowerCase())) {
      state.tags.push({ id: 'tag-' + Date.now(), name: tag, slug: slugifyVietnamese(tag) });
      saveAdminState(state);
    }
  }
  input.value = '';
  editorDirty = true;
  renderAdmin();
}

function removePostTag(tag) {
  if (!editorDraft) return;
  editorDraft.tags = editorDraft.tags.filter(t => t !== tag);
  editorDirty = true;
  renderAdmin();
}

/* Bookshelf editor for About page */
function addBookshelfItem() {
  if (!editorDraft) return;
  if (!Array.isArray(editorDraft.bookshelf)) editorDraft.bookshelf = [];
  editorDraft.bookshelf.push({ title: 'Tên sách mới', author: 'Tác giả', status: 'Đang đọc' });
  editorDirty = true;
  renderAdmin();
}

function updateBookshelfItem(idx, field, value) {
  if (!editorDraft || !editorDraft.bookshelf[idx]) return;
  editorDraft.bookshelf[idx][field] = value;
  editorDirty = true;
}

function removeBookshelfItem(idx) {
  if (!editorDraft || !editorDraft.bookshelf) return;
  editorDraft.bookshelf.splice(idx, 1);
  editorDirty = true;
  renderAdmin();
}

function refreshLivePreview() {
  const previewEl = document.getElementById('editor-live-preview');
  const readTimeEl = document.getElementById('ed-reading-stats');
  const mins = estimateReadingMinutes(editorDraft.blocks);
  if (editorDocType === 'post') {
    editorDraft.readTime = `${mins} phút đọc`;
  }
  if (readTimeEl) {
    readTimeEl.textContent = `${mins} phút đọc · ${editorDraft.blocks.length} khối`;
  }
  if (!previewEl || !editorDraft) return;

  const bodyHtml = compileBlocksToHtml(editorDraft.blocks, { allowCopy: false });
  previewEl.innerHTML = `
    <header class="mb-7 pb-6 border-b border-hairline">
      ${
        editorDocType === 'post'
          ? `
            <div class="font-sans-ui text-xs text-secondary-book mb-2.5 flex flex-wrap items-center gap-2 tabular-nums">
              <span class="text-accent-book font-medium">${escapeHtml(editorDraft.category || 'Chưa phân loại')}</span>
              <span>·</span>
              <span>${escapeHtml(editorDraft.date || '')}</span>
              <span>·</span>
              <span>${escapeHtml(editorDraft.readTime || '1 phút đọc')}</span>
            </div>
          `
          : ''
      }
      <h1 class="font-serif-book text-2xl sm:text-[31px] font-semibold leading-[1.28] text-primary-book">
        ${escapeHtml(editorDraft.title || 'Tiêu đề đang soạn...')}
      </h1>
      ${
        editorDocType === 'page' && editorDraft.subtitle
          ? `<p class="font-sans-ui text-xs text-secondary-book mt-2">${escapeHtml(editorDraft.subtitle)}</p>`
          : ''
      }
    </header>
    <div class="prose-book text-primary-book">
      ${bodyHtml}
    </div>
  `;
}

function saveEditorDocument(targetStatus = null) {
  if (!editorDraft) return;
  if (!editorDraft.title.trim()) {
    showAdminToast('Vui lòng nhập tiêu đề trước khi lưu');
    return;
  }

  if (!editorDraft.slug) {
    editorDraft.slug = slugifyVietnamese(editorDraft.title) || 'bai-viet-' + Date.now();
  }

  if (targetStatus) {
    editorDraft.status = targetStatus;
  }

  const state = getAdminState();

  if (editorDocType === 'post') {
    const mins = estimateReadingMinutes(editorDraft.blocks);
    editorDraft.readTime = `${mins} phút đọc`;
    editorDraft.languages = extractCodeLanguages(editorDraft.blocks);
    editorDraft.id = editorDraft.slug;

    // Save revision snapshot (keep last 8)
    editorDraft.revisions = Array.isArray(editorDraft.revisions) ? editorDraft.revisions : [];
    editorDraft.revisions.unshift({
      savedAt: new Date().toLocaleString('vi-VN'),
      title: editorDraft.title,
      excerpt: editorDraft.excerpt,
      blocks: JSON.parse(JSON.stringify(editorDraft.blocks))
    });
    if (editorDraft.revisions.length > 8) editorDraft.revisions.length = 8;

    const idx = state.posts.findIndex(p => p.id === editorDraft.id || p.slug === editorDraft.slug);
    const toSave = JSON.parse(JSON.stringify(editorDraft));
    if (idx >= 0) state.posts[idx] = toSave;
    else state.posts.unshift(toSave);
  } else {
    editorDraft.updatedAt = new Date().toISOString().slice(0, 10);
    if (editorDraft.slug !== 'about') editorDraft.id = editorDraft.slug;
    const idx = state.pages.findIndex(p => p.id === editorDraft.id || p.slug === editorDraft.slug);
    const toSave = JSON.parse(JSON.stringify(editorDraft));
    if (idx >= 0) state.pages[idx] = toSave;
    else state.pages.push(toSave);
  }

  saveAdminState(state);
  editorDirty = false;
  showAdminToast(
    editorDraft.status === 'published'
      ? 'Đã xuất bản và đồng bộ sang Blog'
      : 'Đã lưu bản nháp thành công'
  );
  renderAdmin();
}

function restoreRevision(revIndex) {
  if (!editorDraft || !editorDraft.revisions || !editorDraft.revisions[revIndex]) return;
  const rev = editorDraft.revisions[revIndex];
  editorDraft.title = rev.title;
  editorDraft.excerpt = rev.excerpt || '';
  editorDraft.blocks = JSON.parse(JSON.stringify(rev.blocks || []));
  editorDirty = true;
  showAdminToast('Đã khôi phục nội dung từ phiên bản cũ');
  renderAdmin();
}

function renderBlockCard(block, idx) {
  const labels = {
    paragraph: 'Đoạn văn',
    heading: 'Tiêu đề mục',
    figure: 'Ảnh minh họa',
    code: 'Mã nguồn',
    blockquote: 'Trích dẫn',
    ornament: 'Họa tiết ngắt đoạn'
  };

  let bodyControls = '';
  if (block.type === 'paragraph') {
    bodyControls = `
      <div class="flex flex-wrap items-center gap-1.5 mb-2">
        <button type="button" onclick="applyInlineFormat(${idx}, 'bold')" class="block-icon-btn font-semibold" title="In đậm">B</button>
        <button type="button" onclick="applyInlineFormat(${idx}, 'italic')" class="block-icon-btn italic font-serif-book" title="In nghiêng">I</button>
        <button type="button" onclick="applyInlineFormat(${idx}, 'code')" class="block-icon-btn font-mono-code" title="Mã nội dòng">&lt;/&gt;</button>
        <button type="button" onclick="applyInlineFormat(${idx}, 'link')" class="block-icon-btn" title="Chèn liên kết">Link</button>
        <span class="opacity-30">|</span>
        <label class="inline-flex items-center gap-1.5 text-[11px] text-secondary-book cursor-pointer select-none">
          <input
            type="checkbox"
            ${block.dropCap ? 'checked' : ''}
            onchange="updateBlockField(${idx}, 'dropCap', this.checked)"
            class="accent-[var(--accent-color)]"
          />
          <span>Drop Cap (Chữ hoa đầu đoạn)</span>
        </label>
      </div>
      <textarea
        id="block-text-${idx}"
        rows="4"
        oninput="updateBlockField(${idx}, 'text', this.value)"
        placeholder="Viết đoạn văn... Hỗ trợ **đậm**, *nghiêng*, \`mã\` và [liên kết](https://...)"
        class="admin-textarea font-serif-book text-[15px] leading-relaxed"
      >${escapeHtml(block.text || '')}</textarea>
    `;
  } else if (block.type === 'heading') {
    bodyControls = `
      <div class="flex items-center gap-2 mb-2">
        <button type="button" onclick="updateBlockField(${idx}, 'level', 2); renderAdmin();" class="block-icon-btn ${block.level !== 3 ? 'is-active' : ''}">H2</button>
        <button type="button" onclick="updateBlockField(${idx}, 'level', 3); renderAdmin();" class="block-icon-btn ${block.level === 3 ? 'is-active' : ''}">H3</button>
      </div>
      <input
        type="text"
        value="${escapeHtml(block.text || '')}"
        oninput="updateBlockField(${idx}, 'text', this.value)"
        placeholder="Nhập tiêu đề phần..."
        class="admin-input font-serif-book text-[17px] font-semibold"
      />
    `;
  } else if (block.type === 'figure') {
    const previewUrl = sanitizeImageUrl(block.src);
    bodyControls = `
      <div class="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-3 items-start">
        <div class="aspect-[4/3] rounded-[3px] border border-hairline bg-subtle-book overflow-hidden flex items-center justify-center">
          ${
            previewUrl
              ? `<img src="${previewUrl}" alt="" class="w-full h-full object-cover" />`
              : `<span class="text-[11px] text-muted-book text-center px-2">Chưa có ảnh</span>`
          }
        </div>
        <div class="space-y-2">
          <div class="flex gap-2">
            <input
              type="url"
              value="${escapeHtml(block.src || '')}"
              oninput="updateBlockField(${idx}, 'src', this.value)"
              placeholder="Dán URL ảnh hoặc chọn từ Thư viện..."
              class="admin-input"
            />
            <button type="button" onclick="pickMediaForBlock(${idx})" class="admin-btn-secondary shrink-0">
              Chọn ảnh
            </button>
          </div>
          <input
            type="text"
            value="${escapeHtml(block.caption || '')}"
            oninput="updateBlockField(${idx}, 'caption', this.value)"
            placeholder="Chú thích in nghiêng bên dưới ảnh (ví dụ: Hình 1. ...)"
            class="admin-input font-serif-book italic"
          />
          <input
            type="text"
            value="${escapeHtml(block.alt || '')}"
            oninput="updateBlockField(${idx}, 'alt', this.value)"
            placeholder="Mô tả thay thế (Alt text)"
            class="admin-input text-xs"
          />
        </div>
      </div>
    `;
  } else if (block.type === 'code') {
    bodyControls = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-2">
        <select onchange="updateBlockField(${idx}, 'language', this.value)" class="admin-select">
          ${CODE_LANGUAGE_OPTIONS.map(lang => `<option value="${lang}" ${block.language === lang ? 'selected' : ''}>${lang}</option>`).join('')}
        </select>
        <input
          type="text"
          value="${escapeHtml(block.filename || '')}"
          oninput="updateBlockField(${idx}, 'filename', this.value)"
          placeholder="Tên tệp (ví dụ: src/parser.rs)"
          class="admin-input font-mono-code"
        />
      </div>
      <textarea
        rows="6"
        onkeydown="handleCodeTab(event, ${idx})"
        oninput="updateBlockField(${idx}, 'code', this.value)"
        placeholder="Nhập mã nguồn tại đây (hỗ trợ phím Tab)..."
        class="admin-textarea font-mono-code text-[12.5px] leading-relaxed"
      >${escapeHtml(block.code || '')}</textarea>
    `;
  } else if (block.type === 'blockquote') {
    bodyControls = `
      <textarea
        rows="3"
        oninput="updateBlockField(${idx}, 'text', this.value)"
        placeholder="“Nhập câu trích dẫn tâm đắc...”"
        class="admin-textarea font-serif-book italic text-[15px] leading-relaxed border-l-2 border-l-[var(--accent-color)]"
      >${escapeHtml(block.text || '')}</textarea>
    `;
  } else {
    bodyControls = `
      <div class="flex items-center gap-3">
        <span class="text-xs text-secondary-book">Biểu tượng ngắt đoạn:</span>
        <button type="button" onclick="updateBlockField(${idx}, 'symbol', '❦'); renderAdmin();" class="block-icon-btn px-3 py-1 ${block.symbol === '❦' ? 'is-active' : ''}">❦</button>
        <button type="button" onclick="updateBlockField(${idx}, 'symbol', '* * *'); renderAdmin();" class="block-icon-btn px-3 py-1 ${block.symbol === '* * *' ? 'is-active' : ''}">* * *</button>
        <button type="button" onclick="updateBlockField(${idx}, 'symbol', '— ✦ —'); renderAdmin();" class="block-icon-btn px-3 py-1 ${block.symbol === '— ✦ —' ? 'is-active' : ''}">— ✦ —</button>
      </div>
    `;
  }

  return `
    <div class="block-card">
      <div class="block-toolbar">
        <span class="font-medium text-accent-book uppercase tracking-wider text-[10.5px]">
          ${idx + 1}. ${labels[block.type] || block.type}
        </span>
        <div class="flex items-center gap-1">
          <button type="button" onclick="moveEditorBlock(${idx}, -1)" class="block-icon-btn" title="Đưa lên">↑</button>
          <button type="button" onclick="moveEditorBlock(${idx}, 1)" class="block-icon-btn" title="Đưa xuống">↓</button>
          <button type="button" onclick="duplicateEditorBlock(${idx})" class="block-icon-btn" title="Nhân bản">Nhân bản</button>
          <button type="button" onclick="deleteEditorBlock(${idx})" class="block-icon-btn hover:text-accent-book" title="Xóa khối">Xóa</button>
        </div>
      </div>
      <div class="p-3.5">${bodyControls}</div>
    </div>
  `;
}

function renderEditorView() {
  if (!editorDraft) return '';
  const state = getAdminState();
  const isPost = editorDocType === 'post';
  const mins = estimateReadingMinutes(editorDraft.blocks);
  const backRoute = isPost ? 'posts' : 'pages';
  const viewOnBlogHash = isPost ? `../index.html#post/${editorDraft.slug}` : (editorDraft.slug === 'about' ? '../index.html#about' : `../index.html#page/${editorDraft.slug}`);

  return `
    <div class="space-y-5 fade-in">
      <!-- Sticky Editor Action Bar -->
      <div class="admin-card p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <button type="button" onclick="navigateAdmin('${backRoute}')" class="admin-btn-secondary">
            ← Quay lại
          </button>
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="status-pill ${editorDraft.status === 'published' ? 'is-published' : 'is-draft'}">
                ${editorDraft.status === 'published' ? 'Đã xuất bản' : 'Bản nháp'}
              </span>
              <span id="ed-reading-stats" class="font-sans-ui text-xs text-secondary-book tabular-nums truncate">
                ${mins} phút đọc · ${editorDraft.blocks.length} khối
              </span>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <!-- Mode switcher -->
          <div class="inline-flex p-0.5 rounded border border-hairline bg-subtle-book font-sans-ui text-[11px]">
            <button type="button" onclick="setEditorMode('edit')" class="theme-btn px-2.5 py-1 rounded-sm ${editorMode === 'edit' ? 'is-active' : ''}">Soạn thảo</button>
            <button type="button" onclick="setEditorMode('split')" class="theme-btn px-2.5 py-1 rounded-sm hidden lg:inline-block ${editorMode === 'split' ? 'is-active' : ''}">Chia đôi</button>
            <button type="button" onclick="setEditorMode('preview')" class="theme-btn px-2.5 py-1 rounded-sm ${editorMode === 'preview' ? 'is-active' : ''}">Xem trước</button>
          </div>

          <button type="button" onclick="saveEditorDocument('draft')" class="admin-btn-secondary">
            Lưu nháp
          </button>
          <button type="button" onclick="saveEditorDocument('published')" class="admin-btn-primary">
            Xuất bản
          </button>
          ${
            editorDraft.status === 'published' && editorDraft.slug
              ? `<a href="${escapeHtml(viewOnBlogHash)}" target="_blank" rel="noopener noreferrer" class="admin-btn-secondary">Xem trên Blog ↗</a>`
              : ''
          }
        </div>
      </div>

      <!-- Workspace + Inspector -->
      <div class="editor-workspace ${editorMode !== 'preview' ? 'has-inspector' : ''}">
        <div class="editor-split-grid ${editorMode === 'split' ? 'is-split' : ''}">
          ${
            editorMode !== 'preview'
              ? `
                <div class="space-y-4 min-w-0">
                  <!-- Title & Excerpt Card -->
                  <div class="admin-card p-4 sm:p-5 space-y-3.5">
                    <div>
                      <label class="block text-[11px] font-medium uppercase tracking-wider text-secondary-book mb-1">Tiêu đề ${isPost ? 'bài viết' : 'trang'}</label>
                      <input
                        type="text"
                        value="${escapeHtml(editorDraft.title || '')}"
                        oninput="updateDraftField('title', this.value)"
                        placeholder="Nhập tiêu đề..."
                        class="admin-input font-serif-book text-xl font-semibold"
                      />
                    </div>
                    <div>
                      <label class="block text-[11px] font-medium uppercase tracking-wider text-secondary-book mb-1">Đường dẫn (Slug)</label>
                      <input
                        id="ed-slug-input"
                        type="text"
                        value="${escapeHtml(editorDraft.slug || '')}"
                        ${editorDraft.slug === 'about' ? 'readonly' : ''}
                        oninput="onSlugManualInput(this.value)"
                        placeholder="tu-dong-tao-tu-tieu-de"
                        class="admin-input font-mono-code text-xs"
                      />
                    </div>
                    ${
                      isPost
                        ? `
                          <div>
                            <label class="block text-[11px] font-medium uppercase tracking-wider text-secondary-book mb-1">Tóm tắt ngắn (Excerpt)</label>
                            <textarea
                              rows="2"
                              oninput="updateDraftField('excerpt', this.value)"
                              placeholder="Đoạn mô tả ngắn hiển thị ngoài danh sách bài viết..."
                              class="admin-textarea text-[13px]"
                            >${escapeHtml(editorDraft.excerpt || '')}</textarea>
                          </div>
                        `
                        : `
                          <div>
                            <label class="block text-[11px] font-medium uppercase tracking-wider text-secondary-book mb-1">Phụ đề trang</label>
                            <input
                              type="text"
                              value="${escapeHtml(editorDraft.subtitle || '')}"
                              oninput="updateDraftField('subtitle', this.value)"
                              placeholder="Mô tả ngắn dưới tiêu đề trang..."
                              class="admin-input text-xs"
                            />
                          </div>
                        `
                    }
                  </div>

                  <!-- Blocks Stack -->
                  <div class="space-y-3">
                    ${editorDraft.blocks.map((b, i) => renderBlockCard(b, i)).join('')}
                  </div>

                  <!-- Add Block Palette -->
                  <div class="admin-card p-3 flex flex-wrap items-center gap-2">
                    <span class="text-xs font-medium text-secondary-book mr-1">+ Thêm khối:</span>
                    <button type="button" onclick="addEditorBlock('paragraph')" class="admin-btn-secondary">Đoạn văn</button>
                    <button type="button" onclick="addEditorBlock('heading')" class="admin-btn-secondary">Tiêu đề</button>
                    <button type="button" onclick="addEditorBlock('figure')" class="admin-btn-secondary">Ảnh minh họa</button>
                    <button type="button" onclick="addEditorBlock('code')" class="admin-btn-secondary">Mã nguồn</button>
                    <button type="button" onclick="addEditorBlock('blockquote')" class="admin-btn-secondary">Trích dẫn</button>
                    <button type="button" onclick="addEditorBlock('ornament')" class="admin-btn-secondary">Họa tiết ❦</button>
                  </div>

                  ${
                    !isPost && editorDraft.slug === 'about'
                      ? `
                        <div class="admin-card p-4 sm:p-5 space-y-3">
                          <div class="flex items-center justify-between">
                            <h3 class="font-serif-book text-lg font-semibold text-primary-book">Kệ sách đang mở trên bàn</h3>
                            <button type="button" onclick="addBookshelfItem()" class="admin-btn-secondary">+ Thêm sách</button>
                          </div>
                          <div class="space-y-2.5">
                            ${(editorDraft.bookshelf || [])
                              .map(
                                (book, bi) => `
                                  <div class="grid grid-cols-1 sm:grid-cols-[1fr_1fr_110px_auto] gap-2 items-center">
                                    <input type="text" value="${escapeHtml(book.title)}" oninput="updateBookshelfItem(${bi}, 'title', this.value)" placeholder="Tên sách" class="admin-input" />
                                    <input type="text" value="${escapeHtml(book.author)}" oninput="updateBookshelfItem(${bi}, 'author', this.value)" placeholder="Tác giả" class="admin-input" />
                                    <select onchange="updateBookshelfItem(${bi}, 'status', this.value)" class="admin-select">
                                      <option value="Đang đọc" ${book.status === 'Đang đọc' ? 'selected' : ''}>Đang đọc</option>
                                      <option value="Tra cứu" ${book.status === 'Tra cứu' ? 'selected' : ''}>Tra cứu</option>
                                      <option value="Đọc lại" ${book.status === 'Đọc lại' ? 'selected' : ''}>Đọc lại</option>
                                    </select>
                                    <button type="button" onclick="removeBookshelfItem(${bi})" class="admin-btn-secondary text-accent-book">Xóa</button>
                                  </div>
                                `
                              )
                              .join('')}
                          </div>
                        </div>
                      `
                      : ''
                  }
                </div>
              `
              : ''
          }

          ${
            editorMode !== 'edit'
              ? `
                <div class="${editorMode === 'preview' ? 'max-w-[680px] mx-auto w-full' : 'min-w-0'}">
                  <div class="text-[11px] font-sans-ui uppercase tracking-wider text-secondary-book mb-2">
                    Xem trước trực tiếp (.prose-book)
                  </div>
                  <div id="editor-live-preview" class="editor-preview-sheet"></div>
                </div>
              `
              : ''
          }
        </div>

        ${
          editorMode !== 'preview'
            ? `
              <aside class="space-y-4">
                ${
                  isPost
                    ? `
                      <div class="admin-card p-4 space-y-3.5">
                        <h3 class="font-sans-ui text-xs font-semibold uppercase tracking-wider text-secondary-book">Thông tin xuất bản</h3>
                        <div>
                          <label class="block text-xs text-secondary-book mb-1">Chuyên mục</label>
                          <select onchange="updateDraftField('category', this.value)" class="admin-select">
                            ${state.categories.map(c => `<option value="${escapeHtml(c.name)}" ${editorDraft.category === c.name ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
                          </select>
                        </div>
                        <div>
                          <label class="block text-xs text-secondary-book mb-1">Ngày xuất bản</label>
                          <input type="date" value="${escapeHtml(editorDraft.publishedAt || '2026-11-24')}" oninput="updateDraftField('publishedAt', this.value)" class="admin-input" />
                        </div>
                        <div>
                          <label class="block text-xs text-secondary-book mb-1">Thẻ (Tags)</label>
                          <div class="flex flex-wrap gap-1.5 mb-2">
                            ${(editorDraft.tags || [])
                              .map(
                                t => `
                                  <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-subtle-book border border-hairline text-xs">
                                    #${escapeHtml(t)}
                                    <button type="button" onclick="removePostTag('${escapeHtml(t)}')" class="text-muted-book hover:text-accent-book" aria-label="Gỡ thẻ">×</button>
                                  </span>
                                `
                              )
                              .join('')}
                          </div>
                          <div class="flex gap-1.5">
                            <input id="ed-tag-input" type="text" placeholder="Thêm thẻ..." onkeydown="if(event.key==='Enter'){event.preventDefault();addPostTagFromInput();}" class="admin-input" />
                            <button type="button" onclick="addPostTagFromInput()" class="admin-btn-secondary shrink-0">Thêm</button>
                          </div>
                        </div>
                      </div>
                    `
                    : ''
                }

                <!-- Featured / Avatar Image -->
                <div class="admin-card p-4 space-y-3">
                  <div class="flex items-center justify-between">
                    <h3 class="font-sans-ui text-xs font-semibold uppercase tracking-wider text-secondary-book">
                      ${isPost ? 'Ảnh đại diện bài viết' : 'Ảnh trang'}
                    </h3>
                    <button type="button" onclick="pickMediaForFeatured()" class="text-xs text-accent-book hover:underline">Chọn từ Media</button>
                  </div>
                  ${
                    sanitizeImageUrl(isPost ? editorDraft.featuredImage : editorDraft.avatarUrl)
                      ? `<img src="${sanitizeImageUrl(isPost ? editorDraft.featuredImage : editorDraft.avatarUrl)}" alt="" class="w-full h-32 object-cover rounded border border-hairline" />`
                      : `<div class="h-24 rounded border border-dashed border-hairline bg-subtle-book flex items-center justify-center text-xs text-muted-book">Chưa chọn ảnh</div>`
                  }
                  <input
                    type="url"
                    value="${escapeHtml((isPost ? editorDraft.featuredImage : editorDraft.avatarUrl) || '')}"
                    oninput="updateDraftField('${isPost ? 'featuredImage' : 'avatarUrl'}', this.value)"
                    placeholder="Hoặc dán URL ảnh..."
                    class="admin-input text-xs"
                  />
                </div>

                ${
                  isPost
                    ? `
                      <div class="admin-card p-4 space-y-3">
                        <h3 class="font-sans-ui text-xs font-semibold uppercase tracking-wider text-secondary-book">Tối ưu tìm kiếm (SEO)</h3>
                        <div>
                          <label class="block text-xs text-secondary-book mb-1">SEO Title</label>
                          <input type="text" value="${escapeHtml(editorDraft.seoTitle || '')}" oninput="updateDraftField('seoTitle', this.value)" placeholder="Để trống sẽ dùng tiêu đề chính" class="admin-input" />
                        </div>
                        <div>
                          <label class="block text-xs text-secondary-book mb-1">SEO Description</label>
                          <textarea rows="2" oninput="updateDraftField('seoDescription', this.value)" placeholder="Mô tả hiển thị trên công cụ tìm kiếm..." class="admin-textarea">${escapeHtml(editorDraft.seoDescription || '')}</textarea>
                        </div>
                      </div>

                      <div class="admin-card p-4 space-y-2.5">
                        <h3 class="font-sans-ui text-xs font-semibold uppercase tracking-wider text-secondary-book">
                          Lịch sử phiên bản (${(editorDraft.revisions || []).length})
                        </h3>
                        ${
                          (editorDraft.revisions || []).length === 0
                            ? `<p class="text-xs text-muted-book italic">Chưa có bản lưu lịch sử nào.</p>`
                            : `
                              <ul class="space-y-2">
                                ${editorDraft.revisions
                                  .map(
                                    (rev, ri) => `
                                      <li class="flex items-center justify-between gap-2 text-xs border-b border-hairline pb-1.5">
                                        <span class="text-secondary-book truncate tabular-nums">${escapeHtml(rev.savedAt)}</span>
                                        <button type="button" onclick="restoreRevision(${ri})" class="text-accent-book hover:underline shrink-0">Khôi phục</button>
                                      </li>
                                    `
                                  )
                                  .join('')}
                              </ul>
                            `
                        }
                      </div>
                    `
                    : ''
                }
              </aside>
            `
            : ''
        }
      </div>
    </div>
  `;
}
