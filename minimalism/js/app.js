/* =========================================================================
   ĐIỀU HƯỚNG, QUẢN LÝ THEME GIẤY ĐỌC SÁCH, THANH TIẾN TRÌNH & RENDER TRANG
   ========================================================================= */

let currentView = 'home';
let currentPostId = null;
let activeArchiveTag = null;
let colophonNoteIndex = 0;
let suppressHashChange = false;
let progressTicking = false;

/**
 * 1. Quản lý 3 chế độ màu giấy (Antique / Ivory / Dark)
 */
function setTheme(theme) {
  const validTheme = theme === 'antique' || theme === 'ivory' || theme === 'dark' ? theme : 'antique';
  document.documentElement.setAttribute('data-theme', validTheme);
  try {
    localStorage.setItem('minimalism-blog-theme', validTheme);
  } catch (e) {}

  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.classList.remove('is-active');
    btn.setAttribute('aria-pressed', 'false');
  });

  const activeBtn = document.getElementById(`btn-${validTheme}`);
  if (activeBtn) {
    activeBtn.classList.add('is-active');
    activeBtn.setAttribute('aria-pressed', 'true');
  }
}

/**
 * 2. Sao chép văn bản an toàn qua Clipboard API hoặc fallback textarea
 */
function copyTextToClipboard(text, successMsg, fallbackMsg) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard
      .writeText(text)
      .then(() => showToast(successMsg))
      .catch(() => fallbackExecCopy(text, successMsg, fallbackMsg));
    return;
  }
  fallbackExecCopy(text, successMsg, fallbackMsg);
}

function fallbackExecCopy(text, successMsg, fallbackMsg) {
  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.opacity = '0';
  document.body.appendChild(textArea);
  textArea.select();
  try {
    document.execCommand('copy');
    showToast(successMsg);
  } catch (err) {
    showToast(fallbackMsg || 'Không thể sao chép tự động');
  } finally {
    document.body.removeChild(textArea);
  }
}

function copyCodeBlock(preId, buttonEl) {
  const preEl = document.getElementById(preId);
  if (!preEl) return;
  const text = preEl.innerText;

  const markCopied = () => {
    const labelSpan = buttonEl.querySelector('span');
    if (!labelSpan) return;
    const originalText = labelSpan.textContent;
    labelSpan.textContent = 'Đã chép ✓';
    buttonEl.style.color = 'var(--accent-color)';
    buttonEl.style.borderColor = 'var(--accent-border)';
    showToast('Đã sao chép đoạn mã vào bộ nhớ tạm');
    setTimeout(() => {
      labelSpan.textContent = originalText;
      buttonEl.style.color = '';
      buttonEl.style.borderColor = '';
    }, 1800);
  };

  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard
      .writeText(text)
      .then(markCopied)
      .catch(() => {
        fallbackExecCopy(text, 'Đã sao chép đoạn mã vào bộ nhớ tạm');
        markCopied();
      });
    return;
  }

  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.opacity = '0';
  document.body.appendChild(textArea);
  textArea.select();
  try {
    document.execCommand('copy');
    markCopied();
  } catch (err) {
    showToast('Không thể sao chép tự động');
  } finally {
    document.body.removeChild(textArea);
  }
}

function applySiteSettingsToChrome() {
  const settings = getSiteSettings();
  const brandTitle = document.getElementById('site-brand-title');
  if (brandTitle && settings.general && settings.general.siteTitle) {
    brandTitle.textContent = settings.general.siteTitle;
  }
  const copyrightEl = document.getElementById('site-copyright');
  if (copyrightEl && settings.general && settings.general.copyright) {
    copyrightEl.textContent = settings.general.copyright;
  }
  const grainEl = document.querySelector('.paper-grain');
  if (grainEl && settings.appearance) {
    grainEl.style.display = settings.appearance.showPaperGrain === false ? 'none' : '';
  }
  const progressEl = document.getElementById('reading-progress');
  if (progressEl && settings.appearance) {
    progressEl.style.display = settings.appearance.showReadingProgress === false ? 'none' : '';
  }
  if (settings.seo && settings.seo.defaultTitle) {
    document.title = settings.seo.defaultTitle;
  }

  // Render dynamic header menu if configured in CMS
  const navEl = document.getElementById('blog-main-nav');
  if (navEl && CMS_STATE.menus && Array.isArray(CMS_STATE.menus.header)) {
    const visibleItems = CMS_STATE.menus.header.filter(item => item.visible !== false);
    if (visibleItems.length > 0) {
      navEl.innerHTML = visibleItems
        .map(item => {
          const isPage = item.itemType === 'page' && item.view && item.view !== 'about';
          const navId = item.view ? `nav-${escapeHtml(item.view)}` : `nav-custom-${escapeHtml(item.id)}`;
          const clickAttr =
            item.itemType === 'custom' && item.url && !item.url.startsWith('#')
              ? (item.newTab ? 'target="_blank" rel="noopener noreferrer"' : '')
              : isPage
                ? `onclick="navigateTo('page', '${escapeHtml(item.view)}'); return false;"`
                : item.view
                  ? `onclick="navigateTo('${escapeHtml(item.view)}'); return false;"`
                  : '';
          const cameraIcon =
            item.icon === 'camera'
              ? `<svg class="hidden min-[360px]:inline-block w-3.5 h-3.5 shrink-0 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>`
              : '';
          return `
            <a
              href="${escapeHtml(item.url || '#home')}"
              id="${navId}"
              ${clickAttr}
              class="nav-item whitespace-nowrap shrink-0 pb-1 inline-flex items-center gap-1.5"
            >
              ${cameraIcon}
              <span>${escapeHtml(item.label)}</span>
            </a>
          `;
        })
        .join('');
    }
  }
}

/**
 * 3. Hash Router & Điều hướng giữa các trang
 */
function buildViewHash(view, param = null) {
  if (view === 'post' && param) return `#post/${param}`;
  if (view === 'page' && param) return `#page/${param}`;
  if (view === 'archive' && param) return `#archive/tag/${encodeURIComponent(param)}`;
  return `#${view}`;
}

function updateUrlHash(targetHash) {
  if (!targetHash || window.location.hash === targetHash) return;
  suppressHashChange = true;
  if (history.replaceState) {
    history.replaceState(null, '', targetHash);
  } else {
    window.location.hash = targetHash;
  }
  setTimeout(() => {
    suppressHashChange = false;
  }, 0);
}

function navigateTo(view, param = null, options = {}) {
  currentView = view;
  currentPostId = view === 'post' || view === 'page' ? param : null;
  activeArchiveTag = view === 'archive' ? param : null;

  document.documentElement.setAttribute('data-view', view);

  const mainContainer = document.getElementById('main-container');
  if (mainContainer) {
    if (view === 'photos') {
      mainContainer.classList.remove('max-w-[680px]');
      mainContainer.classList.add('max-w-[1040px]');
    } else {
      mainContainer.classList.remove('max-w-[1040px]');
      mainContainer.classList.add('max-w-[680px]');
    }
  }

  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('is-active');
    item.removeAttribute('aria-current');
  });

  const activeNavId =
    view === 'post'
      ? 'nav-home'
      : view === 'page' && param
        ? `nav-${param}`
        : `nav-${view}`;
  const activeNav = document.getElementById(activeNavId);
  if (activeNav) {
    activeNav.classList.add('is-active');
    activeNav.setAttribute('aria-current', 'page');
  }

  if (!options.skipHash) {
    updateUrlHash(buildViewHash(view, param));
  }

  render();
  updateReadingProgress();

  if (!options.preserveScroll) {
    window.scrollTo({ top: 0, behavior: options.instantScroll ? 'auto' : 'smooth' });
  }
}

function handleHashRoute() {
  if (suppressHashChange) return;
  const hash = (window.location.hash || '').replace(/^#/, '');

  if (!hash || hash === 'home') {
    navigateTo('home', null, { skipHash: true, instantScroll: true });
  } else if (hash === 'photos') {
    navigateTo('photos', null, { skipHash: true, instantScroll: true });
  } else if (hash === 'archive') {
    navigateTo('archive', null, { skipHash: true, instantScroll: true });
  } else if (hash.startsWith('archive/tag/')) {
    const tag = decodeURIComponent(hash.slice('archive/tag/'.length));
    navigateTo('archive', tag, { skipHash: true, instantScroll: true });
  } else if (hash === 'about') {
    navigateTo('about', null, { skipHash: true, instantScroll: true });
  } else if (hash.startsWith('page/')) {
    const pageSlug = hash.slice('page/'.length);
    navigateTo('page', pageSlug, { skipHash: true, instantScroll: true });
  } else if (hash.startsWith('post/')) {
    const postId = hash.slice('post/'.length);
    navigateTo('post', postId, { skipHash: true, instantScroll: true });
  } else if (hash.startsWith('photo/')) {
    const photoId = hash.slice('photo/'.length);
    navigateTo('photos', null, { skipHash: true, instantScroll: true });
    openLightbox(photoId, null, { skipHash: true });
  } else {
    navigateTo('home', null, { skipHash: true, instantScroll: true });
  }
}

/**
 * 4. Thanh tiến trình đọc sách mảnh trên đầu trang
 */
function updateReadingProgress() {
  const bar = document.getElementById('reading-progress');
  if (!bar) return;
  if (currentView !== 'post') {
    bar.style.width = '0%';
    return;
  }
  const docEl = document.documentElement;
  const scrollable = docEl.scrollHeight - window.innerHeight;
  if (scrollable <= 0) {
    bar.style.width = '100%';
    return;
  }
  const pct = Math.max(0, Math.min(100, (window.scrollY / scrollable) * 100));
  bar.style.width = `${pct.toFixed(1)}%`;
}

/**
 * 5. Render nội dung từng trang
 */
function render() {
  const container = document.getElementById('app-content');
  if (!container) return;

  const publishedPosts = getPublishedPosts();

  if (currentView === 'home') {
    const recentPhotos = getAllPhotos().slice(0, 3);
    const settings = getSiteSettings();
    const tagline = (settings.general && settings.general.tagline) || 'Nơi lưu giữ những tản văn về sách cũ, ghi chép kỹ thuật tối giản và những khoảng lặng bên hiên nhà.';

    container.innerHTML = `
      <div class="fade-in">
        <!-- Lời tựa ngắn gọn kèm họa tiết sách cổ -->
        <section class="pb-7 sm:pb-8 mb-8 sm:mb-9 border-b border-hairline">
          <p class="text-[17px] sm:text-[18.5px] leading-relaxed text-secondary-book italic">
            ${escapeHtml(tagline)}
          </p>
          <div class="mt-3.5 text-accent-book/75 text-sm tracking-[0.35em] select-none" aria-hidden="true">❦</div>
        </section>

        <!-- Danh sách bài viết tối giản ngăn cách bằng đường kẻ mảnh -->
        <section class="divide-y divide-[var(--border-hairline)]">
          ${publishedPosts.map(
            (post, idx) => `
              <article class="${idx === 0 ? 'pb-8 sm:pb-9' : 'py-8 sm:py-9'}">
                <a
                  href="#post/${escapeHtml(post.id)}"
                  onclick="navigateTo('post', '${escapeHtml(post.id)}'); return false;"
                  class="post-link block group"
                >
                  <div class="font-sans-ui text-xs text-secondary-book mb-2 flex flex-wrap items-center gap-2 tabular-nums">
                    <span>${escapeHtml(post.date)}</span>
                    <span aria-hidden="true">·</span>
                    <span>${escapeHtml(post.readTime)}</span>
                    ${
                      post.languages && post.languages.length > 0
                        ? `
                          <span aria-hidden="true">·</span>
                          <span class="font-mono-code text-[11px] text-accent-book">${escapeHtml(post.languages.join(' / '))}</span>
                        `
                        : ''
                    }
                  </div>
                  <h2 class="post-title font-serif-book text-xl sm:text-[23px] font-medium text-primary-book leading-snug mb-2.5 flex items-baseline justify-between gap-3">
                    <span>${escapeHtml(post.title)}</span>
                    <span class="post-arrow font-sans-ui text-sm text-muted-book shrink-0 hidden sm:inline" aria-hidden="true">→</span>
                  </h2>
                  <p class="text-secondary-book text-[15.5px] sm:text-[16px] leading-relaxed line-clamp-2">
                    ${escapeHtml(post.excerpt)}
                  </p>
                </a>
              </article>
            `
          ).join('')}
        </section>

        <!-- Dải xem trước "Khung hình mới ghé qua" kết nối sang Góc ảnh -->
        <section class="mt-8 sm:mt-10 pt-9 border-t border-hairline">
          <div class="flex flex-wrap items-end justify-between gap-3 mb-6">
            <div>
              <p class="font-sans-ui text-[11px] font-medium uppercase tracking-[0.16em] text-accent-book mb-1">
                Góc nhiếp ảnh
              </p>
              <h2 class="font-serif-book text-xl sm:text-2xl font-medium text-primary-book">
                Khung hình mới ghé qua
              </h2>
            </div>
            <a
              href="#photos"
              onclick="navigateTo('photos'); return false;"
              class="font-sans-ui text-xs font-medium text-secondary-book hover:text-accent-book transition-colors inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-hairline bg-subtle-book"
            >
              <span>Xem toàn bộ Góc ảnh</span>
              <span aria-hidden="true">→</span>
            </a>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
            ${recentPhotos
              .map((photo, index) => {
                const fb =
                  'https://placehold.co/600x450/E6DCC8/5E5142?text=' +
                  encodeURIComponent(photo.title);
                const safeSrc = sanitizeImageUrl(photo.src) || fb;
                const plateNo = String(index + 1).padStart(2, '0');
                return `
                  <div
                    onclick="openLightbox('${escapeHtml(photo.id)}', this)"
                    class="mini-print group"
                    role="button"
                    tabindex="0"
                    onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openLightbox('${escapeHtml(photo.id)}', this);}"
                  >
                    <div class="aspect-[4/3] overflow-hidden rounded-[2px] bg-subtle-book mb-2.5 border border-hairline">
                      <img
                        src="${safeSrc}"
                        onerror="this.onerror=null; this.src='${fb}';"
                        alt="${escapeHtml(photo.title)}"
                        loading="lazy"
                        class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        style="filter: var(--img-filter);"
                      />
                    </div>
                    <div class="flex items-baseline justify-between gap-2 px-0.5 mb-0.5">
                      <h3 class="font-serif-book text-[14.5px] font-medium text-primary-book group-hover:text-accent-book transition-colors line-clamp-1">
                        ${escapeHtml(photo.title)}
                      </h3>
                      <span class="font-mono-code text-[10px] text-muted-book shrink-0 tabular-nums">№ ${plateNo}</span>
                    </div>
                    <p class="font-sans-ui text-[11px] text-secondary-book line-clamp-1 px-0.5 inline-flex items-center gap-1">
                      <svg class="w-3 h-3 text-accent-book shrink-0 opacity-85" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                        <circle cx="12" cy="10" r="3"></circle>
                      </svg>
                      <span class="truncate">${escapeHtml(photo.location)}</span>
                    </p>
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>
      </div>
    `;
  } else if (currentView === 'photos') {
    const filteredPhotos = getFilteredPhotos();

    container.innerHTML = `
      <div class="fade-in">
        <header class="pb-6 sm:pb-7 mb-6 sm:mb-7 border-b border-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p class="font-sans-ui text-[11px] font-medium uppercase tracking-[0.16em] text-accent-book mb-1.5">
              Lưu trữ nhiếp ảnh
            </p>
            <h1 class="font-serif-book text-2xl sm:text-[32px] font-semibold text-primary-book leading-tight mb-2">
              Góc ảnh bên hiên
            </h1>
            <p class="text-secondary-book text-[15.5px] sm:text-[16.5px] italic max-w-xl">
              Ngoài những dòng mã nguồn, đây là nơi tôi gom nhặt nắng gió, phố cũ và những khoảnh khắc tĩnh lặng qua ống kính.
            </p>
          </div>

          <button
            type="button"
            onclick="openUploadModal(this)"
            class="minimal-cta shrink-0 self-start sm:self-end font-sans-ui text-xs sm:text-[13px] font-medium px-4 py-2.5 rounded inline-flex items-center gap-1.5"
          >
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            <span>Đăng ảnh mới</span>
          </button>
        </header>

        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 mb-7 sm:mb-8">
          <div class="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1 font-sans-ui text-xs font-medium" role="tablist" aria-label="Lọc ảnh theo chủ đề">
            ${PHOTO_CATEGORIES.map(cat => {
              const active = activePhotoCategory === cat;
              return `
                <button
                  type="button"
                  role="tab"
                  aria-selected="${active ? 'true' : 'false'}"
                  onclick="setPhotoCategory('${escapeHtml(cat)}')"
                  class="filter-pill shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-full ${active ? 'is-active' : ''}"
                >
                  ${escapeHtml(cat)}
                </button>
              `;
            }).join('')}
          </div>
          <span class="font-sans-ui text-xs text-secondary-book shrink-0 tabular-nums">
            ${filteredPhotos.length} khung hình
          </span>
        </div>

        ${
          filteredPhotos.length === 0
            ? `
              <div class="text-center py-14 rounded border border-dashed border-hairline bg-subtle-book">
                <p class="font-serif-book text-lg text-secondary-book italic mb-3">
                  Chưa có khung hình nào trong chủ đề này.
                </p>
                <button
                  type="button"
                  onclick="openUploadModal(this)"
                  class="font-sans-ui text-xs font-medium px-4 py-2 rounded border border-hairline bg-[var(--bg-elevated)] text-accent-book hover:border-[var(--border-strong)] transition-colors"
                >
                  + Thêm bức ảnh đầu tiên
                </button>
              </div>
            `
            : `
              <div class="gallery-masonry">
                ${filteredPhotos
                  .map(photo => {
                    const fb =
                      'https://placehold.co/800x600/E6DCC8/5E5142?text=' +
                      encodeURIComponent(photo.title);
                    const safeSrc = sanitizeImageUrl(photo.src) || fb;
                    const isLiked = likedPhotoIds.includes(photo.id);
                    const likeTotal = (photo.likes || 0) + (isLiked ? 1 : 0);
                    const exifLine = formatExifLine(photo);
                    return `
                      <article
                        onclick="openLightbox('${escapeHtml(photo.id)}', this)"
                        class="gallery-plate"
                        role="button"
                        tabindex="0"
                        onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openLightbox('${escapeHtml(photo.id)}', this);}"
                      >
                        <div>
                          <div class="gallery-photo-wrap mb-3 border border-hairline">
                            <img
                              src="${safeSrc}"
                              onerror="this.onerror=null; this.src='${fb}';"
                              alt="${escapeHtml(photo.title)}"
                              loading="lazy"
                            />
                            <span class="photo-badge absolute top-2.5 left-2.5 font-sans-ui text-[10.5px] font-medium px-2.5 py-0.5 rounded-sm">
                              ${escapeHtml(photo.category)}
                            </span>
                            ${
                              photo.userAdded
                                ? `
                                  <span class="absolute top-2.5 right-2.5 font-sans-ui text-[10px] font-medium px-2 py-0.5 rounded-sm bg-[var(--accent-color)] text-[var(--accent-on)] shadow-sm">
                                    Mới đăng
                                  </span>
                                `
                                : ''
                            }
                          </div>

                          <div class="px-0.5">
                            <h2 class="font-serif-book text-[17.5px] font-medium text-primary-book leading-snug mb-1 line-clamp-1">
                              ${escapeHtml(photo.title)}
                            </h2>
                            <div class="flex items-center justify-between gap-2 font-sans-ui text-[11.5px] text-secondary-book mb-2.5">
                              <span class="truncate inline-flex items-center gap-1">
                                <svg class="w-3 h-3 text-accent-book shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                                  <circle cx="12" cy="10" r="3"></circle>
                                </svg>
                                <span class="truncate">${escapeHtml(photo.location)}</span>
                              </span>
                              <span class="shrink-0 font-medium tabular-nums inline-flex items-center gap-1 ${isLiked ? 'text-accent-book' : 'text-secondary-book'}">
                                ${
                                  isLiked
                                    ? '<svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>'
                                    : '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>'
                                }
                                <span>${likeTotal}</span>
                              </span>
                            </div>
                          </div>
                        </div>

                        <div class="pt-2 border-t border-hairline font-mono-code text-[10.5px] text-muted-book truncate" title="${escapeHtml(exifLine)}">
                          ${escapeHtml(exifLine)}
                        </div>
                      </article>
                    `;
                  })
                  .join('')}
              </div>
            `
        }
      </div>
    `;
  } else if (currentView === 'post') {
    const postIndex = publishedPosts.findIndex(p => p.id === currentPostId || p.slug === currentPostId);
    const post = publishedPosts[postIndex] || publishedPosts[0];
    if (!post) {
      container.innerHTML = '<p class="text-secondary-book italic">Chưa có bài viết nào được xuất bản.</p>';
      return;
    }
    const resolvedIndex = postIndex >= 0 ? postIndex : 0;
    const prevPost = resolvedIndex < publishedPosts.length - 1 ? publishedPosts[resolvedIndex + 1] : null;
    const nextPost = resolvedIndex > 0 ? publishedPosts[resolvedIndex - 1] : null;

    container.innerHTML = `
      <article class="fade-in">
        <!-- Nút quay lại mục lục -->
        <div class="mb-7 sm:mb-8">
          <a
            href="#home"
            onclick="navigateTo('home'); return false;"
            class="font-sans-ui text-xs text-secondary-book hover:text-primary-book transition-colors inline-flex items-center gap-1.5"
          >
            <span aria-hidden="true">←</span>
            <span>Quay lại mục lục</span>
          </a>
        </div>

        <!-- Tiêu đề & Metadata -->
        <header class="mb-9 sm:mb-10 pb-7 sm:pb-8 border-b border-hairline">
          <div class="font-sans-ui text-xs text-secondary-book mb-3 flex flex-wrap items-center gap-2 tabular-nums">
            <span class="text-accent-book font-medium">${escapeHtml(post.category)}</span>
            <span aria-hidden="true">·</span>
            <span>${escapeHtml(post.date)}</span>
            <span aria-hidden="true">·</span>
            <span>${escapeHtml(post.readTime)}</span>
          </div>
          <h1 class="font-serif-book text-2xl sm:text-[33px] font-semibold leading-[1.28] tracking-tight text-primary-book">
            ${escapeHtml(post.title)}
          </h1>
        </header>

        <!-- Nội dung bài viết chuẩn sách in -->
        <div class="prose-book text-primary-book">
          ${post.content}
        </div>

        <!-- Thẻ tag tương tác (nhấn để lọc trong Lưu trữ) -->
        <div class="mt-11 sm:mt-12 pt-6 border-t border-hairline font-sans-ui text-xs text-secondary-book flex flex-wrap items-center gap-2.5">
          <span>Chủ đề:</span>
          ${post.tags
            .map(
              tag => `
                <a
                  href="#archive/tag/${encodeURIComponent(tag)}"
                  onclick="navigateTo('archive', '${escapeHtml(tag)}'); return false;"
                  class="px-2.5 py-0.5 rounded border border-hairline bg-subtle-book text-primary-book hover:text-accent-book hover:border-[var(--accent-border)] transition-colors"
                >
                  #${escapeHtml(tag)}
                </a>
              `
            )
            .join('')}
        </div>

        <!-- Điều hướng Bài trước / Bài tiếp theo -->
        <nav class="mt-9 sm:mt-10 pt-8 border-t border-hairline grid grid-cols-1 sm:grid-cols-2 gap-6 font-sans-ui" aria-label="Điều hướng bài viết">
          <div>
            ${
              prevPost
                ? `
                  <a
                    href="#post/${escapeHtml(prevPost.id)}"
                    onclick="navigateTo('post', '${escapeHtml(prevPost.id)}'); return false;"
                    class="group block"
                  >
                    <span class="text-xs text-secondary-book block mb-1">← Bài trước</span>
                    <span class="font-serif-book text-[15.5px] font-medium text-primary-book group-hover:text-accent-book transition-colors line-clamp-1">
                      ${escapeHtml(prevPost.title)}
                    </span>
                  </a>
                `
                : ''
            }
          </div>
          <div class="sm:text-right">
            ${
              nextPost
                ? `
                  <a
                    href="#post/${escapeHtml(nextPost.id)}"
                    onclick="navigateTo('post', '${escapeHtml(nextPost.id)}'); return false;"
                    class="group block"
                  >
                    <span class="text-xs text-secondary-book block mb-1">Bài tiếp theo →</span>
                    <span class="font-serif-book text-[15.5px] font-medium text-primary-book group-hover:text-accent-book transition-colors line-clamp-1">
                      ${escapeHtml(nextPost.title)}
                    </span>
                  </a>
                `
                : ''
            }
          </div>
        </nav>
      </article>
    `;
  } else if (currentView === 'archive') {
    const visiblePosts = activeArchiveTag
      ? publishedPosts.filter(p => (p.tags || []).includes(activeArchiveTag))
      : publishedPosts;
    const years = [...new Set(visiblePosts.map(p => p.year))];
    const totalPhotos = getAllPhotos().length;

    container.innerHTML = `
      <div class="fade-in">
        <header class="mb-9 sm:mb-10 pb-6 border-b border-hairline">
          <h1 class="font-serif-book text-2xl sm:text-3xl font-semibold text-primary-book mb-2">
            Mục lục lưu trữ
          </h1>
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="text-secondary-book text-sm font-sans-ui tabular-nums">
              ${
                activeArchiveTag
                  ? `Tìm thấy ${visiblePosts.length} bài viết mang thẻ <span class="text-accent-book font-medium">#${escapeHtml(activeArchiveTag)}</span>.`
                  : `Toàn bộ ${publishedPosts.length} trang viết được xếp theo niên đại.`
              }
            </p>
            <div class="flex items-center gap-3 font-sans-ui text-xs">
              ${
                activeArchiveTag
                  ? `
                    <button
                      type="button"
                      onclick="navigateTo('archive')"
                      class="text-accent-book hover:underline underline-offset-4"
                    >
                      Xem tất cả bài viết
                    </button>
                  `
                  : `
                    <a
                      href="#photos"
                      onclick="navigateTo('photos'); return false;"
                      class="text-secondary-book hover:text-accent-book transition-colors tabular-nums"
                    >
                      Kho ảnh (${totalPhotos} khung hình) →
                    </a>
                  `
              }
            </div>
          </div>
        </header>

        ${
          visiblePosts.length === 0
            ? `
              <div class="py-10 text-center border border-dashed border-hairline rounded bg-subtle-book">
                <p class="font-serif-book text-base text-secondary-book italic mb-3">
                  Không có bài viết nào mang thẻ này.
                </p>
                <button
                  type="button"
                  onclick="navigateTo('archive')"
                  class="font-sans-ui text-xs font-medium text-accent-book hover:underline"
                >
                  Quay lại toàn bộ mục lục
                </button>
              </div>
            `
            : `
              <div class="space-y-11 sm:space-y-12">
                ${years
                  .map(
                    year => `
                      <section>
                        <h2 class="font-sans-ui text-xs font-semibold uppercase tracking-widest text-accent-book pb-3 mb-4 border-b border-hairline tabular-nums">
                          Năm ${escapeHtml(year)}
                        </h2>
                        <ul class="space-y-4">
                          ${visiblePosts
                            .filter(p => p.year === year)
                            .map(
                              post => `
                                <li class="flex items-baseline justify-between gap-4">
                                  <div class="flex items-baseline gap-4 sm:gap-5 min-w-0">
                                    <span class="font-sans-ui text-xs text-secondary-book w-14 sm:w-16 shrink-0 tabular-nums">
                                      ${escapeHtml(post.archiveDate)}
                                    </span>
                                    <a
                                      href="#post/${escapeHtml(post.id)}"
                                      onclick="navigateTo('post', '${escapeHtml(post.id)}'); return false;"
                                      class="font-serif-book text-[17px] sm:text-[18.5px] text-primary-book hover:text-accent-book transition-colors leading-snug"
                                    >
                                      ${escapeHtml(post.title)}
                                    </a>
                                  </div>
                                  <span class="hidden sm:inline font-sans-ui text-[11px] text-muted-book shrink-0">
                                    ${escapeHtml(post.category)}
                                  </span>
                                </li>
                              `
                            )
                            .join('')}
                        </ul>
                      </section>
                    `
                  )
                  .join('')}
              </div>
            `
        }
      </div>
    `;
  } else if (currentView === 'about') {
    const aboutPage = getCmsPage('about') || createDefaultCmsState().pages[0];
    const aboutHtml = compileBlocksToHtml(aboutPage.blocks || []);
    const avatarSrc = sanitizeImageUrl(aboutPage.avatarUrl) || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=300&q=80';
    const bookshelf = Array.isArray(aboutPage.bookshelf) ? aboutPage.bookshelf : [];

    container.innerHTML = `
      <div class="fade-in prose-book">
        <header class="mb-8 flex flex-col sm:flex-row sm:items-center gap-6 pb-8 border-b border-hairline">
          <div class="w-20 h-24 shrink-0 rounded-[4px] border border-hairline bg-subtle-book p-1 shadow-inner overflow-hidden">
            <img
              src="${avatarSrc}"
              onerror="this.onerror=null; this.src='https://placehold.co/160x200/E6DCC8/5E5142?text=Tác+Giả';"
              alt="${escapeHtml(aboutPage.title)}"
              class="w-full h-full object-cover"
              style="filter: var(--img-filter);"
            />
          </div>
          <div>
            <h1 class="font-serif-book text-2xl sm:text-3xl font-semibold text-primary-book mb-1.5">
              ${escapeHtml(aboutPage.title)}
            </h1>
            <p class="font-sans-ui text-xs text-secondary-book">
              ${escapeHtml(aboutPage.subtitle || '')}
            </p>
          </div>
        </header>

        ${aboutHtml}

        ${
          bookshelf.length > 0
            ? `
              <h2>Kệ sách đang mở trên bàn</h2>
              <ul class="space-y-3 mt-4 mb-8 text-[16px] sm:text-[17px] text-primary-book">
                ${bookshelf
                  .map(
                    book => `
                      <li class="flex items-baseline justify-between gap-3 border-b border-hairline pb-2.5">
                        <span><em>${escapeHtml(book.title)}</em> — ${escapeHtml(book.author)}</span>
                        <span class="font-sans-ui text-xs ${book.status === 'Đang đọc' ? 'text-accent-book' : 'text-secondary-book'} shrink-0">${escapeHtml(book.status)}</span>
                      </li>
                    `
                  )
                  .join('')}
              </ul>
            `
            : ''
        }
      </div>
    `;
  } else if (currentView === 'page') {
    const customPage = getCmsPage(currentPostId);
    if (!customPage) {
      container.innerHTML = `
        <div class="fade-in py-12 text-center border border-dashed border-hairline rounded bg-subtle-book">
          <p class="font-serif-book text-lg text-secondary-book italic mb-3">Không tìm thấy trang này.</p>
          <a href="#home" onclick="navigateTo('home'); return false;" class="font-sans-ui text-xs text-accent-book hover:underline">Quay lại trang chủ</a>
        </div>
      `;
      return;
    }
    const pageHtml = compileBlocksToHtml(customPage.blocks || []);
    container.innerHTML = `
      <article class="fade-in prose-book">
        <header class="mb-9 pb-7 border-b border-hairline">
          <h1 class="font-serif-book text-2xl sm:text-[33px] font-semibold leading-[1.28] text-primary-book mb-2">
            ${escapeHtml(customPage.title)}
          </h1>
          ${customPage.subtitle ? `<p class="font-sans-ui text-xs text-secondary-book">${escapeHtml(customPage.subtitle)}</p>` : ''}
        </header>
        ${pageHtml}
      </article>
    `;
  }
}

/**
 * 6. Tương tác con dấu triện sách cổ ở Footer
 */
function pressColophonSeal(btnEl) {
  if (btnEl) {
    btnEl.classList.remove('seal-pressed');
    void btnEl.offsetWidth;
    btnEl.classList.add('seal-pressed');
  }
  const notes = getColophonNotes();
  const msg = notes[colophonNoteIndex % notes.length];
  colophonNoteIndex += 1;
  showToast(msg);
}

/**
 * 7. Thông báo nhẹ nhàng (Toast)
 */
function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.style.opacity = '1';
  toast.style.transform = 'translateY(0)';
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
  }, 2600);
}

/**
 * 8. Phím tắt & Khởi tạo ứng dụng
 */
window.addEventListener('keydown', e => {
  const lbEl = document.getElementById('photo-lightbox');
  const upEl = document.getElementById('upload-modal');
  const lbOpen = lbEl && lbEl.classList.contains('is-open');
  const upOpen = upEl && upEl.classList.contains('is-open');

  if (e.key === 'Escape') {
    if (lbOpen) closeLightbox();
    if (upOpen) closeUploadModal();
  } else if (lbOpen && e.key === 'ArrowLeft') {
    e.preventDefault();
    navigateLightbox(-1);
  } else if (lbOpen && e.key === 'ArrowRight') {
    e.preventDefault();
    navigateLightbox(1);
  }
});

window.addEventListener('hashchange', handleHashRoute);

window.addEventListener(
  'scroll',
  () => {
    if (currentView !== 'post' || progressTicking) return;
    progressTicking = true;
    requestAnimationFrame(() => {
      updateReadingProgress();
      progressTicking = false;
    });
  },
  { passive: true }
);

window.addEventListener('DOMContentLoaded', () => {
  hydrateBlogDataFromCms();
  applySiteSettingsToChrome();
  loadPhotoState();
  initUploadDropZone();
  initLightboxTouchSwipe();

  const savedTheme = localStorage.getItem('minimalism-blog-theme') || getSiteSettings().appearance.defaultTheme || 'antique';
  setTheme(savedTheme);
  handleHashRoute();

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.documentElement.classList.remove('no-theme-transition');
    });
  });
});
