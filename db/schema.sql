-- ARSIPIN — Integrated Digital Archive Management System
-- PostgreSQL Database Schema (PRD v1.0)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Roles & Permissions (RBAC)
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(80) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

-- 2. Users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  email VARCHAR(180) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'Staff',
  division VARCHAR(100) NOT NULL DEFAULT 'Umum',
  status VARCHAR(20) NOT NULL DEFAULT 'Aktif',
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_roles (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token VARCHAR(128) UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Categories & Folders
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) UNIQUE NOT NULL,
  icon VARCHAR(40) NOT NULL DEFAULT 'folder',
  tone VARCHAR(20) NOT NULL DEFAULT 'neutral',
  description TEXT NOT NULL DEFAULT '',
  base_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS folders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  parent_id UUID REFERENCES folders(id) ON DELETE SET NULL,
  subfolders_count INTEGER NOT NULL DEFAULT 0,
  base_file_count INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Archives & Files
CREATE TABLE IF NOT EXISTS archives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nomor VARCHAR(120) NOT NULL,
  judul VARCHAR(255) NOT NULL,
  perihal TEXT NOT NULL DEFAULT '',
  jenis_dokumen VARCHAR(60) NOT NULL DEFAULT 'Surat Umum',
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  kategori VARCHAR(100) NOT NULL DEFAULT 'Lainnya',
  folder_id UUID REFERENCES folders(id) ON DELETE SET NULL,
  tanggal_surat DATE NOT NULL,
  tanggal_diterima DATE,
  pengirim VARCHAR(180) NOT NULL DEFAULT '',
  penerima VARCHAR(180) NOT NULL DEFAULT '',
  status VARCHAR(30) NOT NULL DEFAULT 'Baru',
  isi_ringkas TEXT NOT NULL DEFAULT '',
  is_private BOOLEAN NOT NULL DEFAULT FALSE,
  owner_id UUID REFERENCES users(id) ON DELETE SET NULL,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_archives_nomor ON archives (nomor);
CREATE INDEX IF NOT EXISTS idx_archives_tanggal_surat ON archives (tanggal_surat DESC);
CREATE INDEX IF NOT EXISTS idx_archives_category_id ON archives (category_id);
CREATE INDEX IF NOT EXISTS idx_archives_deleted_at ON archives (deleted_at);
CREATE INDEX IF NOT EXISTS idx_archives_kategori ON archives (kategori);

CREATE TABLE IF NOT EXISTS archive_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  archive_id UUID NOT NULL REFERENCES archives(id) ON DELETE CASCADE,
  file_name VARCHAR(255) NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type VARCHAR(120) NOT NULL DEFAULT 'application/pdf',
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  file_type VARCHAR(20) NOT NULL DEFAULT 'pdf',
  file_data_base64 TEXT,
  checksum VARCHAR(128),
  uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_archive_files_archive_id ON archive_files (archive_id);

-- 5. Favorites
CREATE TABLE IF NOT EXISTS archive_favorites (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  archive_id UUID NOT NULL REFERENCES archives(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, archive_id)
);

-- 6. Dispositions & History
CREATE TABLE IF NOT EXISTS dispositions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  archive_id UUID NOT NULL REFERENCES archives(id) ON DELETE CASCADE,
  nomor_surat VARCHAR(120) NOT NULL,
  recipient_name VARCHAR(120) NOT NULL,
  recipient_division VARCHAR(120) NOT NULL DEFAULT '',
  instruction TEXT NOT NULL,
  priority VARCHAR(20) NOT NULL DEFAULT 'Normal',
  deadline DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Menunggu',
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_by_name VARCHAR(120) NOT NULL DEFAULT 'System',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS disposition_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  disposition_id UUID NOT NULL REFERENCES dispositions(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  changed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Activity & Audit Logs (Append-only)
CREATE TABLE IF NOT EXISTS activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  user_name VARCHAR(120) NOT NULL DEFAULT 'System',
  action VARCHAR(60) NOT NULL,
  object_type VARCHAR(60) NOT NULL DEFAULT 'SYSTEM',
  object_id VARCHAR(120),
  description TEXT NOT NULL,
  ip_address VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs (created_at DESC);

-- 8. User & App Settings
CREATE TABLE IF NOT EXISTS user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  app_name VARCHAR(120) NOT NULL DEFAULT 'ARSIPIN',
  organization_name VARCHAR(180) NOT NULL DEFAULT 'BREN Digital Solutions',
  disposition_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  user_management_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  retention_days INTEGER NOT NULL DEFAULT 30,
  max_upload_mb INTEGER NOT NULL DEFAULT 25,
  storage_provider VARCHAR(40) NOT NULL DEFAULT 'private-postgres-blob',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Backup Records
CREATE TABLE IF NOT EXISTS backup_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status VARCHAR(30) NOT NULL DEFAULT 'COMPLETED',
  total_archives INTEGER NOT NULL DEFAULT 0,
  total_files INTEGER NOT NULL DEFAULT 0,
  total_size_bytes BIGINT NOT NULL DEFAULT 0,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
