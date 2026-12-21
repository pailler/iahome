import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseServiceRoleKey, getSupabaseUrl } from '@/utils/supabaseConfig';

const BUCKET = 'favoris-user-data';

export interface FavorisUserDataRecord {
  board: unknown;
  chatHistory: unknown[];
  updatedAt: string;
}

let adminClient: SupabaseClient | null = null;

function getAdmin(): SupabaseClient {
  if (!adminClient) {
    adminClient = createClient(getSupabaseUrl(), getSupabaseServiceRoleKey());
  }
  return adminClient;
}

function storagePath(userId: string): string {
  return `${userId}.json`;
}

export async function ensureFavorisStorageBucket(): Promise<void> {
  const admin = getAdmin();
  const { data: buckets } = await admin.storage.listBuckets();
  if (buckets?.some((bucket) => bucket.name === BUCKET)) return;
  await admin.storage.createBucket(BUCKET, {
    public: false,
    fileSizeLimit: 5 * 1024 * 1024,
  });
}

export async function loadFavorisUserData(
  userId: string
): Promise<FavorisUserDataRecord | null> {
  await ensureFavorisStorageBucket();
  const admin = getAdmin();
  const { data, error } = await admin.storage
    .from(BUCKET)
    .download(storagePath(userId));
  if (error || !data) return null;

  try {
    const parsed = JSON.parse(await data.text()) as Partial<FavorisUserDataRecord>;
    return {
      board: parsed.board ?? null,
      chatHistory: Array.isArray(parsed.chatHistory) ? parsed.chatHistory : [],
      updatedAt: parsed.updatedAt ?? new Date(0).toISOString(),
    };
  } catch {
    return null;
  }
}

export async function saveFavorisUserData(
  userId: string,
  payload: { board: unknown; chatHistory: unknown[] }
): Promise<{ ok: boolean; error?: string }> {
  await ensureFavorisStorageBucket();
  const record: FavorisUserDataRecord = {
    board: payload.board,
    chatHistory: payload.chatHistory,
    updatedAt: new Date().toISOString(),
  };

  const admin = getAdmin();
  const { error } = await admin.storage
    .from(BUCKET)
    .upload(storagePath(userId), JSON.stringify(record), {
      upsert: true,
      contentType: 'application/json',
    });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function isFavorisStorageReady(): Promise<{
  ready: boolean;
  error?: string;
}> {
  try {
    await ensureFavorisStorageBucket();
    return { ready: true };
  } catch (error) {
    return {
      ready: false,
      error: error instanceof Error ? error.message : 'Bucket indisponible',
    };
  }
}
