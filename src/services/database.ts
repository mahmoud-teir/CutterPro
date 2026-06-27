/**
 * Database Service — SQLite persistence for jobs, templates, and settings.
 */
import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';

let db: SQLite.SQLiteDatabase | null = null;

let dbReady = false;

/**
 * Initialize the database and create tables.
 */
export async function initDatabase(): Promise<void> {
  if (dbReady) return;
  
  try {
    if (Platform.OS === 'web') {
      console.warn('SQLite persistence not fully supported on web without WA-SQLite headers. Using fallback.');
      dbReady = true;
      return;
    }

    db = await SQLite.openDatabaseAsync('cutterpro.db');

    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS jobs (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        design_id TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        progress REAL DEFAULT 0,
        total_commands INTEGER DEFAULT 0,
        sent_commands INTEGER DEFAULT 0,
        started_at INTEGER,
        completed_at INTEGER,
        cut_speed REAL,
        cut_pressure REAL,
        cut_blade_offset REAL,
        cut_passes INTEGER DEFAULT 1,
        error_message TEXT,
        created_at INTEGER DEFAULT (strftime('%s', 'now') * 1000)
      );

      CREATE TABLE IF NOT EXISTS templates (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        category TEXT DEFAULT 'custom',
        description TEXT,
        data TEXT NOT NULL,
        thumbnail TEXT,
        created_at INTEGER DEFAULT (strftime('%s', 'now') * 1000),
        updated_at INTEGER DEFAULT (strftime('%s', 'now') * 1000)
      );

      CREATE TABLE IF NOT EXISTS saved_devices (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        address TEXT,
        last_connected INTEGER,
        auto_connect INTEGER DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
      CREATE INDEX IF NOT EXISTS idx_jobs_created ON jobs(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_templates_category ON templates(category);
    `);
    
    dbReady = true;
  } catch (err) {
    console.warn('Database initialization failed. Falling back to in-memory/store state.', err);
    dbReady = true; // Mark as ready so we don't keep trying and failing
  }
}

/**
 * Get the database instance (auto-initializes if needed).
 */
async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!db) await initDatabase();
  return db!;
}

// === Job Operations ===

export async function saveJob(job: {
  id: string;
  name: string;
  designId?: string;
  status: string;
  progress: number;
  totalCommands: number;
  sentCommands: number;
  startedAt?: number;
  completedAt?: number;
  cutSettings?: {
    speed: number;
    pressure: number;
    bladeOffset: number;
    passes: number;
  };
  error?: string;
}): Promise<void> {
  const database = await getDb();
  await database.runAsync(
    `INSERT OR REPLACE INTO jobs (id, name, design_id, status, progress, total_commands, sent_commands, started_at, completed_at, cut_speed, cut_pressure, cut_blade_offset, cut_passes, error_message)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      job.id,
      job.name,
      job.designId || null,
      job.status,
      job.progress,
      job.totalCommands,
      job.sentCommands,
      job.startedAt || null,
      job.completedAt || null,
      job.cutSettings?.speed || null,
      job.cutSettings?.pressure || null,
      job.cutSettings?.bladeOffset || null,
      job.cutSettings?.passes || null,
      job.error || null,
    ] as any[]
  );
}

export async function getRecentJobs(limit: number = 20): Promise<any[]> {
  const database = await getDb();
  return database.getAllAsync(
    'SELECT * FROM jobs ORDER BY created_at DESC LIMIT ?',
    [limit]
  );
}

export async function getJobsByStatus(status: string): Promise<any[]> {
  const database = await getDb();
  return database.getAllAsync(
    'SELECT * FROM jobs WHERE status = ? ORDER BY created_at DESC',
    [status]
  );
}

export async function deleteJob(id: string): Promise<void> {
  const database = await getDb();
  await database.runAsync('DELETE FROM jobs WHERE id = ?', [id]);
}

export async function clearJobHistory(): Promise<void> {
  const database = await getDb();
  await database.runAsync("DELETE FROM jobs WHERE status IN ('completed', 'failed')");
}

// === Template Operations ===

export async function saveTemplate(template: {
  id: string;
  name: string;
  category: string;
  description?: string;
  data: string;
  thumbnail?: string;
}): Promise<void> {
  const database = await getDb();
  await database.runAsync(
    `INSERT OR REPLACE INTO templates (id, name, category, description, data, thumbnail, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      template.id,
      template.name,
      template.category,
      template.description || null,
      template.data,
      template.thumbnail || null,
      Date.now(),
    ] as any[]
  );
}

export async function getTemplates(category?: string): Promise<any[]> {
  const database = await getDb();
  if (category) {
    return database.getAllAsync(
      'SELECT * FROM templates WHERE category = ? ORDER BY updated_at DESC',
      [category]
    );
  }
  return database.getAllAsync('SELECT * FROM templates ORDER BY updated_at DESC');
}

export async function deleteTemplate(id: string): Promise<void> {
  const database = await getDb();
  await database.runAsync('DELETE FROM templates WHERE id = ?', [id]);
}

// === Device Operations ===

export async function saveDevice(device: {
  id: string;
  name: string;
  type: string;
  address: string;
  autoConnect?: boolean;
}): Promise<void> {
  const database = await getDb();
  await database.runAsync(
    `INSERT OR REPLACE INTO saved_devices (id, name, type, address, last_connected, auto_connect)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [device.id, device.name, device.type, device.address, Date.now(), device.autoConnect ? 1 : 0] as any[]
  );
}

export async function getSavedDevices(): Promise<any[]> {
  const database = await getDb();
  return database.getAllAsync(
    'SELECT * FROM saved_devices ORDER BY last_connected DESC'
  );
}

export async function deleteDevice(id: string): Promise<void> {
  const database = await getDb();
  await database.runAsync('DELETE FROM saved_devices WHERE id = ?', [id]);
}

// === Settings Operations ===

export async function setSetting(key: string, value: string): Promise<void> {
  const database = await getDb();
  await database.runAsync(
    'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)',
    [key, value]
  );
}

export async function getSetting(key: string): Promise<string | null> {
  const database = await getDb();
  const row = await database.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_settings WHERE key = ?',
    [key]
  );
  return row?.value ?? null;
}

export async function getAllSettings(): Promise<Record<string, string>> {
  const database = await getDb();
  const rows = await database.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM app_settings'
  );
  const settings: Record<string, string> = {};
  for (const row of rows) {
    settings[row.key] = row.value;
  }
  return settings;
}

// === Stats ===

export async function getJobStats(): Promise<{
  total: number;
  completed: number;
  failed: number;
  totalCutTime: number;
}> {
  const database = await getDb();
  const total = await database.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM jobs');
  const completed = await database.getFirstAsync<{ count: number }>("SELECT COUNT(*) as count FROM jobs WHERE status = 'completed'");
  const failed = await database.getFirstAsync<{ count: number }>("SELECT COUNT(*) as count FROM jobs WHERE status = 'failed'");
  const timeResult = await database.getFirstAsync<{ total_time: number }>(
    "SELECT SUM(completed_at - started_at) as total_time FROM jobs WHERE status = 'completed' AND completed_at IS NOT NULL AND started_at IS NOT NULL"
  );

  return {
    total: total?.count ?? 0,
    completed: completed?.count ?? 0,
    failed: failed?.count ?? 0,
    totalCutTime: timeResult?.total_time ?? 0,
  };
}
