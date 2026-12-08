/* =========================================================================
   GÓC ẢNH, LIGHTBOX MACOS QUICK LOOK & MODAL ĐĂNG ẢNH MỚI (MINIMALISM)
   ========================================================================= */

const STORAGE_KEYS = {
  USER_PHOTOS: 'minimalism-user-photos',
  LIKED_PHOTOS: 'minimalism-liked-photos'
};

let userPhotos = [];
let likedPhotoIds = [];
let activePhotoCategory = 'Tất cả';
let lightboxPhotoId = null;
let pendingUploadDataUrl = '';
let confirmDeletePending = false;
let lastFocusedEl = null;

let lightboxCloseTimer = null;
let uploadCloseTimer = null;
let imageSlideTimer = null;

function loadPhotoState() {
  try {
    const savedUserPhotos = JSON.parse(localStorage.getItem(STORAGE_KEYS.USER_PHOTOS) || '[]');
    if (Array.isArray(savedUserPhotos)) userPhotos = savedUserPhotos;
  } catch (e) {
    userPhotos = [];
  }

  try {
    const savedLikes = JSON.parse(localStorage.getItem(STORAGE_KEYS.LIKED_PHOTOS) || '[]');
    if (Array.isArray(savedLikes)) likedPhotoIds = savedLikes;
  } catch (e) {
    likedPhotoIds = [];
  }
}

function saveUserPhotos() {
  try {
    localStorage.setItem(STORAGE_KEYS.USER_PHOTOS, JSON.stringify(userPhotos));
    return true;
  } catch (e) {
    return false;
  }
}

function saveLikedPhotos() {
  try {
    localStorage.setItem(STORAGE_KEYS.LIKED_PHOTOS, JSON.stringify(likedPhotoIds));
  } catch (e) {
    // Bỏ qua lỗi lưu trữ
  }
}

function getAllPhotos() {
  return [...userPhotos, ...getGalleryMedia()];
}

function getFilteredPhotos() {
  const all = getAllPhotos();
  if (activePhotoCategory === 'Tất cả') return all;
  return all.filter(p => p.category === activePhotoCategory);
}

function setPhotoCategory(cat) {
  activePhotoCategory = cat;
  render();
}

/**
 * Tính độ lệch tâm tinh tế (giới hạn ±56px) để modal phóng mở tự nhiên từ phần tử kích hoạt.
 */
function applyMacOSOriginOffset(winEl, triggerEl) {
  if (!winEl) return;
  if (triggerEl && typeof triggerEl.getBoundingClientRect === 'function') {
    const rect = triggerEl.getBoundingClientRect();
    const rawDx = rect.left + rect.width / 2 - window.innerWidth / 2;
    const rawDy = rect.top + rect.height / 2 - window.innerHeight / 2;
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

function updateLightboxUI() {
  const list = currentView === 'photos' ? getFilteredPhotos() : getAllPhotos();
  const idx = list.findIndex(p => p.id === lightboxPhotoId);
  const photo = list[idx] || getAllPhotos().find(p => p.id === lightboxPhotoId);
  if (!photo) return;

  const fallbackUrl =
    'https://placehold.co/1000x750/E6DCC8/5E5142?text=' + encodeURIComponent(photo.title);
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
  document.getElementById('lb-story').textContent =
    photo.story || 'Một khoảnh khắc lặng lẽ được giữ lại qua ống kính.';

  const scrollBody = document.getElementById('lb-scroll-body');
  if (scrollBody) scrollBody.scrollTop = 0;

  const isLiked = likedPhotoIds.includes(photo.id);
  const displayLikes = (photo.likes || 0) + (isLiked ? 1 : 0);
  const likeBtn = document.getElementById('lb-like-btn');
  const likeIcon = document.getElementById('lb-like-icon');

  likeBtn.setAttribute('aria-pressed', isLiked ? 'true' : 'false');
  if (isLiked) {
    likeBtn.classList.add('like-btn-active');
    likeIcon.innerHTML = `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
  } else {
    likeBtn.classList.remove('like-btn-active');
    likeIcon.innerHTML = `<svg class="w-4 h-4 text-secondary-book" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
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

  document.getElementById('lb-exif-grid').innerHTML = exifItems
    .map(
      item => `
        <div class="${item.full ? 'col-span-2 pb-2.5 border-b border-hairline' : ''}">
          <dt class="font-sans-ui text-[10.5px] font-semibold uppercase tracking-wider text-secondary-book mb-0.5">${escapeHtml(item.label)}</dt>
          <dd class="font-mono-code text-[13px] font-medium text-primary-book truncate" title="${escapeHtml(item.value)}">${escapeHtml(item.value)}</dd>
        </div>
      `
    )
    .join('');
}

function openLightbox(photoId, triggerEl = null, options = {}) {
  const photos = currentView === 'photos' ? getFilteredPhotos() : getAllPhotos();
  const target = photos.find(p => p.id === photoId) || getAllPhotos().find(p => p.id === photoId);
  if (!target) return;

  clearTimeout(lightboxCloseTimer);
  clearTimeout(imageSlideTimer);
  lastFocusedEl = triggerEl || document.activeElement;
  lightboxPhotoId = target.id;
  confirmDeletePending = false;

  const imgEl = document.getElementById('lb-img');
  if (imgEl) {
    imgEl.style.opacity = '1';
    imgEl.style.transform = 'translate3d(0, 0, 0)';
  }

  updateLightboxUI();

  if (!options.skipHash) {
    updateUrlHash(`#photo/${target.id}`);
  }

  const modal = document.getElementById('photo-lightbox');
  const win = document.getElementById('photo-lightbox-window');
  applyMacOSOriginOffset(win, triggerEl);

  modal.classList.remove('is-closing', 'is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';

  void win.offsetWidth;
  requestAnimationFrame(() => {
    modal.classList.add('is-open');
    const closeBtn = document.getElementById('lb-close-btn');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  });
}

function closeLightbox(options = {}) {
  const modal = document.getElementById('photo-lightbox');
  if (!modal || !modal.classList.contains('is-open')) return;

  modal.classList.remove('is-open');
  modal.classList.add('is-closing');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';

  if (!options.skipHash) {
    updateUrlHash(buildViewHash(currentView, currentView === 'post' ? currentPostId : activeArchiveTag));
  }

  const returnFocusTo = lastFocusedEl;
  lastFocusedEl = null;

  clearTimeout(lightboxCloseTimer);
  lightboxCloseTimer = setTimeout(() => {
    modal.classList.remove('is-closing');
    lightboxPhotoId = null;
    confirmDeletePending = false;
    if (returnFocusTo && typeof returnFocusTo.focus === 'function' && document.contains(returnFocusTo)) {
      returnFocusTo.focus({ preventScroll: true });
    }
  }, 240);
}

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
  imgEl.style.transition = 'none';
  imgEl.style.opacity = '0';
  imgEl.style.transform = `translate3d(${directionOffset}px, 0, 0)`;

  updateLightboxUI();
  updateUrlHash(`#photo/${lightboxPhotoId}`);

  void imgEl.offsetWidth;
  imgEl.style.transition = '';
  requestAnimationFrame(() => {
    imgEl.style.opacity = '1';
    imgEl.style.transform = 'translate3d(0, 0, 0)';
  });
}

function toggleLikeCurrentPhoto() {
  if (!lightboxPhotoId) return;
  const idx = likedPhotoIds.indexOf(lightboxPhotoId);
  if (idx >= 0) {
    likedPhotoIds.splice(idx, 1);
  } else {
    likedPhotoIds.push(lightboxPhotoId);
    showToast('Đã lưu cảm tình cho khung hình này');
  }
  saveLikedPhotos();
  updateLightboxUI();
  if (currentView === 'photos') render();
}

function shareCurrentPhoto() {
  const photo = getAllPhotos().find(p => p.id === lightboxPhotoId);
  if (!photo) return;
  const shareUrl = `${window.location.href.split('#')[0]}#photo/${photo.id}`;
  copyTextToClipboard(
    shareUrl,
    `Đã sao chép liên kết ảnh "${photo.title}"`,
    'Đã sẵn sàng chia sẻ khung hình này'
  );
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
  showToast('Đã gỡ bức ảnh khỏi Góc ảnh');
}

function initLightboxTouchSwipe() {
  const stage = document.getElementById('lb-stage');
  if (!stage) return;

  let startX = 0;
  let startY = 0;
  let isTracking = false;

  stage.addEventListener(
    'touchstart',
    e => {
      if (!e.touches || e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      isTracking = true;
    },
    { passive: true }
  );

  stage.addEventListener(
    'touchmove',
    e => {
      if (!isTracking || !e.touches || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 20) {
        isTracking = false;
      }
    },
    { passive: true }
  );

  stage.addEventListener(
    'touchend',
    e => {
      if (!isTracking || !e.changedTouches || e.changedTouches.length !== 1) return;
      isTracking = false;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        navigateLightbox(dx < 0 ? 1 : -1);
      }
    },
    { passive: true }
  );
}

/* =========================================================================
   MODAL "+ ĐĂNG ẢNH MỚI" (CHỌN FILE / KÉO THẢ / DÁN URL)
   ========================================================================= */
function openUploadModal(triggerEl = null) {
  clearTimeout(uploadCloseTimer);
  lastFocusedEl = triggerEl || document.activeElement;
  pendingUploadDataUrl = '';

  const form = document.getElementById('upload-photo-form');
  if (form) form.reset();

  const categorySelect = document.getElementById('upload-category');
  if (categorySelect && activePhotoCategory !== 'Tất cả') {
    categorySelect.value = activePhotoCategory;
  }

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
    const titleInput = document.getElementById('upload-title');
    if (titleInput) titleInput.focus({ preventScroll: true });
  });
}

function closeUploadModal() {
  const modal = document.getElementById('upload-modal');
  if (!modal || !modal.classList.contains('is-open')) return;

  modal.classList.remove('is-open');
  modal.classList.add('is-closing');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';

  const returnFocusTo = lastFocusedEl;
  lastFocusedEl = null;

  clearTimeout(uploadCloseTimer);
  uploadCloseTimer = setTimeout(() => {
    modal.classList.remove('is-closing');
    if (returnFocusTo && typeof returnFocusTo.focus === 'function' && document.contains(returnFocusTo)) {
      returnFocusTo.focus({ preventScroll: true });
    }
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
  reader.onload = ev => {
    const img = new Image();
    img.onload = () => {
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
    zone.addEventListener(evtName, e => {
      e.preventDefault();
      e.stopPropagation();
      zone.classList.add('drop-zone-active');
    });
  });

  ['dragleave', 'drop'].forEach(evtName => {
    zone.addEventListener(evtName, e => {
      e.preventDefault();
      e.stopPropagation();
      zone.classList.remove('drop-zone-active');
    });
  });

  zone.addEventListener('drop', e => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) processImageFile(file);
  });
}

function submitNewPhoto(event) {
  event.preventDefault();

  const urlInput = sanitizeImageUrl(document.getElementById('upload-url-input').value);
  const imageSrc = pendingUploadDataUrl || urlInput;
  if (!imageSrc) {
    showToast('Hãy chọn một tệp ảnh hoặc dán đường dẫn URL hợp lệ');
    return;
  }

  const title = document.getElementById('upload-title').value.trim();
  if (!title) {
    showToast('Hãy đặt một tiêu đề cho bức ảnh');
    return;
  }

  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();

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
    story:
      document.getElementById('upload-story').value.trim() ||
      'Một khoảnh khắc đáng nhớ vừa được lưu lại.',
    likes: 0,
    src: imageSrc,
    userAdded: true
  };

  userPhotos.unshift(newPhoto);
  if (!saveUserPhotos()) {
    userPhotos.shift();
    showToast('Bộ nhớ trình duyệt đã đầy, hãy thử ảnh nhẹ hơn hoặc dán URL');
    return;
  }

  activePhotoCategory = 'Tất cả';
  closeUploadModal();
  if (currentView !== 'photos') {
    navigateTo('photos');
  } else {
    render();
  }
  showToast('Đã lưu bức ảnh mới vào Góc ảnh');
}
