import { Pool, QueryResult, QueryResultRow } from 'pg';
import bcrypt from 'bcryptjs';

const connectionString =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  '';

export const pool = new Pool({
  connectionString: connectionString || undefined,
  ssl:
    connectionString && !connectionString.includes('localhost') && !connectionString.includes('127.0.0.1')
      ? { rejectUnauthorized: false }
      : false,
  max: 10,
  idleTimeoutMillis: 30000,
});

export async function query<T extends QueryResultRow = any>(
  text: string,
  params?: any[]
): Promise<QueryResult<T>> {
  return pool.query<T>(text, params);
}

let initPromise: Promise<void> | null = null;

export async function ensureInitialized(): Promise<void> {
  if (!connectionString) {
    throw new Error('DATABASE_URL or POSTGRES_URL environment variable is not configured.');
  }
  if (!initPromise) {
    initPromise = runMigrationsAndSeed().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

async function runMigrationsAndSeed(): Promise<void> {
  await query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`);

  await query(`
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
    CREATE TABLE IF NOT EXISTS archive_favorites (
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      archive_id UUID NOT NULL REFERENCES archives(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (user_id, archive_id)
    );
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
    CREATE TABLE IF NOT EXISTS backup_records (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      status VARCHAR(30) NOT NULL DEFAULT 'COMPLETED',
      total_archives INTEGER NOT NULL DEFAULT 0,
      total_files INTEGER NOT NULL DEFAULT 0,
      total_size_bytes BIGINT NOT NULL DEFAULT 0,
      created_by UUID REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // Seed default roles
  const roles = [
    ['Super Admin', 'Akses penuh ke seluruh sistem dan konfigurasi'],
    ['Administrator', 'Kelola arsip, kategori, disposisi, dan pengguna'],
    ['Staff', 'Kelola arsip, unggah dokumen, dan disposisi'],
    ['Viewer', 'Hanya melihat dan mengunduh arsip yang diizinkan'],
  ];
  for (const [name, description] of roles) {
    await query(
      `INSERT INTO roles (name, description) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING`,
      [name, description]
    );
  }

  // Seed default categories (PRD Module 06)
  const categories = [
    ['Surat Masuk', 'inbox', 'primary', 'Korespondensi dan surat resmi yang diterima dari pihak eksternal'],
    ['Surat Keluar', 'send', 'success', 'Surat resmi, balasan, dan dokumen yang dikirim ke luar instansi'],
    ['Surat Keputusan', 'file-badge', 'warning', 'SK Direksi, penetapan kebijakan, dan keputusan internal'],
    ['Surat Undangan', 'calendar', 'neutral', 'Undangan rapat, seminar, dan acara resmi'],
    ['Dokumen Pribadi', 'lock', 'neutral', 'Dokumen personal atau arsip terbatas'],
    ['Dokumen Penting', 'shield-alert', 'danger', 'Kontrak, akta, perizinan, dan dokumen vital organisasi'],
    ['Lainnya', 'folder', 'neutral', 'Arsip umum dan dokumen pendukung lainnya'],
  ];
  for (const [name, icon, tone, description] of categories) {
    await query(
      `INSERT INTO categories (name, icon, tone, description) VALUES ($1, $2, $3, $4) ON CONFLICT (name) DO NOTHING`,
      [name, icon, tone, description]
    );
  }

  // Seed initial Super Admin if no users exist
  const userCount = await query<{ count: string }>(`SELECT COUNT(*)::text AS count FROM users`);
  if (parseInt(userCount.rows[0]?.count || '0', 10) === 0) {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@arsipin.id';
    const adminPass = process.env.ADMIN_PASSWORD || 'Arsipin@2027';
    const hash = await bcrypt.hash(adminPass, 10);
    const res = await query<{ id: string }>(
      `INSERT INTO users (name, email, password_hash, role, division, status)
       VALUES ($1, $2, $3, 'Super Admin', 'Sekretariat & Arsip', 'Aktif')
       RETURNING id`,
      ['Administrator ARSIPIN', adminEmail, hash]
    );
    const adminId = res.rows[0].id;
    await query(
      `INSERT INTO user_settings (user_id, app_name, organization_name)
       VALUES ($1, 'ARSIPIN', 'BREN Digital Solutions') ON CONFLICT (user_id) DO NOTHING`,
      [adminId]
    );
  }
}
