-- =============================================================================
-- GHI CHÉP BÊN HIÊN — EXTENSIBLE CMS DATABASE SCHEMA
-- Target: PostgreSQL 16+ (with SQLite FTS5 portability notes at bottom)
-- Supports: Posts, Static Pages, Editorial Block Content, Media Library + EXIF,
--           Hierarchical Categories, Tags, Menus, Site Settings, Revisions,
--           Audit Logs, and Full-Text Search.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. TRIGGER HELPER FOR updated_at
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- -----------------------------------------------------------------------------
-- 2. ROLES & USERS
-- -----------------------------------------------------------------------------
CREATE TABLE roles (
  id          BIGSERIAL PRIMARY KEY,
  slug        VARCHAR(50) NOT NULL UNIQUE,
  name        VARCHAR(100) NOT NULL,
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE users (
  id              BIGSERIAL PRIMARY KEY,
  uuid            UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  email           VARCHAR(255) NOT NULL UNIQUE,
  username        VARCHAR(80) NOT NULL UNIQUE,
  password_hash   TEXT NOT NULL,
  display_name    VARCHAR(120) NOT NULL,
  bio             TEXT NOT NULL DEFAULT '',
  avatar_media_id BIGINT NULL,
  role_id         BIGINT NOT NULL REFERENCES roles(id) ON UPDATE CASCADE,
  status          VARCHAR(20) NOT NULL DEFAULT 'active'
                  CHECK (status IN ('active', 'invited', 'suspended')),
  last_login_at   TIMESTAMPTZ NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. MEDIA LIBRARY & PHOTOGRAPHY GALLERY (EXIF + LIKES)
-- -----------------------------------------------------------------------------
CREATE TABLE media_assets (
  id               BIGSERIAL PRIMARY KEY,
  uuid             UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  uploader_id      BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  file_name        VARCHAR(255) NOT NULL,
  mime_type        VARCHAR(120) NOT NULL,
  file_size_bytes  BIGINT NOT NULL DEFAULT 0 CHECK (file_size_bytes >= 0),
  storage_driver   VARCHAR(30) NOT NULL DEFAULT 'local'
                   CHECK (storage_driver IN ('local', 's3', 'r2', 'external_url')),
  storage_key      TEXT NOT NULL DEFAULT '',
  public_url       TEXT NOT NULL,
  width            INT NULL CHECK (width IS NULL OR width > 0),
  height           INT NULL CHECK (height IS NULL OR height > 0),
  blurhash         VARCHAR(100) NULL,
  title            VARCHAR(255) NOT NULL DEFAULT '',
  alt_text         TEXT NOT NULL DEFAULT '',
  caption          TEXT NOT NULL DEFAULT '',
  story            TEXT NOT NULL DEFAULT '',
  location         VARCHAR(255) NOT NULL DEFAULT '',
  captured_at      DATE NULL,
  gallery_category VARCHAR(80) NOT NULL DEFAULT 'Đời thường',
  is_in_gallery    BOOLEAN NOT NULL DEFAULT FALSE,
  likes_count      INT NOT NULL DEFAULT 0 CHECK (likes_count >= 0),
  exif_json        JSONB NOT NULL DEFAULT '{}'::jsonb,
  meta_json        JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at       TIMESTAMPTZ NULL
);

CREATE INDEX idx_media_gallery
  ON media_assets (is_in_gallery, gallery_category, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_media_exif_gin
  ON media_assets USING GIN (exif_json);

CREATE TRIGGER trg_media_assets_updated_at
  BEFORE UPDATE ON media_assets
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Add deferred FK from users.avatar_media_id -> media_assets.id
ALTER TABLE users
  ADD CONSTRAINT fk_users_avatar_media
  FOREIGN KEY (avatar_media_id) REFERENCES media_assets(id) ON DELETE SET NULL;

CREATE TABLE media_likes (
  id           BIGSERIAL PRIMARY KEY,
  media_id     BIGINT NOT NULL REFERENCES media_assets(id) ON DELETE CASCADE,
  visitor_hash VARCHAR(128) NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (media_id, visitor_hash)
);

-- -----------------------------------------------------------------------------
-- 4. UNIFIED EXTENSIBLE CONTENTS (POSTS, PAGES & FUTURE CUSTOM TYPES)
-- -----------------------------------------------------------------------------
CREATE TABLE contents (
  id                   BIGSERIAL PRIMARY KEY,
  uuid                 UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  type                 VARCHAR(40) NOT NULL DEFAULT 'post',
  slug                 VARCHAR(220) NOT NULL,
  title                VARCHAR(280) NOT NULL,
  excerpt              TEXT NOT NULL DEFAULT '',
  content_blocks       JSONB NOT NULL DEFAULT '[]'::jsonb,
  content_html         TEXT NOT NULL DEFAULT '',
  content_plain        TEXT NOT NULL DEFAULT '',
  status               VARCHAR(20) NOT NULL DEFAULT 'draft'
                       CHECK (status IN ('draft', 'published', 'scheduled', 'archived')),
  visibility           VARCHAR(20) NOT NULL DEFAULT 'public'
                       CHECK (visibility IN ('public', 'unlisted', 'private')),
  author_id            BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  featured_media_id    BIGINT NULL REFERENCES media_assets(id) ON DELETE SET NULL,
  reading_time_minutes INT NOT NULL DEFAULT 1 CHECK (reading_time_minutes >= 1),
  code_languages       JSONB NOT NULL DEFAULT '[]'::jsonb,
  enable_drop_cap      BOOLEAN NOT NULL DEFAULT TRUE,
  template             VARCHAR(60) NOT NULL DEFAULT 'default',
  seo_title            VARCHAR(280) NOT NULL DEFAULT '',
  seo_description      TEXT NOT NULL DEFAULT '',
  og_media_id          BIGINT NULL REFERENCES media_assets(id) ON DELETE SET NULL,
  meta_json            JSONB NOT NULL DEFAULT '{}'::jsonb,
  published_at         TIMESTAMPTZ NULL,
  scheduled_at         TIMESTAMPTZ NULL,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at           TIMESTAMPTZ NULL,
  search_vector        TSVECTOR GENERATED ALWAYS AS (
    setweight(to_tsvector('simple', COALESCE(title, '')), 'A') ||
    setweight(to_tsvector('simple', COALESCE(excerpt, '')), 'B') ||
    setweight(to_tsvector('simple', COALESCE(content_plain, '')), 'C')
  ) STORED
);

CREATE UNIQUE INDEX uq_contents_type_slug_active
  ON contents (type, slug)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_contents_feed
  ON contents (type, status, published_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_contents_search_vector
  ON contents USING GIN (search_vector);

CREATE INDEX idx_contents_meta_gin
  ON contents USING GIN (meta_json);

CREATE TRIGGER trg_contents_updated_at
  BEFORE UPDATE ON contents
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. CONTENT REVISIONS (VERSION HISTORY & ROLLBACK)
-- -----------------------------------------------------------------------------
CREATE TABLE content_revisions (
  id             BIGSERIAL PRIMARY KEY,
  content_id     BIGINT NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
  editor_id      BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  version_number INT NOT NULL CHECK (version_number >= 1),
  title          VARCHAR(280) NOT NULL,
  excerpt        TEXT NOT NULL DEFAULT '',
  content_blocks JSONB NOT NULL DEFAULT '[]'::jsonb,
  change_note    VARCHAR(255) NOT NULL DEFAULT '',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (content_id, version_number)
);

CREATE INDEX idx_revisions_content
  ON content_revisions (content_id, version_number DESC);

-- -----------------------------------------------------------------------------
-- 6. TAXONOMIES & TERMS (HIERARCHICAL CATEGORIES, TAGS, PHOTO CATEGORIES)
-- -----------------------------------------------------------------------------
CREATE TABLE taxonomies (
  id              BIGSERIAL PRIMARY KEY,
  slug            VARCHAR(60) NOT NULL UNIQUE,
  name            VARCHAR(120) NOT NULL,
  is_hierarchical BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE terms (
  id          BIGSERIAL PRIMARY KEY,
  taxonomy_id BIGINT NOT NULL REFERENCES taxonomies(id) ON DELETE CASCADE,
  parent_id   BIGINT NULL REFERENCES terms(id) ON DELETE SET NULL,
  slug        VARCHAR(120) NOT NULL,
  name        VARCHAR(160) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sort_order  INT NOT NULL DEFAULT 0,
  meta_json   JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (taxonomy_id, slug)
);

CREATE INDEX idx_terms_taxonomy_parent
  ON terms (taxonomy_id, parent_id, sort_order);

CREATE TRIGGER trg_terms_updated_at
  BEFORE UPDATE ON terms
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE content_terms (
  content_id BIGINT NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
  term_id    BIGINT NOT NULL REFERENCES terms(id) ON DELETE CASCADE,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (content_id, term_id)
);

CREATE INDEX idx_content_terms_term
  ON content_terms (term_id, content_id);

-- -----------------------------------------------------------------------------
-- 7. NAVIGATION MENUS (HEADER & FOOTER)
-- -----------------------------------------------------------------------------
CREATE TABLE menus (
  id          BIGSERIAL PRIMARY KEY,
  location    VARCHAR(60) NOT NULL UNIQUE,
  name        VARCHAR(120) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_menus_updated_at
  BEFORE UPDATE ON menus
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE menu_items (
  id               BIGSERIAL PRIMARY KEY,
  menu_id          BIGINT NOT NULL REFERENCES menus(id) ON DELETE CASCADE,
  parent_id        BIGINT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  label            VARCHAR(120) NOT NULL,
  item_type        VARCHAR(30) NOT NULL DEFAULT 'route'
                   CHECK (item_type IN ('route', 'page', 'category', 'custom')),
  target_id        BIGINT NULL,
  url              TEXT NOT NULL,
  icon_key         VARCHAR(40) NOT NULL DEFAULT '',
  open_in_new_tab  BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order       INT NOT NULL DEFAULT 0,
  is_visible       BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX idx_menu_items_order
  ON menu_items (menu_id, parent_id, sort_order);

-- -----------------------------------------------------------------------------
-- 8. SITE SETTINGS (EXTENSIBLE KEY-VALUE JSON STORE)
-- -----------------------------------------------------------------------------
CREATE TABLE site_settings (
  key        VARCHAR(120) PRIMARY KEY,
  group_name VARCHAR(60) NOT NULL DEFAULT 'general',
  value_json JSONB NOT NULL,
  value_type VARCHAR(20) NOT NULL DEFAULT 'string'
             CHECK (value_type IN ('string', 'number', 'boolean', 'json', 'array')),
  is_public  BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_site_settings_group
  ON site_settings (group_name);

CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON site_settings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 9. AUDIT LOGS
-- -----------------------------------------------------------------------------
CREATE TABLE audit_logs (
  id          BIGSERIAL PRIMARY KEY,
  actor_id    BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  action      VARCHAR(60) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id   BIGINT NULL,
  diff_json   JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address  INET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_entity
  ON audit_logs (entity_type, entity_id, created_at DESC);

-- =============================================================================
-- SQLITE FTS5 EQUIVALENT (FOR SINGLE-BINARY / EMBEDDED DEPLOYMENTS)
-- =============================================================================
-- In SQLite, replace JSONB -> TEXT, BIGSERIAL -> INTEGER PRIMARY KEY AUTOINCREMENT,
-- and create an FTS5 virtual table for Vietnamese diacritic-insensitive search:
--
-- CREATE VIRTUAL TABLE IF NOT EXISTS contents_fts USING fts5(
--   slug,
--   title,
--   excerpt,
--   content_plain,
--   content='contents',
--   content_rowid='id',
--   tokenize='unicode61 remove_diacritics 1'
-- );
-- =============================================================================
