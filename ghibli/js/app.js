let currentView = 'home';
let currentPostId = null;


let userPhotos = [];
let likedPhotoIds = [];
let activePhotoCategory = 'Tất cả';
let lightboxPhotoId = null;
let pendingUploadDataUrl = '';
let confirmDeletePending = false;

function loadPhotoState() {
  try {
    const savedUserPhotos = JSON.parse(localStorage.getItem('ghibli-user-photos') || '[]');
    if (Array.isArray(savedUserPhotos)) userPhotos = savedUserPhotos;
  } catch (e) {
    userPhotos = [];
  }

  try {
    const savedLikes = JSON.parse(localStorage.getItem('ghibli-liked-photos') || '[]');
    if (Array.isArray(savedLikes)) likedPhotoIds = savedLikes;
  } catch (e) {
    likedPhotoIds = [];
  }
}

function saveUserPhotos() {
  try {
    localStorage.setItem('ghibli-user-photos', JSON.stringify(userPhotos));
    return true;
  } catch (e) {
    return false;
  }
}

function saveLikedPhotos() {
  try {
    localStorage.setItem('ghibli-liked-photos', JSON.stringify(likedPhotoIds));
  } catch (e) {
    // Bỏ qua lỗi lưu trữ
  }
}

function getAllPhotos() {
  return [...userPhotos, ...DEFAULT_PHOTOS];
}

function getFilteredPhotos() {
  const all = getAllPhotos();
  if (activePhotoCategory === 'Tất cả') return all;
  return all.filter(p => p.category === activePhotoCategory);
}

function formatExifLine(photo) {
  return [photo.camera, photo.lens, photo.aperture, photo.shutter, photo.iso]
    .filter(Boolean)
    .join(' · ');
}

function setPhotoCategory(cat) {
  activePhotoCategory = cat;
  render();
}

function updateLightboxUI() {
  const list = currentView === 'photos' ? getFilteredPhotos() : getAllPhotos();
  const idx = list.findIndex(p => p.id === lightboxPhotoId);
  const photo = list[idx] || getAllPhotos().find(p => p.id === lightboxPhotoId);
  if (!photo) return;

  const fallbackUrl = 'https://placehold.co/1000x750/F3ECDD/6C5F50?text=' + encodeURIComponent(photo.title);
  const safeSrc = sanitizeImageUrl(photo.src) || fallbackUrl;
  const imgEl = document.getElementById('lb-img');
  imgEl.onerror = function () {
    this.onerror = null;
    this.src = fallbackUrl;
  };
  imgEl.src = safeSrc;
  imgEl.alt = photo.title;

  document.getElementById('lb-counter').textContent = `${idx >= 0 ? idx + 1 : 1} / ${list.length}`;
  document.getElementById('lb-category').textContent = photo.category;
  document.getElementById('lb-location').textContent = photo.location;
  document.getElementById('lb-date').textContent = photo.date;
  document.getElementById('lb-title').textContent = photo.title;
  document.getElementById('lb-story').textContent = photo.story || 'Một khoảnh khắc lặng lẽ được giữ lại qua ống kính.';

  // Cuộn phần thông tin EXIF về đầu mỗi khi chuyển sang ảnh mới
  const scrollBody = document.getElementById('lb-scroll-body');
  if (scrollBody) scrollBody.scrollTop = 0;

  const isLiked = likedPhotoIds.includes(photo.id);
  const displayLikes = (photo.likes || 0) + (isLiked ? 1 : 0);
  const likeBtn = document.getElementById('lb-like-btn');
  const likeIcon = document.getElementById('lb-like-icon');

  if (isLiked) {
    likeBtn.classList.add('like-btn-active');
    likeIcon.innerHTML = `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
  } else {
    likeBtn.classList.remove('like-btn-active');
    likeIcon.innerHTML = `<svg class="w-4 h-4 text-secondary-g" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
  }
  document.getElementById('lb-like-count').textContent = displayLikes;

  const deleteBtn = document.getElementById('lb-delete-btn');
  const deleteLabel = document.getElementById('lb-delete-label');
  if (photo.userAdded) {
    deleteBtn.classList.remove('hidden');
    deleteLabel.textContent = confirmDeletePending ? 'Bấm lần nữa để xóa' : 'Xóa ảnh';
  } else {
    deleteBtn.classList.add('hidden');
  }

  const exifItems = [
    { label: 'Máy ảnh', value: photo.camera || '—', full: true },
    { label: 'Ống kính', value: photo.lens || '—' },
    { label: 'Khẩu độ', value: photo.aperture || '—' },
    { label: 'Tốc độ màn trập', value: photo.shutter || '—' },
    { label: 'Độ nhạy sáng', value: photo.iso || '—' }
  ];

  document.getElementById('lb-exif-grid').innerHTML = exifItems.map(item => `
    <div class="${item.full ? 'col-span-2 pb-2.5 border-b border-soft-g/70' : ''}">
      <dt class="font-ui-ghibli text-[10.5px] font-semibold uppercase tracking-wider text-secondary-g mb-0.5">${escapeHtml(item.label)}</dt>
      <dd class="font-mono-code text-[13px] font-medium text-primary-g truncate" title="${escapeHtml(item.value)}">${escapeHtml(item.value)}</dd>
    </div>
  `).join('');
}

function toggleLikeCurrentPhoto() {
  if (!lightboxPhotoId) return;
  const idx = likedPhotoIds.indexOf(lightboxPhotoId);
  if (idx >= 0) {
    likedPhotoIds.splice(idx, 1);
  } else {
    likedPhotoIds.push(lightboxPhotoId);
    showToast('Đã thả tim cho khung hình này ❤️');
  }
  saveLikedPhotos();
  updateLightboxUI();
  if (currentView === 'photos') render();
}

function shareCurrentPhoto() {
  const photo = getAllPhotos().find(p => p.id === lightboxPhotoId);
  if (!photo) return;
  const shareUrl = `${window.location.href.split('#')[0]}#photo/${photo.id}`;
  const ta = document.createElement('textarea');
  ta.value = shareUrl;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast(`Đã sao chép liên kết ảnh "${photo.title}" 🔗`);
  } catch (e) {
    showToast('Đã sẵn sàng chia sẻ khung hình này 🌿');
  } finally {
    document.body.removeChild(ta);
  }
}

function requestDeleteCurrentPhoto() {
  if (!lightboxPhotoId) return;
  if (!confirmDeletePending) {
    confirmDeletePending = true;
    updateLightboxUI();
    showToast('Bấm nút Xóa ảnh thêm một lần nữa để xác nhận');
    return;
  }
  userPhotos = userPhotos.filter(p => p.id !== lightboxPhotoId);
  saveUserPhotos();
  closeLightbox();
  render();
  showToast('Đã gỡ bức ảnh khỏi Góc ảnh 🍃');
}

/* =========================================================================
   HIỆU ỨNG ĐÓNG/MỞ POPUP CHUẨN MACOS QUICK LOOK / SEQUOIA SPRING
   ========================================================================= */
let lightboxCloseTimer = null;
let uploadCloseTimer = null;
let imageSlideTimer = null;

/**
 * Tính toán độ lệch tâm tinh tế (giới hạn trong ±56px) giữa phần tử kích hoạt và tâm màn hình
 * giúp cửa sổ phóng mở tự nhiên từ chính vị trí nhấn mà không bay quá đà.
 */
function applyMacOSOriginOffset(winEl, triggerEl) {
  if (!winEl) return;
  if (triggerEl && typeof triggerEl.getBoundingClientRect === 'function') {
    const rect = triggerEl.getBoundingClientRect();
    const rawDx = (rect.left + rect.width / 2) - (window.innerWidth / 2);
    const rawDy = (rect.top + rect.height / 2) - (window.innerHeight / 2);
    const clamp = (val, limit) => Math.max(-limit, Math.min(limit, val));
    const dx = clamp(rawDx * 0.28, 56);
    const dy = clamp(rawDy * 0.28, 56);
    winEl.style.setProperty('--from-x', `${dx.toFixed(1)}px`);
    winEl.style.setProperty('--from-y', `${dy.toFixed(1)}px`);
  } else {
    winEl.style.setProperty('--from-x', '0px');
    winEl.style.setProperty('--from-y', '16px');
  }
}

function openLightbox(photoId, triggerEl = null) {
  const photos = currentView === 'photos' ? getFilteredPhotos() : getAllPhotos();
  const target = photos.find(p => p.id === photoId) || getAllPhotos().find(p => p.id === photoId);
  if (!target) return;

  clearTimeout(lightboxCloseTimer);
  clearTimeout(imageSlideTimer);
  lightboxPhotoId = target.id;
  confirmDeletePending = false;

  const imgEl = document.getElementById('lb-img');
  if (imgEl) {
    imgEl.style.opacity = '1';
    imgEl.style.transform = 'translate3d(0, 0, 0)';
  }

  updateLightboxUI();

  const modal = document.getElementById('photo-lightbox');
  const win = document.getElementById('photo-lightbox-window');
  applyMacOSOriginOffset(win, triggerEl);

  modal.classList.remove('is-closing', 'is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';

  // Đảm bảo trình duyệt nhận trạng thái ban đầu trước khi kích hoạt spring transition
  void win.offsetWidth;
  requestAnimationFrame(() => {
    modal.classList.add('is-open');
  });
}

function closeLightbox() {
  const modal = document.getElementById('photo-lightbox');
  if (!modal || !modal.classList.contains('is-open')) return;

  modal.classList.remove('is-open');
  modal.classList.add('is-closing');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';

  clearTimeout(lightboxCloseTimer);
  lightboxCloseTimer = setTimeout(() => {
    modal.classList.remove('is-closing');
    lightboxPhotoId = null;
    confirmDeletePending = false;
  }, 240);
}

/**
 * Chuyển ảnh kế tiếp/trước đó với hiệu ứng trượt nhẹ ±16px + fade mượt 240ms
 */
function navigateLightbox(step) {
  const list = currentView === 'photos' ? getFilteredPhotos() : getAllPhotos();
  if (!list.length) return;
  const idx = list.findIndex(p => p.id === lightboxPhotoId);
  const nextIdx = (idx + step + list.length) % list.length;
  lightboxPhotoId = list[nextIdx].id;
  confirmDeletePending = false;

  const imgEl = document.getElementById('lb-img');
  const directionOffset = step > 0 ? 16 : -16;

  clearTimeout(imageSlideTimer);
  // Ẩn và dịch nhẹ về hướng mới ngay lập tức, sau đó trượt mượt về tâm
  imgEl.style.transition = 'none';
  imgEl.style.opacity = '0';
  imgEl.style.transform = `translate3d(${directionOffset}px, 0, 0)`;

  updateLightboxUI();

  void imgEl.offsetWidth;
  imgEl.style.transition = '';
  requestAnimationFrame(() => {
    imgEl.style.opacity = '1';
    imgEl.style.transform = 'translate3d(0, 0, 0)';
  });
}

/**
 * Hỗ trợ vuốt cảm ứng trái/phải (touch swipe) trên sân khấu ảnh cho điện thoại & tablet
 */
function initLightboxTouchSwipe() {
  const stage = document.getElementById('lb-stage');
  if (!stage) return;

  let startX = 0;
  let startY = 0;
  let isTracking = false;

  stage.addEventListener('touchstart', (e) => {
    if (!e.touches || e.touches.length !== 1) return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    isTracking = true;
  }, { passive: true });

  stage.addEventListener('touchmove', (e) => {
    if (!isTracking || !e.touches || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - startX;
    const dy = e.touches[0].clientY - startY;
    // Nếu người dùng đang vuốt dọc thì bỏ theo dõi để không cản cuộn tự nhiên
    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 20) {
      isTracking = false;
    }
  }, { passive: true });

  stage.addEventListener('touchend', (e) => {
    if (!isTracking || !e.changedTouches || e.changedTouches.length !== 1) return;
    isTracking = false;
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    // Ngưỡng vuốt ngang rõ ràng (> 42px)
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) {
        navigateLightbox(1);
      } else {
        navigateLightbox(-1);
      }
    }
  }, { passive: true });
}

/* =========================================================================
   MODAL "+ ĐĂNG ẢNH MỚI" (CHỌN FILE / KÉO THẢ / DÁN URL)
   ========================================================================= */
function openUploadModal(triggerEl = null) {
  clearTimeout(uploadCloseTimer);
  pendingUploadDataUrl = '';
  document.getElementById('upload-photo-form').reset();
  document.getElementById('upload-preview-empty').classList.remove('hidden');
  document.getElementById('upload-preview-wrap').classList.add('hidden');
  document.getElementById('upload-preview-img').src = '';

  const modal = document.getElementById('upload-modal');
  const win = document.getElementById('upload-modal-window');
  applyMacOSOriginOffset(win, triggerEl);

  modal.classList.remove('is-closing', 'is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';

  void win.offsetWidth;
  requestAnimationFrame(() => {
    modal.classList.add('is-open');
  });
}

function closeUploadModal() {
  const modal = document.getElementById('upload-modal');
  if (!modal || !modal.classList.contains('is-open')) return;

  modal.classList.remove('is-open');
  modal.classList.add('is-closing');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';

  clearTimeout(uploadCloseTimer);
  uploadCloseTimer = setTimeout(() => {
    modal.classList.remove('is-closing');
  }, 240);
}

function showUploadPreview(src) {
  const emptyEl = document.getElementById('upload-preview-empty');
  const wrapEl = document.getElementById('upload-preview-wrap');
  const imgEl = document.getElementById('upload-preview-img');
  if (!src) {
    emptyEl.classList.remove('hidden');
    wrapEl.classList.add('hidden');
    imgEl.src = '';
    return;
  }
  imgEl.src = src;
  emptyEl.classList.add('hidden');
  wrapEl.classList.remove('hidden');
}

function processImageFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    showToast('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WebP)');
    return;
  }

  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      // Nén ảnh gọn nhẹ (tối đa 1280px) để lưu ổn định trong localStorage
      const maxSide = 1280;
      let width = img.width;
      let height = img.height;
      if (width > maxSide || height > maxSide) {
        if (width >= height) {
          height = Math.round((height * maxSide) / width);
          width = maxSide;
        } else {
          width = Math.round((width * maxSide) / height);
          height = maxSide;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      try {
        pendingUploadDataUrl = canvas.toDataURL('image/jpeg', 0.82);
      } catch (err) {
        pendingUploadDataUrl = ev.target.result;
      }
      document.getElementById('upload-url-input').value = '';
      showUploadPreview(pendingUploadDataUrl);
    };
    img.onerror = () => {
      showToast('Không thể đọc tệp ảnh này');
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function handleFileSelect(event) {
  const file = event.target.files && event.target.files[0];
  if (file) processImageFile(file);
}

function handleUrlPreview(url) {
  const trimmed = sanitizeImageUrl(url);
  if (trimmed) {
    pendingUploadDataUrl = '';
    showUploadPreview(trimmed);
  } else if (!pendingUploadDataUrl) {
    showUploadPreview('');
  }
}

function initUploadDropZone() {
  const zone = document.getElementById('upload-drop-zone');
  if (!zone) return;

  ['dragenter', 'dragover'].forEach(evtName => {
    zone.addEventListener(evtName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      zone.classList.add('drop-zone-active');
    });
  });

  ['dragleave', 'drop'].forEach(evtName => {
    zone.addEventListener(evtName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      zone.classList.remove('drop-zone-active');
    });
  });

  zone.addEventListener('drop', (e) => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) processImageFile(file);
  });
}

function submitNewPhoto(event) {
  event.preventDefault();

  const urlInput = sanitizeImageUrl(document.getElementById('upload-url-input').value);
  const imageSrc = pendingUploadDataUrl || urlInput;
  if (!imageSrc) {
    showToast('Hãy chọn một tệp ảnh hoặc dán đường dẫn URL hợp lệ nhé!');
    return;
  }

  const title = document.getElementById('upload-title').value.trim();
  if (!title) {
    showToast('Hãy đặt một tiêu đề cho bức ảnh nhé!');
    return;
  }

  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();
  const washiStyles = ['washi-green', 'washi-warm', 'washi-gold'];

  const newPhoto = {
    id: 'user-photo-' + Date.now(),
    title: title,
    category: document.getElementById('upload-category').value || 'Đời thường',
    location: document.getElementById('upload-location').value.trim() || 'Một góc nhỏ bình yên',
    date: `${day} Th${month}, ${year}`,
    camera: document.getElementById('upload-camera').value.trim() || 'Máy ảnh cá nhân',
    lens: document.getElementById('upload-lens').value.trim() || '35mm',
    aperture: document.getElementById('upload-aperture').value.trim() || 'f/2.0',
    shutter: document.getElementById('upload-shutter').value.trim() || '1/250s',
    iso: document.getElementById('upload-iso').value.trim() || 'ISO 200',
    story: document.getElementById('upload-story').value.trim() || 'Một khoảnh khắc đáng nhớ vừa được lưu lại.',
    likes: 0,
    washi: washiStyles[userPhotos.length % washiStyles.length],
    src: imageSrc,
    userAdded: true
  };

  userPhotos.unshift(newPhoto);
  if (!saveUserPhotos()) {
    userPhotos.shift();
    showToast('Bộ nhớ trình duyệt đã đầy, hãy thử dùng ảnh nhẹ hơn hoặc dán URL');
    return;
  }

  activePhotoCategory = 'Tất cả';
  closeUploadModal();
  if (currentView !== 'photos') {
    navigateTo('photos');
  } else {
    render();
  }
  showToast('Đã lưu bức ảnh mới vào Góc ảnh ✨');
}

/* =========================================================================
   1. QUẢN LÝ 3 CHẾ ĐỘ THỜI GIAN STUDIO GHIBLI
   ========================================================================= */
function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem('ghibli-blog-theme', theme);
  } catch (e) {}

  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.style.backgroundColor = 'transparent';
    btn.style.color = 'var(--text-secondary)';
    btn.style.boxShadow = 'none';
  });

  const activeBtn = document.getElementById('btn-' + theme);
  if (activeBtn) {
    activeBtn.style.backgroundColor = 'var(--card-solid)';
    activeBtn.style.color = 'var(--text-primary)';
    activeBtn.style.boxShadow = '0 2px 6px rgba(0, 0, 0, 0.08)';
  }

  renderParticles(theme);
}

/* =========================================================================
   2. HIỆU ỨNG SAO ĐÊM & HẠT BAY TỰ NHIÊN
   ========================================================================= */
function initStars() {
  const layer = document.getElementById('stars-layer');
  if (!layer) return;
  let html = '';
  for (let i = 0; i < 42; i++) {
    const left = (Math.random() * 100).toFixed(2);
    const top = (Math.random() * 68).toFixed(2);
    const size = (1.5 + Math.random() * 2.5).toFixed(1);
    const delay = (Math.random() * 4).toFixed(2);
    html += `<span class="star-dot" style="left:${left}%;top:${top}%;width:${size}px;height:${size}px;animation-delay:${delay}s;"></span>`;
  }
  layer.innerHTML = html;
}

function renderParticles(theme) {
  const layer = document.getElementById('particles-layer');
  if (!layer) return;

  const count = 14;
  let html = '';
  for (let i = 0; i < count; i++) {
    const left = (Math.random() * 96).toFixed(1);
    const duration = (14 + Math.random() * 16).toFixed(1);
    const delay = (-Math.random() * 20).toFixed(1);
    const size = theme === 'starlight'
      ? (4 + Math.random() * 4).toFixed(1)
      : (5 + Math.random() * 5).toFixed(1);

    let color = 'rgba(255, 253, 245, 0.85)';
    let shadow = '0 0 6px rgba(255, 255, 255, 0.5)';

    if (theme === 'sunset') {
      color = i % 2 === 0 ? 'rgba(235, 165, 92, 0.82)' : 'rgba(218, 114, 82, 0.78)';
      shadow = 'none';
    } else if (theme === 'starlight') {
      color = 'rgba(246, 232, 134, 0.92)';
      shadow = '0 0 10px 2px rgba(246, 232, 134, 0.65)';
    }

    html += `<span class="float-particle" style="left:${left}%;width:${size}px;height:${size}px;background:${color};box-shadow:${shadow};animation-duration:${duration}s;animation-delay:${delay}s;"></span>`;
  }
  layer.innerHTML = html;
}

/* =========================================================================
   3. TƯƠNG TÁC VỚI BỒ HÓNG & SAO CHÉP MÃ NGUỒN
   ========================================================================= */
const SOOT_MESSAGES = [
  'Bồ Hóng nhỏ vừa nhảy cẫng lên chào bạn! ✨',
  'Chú Bồ Hóng tặng bạn một viên kẹo sao Konpeito ⭐',
  'Bồ Hóng đang trông coi kho sách bên hiên giúp bạn 🌿'
];

function pokeSootSprite(el, idx) {
  el.classList.remove('soot-bounce');
  void el.offsetWidth;
  el.classList.add('soot-bounce');
  showToast(SOOT_MESSAGES[idx % SOOT_MESSAGES.length]);
}

function copyCodeBlock(preId, buttonEl) {
  const preEl = document.getElementById(preId);
  if (!preEl) return;
  const text = preEl.innerText;

  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.opacity = '0';
  document.body.appendChild(textArea);
  textArea.select();

  try {
    document.execCommand('copy');
    const labelSpan = buttonEl.querySelector('span');
    const originalText = labelSpan.textContent;
    labelSpan.textContent = 'Đã chép ✓';
    buttonEl.style.color = 'var(--accent-green)';
    showToast('Đã sao chép đoạn mã vào bộ nhớ tạm 🌿');
    setTimeout(() => {
      labelSpan.textContent = originalText;
      buttonEl.style.color = '';
    }, 1800);
  } catch (err) {
    showToast('Không thể sao chép tự động');
  } finally {
    document.body.removeChild(textArea);
  }
}

/* =========================================================================
   4. ĐIỀU HƯỚNG & RENDER NỘI DUNG (TỐI ƯU KHUNG RỘNG ĐA MÀN HÌNH)
   ========================================================================= */
let suppressHashChange = false;

function buildViewHash(view, postId = null) {
  if (view === 'post' && postId) return `#post/${postId}`;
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

function navigateTo(view, postId = null, options = {}) {
  currentView = view;
  currentPostId = postId;

  const mainContainer = document.getElementById('main-container');
  if (mainContainer) {
    if (view === 'photos') {
      mainContainer.classList.remove('max-w-[760px]');
      mainContainer.classList.add('max-w-[960px]', 'xl:max-w-[1080px]');
    } else {
      mainContainer.classList.remove('max-w-[960px]', 'xl:max-w-[1080px]');
      mainContainer.classList.add('max-w-[760px]');
    }
  }

  document.querySelectorAll('.nav-item').forEach(item => {
    item.style.backgroundColor = 'transparent';
    item.style.color = 'var(--text-secondary)';
  });

  const activeNavId = view === 'post' ? 'nav-home' : 'nav-' + view;
  const activeNav = document.getElementById(activeNavId);
  if (activeNav) {
    activeNav.style.backgroundColor = 'var(--pill-active-bg)';
    activeNav.style.color = 'var(--pill-active-text)';
  }

  if (!options.skipHash) {
    updateUrlHash(buildViewHash(view, postId));
  }

  render();
  window.scrollTo({ top: 0, behavior: options.instantScroll ? 'auto' : 'smooth' });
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
  } else if (hash === 'about') {
    navigateTo('about', null, { skipHash: true, instantScroll: true });
  } else if (hash.startsWith('post/')) {
    navigateTo('post', hash.slice('post/'.length), { skipHash: true, instantScroll: true });
  } else if (hash.startsWith('photo/')) {
    navigateTo('photos', null, { skipHash: true, instantScroll: true });
    openLightbox(hash.slice('photo/'.length));
  } else {
    navigateTo('home', null, { skipHash: true, instantScroll: true });
  }
}

function render() {
  const container = document.getElementById('app-content');

  if (currentView === 'home') {
    const recentPhotos = getAllPhotos().slice(0, 3);

    container.innerHTML = `
      <div class="fade-in">
        <section class="pb-6 sm:pb-7 mb-6 sm:mb-7 border-b border-soft-g">
          <p class="text-[17px] sm:text-[19px] leading-relaxed text-secondary-g italic">
            Nơi lưu giữ những tản văn về sách cũ, ghi chép kỹ thuật tối giản và những khoảng lặng bên hiên nhà.
          </p>
        </section>

        <section class="space-y-3">
          ${POSTS.map((post) => `
            <article class="post-card">
              <a
                href="#post/${post.id}"
                onclick="navigateTo('post', '${post.id}'); return false;"
                class="block group"
              >
                <div class="font-ui-ghibli text-xs text-secondary-g mb-2 flex flex-wrap items-center gap-2 font-semibold">
                  <span>${post.date}</span>
                  <span class="opacity-50">·</span>
                  <span>${post.readTime}</span>
                  ${post.languages && post.languages.length > 0 ? `
                    <span class="opacity-50">·</span>
                    <span class="inline-flex flex-wrap gap-1.5">
                      ${post.languages.map((lang, i) => `
                        <span class="font-mono-code text-[11px] font-medium px-2 py-0.5 rounded-full border border-soft-g ${i % 2 === 0 ? 'text-accent-green bg-subtle-g' : 'text-accent-warm bg-subtle-g'}">
                          ${lang}
                        </span>
                      `).join('')}
                    </span>
                  ` : ''}
                </div>
                <h2 class="post-title font-serif-book text-[19.5px] sm:text-[23.5px] font-semibold text-primary-g leading-snug mb-2 transition-colors">
                  ${post.title}
                </h2>
                <p class="text-secondary-g text-[15.5px] sm:text-[16.5px] leading-relaxed line-clamp-2">
                  ${post.excerpt}
                </p>
              </a>
            </article>
          `).join('')}
        </section>

        <!-- Dải xem trước "Khung hình mới ghé qua" kết nối sang Góc ảnh -->
        <section class="mt-11 sm:mt-12 pt-8 sm:pt-9 border-t border-soft-g">
          <div class="flex flex-wrap items-end justify-between gap-3 mb-6">
            <div>
              <div class="font-ui-ghibli text-[11px] font-bold uppercase tracking-widest text-accent-green mb-1 flex items-center gap-1.5">
                <span>📷</span>
                <span>Góc nhiếp ảnh</span>
              </div>
              <h2 class="font-serif-book text-xl sm:text-2xl font-semibold text-primary-g">
                Khung hình mới ghé qua
              </h2>
            </div>
            <a
              href="#photos"
              onclick="navigateTo('photos'); return false;"
              class="font-ui-ghibli text-xs font-bold text-accent-green hover:text-accent-warm transition-colors inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-subtle-g border border-soft-g"
            >
              <span>Xem toàn bộ Góc ảnh</span>
              <span>→</span>
            </a>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-5">
            ${recentPhotos.map(photo => {
              const fb = 'https://placehold.co/600x450/F3ECDD/6C5F50?text=' + encodeURIComponent(photo.title);
              const safeSrc = sanitizeImageUrl(photo.src) || fb;
              return `
                <div
                  onclick="openLightbox('${escapeHtml(photo.id)}', this)"
                  class="mini-postcard group"
                  role="button"
                  tabindex="0"
                  onkeydown="if(event.key==='Enter') openLightbox('${escapeHtml(photo.id)}', this)"
                >
                  <span class="washi-tape ${escapeHtml(photo.washi || 'washi-green')}" style="width:48px;height:14px;top:-7px;"></span>
                  <div class="aspect-[4/3] overflow-hidden rounded-xl bg-subtle-g mb-2.5">
                    <img
                      src="${safeSrc}"
                      onerror="this.onerror=null; this.src='${fb}';"
                      alt="${escapeHtml(photo.title)}"
                      loading="lazy"
                      class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      style="filter: var(--img-filter);"
                    />
                  </div>
                  <h3 class="font-serif-book text-[14.5px] font-semibold text-primary-g group-hover:text-accent-green transition-colors line-clamp-1 px-1">
                    ${escapeHtml(photo.title)}
                  </h3>
                  <p class="font-ui-ghibli text-[11px] text-secondary-g line-clamp-1 px-1 mt-0.5">
                    📍 ${escapeHtml(photo.location)}
                  </p>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      </div>
    `;
  } else if (currentView === 'photos') {
    const filteredPhotos = getFilteredPhotos();

    container.innerHTML = `
      <div class="fade-in">
        <header class="pb-6 sm:pb-7 mb-6 sm:mb-7 border-b border-soft-g flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div class="font-ui-ghibli text-[11px] font-bold uppercase tracking-widest text-accent-green mb-1.5 flex items-center gap-1.5">
              <span>🎞️</span>
              <span>Cuốn album bưu thiếp</span>
            </div>
            <h1 class="font-serif-book text-2xl sm:text-[32px] font-semibold text-primary-g leading-tight mb-2">
              Góc ảnh bên hiên
            </h1>
            <p class="text-secondary-g text-[15.5px] sm:text-[16.5px] italic max-w-xl">
              Ngoài những dòng mã nguồn, đây là nơi tôi gom nhặt nắng gió, phố cũ và những khoảnh khắc bình yên qua ống kính.
            </p>
          </div>

          <button
            type="button"
            onclick="openUploadModal(this)"
            class="shrink-0 self-start sm:self-end font-ui-ghibli text-xs sm:text-[13px] font-bold px-4 py-2.5 rounded-full bg-[var(--accent-green)] text-white shadow-sm hover:opacity-90 hover:-translate-y-0.5 active:scale-95 transition-all inline-flex items-center gap-1.5"
          >
            <span>＋</span>
            <span>Đăng ảnh mới</span>
          </button>
        </header>

        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 mb-7 sm:mb-8">
          <div class="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1 font-ui-ghibli text-xs font-bold" role="tablist" aria-label="Lọc ảnh theo chủ đề">
            ${PHOTO_CATEGORIES.map(cat => {
              const active = activePhotoCategory === cat;
              return `
                <button
                  type="button"
                  onclick="setPhotoCategory('${cat}')"
                  class="shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-full border transition-all ${
                    active
                      ? 'border-[var(--accent-green)] bg-[var(--pill-active-bg)] text-[var(--pill-active-text)] shadow-sm'
                      : 'border-soft-g bg-subtle-g text-secondary-g hover:text-primary-g'
                  }"
                >
                  ${cat}
                </button>
              `;
            }).join('')}
          </div>
          <span class="font-ui-ghibli text-xs font-semibold text-secondary-g shrink-0">
            ${filteredPhotos.length} khung hình
          </span>
        </div>

        ${filteredPhotos.length === 0 ? `
          <div class="text-center py-14 rounded-3xl border border-dashed border-soft-g bg-subtle-g">
            <p class="font-serif-book text-lg text-secondary-g italic mb-3">Chưa có khung hình nào trong chủ đề này.</p>
            <button
              type="button"
              onclick="openUploadModal(this)"
              class="font-ui-ghibli text-xs font-bold px-4 py-2 rounded-full border border-soft-g bg-[var(--card-solid)] text-accent-green hover:opacity-85"
            >
              + Thêm bức ảnh đầu tiên
            </button>
          </div>
        ` : `
          <div class="gallery-masonry">
            ${filteredPhotos.map(photo => {
              const fb = 'https://placehold.co/800x600/F3ECDD/6C5F50?text=' + encodeURIComponent(photo.title);
              const safeSrc = sanitizeImageUrl(photo.src) || fb;
              const isLiked = likedPhotoIds.includes(photo.id);
              const likeTotal = (photo.likes || 0) + (isLiked ? 1 : 0);
              const exifLine = formatExifLine(photo);
              return `
                <article
                  onclick="openLightbox('${escapeHtml(photo.id)}', this)"
                  class="gallery-card"
                  role="button"
                  tabindex="0"
                  onkeydown="if(event.key==='Enter') openLightbox('${escapeHtml(photo.id)}', this)"
                >
                  <span class="washi-tape ${escapeHtml(photo.washi || 'washi-green')}" aria-hidden="true"></span>

                  <div>
                    <div class="gallery-photo-wrap mb-3.5">
                      <img
                        src="${safeSrc}"
                        onerror="this.onerror=null; this.src='${fb}';"
                        alt="${escapeHtml(photo.title)}"
                        loading="lazy"
                      />
                      <span class="photo-badge absolute top-2.5 left-2.5 font-ui-ghibli text-[10.5px] font-bold px-2.5 py-0.5 rounded-full">
                        ${escapeHtml(photo.category)}
                      </span>
                      ${photo.userAdded ? `
                        <span class="absolute top-2.5 right-2.5 font-ui-ghibli text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-warm)] text-white shadow-sm">
                          Mới đăng
                        </span>
                      ` : ''}
                    </div>

                    <div class="px-1">
                      <h2 class="font-serif-book text-[17.5px] font-semibold text-primary-g leading-snug mb-1 line-clamp-1">
                        ${escapeHtml(photo.title)}
                      </h2>
                      <div class="flex items-center justify-between gap-2 font-ui-ghibli text-[11.5px] text-secondary-g font-medium mb-2.5">
                        <span class="truncate inline-flex items-center gap-1">
                          <svg class="w-3 h-3 text-accent-green shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                          <span class="truncate">${escapeHtml(photo.location)}</span>
                        </span>
                        <span class="shrink-0 font-semibold inline-flex items-center gap-1 ${isLiked ? 'text-[#C45842]' : 'text-secondary-g'}">
                          ${isLiked
                            ? '<svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>'
                            : '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>'
                          }
                          <span>${likeTotal}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div class="px-2 py-1.5 rounded-xl bg-subtle-g border border-soft-g font-mono-code text-[10.5px] text-secondary-g truncate" title="${escapeHtml(exifLine)}">
                    ${escapeHtml(exifLine)}
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;
  } else if (currentView === 'post') {
    const postIndex = POSTS.findIndex(p => p.id === currentPostId);
    const post = POSTS[postIndex] || POSTS[0];
    const prevPost = postIndex < POSTS.length - 1 ? POSTS[postIndex + 1] : null;
    const nextPost = postIndex > 0 ? POSTS[postIndex - 1] : null;

    container.innerHTML = `
      <article class="fade-in">
        <div class="mb-6 sm:mb-7">
          <a
            href="#home"
            onclick="navigateTo('home'); return false;"
            class="font-ui-ghibli text-xs font-bold text-secondary-g hover:text-accent-green transition-colors inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-subtle-g border border-soft-g"
          >
            <span>←</span>
            <span>Quay lại mục lục</span>
          </a>
        </div>

        <header class="mb-8 sm:mb-9 pb-6 sm:pb-7 border-b border-soft-g">
          <div class="font-ui-ghibli text-xs font-semibold text-secondary-g mb-3 flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-full bg-subtle-g border border-soft-g text-accent-green">${post.category}</span>
            <span>·</span>
            <span>${post.date}</span>
            <span>·</span>
            <span>${post.readTime}</span>
          </div>
          <h1 class="font-serif-book text-2xl sm:text-[33px] font-semibold leading-[1.28] tracking-tight text-primary-g">
            ${post.title}
          </h1>
        </header>

        <div class="prose-ghibli text-primary-g">
          ${post.content}
        </div>

        <div class="mt-11 sm:mt-12 pt-6 border-t border-soft-g font-ui-ghibli text-xs font-semibold text-secondary-g flex flex-wrap items-center gap-2">
          <span>Chủ đề:</span>
          ${post.tags.map(tag => `<span class="px-2.5 py-0.5 rounded-full bg-subtle-g border border-soft-g text-primary-g">#${tag}</span>`).join('')}
        </div>

        <nav class="mt-8 sm:mt-9 pt-7 border-t border-soft-g grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 font-ui-ghibli">
          <div>
            ${prevPost ? `
              <a
                href="#post/${prevPost.id}"
                onclick="navigateTo('post', '${prevPost.id}'); return false;"
                class="group block p-3.5 rounded-2xl border border-soft-g bg-subtle-g hover:border-[var(--accent-green)] transition-colors"
              >
                <span class="text-xs font-bold text-secondary-g block mb-1">← Bài trước</span>
                <span class="font-serif-book text-[15.5px] font-semibold text-primary-g group-hover:text-accent-green transition-colors line-clamp-1">
                  ${prevPost.title}
                </span>
              </a>
            ` : ''}
          </div>
          <div class="sm:text-right">
            ${nextPost ? `
              <a
                href="#post/${nextPost.id}"
                onclick="navigateTo('post', '${nextPost.id}'); return false;"
                class="group block p-3.5 rounded-2xl border border-soft-g bg-subtle-g hover:border-[var(--accent-green)] transition-colors"
              >
                <span class="text-xs font-bold text-secondary-g block mb-1">Bài tiếp theo →</span>
                <span class="font-serif-book text-[15.5px] font-semibold text-primary-g group-hover:text-accent-green transition-colors line-clamp-1">
                  ${nextPost.title}
                </span>
              </a>
            ` : ''}
          </div>
        </nav>
      </article>
    `;
  } else if (currentView === 'archive') {
    const years = [...new Set(POSTS.map(p => p.year))];

    container.innerHTML = `
      <div class="fade-in">
        <header class="mb-8 sm:mb-9 pb-6 border-b border-soft-g">
          <h1 class="font-serif-book text-2xl sm:text-3xl font-semibold text-primary-g mb-2">
            Mục lục lưu trữ
          </h1>
          <p class="text-secondary-g text-sm font-ui-ghibli font-semibold">
            Toàn bộ ${POSTS.length} trang viết được xếp theo niên đại.
          </p>
        </header>

        <div class="space-y-9 sm:space-y-10">
          ${years.map(year => `
            <section>
              <h2 class="font-ui-ghibli text-xs font-bold uppercase tracking-widest text-accent-green pb-3 mb-4 border-b border-soft-g flex items-center gap-2">
                <span>🍂</span>
                <span>Năm ${year}</span>
              </h2>
              <ul class="space-y-3">
                ${POSTS.filter(p => p.year === year).map(post => `
                  <li class="flex items-baseline gap-3 sm:gap-4 p-2.5 rounded-xl hover:bg-subtle-g transition-colors">
                    <span class="font-ui-ghibli text-xs font-bold text-secondary-g w-14 sm:w-16 shrink-0">
                      ${post.archiveDate}
                    </span>
                    <a
                      href="#post/${post.id}"
                      onclick="navigateTo('post', '${post.id}'); return false;"
                      class="font-serif-book text-[16.5px] sm:text-[18.5px] text-primary-g hover:text-accent-green transition-colors leading-snug font-medium"
                    >
                      ${post.title}
                    </a>
                  </li>
                `).join('')}
              </ul>
            </section>
          `).join('')}
        </div>
      </div>
    `;
  } else if (currentView === 'about') {
    container.innerHTML = `
      <div class="fade-in prose-ghibli">
        <header class="mb-8 flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6 pb-7 sm:pb-8 border-b border-soft-g">
          <div class="w-24 h-28 shrink-0 rounded-2xl border-[1.5px] border-soft-g bg-subtle-g p-1.5 shadow-sm overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=300&q=80"
              onerror="this.onerror=null; this.src='https://placehold.co/160x200/F3ECDD/5E6859?text=Tác+Giả';"
              alt="Góc bàn viết"
              class="w-full h-full object-cover rounded-xl"
              style="filter: var(--img-filter);"
            />
          </div>
          <div>
            <h1 class="font-serif-book text-2xl sm:text-3xl font-semibold text-primary-g mb-1.5">
              Đôi dòng ngỏ cùng bạn đọc
            </h1>
            <p class="font-ui-ghibli text-xs font-semibold text-secondary-g">
              Người giữ trang · Viết code, chụp ảnh & tản văn từ một góc nhỏ nhiều nắng
            </p>
          </div>
        </header>

        <p class="drop-cap">Xin chào, cảm ơn bạn đã ghé thăm góc nhỏ này. Tôi lập nên trang blog này với một mong muốn giản dị: có một nơi trên Internet không bị chi phối bởi thuật toán, nơi những dòng tản văn, những đoạn mã nguồn và cả những bức ảnh đời thường đều được trình bày ấm áp như một cuốn sổ tay màu nước.</p>

        <p>Ban ngày tôi làm việc với các hệ thống phần mềm bằng Rust, Go và TypeScript; cuối tuần tôi thích mang máy ảnh đi dạo quanh phố cũ, đọc những ấn bản văn học xưa và ghi chép lại những điều học được.</p>

        <div class="leaf-ornament" aria-hidden="true">🌿 ✦ 🌿</div>

        <h2>Kệ sách đang mở trên bàn</h2>
        <ul class="space-y-3 mt-4 mb-8 text-[16px] sm:text-[17px] text-primary-g">
          <li class="flex items-baseline justify-between gap-3 border-b border-soft-g pb-2.5">
            <span><em>The Elements of Typographic Style</em> — Robert Bringhurst</span>
            <span class="font-ui-ghibli text-xs font-bold text-accent-green shrink-0">Đang đọc</span>
          </li>
          <li class="flex items-baseline justify-between gap-3 border-b border-soft-g pb-2.5">
            <span><em>Designing Data-Intensive Applications</em> — Martin Kleppmann</span>
            <span class="font-ui-ghibli text-xs font-semibold text-secondary-g shrink-0">Tra cứu</span>
          </li>
          <li class="flex items-baseline justify-between gap-3 border-b border-soft-g pb-2.5">
            <span><em>Vang bóng một thời</em> — Nguyễn Tuân</span>
            <span class="font-ui-ghibli text-xs font-semibold text-secondary-g shrink-0">Đọc lại</span>
          </li>
        </ul>

        <p>Nếu có một đoạn văn, một đoạn mã hay một bức ảnh nào ở đây gợi mở cho bạn điều gì mới, đừng ngần ngại gửi cho tôi vài dòng thư ngắn.</p>
      </div>
    `;
  }
}

/* =========================================================================
   5. THÔNG BÁO TOAST & PHÍM TẮT KHỞI TẠO
   ========================================================================= */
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

window.addEventListener('keydown', (e) => {
  const lbOpen = document.getElementById('photo-lightbox').classList.contains('is-open');
  const upOpen = document.getElementById('upload-modal').classList.contains('is-open');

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

window.addEventListener('DOMContentLoaded', () => {
  initStars();
  loadPhotoState();
  initUploadDropZone();
  initLightboxTouchSwipe();
  const initialTheme = document.documentElement.getAttribute('data-theme') || 'meadow';
  setTheme(initialTheme);
  handleHashRoute();
  // Bật lại hiệu ứng chuyển màu mượt mà sau khi khung hình đầu tiên đã vẽ xong
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.documentElement.classList.remove('no-theme-transition');
    });
  });
});
