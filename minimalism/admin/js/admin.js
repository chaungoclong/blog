/* =========================================================================
   MINIMALISM ADMIN CMS — ROUTER, STATE & SHELL CONTROLLER
   ========================================================================= */

let adminStateCache = loadCmsState();
let currentAdminView = 'dashboard';

function getAdminState() {
  return adminStateCache;
}

function saveAdminState(nextState) {
  adminStateCache = nextState;
  return saveCmsState(nextState);
}

function setAdminTheme(theme) {
  const valid = theme === 'antique' || theme === 'ivory' || theme === 'dark' ? theme : 'antique';
  document.documentElement.setAttribute('data-theme', valid);
  try {
    localStorage.setItem('minimalism-blog-theme', valid);
  } catch (e) {}

  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.classList.remove('is-active');
    btn.setAttribute('aria-pressed', 'false');
  });
  const activeBtn = document.getElementById(`admin-btn-${valid}`);
  if (activeBtn) {
    activeBtn.classList.add('is-active');
    activeBtn.setAttribute('aria-pressed', 'true');
  }
}

function toggleAdminSidebar(open) {
  const sidebar = document.getElementById('admin-sidebar');
  const backdrop = document.getElementById('admin-sidebar-backdrop');
  if (!sidebar || !backdrop) return;
  if (open) {
    sidebar.classList.add('is-open');
    backdrop.classList.add('is-open');
  } else {
    sidebar.classList.remove('is-open');
    backdrop.classList.remove('is-open');
  }
}

function navigateAdmin(view, param = null) {
  currentAdminView = view;
  toggleAdminSidebar(false);

  document.querySelectorAll('.admin-nav-link').forEach(el => el.classList.remove('is-active'));
  const navKey = view.startsWith('editor-post') ? 'posts' : view.startsWith('editor-page') ? 'pages' : view;
  const activeNav = document.getElementById(`admin-nav-${navKey}`);
  if (activeNav) activeNav.classList.add('is-active');

  const titles = {
    dashboard: 'Tổng quan CMS',
    posts: 'Bài viết',
    'editor-post': 'Soạn thảo bài viết',
    pages: 'Trang tĩnh',
    'editor-page': 'Soạn thảo trang tĩnh',
    media: 'Thư viện Media & Góc ảnh',
    taxonomies: 'Danh mục & Thẻ',
    menus: 'Điều hướng Menu',
    settings: 'Cài đặt hệ thống'
  };
  const topTitle = document.getElementById('admin-topbar-title');
  if (topTitle) topTitle.textContent = titles[view] || 'Quản trị CMS';

  if (view === 'editor-post') {
    openEditor('post', param || 'new');
    return;
  }
  if (view === 'editor-page') {
    openEditor('page', param || 'new');
    return;
  }

  renderAdmin();
}

function renderAdmin() {
  const main = document.getElementById('admin-main');
  if (!main) return;

  if (currentAdminView === 'dashboard') {
    main.innerHTML = renderDashboard();
  } else if (currentAdminView === 'posts') {
    main.innerHTML = renderPostsList();
  } else if (currentAdminView === 'pages') {
    main.innerHTML = renderPagesList();
  } else if (currentAdminView === 'media') {
    main.innerHTML = renderMediaLibrary();
  } else if (currentAdminView === 'taxonomies') {
    main.innerHTML = renderTaxonomies();
  } else if (currentAdminView === 'menus') {
    main.innerHTML = renderMenus();
  } else if (currentAdminView === 'settings') {
    main.innerHTML = renderSettings();
  } else if (currentAdminView === 'editor-post' || currentAdminView === 'editor-page') {
    main.innerHTML = renderEditorView();
    refreshLivePreview();
  }
}

function showAdminToast(message) {
  const toast = document.getElementById('admin-toast');
  if (!toast) return;
  toast.textContent = message;
  toast.style.opacity = '1';
  toast.style.transform = 'translateY(0)';
  clearTimeout(window.adminToastTimer);
  window.adminToastTimer = setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
  }, 2500);
}

function copyCodeBlock(preId, buttonEl) {
  const preEl = document.getElementById(preId);
  if (!preEl) return;
  const text = preEl.innerText;
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(() => showAdminToast('Đã sao chép đoạn mã')).catch(() => {});
  }
}

window.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    if (currentAdminView === 'editor-post' || currentAdminView === 'editor-page') {
      e.preventDefault();
      saveEditorDocument();
    }
  } else if (e.key === 'Escape') {
    closeMediaInspector();
    closeMediaPicker();
    closeAdminUploadModal();
    toggleAdminSidebar(false);
  }
});

window.addEventListener('DOMContentLoaded', () => {
  const initialTheme = document.documentElement.getAttribute('data-theme') || 'antique';
  setAdminTheme(initialTheme);
  navigateAdmin('dashboard');

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.documentElement.classList.remove('no-theme-transition');
    });
  });
});
