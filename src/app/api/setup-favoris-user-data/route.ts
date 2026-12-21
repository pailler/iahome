import { NextResponse } from 'next/server';
import {
  ensureFavorisStorageBucket,
  isFavorisStorageReady,
} from '@/lib/favorisUserDataStore';

export async function POST() {
  try {
    await ensureFavorisStorageBucket();
    const storage = await isFavorisStorageReady();
    if (!storage.ready) {
      return NextResponse.json(
        { success: false, error: 'storage', details: storage.error },
        { status: 500 }
      );
    }
    return NextResponse.json({
      success: true,
      message: 'Stockage Favoris pret',
      storage: true,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Erreur inconnue',
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  const storage = await isFavorisStorageReady();
  return NextResponse.json({
    ready: storage.ready,
    storage: storage.ready,
    error: storage.error ?? null,
  });
}
