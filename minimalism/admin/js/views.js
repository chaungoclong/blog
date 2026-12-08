/* =========================================================================
   MINIMALISM ADMIN CMS — VIEWS (DASHBOARD, POSTS, PAGES, MEDIA, TAXONOMIES, MENUS, SETTINGS)
   ========================================================================= */

let postSearchQuery = '';
let postStatusFilter = 'all';
let postCategoryFilter = 'all';
let pendingDeleteId = null;

let mediaSearchQuery = '';
let mediaFilterType = 'all'; // 'all' | 'gallery' | 'illustration'
let mediaViewMode = 'grid'; // 'grid' | 'list'
let inspectedMediaId = null;
let mediaPickerCallback = null;
let adminPendingUploadDataUrl = '';

let taxonomyTab = 'categories'; // 'categories' | 'tags'
let menuLocationTab = 'header'; // 'header' | 'footer'
let settingsTab = 'general'; // 'general' | 'appearance' | 'seo'

/* =========================================================================
   1. DASHBOARD
   ========================================================================= */
function renderDashboard() {
  const state = getAdminState();
  const publishedPosts = state.posts.filter(p => p.status === 'published');
  const draftPosts = state.posts.filter(p => p.status !== 'published');
  const galleryMedia = state.media.filter(m => m.inGallery !== false);

  return `
    <div class="space-y-6 fade-in">
      <!-- KPI Row -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="admin-card p-4">
          <p class="font-sans-ui text-[11px] uppercase tracking-wider text-secondary-book">Bài viết đã xuất bản</p>
          <p class="font-serif-book text-3xl font-semibold text-primary-book mt-1 tabular-nums">${publishedPosts.length}</p>
          <p class="font-sans-ui text-[11px] text-muted-book mt-1 tabular-nums">${draftPosts.length} bản nháp</p>
        </div>
        <div class="admin-card p-4">
          <p class="font-sans-ui text-[11px] uppercase tracking-wider text-secondary-book">Trang tĩnh</p>
          <p class="font-serif-book text-3xl font-semibold text-primary-book mt-1 tabular-nums">${state.pages.length}</p>
          <p class="font-sans-ui text-[11px] text-muted-book mt-1">Giới thiệu &amp; trang tùy chỉnh</p>
        </div>
        <div class="admin-card p-4">
          <p class="font-sans-ui text-[11px] uppercase tracking-wider text-secondary-book">Kho Media</p>
          <p class="font-serif-book text-3xl font-semibold text-primary-book mt-1 tabular-nums">${state.media.length}</p>
          <p class="font-sans-ui text-[11px] text-muted-book mt-1 tabular-nums">${galleryMedia.length} ảnh trong Góc ảnh</p>
        </div>
        <div class="admin-card p-4">
          <p class="font-sans-ui text-[11px] uppercase tracking-wider text-secondary-book">Chuyên mục &amp; Thẻ</p>
          <p class="font-serif-book text-3xl font-semibold text-primary-book mt-1 tabular-nums">${state.categories.length} / ${state.tags.length}</p>
          <p class="font-sans-ui text-[11px] text-muted-book mt-1">Phân loại nội dung</p>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="admin-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="font-serif-book text-lg font-semibold text-primary-book">Thao tác nhanh</h2>
          <p class="font-sans-ui text-xs text-secondary-book">Mọi thay đổi xuất bản sẽ đồng bộ trực tiếp sang giao diện Blog Minimalism.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" onclick="navigateAdmin('editor-post', 'new')" class="admin-btn-primary">+ Viết bài mới</button>
          <button type="button" onclick="openAdminUploadModal()" class="admin-btn-secondary">+ Tải ảnh Media</button>
          <button type="button" onclick="navigateAdmin('menus')" class="admin-btn-secondary">Sửa Menu</button>
        </div>
      </div>

      <!-- Recent Posts & Recent Gallery -->
      <div class="grid grid-cols-1 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-5">
        <div class="admin-card p-4 sm:p-5">
          <div class="flex items-center justify-between mb-4">
            <h3 class="font-serif-book text-lg font-semibold text-primary-book">Bài viết gần đây</h3>
            <button type="button" onclick="navigateAdmin('posts')" class="font-sans-ui text-xs text-accent-book hover:underline">Xem tất cả →</button>
          </div>
          <div class="divide-y divide-[var(--border-hairline)]">
            ${state.posts
              .slice(0, 5)
              .map(
                p => `
                  <div class="py-3 flex items-center justify-between gap-3">
                    <div class="min-w-0">
                      <button type="button" onclick="navigateAdmin('editor-post', '${escapeHtml(p.id)}')" class="font-serif-book text-[15.5px] font-medium text-primary-book hover:text-accent-book text-left truncate block w-full">
                        ${escapeHtml(p.title)}
                      </button>
                      <p class="font-sans-ui text-[11px] text-secondary-book mt-0.5 tabular-nums">${escapeHtml(p.date)} · ${escapeHtml(p.category)}</p>
                    </div>
                    <span class="status-pill shrink-0 ${p.status === 'published' ? 'is-published' : 'is-draft'}">
                      ${p.status === 'published' ? 'Đã xuất bản' : 'Bản nháp'}
                    </span>
                  </div>
                `
              )
              .join('')}
          </div>
        </div>

        <div class="admin-card p-4 sm:p-5">
          <div class="flex items-center justify-between mb-4">
            <h3 class="font-serif-book text-lg font-semibold text-primary-book">Khung hình mới nhất</h3>
            <button type="button" onclick="navigateAdmin('media')" class="font-sans-ui text-xs text-accent-book hover:underline">Thư viện →</button>
          </div>
          <div class="grid grid-cols-2 gap-3">
            ${galleryMedia
              .slice(0, 4)
              .map(
                m => `
                  <button type="button" onclick="openMediaInspector('${escapeHtml(m.id)}')" class="group text-left border border-hairline rounded-[4px] p-1.5 bg-[var(--bg-paper)] hover:border-[var(--border-strong)] transition-colors">
                    <div class="aspect-[4/3] overflow-hidden rounded-[2px] bg-subtle-book mb-1.5">
                      <img src="${sanitizeImageUrl(m.src)}" alt="${escapeHtml(m.title)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    </div>
                    <p class="font-serif-book text-xs font-medium text-primary-book truncate">${escapeHtml(m.title)}</p>
                  </button>
                `
              )
              .join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

/* =========================================================================
   2. POSTS MANAGEMENT
   ========================================================================= */
function renderPostsList() {
  const state = getAdminState();
  const filtered = state.posts.filter(p => {
    const matchSearch =
      !postSearchQuery ||
      p.title.toLowerCase().includes(postSearchQuery.toLowerCase()) ||
      (p.slug || '').toLowerCase().includes(postSearchQuery.toLowerCase());
    const matchStatus = postStatusFilter === 'all' || p.status === postStatusFilter;
    const matchCat = postCategoryFilter === 'all' || p.category === postCategoryFilter;
    return matchSearch && matchStatus && matchCat;
  });

  return `
    <div class="space-y-5 fade-in">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="font-serif-book text-2xl font-semibold text-primary-book">Quản lý bài viết</h2>
          <p class="font-sans-ui text-xs text-secondary-book">Soạn thảo bài viết với Drop Cap, ảnh minh họa sách in và khối mã nguồn.</p>
        </div>
        <button type="button" onclick="navigateAdmin('editor-post', 'new')" class="admin-btn-primary">
          + Viết bài mới
        </button>
      </div>

      <!-- Filter Bar -->
      <div class="admin-card p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          ${[
            { key: 'all', label: 'Tất cả' },
            { key: 'published', label: 'Đã xuất bản' },
            { key: 'draft', label: 'Bản nháp' }
          ]
            .map(
              tab => `
                <button
                  type="button"
                  onclick="postStatusFilter='${tab.key}'; renderAdmin();"
                  class="px-3 py-1 rounded text-xs font-medium border transition-colors ${
                    postStatusFilter === tab.key
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-accent-book'
                      : 'border-hairline text-secondary-book hover:text-primary-book'
                  }"
                >
                  ${tab.label}
                </button>
              `
            )
            .join('')}
        </div>
        <div class="flex flex-col sm:flex-row gap-2">
          <select onchange="postCategoryFilter=this.value; renderAdmin();" class="admin-select sm:w-48">
            <option value="all" ${postCategoryFilter === 'all' ? 'selected' : ''}>Mọi chuyên mục</option>
            ${state.categories.map(c => `<option value="${escapeHtml(c.name)}" ${postCategoryFilter === c.name ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
          </select>
          <input
            type="search"
            value="${escapeHtml(postSearchQuery)}"
            oninput="postSearchQuery=this.value; renderAdmin();"
            placeholder="Tìm theo tiêu đề..."
            class="admin-input sm:w-56"
          />
        </div>
      </div>

      <!-- Posts Table -->
      <div class="admin-card overflow-x-auto">
        <table class="w-full text-left border-collapse font-sans-ui text-xs">
          <thead>
            <tr class="border-b border-hairline bg-subtle-book text-secondary-book uppercase tracking-wider text-[10.5px]">
              <th class="py-3 px-4 font-semibold">Tiêu đề</th>
              <th class="py-3 px-4 font-semibold hidden md:table-cell">Chuyên mục</th>
              <th class="py-3 px-4 font-semibold">Trạng thái</th>
              <th class="py-3 px-4 font-semibold hidden sm:table-cell">Ngày</th>
              <th class="py-3 px-4 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[var(--border-hairline)]">
            ${
              filtered.length === 0
                ? `<tr><td colspan="5" class="py-10 text-center text-secondary-book italic font-serif-book text-base">Không có bài viết nào phù hợp.</td></tr>`
                : filtered
                    .map(
                      p => `
                        <tr class="hover:bg-subtle-book/50 transition-colors">
                          <td class="py-3 px-4">
                            <button type="button" onclick="navigateAdmin('editor-post', '${escapeHtml(p.id)}')" class="font-serif-book text-[15px] font-medium text-primary-book hover:text-accent-book text-left">
                              ${escapeHtml(p.title)}
                            </button>
                            <div class="font-mono-code text-[10.5px] text-muted-book mt-0.5 truncate max-w-md">/${escapeHtml(p.slug)}</div>
                          </td>
                          <td class="py-3 px-4 hidden md:table-cell text-secondary-book">${escapeHtml(p.category)}</td>
                          <td class="py-3 px-4">
                            <span class="status-pill ${p.status === 'published' ? 'is-published' : 'is-draft'}">
                              ${p.status === 'published' ? 'Đã xuất bản' : 'Bản nháp'}
                            </span>
                          </td>
                          <td class="py-3 px-4 hidden sm:table-cell text-secondary-book tabular-nums">${escapeHtml(p.date)}</td>
                          <td class="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                            <button type="button" onclick="navigateAdmin('editor-post', '${escapeHtml(p.id)}')" class="text-accent-book hover:underline">Sửa</button>
                            <button type="button" onclick="togglePostStatus('${escapeHtml(p.id)}')" class="text-secondary-book hover:text-primary-book">${p.status === 'published' ? 'Ẩn' : 'Xuất bản'}</button>
                            <button type="button" onclick="duplicatePostItem('${escapeHtml(p.id)}')" class="text-secondary-book hover:text-primary-book">Nhân bản</button>
                            <button type="button" onclick="deletePostItem('${escapeHtml(p.id)}')" class="text-accent-book hover:underline">
                              ${pendingDeleteId === p.id ? 'Xác nhận xóa?' : 'Xóa'}
                            </button>
                          </td>
                        </tr>
                      `
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function togglePostStatus(id) {
  const state = getAdminState();
  const post = state.posts.find(p => p.id === id);
  if (!post) return;
  post.status = post.status === 'published' ? 'draft' : 'published';
  saveAdminState(state);
  showAdminToast(post.status === 'published' ? 'Đã xuất bản bài viết' : 'Đã chuyển bài viết về Bản nháp');
  renderAdmin();
}

function duplicatePostItem(id) {
  const state = getAdminState();
  const post = state.posts.find(p => p.id === id);
  if (!post) return;
  const copy = JSON.parse(JSON.stringify(post));
  copy.id = post.id + '-ban-sao-' + Date.now().toString().slice(-4);
  copy.slug = copy.id;
  copy.title = post.title + ' (Bản sao)';
  copy.status = 'draft';
  state.posts.unshift(copy);
  saveAdminState(state);
  showAdminToast('Đã nhân bản bài viết thành bản nháp mới');
  renderAdmin();
}

function deletePostItem(id) {
  if (pendingDeleteId !== id) {
    pendingDeleteId = id;
    renderAdmin();
    return;
  }
  const state = getAdminState();
  state.posts = state.posts.filter(p => p.id !== id);
  pendingDeleteId = null;
  saveAdminState(state);
  showAdminToast('Đã xóa bài viết');
  renderAdmin();
}

/* =========================================================================
   3. PAGES MANAGEMENT
   ========================================================================= */
function renderPagesList() {
  const state = getAdminState();
  return `
    <div class="space-y-5 fade-in">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="font-serif-book text-2xl font-semibold text-primary-book">Quản lý trang tĩnh</h2>
          <p class="font-sans-ui text-xs text-secondary-book">Chỉnh sửa trang Giới thiệu (kèm kệ sách) hoặc tạo các trang chuyên mục riêng.</p>
        </div>
        <button type="button" onclick="navigateAdmin('editor-page', 'new')" class="admin-btn-primary">
          + Tạo trang mới
        </button>
      </div>

      <div class="admin-card divide-y divide-[var(--border-hairline)]">
        ${state.pages
          .map(
            page => `
              <div class="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div class="flex items-center gap-2">
                    <button type="button" onclick="navigateAdmin('editor-page', '${escapeHtml(page.id)}')" class="font-serif-book text-lg font-medium text-primary-book hover:text-accent-book text-left">
                      ${escapeHtml(page.title)}
                    </button>
                    <span class="status-pill ${page.status === 'published' ? 'is-published' : 'is-draft'}">
                      ${page.status === 'published' ? 'Đã xuất bản' : 'Bản nháp'}
                    </span>
                  </div>
                  <p class="font-mono-code text-[11px] text-muted-book mt-0.5">#${page.slug === 'about' ? 'about' : 'page/' + escapeHtml(page.slug)}</p>
                </div>
                <div class="flex items-center gap-2 font-sans-ui text-xs">
                  <button type="button" onclick="navigateAdmin('editor-page', '${escapeHtml(page.id)}')" class="admin-btn-secondary">Chỉnh sửa</button>
                  <a href="../index.html#${page.slug === 'about' ? 'about' : 'page/' + escapeHtml(page.slug)}" target="_blank" rel="noopener noreferrer" class="admin-btn-secondary">Xem ↗</a>
                  ${
                    page.slug !== 'about'
                      ? `<button type="button" onclick="deletePageItem('${escapeHtml(page.id)}')" class="admin-btn-secondary text-accent-book">Xóa</button>`
                      : ''
                  }
                </div>
              </div>
            `
          )
          .join('')}
      </div>
    </div>
  `;
}

function deletePageItem(id) {
  const state = getAdminState();
  state.pages = state.pages.filter(p => p.id !== id || p.slug === 'about');
  saveAdminState(state);
  showAdminToast('Đã xóa trang tĩnh');
  renderAdmin();
}

/* =========================================================================
   4. MEDIA LIBRARY & EXIF GALLERY MANAGER
   ========================================================================= */
function getFilteredMedia() {
  const state = getAdminState();
  return state.media.filter(m => {
    const matchSearch =
      !mediaSearchQuery ||
      (m.title || '').toLowerCase().includes(mediaSearchQuery.toLowerCase()) ||
      (m.location || '').toLowerCase().includes(mediaSearchQuery.toLowerCase());
    const matchType =
      mediaFilterType === 'all' ||
      (mediaFilterType === 'gallery' && m.inGallery !== false) ||
      (mediaFilterType === 'illustration' && m.inGallery === false);
    return matchSearch && matchType;
  });
}

function renderMediaLibrary() {
  const list = getFilteredMedia();
  return `
    <div class="space-y-5 fade-in">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="font-serif-book text-2xl font-semibold text-primary-book">Trình quản lý Media &amp; Góc ảnh</h2>
          <p class="font-sans-ui text-xs text-secondary-book">Quản lý kho ảnh dùng chung cho bài viết và album Góc ảnh kèm thông số EXIF.</p>
        </div>
        <button type="button" onclick="openAdminUploadModal()" class="admin-btn-primary">
          + Tải ảnh lên
        </button>
      </div>

      <div class="admin-card p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          ${[
            { k: 'all', label: 'Tất cả' },
            { k: 'gallery', label: 'Hiển thị ở Góc ảnh' },
            { k: 'illustration', label: 'Minh họa bài viết' }
          ]
            .map(
              f => `
                <button
                  type="button"
                  onclick="mediaFilterType='${f.k}'; renderAdmin();"
                  class="px-3 py-1 rounded text-xs font-medium border transition-colors ${
                    mediaFilterType === f.k
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-accent-book'
                      : 'border-hairline text-secondary-book hover:text-primary-book'
                  }"
                >
                  ${f.label}
                </button>
              `
            )
            .join('')}
        </div>

        <div class="flex items-center gap-2">
          <input
            type="search"
            value="${escapeHtml(mediaSearchQuery)}"
            oninput="mediaSearchQuery=this.value; renderAdmin();"
            placeholder="Tìm tên ảnh, địa điểm..."
            class="admin-input sm:w-52"
          />
          <div class="inline-flex p-0.5 rounded border border-hairline bg-subtle-book text-xs">
            <button type="button" onclick="mediaViewMode='grid'; renderAdmin();" class="theme-btn px-2.5 py-1 rounded-sm ${mediaViewMode === 'grid' ? 'is-active' : ''}">Lưới</button>
            <button type="button" onclick="mediaViewMode='list'; renderAdmin();" class="theme-btn px-2.5 py-1 rounded-sm ${mediaViewMode === 'list' ? 'is-active' : ''}">Danh sách</button>
          </div>
        </div>
      </div>

      ${
        list.length === 0
          ? `<div class="admin-card p-10 text-center text-secondary-book italic font-serif-book">Chưa có tệp media nào phù hợp.</div>`
          : mediaViewMode === 'grid'
            ? `
              <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                ${list
                  .map(
                    m => `
                      <article onclick="openMediaInspector('${escapeHtml(m.id)}')" class="admin-card p-2.5 cursor-pointer hover:border-[var(--border-strong)] transition-all group">
                        <div class="aspect-[4/3] rounded-[3px] overflow-hidden bg-subtle-book border border-hairline mb-2 relative">
                          <img src="${sanitizeImageUrl(m.src)}" alt="${escapeHtml(m.alt || m.title)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                          ${
                            m.inGallery !== false
                              ? `<span class="absolute top-1.5 left-1.5 text-[10px] px-1.5 py-0.5 rounded-sm bg-[var(--badge-bg)] border border-hairline text-primary-book">Góc ảnh</span>`
                              : ''
                          }
                        </div>
                        <h3 class="font-serif-book text-sm font-medium text-primary-book truncate">${escapeHtml(m.title)}</h3>
                        <p class="font-mono-code text-[10.5px] text-muted-book truncate mt-0.5">${escapeHtml(formatExifLine(m) || m.location || '')}</p>
                      </article>
                    `
                  )
                  .join('')}
              </div>
            `
            : `
              <div class="admin-card divide-y divide-[var(--border-hairline)]">
                ${list
                  .map(
                    m => `
                      <div onclick="openMediaInspector('${escapeHtml(m.id)}')" class="p-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-subtle-book/60 transition-colors">
                        <div class="flex items-center gap-3 min-w-0">
                          <img src="${sanitizeImageUrl(m.src)}" alt="" class="w-14 h-11 object-cover rounded-[2px] border border-hairline shrink-0" />
                          <div class="min-w-0">
                            <p class="font-serif-book text-[15px] font-medium text-primary-book truncate">${escapeHtml(m.title)}</p>
                            <p class="font-mono-code text-[11px] text-muted-book truncate">${escapeHtml(formatExifLine(m))}</p>
                          </div>
                        </div>
                        <span class="status-pill shrink-0 ${m.inGallery !== false ? 'is-published' : 'is-draft'}">
                          ${m.inGallery !== false ? 'Góc ảnh' : 'Minh họa'}
                        </span>
                      </div>
                    `
                  )
                  .join('')}
              </div>
            `
      }
    </div>
  `;
}

function openMediaInspector(mediaId) {
  const state = getAdminState();
  const asset = state.media.find(m => m.id === mediaId);
  if (!asset) return;
  inspectedMediaId = asset.id;

  document.getElementById('mi-img').src = sanitizeImageUrl(asset.src);
  document.getElementById('mi-title').value = asset.title || '';
  document.getElementById('mi-alt').value = asset.alt || '';
  document.getElementById('mi-caption').value = asset.caption || '';
  document.getElementById('mi-category').value = asset.category || 'Đời thường';
  document.getElementById('mi-location').value = asset.location || '';
  document.getElementById('mi-camera').value = asset.camera || '';
  document.getElementById('mi-lens').value = asset.lens || '';
  document.getElementById('mi-aperture').value = asset.aperture || '';
  document.getElementById('mi-shutter').value = asset.shutter || '';
  document.getElementById('mi-iso').value = asset.iso || '';
  document.getElementById('mi-story').value = asset.story || '';
  document.getElementById('mi-in-gallery').checked = asset.inGallery !== false;

  document.getElementById('media-inspector-modal').classList.add('is-open');
}

function closeMediaInspector() {
  document.getElementById('media-inspector-modal').classList.remove('is-open');
  inspectedMediaId = null;
}

function saveMediaInspector(event) {
  event.preventDefault();
  if (!inspectedMediaId) return;
  const state = getAdminState();
  const asset = state.media.find(m => m.id === inspectedMediaId);
  if (!asset) return;

  asset.title = document.getElementById('mi-title').value.trim() || asset.title;
  asset.alt = document.getElementById('mi-alt').value.trim();
  asset.caption = document.getElementById('mi-caption').value.trim();
  asset.category = document.getElementById('mi-category').value;
  asset.location = document.getElementById('mi-location').value.trim();
  asset.camera = document.getElementById('mi-camera').value.trim();
  asset.lens = document.getElementById('mi-lens').value.trim();
  asset.aperture = document.getElementById('mi-aperture').value.trim();
  asset.shutter = document.getElementById('mi-shutter').value.trim();
  asset.iso = document.getElementById('mi-iso').value.trim();
  asset.story = document.getElementById('mi-story').value.trim();
  asset.inGallery = document.getElementById('mi-in-gallery').checked;

  saveAdminState(state);
  closeMediaInspector();
  showAdminToast('Đã cập nhật thông tin ảnh & EXIF');
  renderAdmin();
}

function deleteInspectedMedia() {
  if (!inspectedMediaId) return;
  const state = getAdminState();
  state.media = state.media.filter(m => m.id !== inspectedMediaId);
  saveAdminState(state);
  closeMediaInspector();
  showAdminToast('Đã xóa ảnh khỏi thư viện Media');
  renderAdmin();
}

function openMediaPicker(callback) {
  mediaPickerCallback = callback;
  const state = getAdminState();
  const grid = document.getElementById('media-picker-grid');
  if (grid) {
    grid.innerHTML = state.media
      .map(
        m => `
          <button
            type="button"
            onclick="selectMediaFromPicker('${escapeHtml(m.id)}')"
            class="text-left border border-hairline rounded-[4px] p-1.5 bg-[var(--bg-paper)] hover:border-[var(--accent-color)] transition-colors"
          >
            <div class="aspect-[4/3] overflow-hidden rounded-[2px] bg-subtle-book mb-1.5">
              <img src="${sanitizeImageUrl(m.src)}" alt="${escapeHtml(m.title)}" class="w-full h-full object-cover" />
            </div>
            <p class="font-serif-book text-xs font-medium text-primary-book truncate">${escapeHtml(m.title)}</p>
          </button>
        `
      )
      .join('');
  }
  document.getElementById('media-picker-modal').classList.add('is-open');
}

function closeMediaPicker() {
  document.getElementById('media-picker-modal').classList.remove('is-open');
  mediaPickerCallback = null;
}

function selectMediaFromPicker(mediaId) {
  const state = getAdminState();
  const asset = state.media.find(m => m.id === mediaId);
  const cb = mediaPickerCallback;
  closeMediaPicker();
  if (asset && typeof cb === 'function') {
    cb(asset);
  }
}

/* Upload Modal inside Admin */
function openAdminUploadModal() {
  adminPendingUploadDataUrl = '';
  const form = document.getElementById('admin-upload-form');
  if (form) form.reset();
  document.getElementById('admin-upload-preview').classList.add('hidden');
  document.getElementById('admin-upload-modal').classList.add('is-open');
}

function closeAdminUploadModal() {
  document.getElementById('admin-upload-modal').classList.remove('is-open');
}

function handleAdminUploadFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file || !file.type.startsWith('image/')) {
    showAdminToast('Vui lòng chọn tệp ảnh hợp lệ');
    return;
  }
  const reader = new FileReader();
  reader.onload = ev => {
    const img = new Image();
    img.onload = () => {
      const maxSide = 1280;
      let w = img.width;
      let h = img.height;
      if (w > maxSide || h > maxSide) {
        if (w >= h) { h = Math.round((h * maxSide) / w); w = maxSide; }
        else { w = Math.round((w * maxSide) / h); h = maxSide; }
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      adminPendingUploadDataUrl = canvas.toDataURL('image/jpeg', 0.82);
      const prev = document.getElementById('admin-upload-preview');
      prev.src = adminPendingUploadDataUrl;
      prev.classList.remove('hidden');
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function submitAdminUpload(event) {
  event.preventDefault();
  const url = sanitizeImageUrl(document.getElementById('au-url').value);
  const src = adminPendingUploadDataUrl || url;
  if (!src) {
    showAdminToast('Vui lòng chọn tệp ảnh hoặc nhập URL hợp lệ');
    return;
  }
  const title = document.getElementById('au-title').value.trim() || 'Ảnh mới';
  const now = new Date();
  const d = String(now.getDate()).padStart(2, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');

  const newAsset = {
    id: 'media-' + Date.now(),
    title,
    alt: title,
    caption: title,
    category: document.getElementById('au-category').value,
    location: document.getElementById('au-location').value.trim() || 'Góc nhỏ bình yên',
    date: `${d} Th${m}, ${now.getFullYear()}`,
    camera: document.getElementById('au-camera').value.trim() || 'Máy ảnh cá nhân',
    lens: document.getElementById('au-lens').value.trim() || '35mm',
    aperture: 'f/2.0',
    shutter: '1/250s',
    iso: 'ISO 200',
    likes: 0,
    inGallery: document.getElementById('au-in-gallery').checked,
    src,
    story: document.getElementById('au-story').value.trim()
  };

  const state = getAdminState();
  state.media.unshift(newAsset);
  if (!saveAdminState(state)) {
    showAdminToast('Bộ nhớ trình duyệt đầy, hãy thử ảnh nhẹ hơn hoặc URL');
    return;
  }
  closeAdminUploadModal();
  showAdminToast('Đã thêm ảnh mới vào Thư viện Media');
  renderAdmin();
}

/* =========================================================================
   5. TAXONOMIES (CATEGORIES & TAGS)
   ========================================================================= */
function renderTaxonomies() {
  const state = getAdminState();
  return `
    <div class="space-y-5 fade-in">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="font-serif-book text-2xl font-semibold text-primary-book">Danh mục &amp; Thẻ</h2>
          <p class="font-sans-ui text-xs text-secondary-book">Tổ chức chuyên mục phân cấp và hệ thống thẻ gắn bài viết.</p>
        </div>
        <div class="inline-flex p-0.5 rounded border border-hairline bg-subtle-book font-sans-ui text-xs">
          <button type="button" onclick="taxonomyTab='categories'; renderAdmin();" class="theme-btn px-3 py-1 rounded-sm ${taxonomyTab === 'categories' ? 'is-active' : ''}">Chuyên mục (${state.categories.length})</button>
          <button type="button" onclick="taxonomyTab='tags'; renderAdmin();" class="theme-btn px-3 py-1 rounded-sm ${taxonomyTab === 'tags' ? 'is-active' : ''}">Thẻ (${state.tags.length})</button>
        </div>
      </div>

      ${
        taxonomyTab === 'categories'
          ? `
            <div class="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-5 items-start">
              <form onsubmit="addCategoryItem(event)" class="admin-card p-4 space-y-3">
                <h3 class="font-serif-book text-lg font-semibold text-primary-book">Thêm chuyên mục mới</h3>
                <div>
                  <label class="block text-xs text-secondary-book mb-1">Tên chuyên mục *</label>
                  <input id="cat-name-input" type="text" required placeholder="Ví dụ: Tùy bút" class="admin-input" />
                </div>
                <div>
                  <label class="block text-xs text-secondary-book mb-1">Chuyên mục cha</label>
                  <select id="cat-parent-input" class="admin-select">
                    <option value="">— Không có (Cấp 1) —</option>
                    ${state.categories.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="block text-xs text-secondary-book mb-1">Mô tả ngắn</label>
                  <textarea id="cat-desc-input" rows="2" class="admin-textarea"></textarea>
                </div>
                <button type="submit" class="admin-btn-primary w-full justify-center">+ Thêm chuyên mục</button>
              </form>

              <div class="admin-card divide-y divide-[var(--border-hairline)]">
                ${state.categories
                  .map(cat => {
                    const count = state.posts.filter(p => p.category === cat.name).length;
                    const parent = cat.parentId ? state.categories.find(x => x.id === cat.parentId) : null;
                    return `
                      <div class="p-4 flex items-center justify-between gap-3">
                        <div>
                          <div class="flex items-center gap-2">
                            <span class="font-serif-book text-base font-medium text-primary-book">${escapeHtml(cat.name)}</span>
                            ${parent ? `<span class="text-[11px] text-muted-book">↳ thuộc ${escapeHtml(parent.name)}</span>` : ''}
                          </div>
                          <p class="font-sans-ui text-xs text-secondary-book mt-0.5">${escapeHtml(cat.description || '')}</p>
                        </div>
                        <div class="flex items-center gap-3 shrink-0 font-sans-ui text-xs">
                          <span class="text-muted-book tabular-nums">${count} bài</span>
                          <button type="button" onclick="deleteCategoryItem('${escapeHtml(cat.id)}')" class="text-accent-book hover:underline">Xóa</button>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          `
          : `
            <div class="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-5 items-start">
              <form onsubmit="addTagItem(event)" class="admin-card p-4 space-y-3">
                <h3 class="font-serif-book text-lg font-semibold text-primary-book">Thêm thẻ mới</h3>
                <div>
                  <label class="block text-xs text-secondary-book mb-1">Tên thẻ *</label>
                  <input id="tag-name-input" type="text" required placeholder="Ví dụ: Typography" class="admin-input" />
                </div>
                <button type="submit" class="admin-btn-primary w-full justify-center">+ Thêm thẻ</button>
              </form>

              <div class="admin-card p-4 flex flex-wrap gap-2.5">
                ${state.tags
                  .map(t => {
                    const count = state.posts.filter(p => (p.tags || []).includes(t.name)).length;
                    return `
                      <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-hairline bg-subtle-book text-xs">
                        <span class="font-medium text-primary-book">#${escapeHtml(t.name)}</span>
                        <span class="text-muted-book tabular-nums">(${count})</span>
                        <button type="button" onclick="deleteTagItem('${escapeHtml(t.id)}')" class="text-muted-book hover:text-accent-book" aria-label="Xóa thẻ">×</button>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          `
      }
    </div>
  `;
}

function addCategoryItem(event) {
  event.preventDefault();
  const name = document.getElementById('cat-name-input').value.trim();
  if (!name) return;
  const parentId = document.getElementById('cat-parent-input').value || null;
  const description = document.getElementById('cat-desc-input').value.trim();
  const state = getAdminState();
  state.categories.push({
    id: 'cat-' + Date.now(),
    name,
    slug: slugifyVietnamese(name),
    parentId,
    description
  });
  saveAdminState(state);
  showAdminToast('Đã thêm chuyên mục mới');
  renderAdmin();
}

function deleteCategoryItem(id) {
  const state = getAdminState();
  if (state.categories.length <= 1) {
    showAdminToast('Cần giữ lại ít nhất 1 chuyên mục');
    return;
  }
  state.categories = state.categories.filter(c => c.id !== id);
  saveAdminState(state);
  showAdminToast('Đã xóa chuyên mục');
  renderAdmin();
}

function addTagItem(event) {
  event.preventDefault();
  const name = document.getElementById('tag-name-input').value.trim().replace(/^#/, '');
  if (!name) return;
  const state = getAdminState();
  if (!state.tags.some(t => t.name.toLowerCase() === name.toLowerCase())) {
    state.tags.push({ id: 'tag-' + Date.now(), name, slug: slugifyVietnamese(name) });
    saveAdminState(state);
  }
  showAdminToast('Đã thêm thẻ #' + name);
  renderAdmin();
}

function deleteTagItem(id) {
  const state = getAdminState();
  state.tags = state.tags.filter(t => t.id !== id);
  saveAdminState(state);
  showAdminToast('Đã xóa thẻ');
  renderAdmin();
}

/* =========================================================================
   6. NAVIGATION MENU BUILDER
   ========================================================================= */
function renderMenus() {
  const state = getAdminState();
  const items = state.menus[menuLocationTab] || [];

  return `
    <div class="space-y-5 fade-in">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="font-serif-book text-2xl font-semibold text-primary-book">Trình quản lý Menu</h2>
          <p class="font-sans-ui text-xs text-secondary-book">Sắp xếp thứ tự, ẩn/hiện hoặc thêm trang tĩnh vào thanh điều hướng Blog.</p>
        </div>
        <div class="inline-flex p-0.5 rounded border border-hairline bg-subtle-book font-sans-ui text-xs">
          <button type="button" onclick="menuLocationTab='header'; renderAdmin();" class="theme-btn px-3 py-1 rounded-sm ${menuLocationTab === 'header' ? 'is-active' : ''}">Header Menu</button>
          <button type="button" onclick="menuLocationTab='footer'; renderAdmin();" class="theme-btn px-3 py-1 rounded-sm ${menuLocationTab === 'footer' ? 'is-active' : ''}">Footer Links</button>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-5 items-start">
        <form onsubmit="addMenuItem(event)" class="admin-card p-4 space-y-3">
          <h3 class="font-serif-book text-lg font-semibold text-primary-book">Thêm mục vào ${menuLocationTab === 'header' ? 'Header' : 'Footer'}</h3>
          <div>
            <label class="block text-xs text-secondary-book mb-1">Nhãn hiển thị *</label>
            <input id="menu-label-input" type="text" required placeholder="Ví dụ: Sách hay" class="admin-input" />
          </div>
          <div>
            <label class="block text-xs text-secondary-book mb-1">Loại liên kết</label>
            <select id="menu-type-input" class="admin-select">
              <option value="route">Trang hệ thống (Bài viết / Góc ảnh / Lưu trữ)</option>
              <option value="page">Trang tĩnh (#page/...)</option>
              <option value="custom">Đường dẫn tùy chỉnh (URL)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs text-secondary-book mb-1">Đích đến (URL / Hash) *</label>
            <input id="menu-url-input" type="text" required placeholder="#photos hoặc #page/sach-hay" class="admin-input font-mono-code" />
          </div>
          <div>
            <label class="block text-xs text-secondary-book mb-1">View / Slug trang (nếu có)</label>
            <input id="menu-view-input" type="text" placeholder="home, photos, archive, about..." class="admin-input font-mono-code" />
          </div>
          <button type="submit" class="admin-btn-primary w-full justify-center">+ Thêm vào Menu</button>
        </form>

        <div class="admin-card divide-y divide-[var(--border-hairline)]">
          ${items
            .map(
              (item, idx) => `
                <div class="p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div class="min-w-0">
                    <div class="flex items-center gap-2">
                      <span class="font-sans-ui text-sm font-medium text-primary-book">${escapeHtml(item.label)}</span>
                      <span class="font-mono-code text-[11px] text-muted-book">${escapeHtml(item.url)}</span>
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5 font-sans-ui text-xs">
                    <button type="button" onclick="moveMenuItem(${idx}, -1)" class="block-icon-btn" title="Lên">↑</button>
                    <button type="button" onclick="moveMenuItem(${idx}, 1)" class="block-icon-btn" title="Xuống">↓</button>
                    <button type="button" onclick="toggleMenuItemVisible(${idx})" class="admin-btn-secondary py-1 px-2.5">
                      ${item.visible !== false ? 'Đang hiện' : 'Đang ẩn'}
                    </button>
                    <button type="button" onclick="deleteMenuItem(${idx})" class="admin-btn-secondary py-1 px-2.5 text-accent-book">Xóa</button>
                  </div>
                </div>
              `
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function addMenuItem(event) {
  event.preventDefault();
  const label = document.getElementById('menu-label-input').value.trim();
  const itemType = document.getElementById('menu-type-input').value;
  const url = document.getElementById('menu-url-input').value.trim();
  const view = document.getElementById('menu-view-input').value.trim();
  if (!label || !url) return;

  const state = getAdminState();
  state.menus[menuLocationTab].push({
    id: 'm-' + Date.now(),
    label,
    itemType,
    view,
    url,
    icon: '',
    visible: true,
    newTab: url.startsWith('http')
  });
  saveAdminState(state);
  showAdminToast('Đã thêm mục vào Menu');
  renderAdmin();
}

function moveMenuItem(idx, dir) {
  const state = getAdminState();
  const arr = state.menus[menuLocationTab];
  const target = idx + dir;
  if (target < 0 || target >= arr.length) return;
  const [item] = arr.splice(idx, 1);
  arr.splice(target, 0, item);
  saveAdminState(state);
  renderAdmin();
}

function toggleMenuItemVisible(idx) {
  const state = getAdminState();
  const item = state.menus[menuLocationTab][idx];
  if (!item) return;
  item.visible = item.visible === false;
  saveAdminState(state);
  renderAdmin();
}

function deleteMenuItem(idx) {
  const state = getAdminState();
  state.menus[menuLocationTab].splice(idx, 1);
  saveAdminState(state);
  showAdminToast('Đã xóa mục khỏi Menu');
  renderAdmin();
}

/* =========================================================================
   7. SYSTEM SETTINGS & BACKUP
   ========================================================================= */
function renderSettings() {
  const state = getAdminState();
  const s = state.settings;

  return `
    <div class="space-y-5 fade-in max-w-3xl">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="font-serif-book text-2xl font-semibold text-primary-book">Cài đặt hệ thống</h2>
          <p class="font-sans-ui text-xs text-secondary-book">Cấu hình thông tin blog, chế độ đọc giấy cổ, SEO và sao lưu dữ liệu JSON.</p>
        </div>
        <div class="inline-flex p-0.5 rounded border border-hairline bg-subtle-book font-sans-ui text-xs">
          <button type="button" onclick="settingsTab='general'; renderAdmin();" class="theme-btn px-3 py-1 rounded-sm ${settingsTab === 'general' ? 'is-active' : ''}">Chung</button>
          <button type="button" onclick="settingsTab='appearance'; renderAdmin();" class="theme-btn px-3 py-1 rounded-sm ${settingsTab === 'appearance' ? 'is-active' : ''}">Giao diện</button>
          <button type="button" onclick="settingsTab='seo'; renderAdmin();" class="theme-btn px-3 py-1 rounded-sm ${settingsTab === 'seo' ? 'is-active' : ''}">SEO &amp; Sao lưu</button>
        </div>
      </div>

      <form onsubmit="saveSettingsForm(event)" class="admin-card p-5 space-y-4">
        ${
          settingsTab === 'general'
            ? `
              <div>
                <label class="block text-xs font-medium text-secondary-book mb-1">Tên Blog</label>
                <input id="set-site-title" type="text" value="${escapeHtml(s.general.siteTitle)}" class="admin-input font-serif-book text-lg" />
              </div>
              <div>
                <label class="block text-xs font-medium text-secondary-book mb-1">Lời tựa đầu trang (Epigraph)</label>
                <textarea id="set-tagline" rows="2" class="admin-textarea">${escapeHtml(s.general.tagline)}</textarea>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-medium text-secondary-book mb-1">Hộp thư liên hệ</label>
                  <input id="set-email" type="email" value="${escapeHtml(s.general.email)}" class="admin-input" />
                </div>
                <div>
                  <label class="block text-xs font-medium text-secondary-book mb-1">Bản quyền chân trang</label>
                  <input id="set-copyright" type="text" value="${escapeHtml(s.general.copyright)}" class="admin-input" />
                </div>
              </div>
            `
            : settingsTab === 'appearance'
              ? `
                <div>
                  <label class="block text-xs font-medium text-secondary-book mb-1">Tông giấy mặc định</label>
                  <select id="set-default-theme" class="admin-select">
                    <option value="antique" ${s.appearance.defaultTheme === 'antique' ? 'selected' : ''}>Giấy cổ (Antique Parchment)</option>
                    <option value="ivory" ${s.appearance.defaultTheme === 'ivory' ? 'selected' : ''}>Giấy ngà (Ivory Paper)</option>
                    <option value="dark" ${s.appearance.defaultTheme === 'dark' ? 'selected' : ''}>Đêm (Ánh đèn dầu)</option>
                  </select>
                </div>
                <div class="flex flex-col gap-2.5 pt-1">
                  <label class="inline-flex items-center gap-2 text-xs text-primary-book cursor-pointer">
                    <input id="set-paper-grain" type="checkbox" ${s.appearance.showPaperGrain !== false ? 'checked' : ''} class="accent-[var(--accent-color)]" />
                    <span>Hiển thị lớp phủ vân sợi giấy cổ (SVG Paper Grain)</span>
                  </label>
                  <label class="inline-flex items-center gap-2 text-xs text-primary-book cursor-pointer">
                    <input id="set-reading-bar" type="checkbox" ${s.appearance.showReadingProgress !== false ? 'checked' : ''} class="accent-[var(--accent-color)]" />
                    <span>Hiển thị thanh tiến trình đọc mảnh trên đầu trang bài viết</span>
                  </label>
                </div>
                <div>
                  <label class="block text-xs font-medium text-secondary-book mb-1">Ghi chú dấu triện Colophon (mỗi dòng 1 ghi chú)</label>
                  <textarea id="set-colophon" rows="4" class="admin-textarea">${escapeHtml((s.appearance.colophonNotes || []).join('\n'))}</textarea>
                </div>
              `
              : `
                <div>
                  <label class="block text-xs font-medium text-secondary-book mb-1">Tiêu đề SEO mặc định (Title Tag)</label>
                  <input id="set-seo-title" type="text" value="${escapeHtml(s.seo.defaultTitle)}" class="admin-input" />
                </div>
                <div>
                  <label class="block text-xs font-medium text-secondary-book mb-1">Mô tả SEO mặc định</label>
                  <textarea id="set-seo-desc" rows="2" class="admin-textarea">${escapeHtml(s.seo.defaultDescription)}</textarea>
                </div>
                <div class="pt-4 border-t border-hairline flex flex-wrap items-center gap-2.5">
                  <button type="button" onclick="exportCmsJson()" class="admin-btn-secondary">Xuất dữ liệu JSON</button>
                  <label class="admin-btn-secondary cursor-pointer">
                    <span>Nhập dữ liệu JSON</span>
                    <input type="file" accept="application/json" class="hidden" onchange="importCmsJson(event)" />
                  </label>
                  <button type="button" onclick="confirmResetCms()" class="admin-btn-secondary text-accent-book">Khôi phục mặc định</button>
                </div>
              `
        }

        <div class="pt-3 border-t border-hairline flex justify-end">
          <button type="submit" class="admin-btn-primary">Lưu cài đặt</button>
        </div>
      </form>
    </div>
  `;
}

function saveSettingsForm(event) {
  event.preventDefault();
  const state = getAdminState();
  const s = state.settings;

  if (settingsTab === 'general') {
    s.general.siteTitle = document.getElementById('set-site-title').value.trim() || s.general.siteTitle;
    s.general.tagline = document.getElementById('set-tagline').value.trim();
    s.general.email = document.getElementById('set-email').value.trim();
    s.general.copyright = document.getElementById('set-copyright').value.trim();
  } else if (settingsTab === 'appearance') {
    s.appearance.defaultTheme = document.getElementById('set-default-theme').value;
    s.appearance.showPaperGrain = document.getElementById('set-paper-grain').checked;
    s.appearance.showReadingProgress = document.getElementById('set-reading-bar').checked;
    s.appearance.colophonNotes = document
      .getElementById('set-colophon')
      .value.split('\n')
      .map(x => x.trim())
      .filter(Boolean);
  } else {
    s.seo.defaultTitle = document.getElementById('set-seo-title').value.trim();
    s.seo.defaultDescription = document.getElementById('set-seo-desc').value.trim();
  }

  saveAdminState(state);
  showAdminToast('Đã lưu cài đặt hệ thống');
}

function exportCmsJson() {
  const data = JSON.stringify(getAdminState(), null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `minimalism-cms-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showAdminToast('Đã tải xuống tệp sao lưu JSON');
}

function importCmsJson(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const parsed = JSON.parse(ev.target.result);
      if (!parsed || !Array.isArray(parsed.posts)) {
        showAdminToast('Tệp JSON không đúng định dạng CMS');
        return;
      }
      saveAdminState(parsed);
      showAdminToast('Đã khôi phục dữ liệu từ JSON');
      renderAdmin();
    } catch (e) {
      showAdminToast('Không thể đọc tệp JSON này');
    }
  };
  reader.readAsText(file);
}

function confirmResetCms() {
  resetCmsState();
  adminStateCache = loadCmsState();
  showAdminToast('Đã khôi phục toàn bộ dữ liệu về mặc định');
  renderAdmin();
}
