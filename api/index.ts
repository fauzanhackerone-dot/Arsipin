import express, { Request, Response, NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { ensureInitialized, query } from './db.js';
import {
  AuthRequest,
  clearSessionCookie,
  generateRandomToken,
  logActivity,
  requireAuth,
  requireRoles,
  setSessionCookie,
  signFileToken,
  signSessionToken,
  verifyFileToken,
} from './auth.js';

const app = express();
app.use(express.json({ limit: '30mb' }));
app.use(cookieParser());

// Simple in-memory rate limiter for sensitive auth endpoints
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
function rateLimitAuth(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || req.headers['x-forwarded-for']?.toString() || 'unknown';
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (entry && now < entry.resetAt) {
    if (entry.count >= 15) {
      res.status(429).json({ error: 'Terlalu banyak percobaan login. Coba lagi dalam beberapa menit.' });
      return;
    }
    entry.count += 1;
  } else {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
  }
  next();
}

// Ensure DB schema & seed on every API request
app.use('/api', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureInitialized();
    next();
  } catch (err: any) {
    console.error('DB Init Error:', err);
    res.status(500).json({ error: 'Database belum terkonfigurasi atau gagal terhubung: ' + (err?.message || 'Unknown') });
  }
});

// Health check
app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    await query('SELECT 1');
    res.json({ ok: true, service: 'ARSIPIN API', timestamp: new Date().toISOString() });
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err?.message });
  }
});

// ==========================================
// MODULE 01: AUTHENTICATION
// ==========================================
const loginSchema = z.object({
  email: z.string().email('Email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
});

app.post('/api/auth/login', rateLimitAuth, async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Input tidak valid' });
    return;
  }
  const { email, password } = parsed.data;
  const result = await query(
    `SELECT id, name, email, password_hash, role, division, status FROM users WHERE LOWER(email) = LOWER($1)`,
    [email]
  );
  if (result.rows.length === 0) {
    res.status(401).json({ error: 'Email atau password salah.' });
    return;
  }
  const user = result.rows[0];
  if (user.status !== 'Aktif') {
    res.status(403).json({ error: 'Akun Anda sedang dinonaktifkan. Hubungi Administrator.' });
    return;
  }
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    res.status(401).json({ error: 'Email atau password salah.' });
    return;
  }

  await query(`UPDATE users SET last_login_at = NOW(), updated_at = NOW() WHERE id = $1`, [user.id]);
  const authUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    division: user.division,
    status: user.status,
  };
  const token = signSessionToken(authUser);
  setSessionCookie(res, token);

  await logActivity({
    userId: user.id,
    userName: user.name,
    action: 'LOGIN',
    objectType: 'AUTH',
    objectId: user.id,
    description: `${user.name} (${user.email}) masuk ke sistem`,
    ipAddress: req.ip,
  });

  res.json({ user: authUser });
});

app.post('/api/auth/logout', requireAuth, async (req: AuthRequest, res: Response) => {
  if (req.user) {
    await logActivity({
      userId: req.user.id,
      userName: req.user.name,
      action: 'LOGOUT',
      objectType: 'AUTH',
      objectId: req.user.id,
      description: `${req.user.name} keluar dari sistem`,
      ipAddress: req.ip,
    });
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res: Response) => {
  res.json({ user: req.user });
});

app.post('/api/auth/change-password', requireAuth, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(6, 'Password baru minimal 6 karakter'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Input tidak valid' });
    return;
  }
  const userRes = await query(`SELECT password_hash FROM users WHERE id = $1`, [req.user!.id]);
  if (userRes.rows.length === 0) {
    res.status(404).json({ error: 'Pengguna tidak ditemukan' });
    return;
  }
  const valid = await bcrypt.compare(parsed.data.currentPassword, userRes.rows[0].password_hash);
  if (!valid) {
    res.status(400).json({ error: 'Password saat ini tidak sesuai.' });
    return;
  }
  const newHash = await bcrypt.hash(parsed.data.newPassword, 10);
  await query(`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`, [newHash, req.user!.id]);
  await logActivity({
    userId: req.user!.id,
    userName: req.user!.name,
    action: 'UPDATE_SETTINGS',
    objectType: 'USER',
    objectId: req.user!.id,
    description: `${req.user!.name} mengubah password akun`,
  });
  res.json({ ok: true, message: 'Password berhasil diperbarui.' });
});

app.post('/api/auth/forgot-password', rateLimitAuth, async (req: Request, res: Response) => {
  const email = z.string().email().safeParse(req.body?.email);
  if (!email.success) {
    res.status(400).json({ error: 'Format email tidak valid' });
    return;
  }
  const userRes = await query(`SELECT id, email FROM users WHERE LOWER(email) = LOWER($1)`, [email.data]);
  if (userRes.rows.length > 0) {
    const token = generateRandomToken();
    await query(
      `INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES ($1, $2, NOW() + INTERVAL '1 hour')`,
      [userRes.rows[0].id, token]
    );
  }
  res.json({
    ok: true,
    message: 'Jika email terdaftar, instruksi reset password telah dibuat oleh sistem.',
  });
});

// ==========================================
// BOOTSTRAP DATA FOR AUTHENTICATED WORKSPACE
// ==========================================
app.get('/api/bootstrap', requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  const [archivesRes, categoriesRes, foldersRes, dispositionsRes, logsRes, usersRes, settingsRes, backupsRes] =
    await Promise.all([
      query(
        `SELECT a.*,
                af.id AS file_id, af.file_name, af.file_size_bytes, af.file_type, af.mime_type,
                EXISTS(SELECT 1 FROM archive_favorites f WHERE f.archive_id = a.id AND f.user_id = $1) AS is_favorite
         FROM archives a
         LEFT JOIN LATERAL (
           SELECT id, file_name, file_size_bytes, file_type, mime_type
           FROM archive_files
           WHERE archive_id = a.id
           ORDER BY created_at DESC
           LIMIT 1
         ) af ON TRUE
         ORDER BY a.created_at DESC`,
        [userId]
      ),
      query(`SELECT * FROM categories ORDER BY created_at ASC`),
      query(`SELECT * FROM folders ORDER BY created_at ASC`),
      query(`SELECT * FROM dispositions ORDER BY created_at DESC`),
      query(`SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 200`),
      req.user!.role === 'Super Admin' || req.user!.role === 'Administrator'
        ? query(`SELECT id, name, email, role, division, status, last_login_at, created_at FROM users ORDER BY created_at ASC`)
        : query(`SELECT id, name, email, role, division, status, last_login_at, created_at FROM users WHERE id = $1`, [userId]),
      query(`SELECT * FROM user_settings ORDER BY updated_at DESC LIMIT 1`),
      query(`SELECT * FROM backup_records ORDER BY created_at DESC LIMIT 20`),
    ]);

  const archives = archivesRes.rows.map((r) => ({
    id: r.id,
    nomor: r.nomor,
    judul: r.judul,
    perihal: r.perihal,
    kategori: r.kategori,
    folderId: r.folder_id || undefined,
    tanggalSurat: r.tanggal_surat ? new Date(r.tanggal_surat).toISOString().slice(0, 10) : '',
    tanggalDiterima: r.tanggal_diterima ? new Date(r.tanggal_diterima).toISOString().slice(0, 10) : undefined,
    pengirim: r.pengirim,
    penerima: r.penerima,
    status: r.status,
    fileId: r.file_id || undefined,
    fileName: r.file_name || 'dokumen.pdf',
    fileSizeMB: r.file_size_bytes ? Number((Number(r.file_size_bytes) / (1024 * 1024)).toFixed(2)) : 0,
    fileType: r.file_type || 'pdf',
    isFavorite: Boolean(r.is_favorite),
    isPrivate: Boolean(r.is_private),
    isiRingkas: r.isi_ringkas || '',
    deletedAt: r.deleted_at ? new Date(r.deleted_at).toISOString() : undefined,
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
  }));

  const categories = categoriesRes.rows.map((c) => ({
    id: c.id,
    name: c.name,
    icon: c.icon,
    tone: c.tone,
    description: c.description,
    baseCount: c.base_count,
  }));

  const folders = foldersRes.rows.map((f) => ({
    id: f.id,
    name: f.name,
    subfoldersCount: f.subfolders_count,
    baseFileCount: f.base_file_count,
    description: f.description,
    createdAt: new Date(f.created_at).toISOString(),
  }));

  const dispositions = dispositionsRes.rows.map((d) => ({
    id: d.id,
    docId: d.archive_id,
    nomorSurat: d.nomor_surat,
    recipientName: d.recipient_name,
    recipientDivision: d.recipient_division,
    instruction: d.instruction,
    priority: d.priority,
    deadline: d.deadline ? new Date(d.deadline).toISOString().slice(0, 10) : '',
    status: d.status,
    createdBy: d.created_by_name,
    createdAt: new Date(d.created_at).toISOString(),
  }));

  const auditLogs = logsRes.rows.map((l) => ({
    id: l.id,
    timestamp: new Date(l.created_at).toISOString(),
    userName: l.user_name,
    action: l.action,
    description: l.description,
  }));

  const users = usersRes.rows.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    division: u.division,
    status: u.status,
    lastActive: u.last_login_at ? new Date(u.last_login_at).toISOString() : new Date(u.created_at).toISOString(),
    createdAt: new Date(u.created_at).toISOString(),
  }));

  const s = settingsRes.rows[0];
  const settings = s
    ? {
        appName: s.app_name,
        organizationName: s.organization_name,
        dispositionEnabled: s.disposition_enabled,
        userManagementEnabled: s.user_management_enabled,
        retentionDays: s.retention_days,
        maxUploadMB: s.max_upload_mb,
        lastBackupAt: backupsRes.rows[0] ? new Date(backupsRes.rows[0].created_at).toISOString() : undefined,
      }
    : {
        appName: 'ARSIPIN',
        organizationName: 'BREN Digital Solutions',
        dispositionEnabled: true,
        userManagementEnabled: true,
        retentionDays: 30,
        maxUploadMB: 25,
      };

  res.json({
    user: req.user,
    archives,
    categories,
    folders,
    dispositions,
    auditLogs,
    users,
    settings,
    backupRecords: backupsRes.rows,
  });
});

// ==========================================
// MODULE 03, 04, 05: ARCHIVES CRUD
// ==========================================
const archiveSchema = z.object({
  nomor: z.string().min(1, 'Nomor surat wajib diisi'),
  judul: z.string().min(1, 'Judul dokumen wajib diisi'),
  perihal: z.string().optional().default(''),
  kategori: z.string().min(1).default('Lainnya'),
  folderId: z.string().optional().nullable(),
  tanggalSurat: z.string().min(1, 'Tanggal surat wajib diisi'),
  tanggalDiterima: z.string().optional().nullable(),
  pengirim: z.string().optional().default(''),
  penerima: z.string().optional().default(''),
  status: z.string().optional().default('Baru'),
  isiRingkas: z.string().optional().default(''),
  fileName: z.string().optional(),
  fileSizeMB: z.number().optional(),
  fileType: z.string().optional(),
  fileDataUrl: z.string().optional(),
});

app.post(
  '/api/archives',
  requireAuth,
  requireRoles('Super Admin', 'Administrator', 'Staff'),
  async (req: AuthRequest, res: Response) => {
    const parsed = archiveSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data arsip tidak valid' });
      return;
    }
    const d = parsed.data;
    const dup = await query(
      `SELECT id FROM archives WHERE LOWER(nomor) = LOWER($1) AND deleted_at IS NULL LIMIT 1`,
      [d.nomor]
    );
    const catRes = await query(`SELECT id FROM categories WHERE name = $1 LIMIT 1`, [d.kategori]);
    const categoryId = catRes.rows[0]?.id || null;

    const insertRes = await query(
      `INSERT INTO archives (
        nomor, judul, perihal, jenis_dokumen, category_id, kategori, folder_id,
        tanggal_surat, tanggal_diterima, pengirim, penerima, status, isi_ringkas, owner_id
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      RETURNING *`,
      [
        d.nomor,
        d.judul,
        d.perihal,
        d.kategori,
        categoryId,
        d.kategori,
        d.folderId || null,
        d.tanggalSurat,
        d.tanggalDiterima || null,
        d.pengirim,
        d.penerima,
        d.status,
        d.isiRingkas,
        req.user!.id,
      ]
    );
    const created = insertRes.rows[0];

    let fileRecord: any = null;
    if (d.fileName) {
      const sizeBytes = Math.round((d.fileSizeMB || 0.1) * 1024 * 1024);
      const fRes = await query(
        `INSERT INTO archive_files (archive_id, file_name, storage_path, mime_type, file_size_bytes, file_type, file_data_base64, uploaded_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id, file_name, file_size_bytes, file_type`,
        [
          created.id,
          d.fileName,
          `private://archives/${created.id}/${d.fileName}`,
          d.fileType === 'pdf' ? 'application/pdf' : 'application/octet-stream',
          sizeBytes,
          d.fileType || 'pdf',
          d.fileDataUrl || null,
          req.user!.id,
        ]
      );
      fileRecord = fRes.rows[0];
    }

    await logActivity({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'CREATE_ARCHIVE',
      objectType: 'ARCHIVE',
      objectId: created.id,
      description: `Menambahkan arsip ${d.nomor} — ${d.judul}`,
    });

    res.status(201).json({
      duplicateWarning: dup.rows.length > 0,
      archive: {
        id: created.id,
        nomor: created.nomor,
        judul: created.judul,
        perihal: created.perihal,
        kategori: created.kategori,
        folderId: created.folder_id || undefined,
        tanggalSurat: new Date(created.tanggal_surat).toISOString().slice(0, 10),
        tanggalDiterima: created.tanggal_diterima ? new Date(created.tanggal_diterima).toISOString().slice(0, 10) : undefined,
        pengirim: created.pengirim,
        penerima: created.penerima,
        status: created.status,
        fileId: fileRecord?.id,
        fileName: fileRecord?.file_name || 'dokumen.pdf',
        fileSizeMB: d.fileSizeMB || 0.1,
        fileType: d.fileType || 'pdf',
        isFavorite: false,
        isPrivate: false,
        isiRingkas: created.isi_ringkas,
        createdAt: new Date(created.created_at).toISOString(),
        updatedAt: new Date(created.updated_at).toISOString(),
      },
    });
  }
);

app.put(
  '/api/archives/:id',
  requireAuth,
  requireRoles('Super Admin', 'Administrator', 'Staff'),
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const patch = req.body || {};
    const existing = await query(`SELECT * FROM archives WHERE id = $1`, [id]);
    if (existing.rows.length === 0) {
      res.status(404).json({ error: 'Arsip tidak ditemukan' });
      return;
    }
    const cur = existing.rows[0];
    const nextKategori = patch.kategori ?? cur.kategori;
    const catRes = await query(`SELECT id FROM categories WHERE name = $1 LIMIT 1`, [nextKategori]);
    const categoryId = catRes.rows[0]?.id || cur.category_id;

    await query(
      `UPDATE archives SET
        nomor = $1, judul = $2, perihal = $3, kategori = $4, category_id = $5,
        folder_id = $6, tanggal_surat = $7, tanggal_diterima = $8,
        pengirim = $9, penerima = $10, status = $11, isi_ringkas = $12, updated_at = NOW()
       WHERE id = $13`,
      [
        patch.nomor ?? cur.nomor,
        patch.judul ?? cur.judul,
        patch.perihal ?? cur.perihal,
        nextKategori,
        categoryId,
        patch.folderId !== undefined ? patch.folderId : cur.folder_id,
        patch.tanggalSurat ?? cur.tanggal_surat,
        patch.tanggalDiterima !== undefined ? patch.tanggalDiterima : cur.tanggal_diterima,
        patch.pengirim ?? cur.pengirim,
        patch.penerima ?? cur.penerima,
        patch.status ?? cur.status,
        patch.isiRingkas ?? cur.isi_ringkas,
        id,
      ]
    );

    await logActivity({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'UPDATE_ARCHIVE',
      objectType: 'ARCHIVE',
      objectId: id,
      description: `Memperbarui arsip ${patch.nomor ?? cur.nomor}`,
    });

    res.json({ ok: true });
  }
);

// ==========================================
// MODULE 07: GLOBAL SEARCH
// ==========================================
app.get('/api/search', requireAuth, async (req: AuthRequest, res: Response) => {
  const q = String(req.query.q || '').trim();
  const category = String(req.query.category || '').trim();
  const status = String(req.query.status || '').trim();

  const conditions: string[] = ['a.deleted_at IS NULL'];
  const params: any[] = [];

  if (q) {
    params.push(`%${q}%`);
    const idx = params.length;
    conditions.push(
      `(a.nomor ILIKE $${idx} OR a.judul ILIKE $${idx} OR a.perihal ILIKE $${idx} OR a.pengirim ILIKE $${idx} OR a.penerima ILIKE $${idx} OR af.file_name ILIKE $${idx})`
    );
  }
  if (category && category !== 'Semua') {
    params.push(category);
    conditions.push(`a.kategori = $${params.length}`);
  }
  if (status && status !== 'Semua') {
    params.push(status);
    conditions.push(`a.status = $${params.length}`);
  }

  const sql = `
    SELECT a.*, af.file_name, af.file_size_bytes, af.file_type
    FROM archives a
    LEFT JOIN LATERAL (
      SELECT file_name, file_size_bytes, file_type FROM archive_files WHERE archive_id = a.id ORDER BY created_at DESC LIMIT 1
    ) af ON TRUE
    WHERE ${conditions.join(' AND ')}
    ORDER BY
      CASE WHEN a.nomor ILIKE $1 THEN 0 ELSE 1 END,
      a.tanggal_surat DESC
    LIMIT 100
  `;
  const result = await query(sql, q ? params : params);
  res.json({ results: result.rows });
});

// ==========================================
// MODULE 08: PRIVATE FILE UPLOAD & SIGNED DOWNLOAD
// ==========================================
app.post(
  '/api/archives/:id/files',
  requireAuth,
  requireRoles('Super Admin', 'Administrator', 'Staff'),
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { fileName, fileSizeMB, fileType, fileDataUrl } = req.body || {};
    if (!fileName) {
      res.status(400).json({ error: 'Nama file wajib diisi' });
      return;
    }
    const sizeBytes = Math.round((Number(fileSizeMB) || 0.1) * 1024 * 1024);
    const fRes = await query(
      `INSERT INTO archive_files (archive_id, file_name, storage_path, mime_type, file_size_bytes, file_type, file_data_base64, uploaded_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [
        id,
        fileName,
        `private://archives/${id}/${fileName}`,
        fileType === 'pdf' ? 'application/pdf' : 'application/octet-stream',
        sizeBytes,
        fileType || 'pdf',
        fileDataUrl || null,
        req.user!.id,
      ]
    );
    await logActivity({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'UPLOAD_FILE',
      objectType: 'FILE',
      objectId: fRes.rows[0].id,
      description: `Mengunggah lampiran ${fileName} pada arsip ${id}`,
    });
    res.status(201).json({ fileId: fRes.rows[0].id });
  }
);

app.get('/api/files/:id/signed-url', requireAuth, async (req: AuthRequest, res: Response) => {
  const token = signFileToken(req.params.id, req.user!.id);
  res.json({ url: `/api/files/${req.params.id}/download?token=${encodeURIComponent(token)}` });
});

app.get('/api/files/:id/download', async (req: Request, res: Response) => {
  const token = String(req.query.token || '');
  const verified = verifyFileToken(token);
  if (!verified || verified.fileId !== req.params.id) {
    res.status(403).json({ error: 'Signed URL tidak valid atau sudah kedaluwarsa.' });
    return;
  }
  const fRes = await query(`SELECT * FROM archive_files WHERE id = $1`, [req.params.id]);
  if (fRes.rows.length === 0) {
    res.status(404).json({ error: 'File tidak ditemukan' });
    return;
  }
  const file = fRes.rows[0];
  await logActivity({
    userId: verified.userId,
    userName: 'Authorized User',
    action: 'DOWNLOAD_FILE',
    objectType: 'FILE',
    objectId: file.id,
    description: `Mengunduh file ${file.file_name}`,
  });
  if (file.file_data_base64 && file.file_data_base64.includes(',')) {
    const base64 = file.file_data_base64.split(',')[1];
    const buf = Buffer.from(base64, 'base64');
    res.setHeader('Content-Type', file.mime_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${file.file_name}"`);
    res.send(buf);
    return;
  }
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${file.file_name}.txt"`);
  res.send(`ARSIPIN Private Storage\nFile: ${file.file_name}\nPath: ${file.storage_path}`);
});

// ==========================================
// MODULE 10 & 11: FAVORITES & TRASH
// ==========================================
app.post('/api/favorites/toggle', requireAuth, async (req: AuthRequest, res: Response) => {
  const { archiveId } = req.body || {};
  if (!archiveId) {
    res.status(400).json({ error: 'archiveId wajib diisi' });
    return;
  }
  const existing = await query(
    `SELECT 1 FROM archive_favorites WHERE user_id = $1 AND archive_id = $2`,
    [req.user!.id, archiveId]
  );
  if (existing.rows.length > 0) {
    await query(`DELETE FROM archive_favorites WHERE user_id = $1 AND archive_id = $2`, [req.user!.id, archiveId]);
    res.json({ isFavorite: false });
  } else {
    await query(`INSERT INTO archive_favorites (user_id, archive_id) VALUES ($1, $2)`, [req.user!.id, archiveId]);
    res.json({ isFavorite: true });
  }
});

app.post(
  '/api/trash/move',
  requireAuth,
  requireRoles('Super Admin', 'Administrator', 'Staff'),
  async (req: AuthRequest, res: Response) => {
    const { ids } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0) {
      res.status(400).json({ error: 'ids wajib diisi' });
      return;
    }
    await query(`UPDATE archives SET deleted_at = NOW(), updated_at = NOW() WHERE id = ANY($1::uuid[])`, [ids]);
    await logActivity({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'TRASH_ARCHIVE',
      objectType: 'ARCHIVE',
      description: `Memindahkan ${ids.length} arsip ke Sampah`,
    });
    res.json({ ok: true });
  }
);

app.post(
  '/api/trash/restore',
  requireAuth,
  requireRoles('Super Admin', 'Administrator', 'Staff'),
  async (req: AuthRequest, res: Response) => {
    const { ids } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0) {
      res.status(400).json({ error: 'ids wajib diisi' });
      return;
    }
    await query(`UPDATE archives SET deleted_at = NULL, updated_at = NOW() WHERE id = ANY($1::uuid[])`, [ids]);
    await logActivity({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'RESTORE_ARCHIVE',
      objectType: 'ARCHIVE',
      description: `Memulihkan ${ids.length} arsip dari Sampah`,
    });
    res.json({ ok: true });
  }
);

app.post(
  '/api/trash/permanent',
  requireAuth,
  requireRoles('Super Admin', 'Administrator'),
  async (req: AuthRequest, res: Response) => {
    const { ids } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0) {
      res.status(400).json({ error: 'ids wajib diisi' });
      return;
    }
    await query(`DELETE FROM archives WHERE id = ANY($1::uuid[])`, [ids]);
    await logActivity({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'DELETE_PERMANENT',
      objectType: 'ARCHIVE',
      description: `Menghapus permanen ${ids.length} arsip`,
    });
    res.json({ ok: true });
  }
);

// ==========================================
// MODULE 06: CATEGORIES & FOLDERS
// ==========================================
app.post(
  '/api/categories',
  requireAuth,
  requireRoles('Super Admin', 'Administrator'),
  async (req: AuthRequest, res: Response) => {
    const { name, description, tone } = req.body || {};
    if (!name) {
      res.status(400).json({ error: 'Nama kategori wajib diisi' });
      return;
    }
    const r = await query(
      `INSERT INTO categories (name, description, tone) VALUES ($1, $2, $3) RETURNING *`,
      [name, description || '', tone || 'neutral']
    );
    await logActivity({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'CREATE_CATEGORY',
      objectType: 'CATEGORY',
      objectId: r.rows[0].id,
      description: `Membuat kategori ${name}`,
    });
    res.status(201).json({ category: r.rows[0] });
  }
);

app.post(
  '/api/folders',
  requireAuth,
  requireRoles('Super Admin', 'Administrator', 'Staff'),
  async (req: AuthRequest, res: Response) => {
    const { name, description } = req.body || {};
    if (!name) {
      res.status(400).json({ error: 'Nama folder wajib diisi' });
      return;
    }
    const r = await query(
      `INSERT INTO folders (name, description, created_by) VALUES ($1, $2, $3) RETURNING *`,
      [name, description || '', req.user!.id]
    );
    await logActivity({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'CREATE_FOLDER',
      objectType: 'FOLDER',
      objectId: r.rows[0].id,
      description: `Membuat folder ${name}`,
    });
    res.status(201).json({ folder: r.rows[0] });
  }
);

app.put(
  '/api/folders/:id',
  requireAuth,
  requireRoles('Super Admin', 'Administrator', 'Staff'),
  async (req: AuthRequest, res: Response) => {
    const { name } = req.body || {};
    await query(`UPDATE folders SET name = $1, updated_at = NOW() WHERE id = $2`, [name, req.params.id]);
    await logActivity({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'UPDATE_FOLDER',
      objectType: 'FOLDER',
      objectId: req.params.id,
      description: `Mengubah nama folder menjadi ${name}`,
    });
    res.json({ ok: true });
  }
);

app.delete(
  '/api/folders/:id',
  requireAuth,
  requireRoles('Super Admin', 'Administrator'),
  async (req: AuthRequest, res: Response) => {
    await query(`DELETE FROM folders WHERE id = $1`, [req.params.id]);
    await logActivity({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'DELETE_FOLDER',
      objectType: 'FOLDER',
      objectId: req.params.id,
      description: `Menghapus folder ${req.params.id}`,
    });
    res.json({ ok: true });
  }
);

// ==========================================
// MODULE 09: DISPOSITIONS
// ==========================================
app.post(
  '/api/dispositions',
  requireAuth,
  requireRoles('Super Admin', 'Administrator', 'Staff'),
  async (req: AuthRequest, res: Response) => {
    const { docId, nomorSurat, recipientName, recipientDivision, instruction, priority, deadline } = req.body || {};
    if (!docId || !recipientName || !instruction) {
      res.status(400).json({ error: 'Data disposisi tidak lengkap' });
      return;
    }
    const r = await query(
      `INSERT INTO dispositions (archive_id, nomor_surat, recipient_name, recipient_division, instruction, priority, deadline, created_by, created_by_name)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [
        docId,
        nomorSurat || '-',
        recipientName,
        recipientDivision || '',
        instruction,
        priority || 'Normal',
        deadline || new Date().toISOString().slice(0, 10),
        req.user!.id,
        req.user!.name,
      ]
    );
    await logActivity({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'CREATE_DISPOSITION',
      objectType: 'DISPOSITION',
      objectId: r.rows[0].id,
      description: `Membuat disposisi untuk ${recipientName} (${nomorSurat})`,
    });
    res.status(201).json({ disposition: r.rows[0] });
  }
);

app.put('/api/dispositions/:id/status', requireAuth, async (req: AuthRequest, res: Response) => {
  const { status } = req.body || {};
  await query(`UPDATE dispositions SET status = $1, updated_at = NOW() WHERE id = $2`, [status, req.params.id]);
  await query(
    `INSERT INTO disposition_history (disposition_id, status, note, changed_by) VALUES ($1, $2, $3, $4)`,
    [req.params.id, status, `Status diubah oleh ${req.user!.name}`, req.user!.id]
  );
  await logActivity({
    userId: req.user!.id,
    userName: req.user!.name,
    action: 'UPDATE_DISPOSITION',
    objectType: 'DISPOSITION',
    objectId: req.params.id,
    description: `Mengubah status disposisi menjadi ${status}`,
  });
  res.json({ ok: true });
});

// ==========================================
// MODULE 13: USER MANAGEMENT
// ==========================================
app.post(
  '/api/users',
  requireAuth,
  requireRoles('Super Admin', 'Administrator'),
  async (req: AuthRequest, res: Response) => {
    const { name, email, password, role, division } = req.body || {};
    if (!name || !email) {
      res.status(400).json({ error: 'Nama dan email wajib diisi' });
      return;
    }
    const hash = await bcrypt.hash(password || 'Arsipin@2027', 10);
    const r = await query(
      `INSERT INTO users (name, email, password_hash, role, division, status)
       VALUES ($1, $2, $3, $4, $5, 'Aktif')
       RETURNING id, name, email, role, division, status, created_at`,
      [name, email, hash, role || 'Staff', division || 'Umum']
    );
    await logActivity({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'CREATE_USER',
      objectType: 'USER',
      objectId: r.rows[0].id,
      description: `Menambahkan pengguna ${name} (${email})`,
    });
    res.status(201).json({ user: r.rows[0] });
  }
);

app.put(
  '/api/users/:id',
  requireAuth,
  requireRoles('Super Admin', 'Administrator'),
  async (req: AuthRequest, res: Response) => {
    const { role, status, division, name } = req.body || {};
    await query(
      `UPDATE users SET
        role = COALESCE($1, role),
        status = COALESCE($2, status),
        division = COALESCE($3, division),
        name = COALESCE($4, name),
        updated_at = NOW()
       WHERE id = $5`,
      [role || null, status || null, division || null, name || null, req.params.id]
    );
    await logActivity({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'UPDATE_USER',
      objectType: 'USER',
      objectId: req.params.id,
      description: `Memperbarui data pengguna ${req.params.id}`,
    });
    res.json({ ok: true });
  }
);

// ==========================================
// MODULE 14 & 15: SETTINGS & BACKUP
// ==========================================
app.put(
  '/api/settings',
  requireAuth,
  requireRoles('Super Admin', 'Administrator'),
  async (req: AuthRequest, res: Response) => {
    const s = req.body || {};
    await query(
      `UPDATE user_settings SET
        app_name = COALESCE($1, app_name),
        organization_name = COALESCE($2, organization_name),
        disposition_enabled = COALESCE($3, disposition_enabled),
        user_management_enabled = COALESCE($4, user_management_enabled),
        retention_days = COALESCE($5, retention_days),
        max_upload_mb = COALESCE($6, max_upload_mb),
        updated_at = NOW()`,
      [
        s.appName ?? null,
        s.organizationName ?? null,
        s.dispositionEnabled ?? null,
        s.userManagementEnabled ?? null,
        s.retentionDays ?? null,
        s.maxUploadMB ?? null,
      ]
    );
    await logActivity({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'UPDATE_SETTINGS',
      objectType: 'SETTINGS',
      description: `Memperbarui pengaturan sistem`,
    });
    res.json({ ok: true });
  }
);

app.post(
  '/api/backup',
  requireAuth,
  requireRoles('Super Admin', 'Administrator'),
  async (req: AuthRequest, res: Response) => {
    const stats = await query(
      `SELECT
        (SELECT COUNT(*)::int FROM archives WHERE deleted_at IS NULL) AS total_archives,
        (SELECT COUNT(*)::int FROM archive_files) AS total_files,
        (SELECT COALESCE(SUM(file_size_bytes), 0)::bigint FROM archive_files) AS total_size_bytes`
    );
    const row = stats.rows[0];
    const bRes = await query(
      `INSERT INTO backup_records (status, total_archives, total_files, total_size_bytes, created_by)
       VALUES ('COMPLETED', $1, $2, $3, $4) RETURNING *`,
      [row.total_archives, row.total_files, row.total_size_bytes, req.user!.id]
    );
    await logActivity({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'RUN_BACKUP',
      objectType: 'BACKUP',
      objectId: bRes.rows[0].id,
      description: `Menjalankan backup sistem (${row.total_archives} arsip, ${row.total_files} file)`,
    });
    res.json({ backup: bRes.rows[0] });
  }
);

export default app;
