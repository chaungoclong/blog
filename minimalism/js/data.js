/* =========================================================================
   DỮ LIỆU BLOG MINIMALISM — ĐỒNG BỘ TỪ CMS STORE (cms-bridge.js)
   ========================================================================= */

const PHOTO_CATEGORIES = ['Tất cả', 'Phố phường', 'Thiên nhiên', 'Ánh sáng', 'Đời thường'];

let CMS_STATE = loadCmsState();

function hydrateBlogDataFromCms() {
  CMS_STATE = loadCmsState();
}

function getPublishedPosts() {
  return (CMS_STATE.posts || [])
    .filter(p => !p.status || p.status === 'published')
    .map(p => ({
      ...p,
      content:
        Array.isArray(p.blocks) && p.blocks.length > 0
          ? compileBlocksToHtml(p.blocks)
          : p.content || ''
    }));
}

function getGalleryMedia() {
  return (CMS_STATE.media || []).filter(m => m.inGallery !== false);
}

function getCmsPage(slug) {
  return (CMS_STATE.pages || []).find(p => p.slug === slug && (!p.status || p.status === 'published')) || null;
}

function getSiteSettings() {
  return CMS_STATE.settings || createDefaultCmsState().settings;
}

function getColophonNotes() {
  const s = getSiteSettings();
  return (s.appearance && Array.isArray(s.appearance.colophonNotes) && s.appearance.colophonNotes.length)
    ? s.appearance.colophonNotes
    : createDefaultCmsState().settings.appearance.colophonNotes;
}

// Giữ tương thích ngược cho các module đang tham chiếu biến toàn cục
const POSTS = getPublishedPosts();
const DEFAULT_PHOTOS = getGalleryMedia();
const COLOPHON_NOTES = getColophonNotes();
