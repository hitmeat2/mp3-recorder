import { ActiveSessionRecord, StoredAudioChunk } from '../types';

const DB_NAME = 'mp3_transcriber_db';
const DB_VERSION = 1;
const SESSIONS_STORE = 'sessions';
const CHUNKS_STORE = 'chunks';

class StorageService {
  private dbPromise: Promise<IDBDatabase> | null = null;

  public async getDB(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
          const db = (event.target as IDBOpenDBRequest).result;
          if (!db.objectStoreNames.contains(SESSIONS_STORE)) {
            db.createObjectStore(SESSIONS_STORE, { keyPath: 'sessionId' });
          }
          if (!db.objectStoreNames.contains(CHUNKS_STORE)) {
            const chunkStore = db.createObjectStore(CHUNKS_STORE, {
              keyPath: ['sessionId', 'chunkIndex'],
            });
            chunkStore.createIndex('by_session', 'sessionId', { unique: false });
          }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    }
    return this.dbPromise;
  }

  public async saveSession(session: ActiveSessionRecord): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(SESSIONS_STORE, 'readwrite');
      const store = tx.objectStore(SESSIONS_STORE);
      const req = store.put(session);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  public async saveChunk(chunk: StoredAudioChunk): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CHUNKS_STORE, 'readwrite');
      const store = tx.objectStore(CHUNKS_STORE);
      const req = store.put(chunk);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  public async getActiveUnsavedSession(): Promise<ActiveSessionRecord | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(SESSIONS_STORE, 'readonly');
      const store = tx.objectStore(SESSIONS_STORE);
      const req = store.openCursor();
      let found: ActiveSessionRecord | null = null;

      req.onsuccess = (e) => {
        const cursor = (e.target as IDBRequest<IDBCursorWithValue>).result;
        if (cursor) {
          const item = cursor.value as ActiveSessionRecord;
          if (item.status === 'recording') {
            found = item;
          } else {
            cursor.continue();
          }
        } else {
          resolve(found);
        }
      };
      req.onerror = () => reject(req.error);
    });
  }

  public async getChunks(sessionId: string): Promise<StoredAudioChunk[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CHUNKS_STORE, 'readonly');
      const store = tx.objectStore(CHUNKS_STORE);
      const index = store.index('by_session');
      const req = index.getAll(IDBKeyRange.only(sessionId));

      req.onsuccess = () => {
        const chunks = (req.result || []) as StoredAudioChunk[];
        chunks.sort((a, b) => a.chunkIndex - b.chunkIndex);
        resolve(chunks);
      };
      req.onerror = () => reject(req.error);
    });
  }

  public async assembleAudioBlob(sessionId: string): Promise<{ blob: Blob; format: 'mp3' | 'webm' } | null> {
    const db = await this.getDB();
    const sessionTx = db.transaction(SESSIONS_STORE, 'readonly');
    const session = await new Promise<ActiveSessionRecord | undefined>((resolve, reject) => {
      const req = sessionTx.objectStore(SESSIONS_STORE).get(sessionId);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

    if (!session) return null;

    const chunks = await this.getChunks(sessionId);
    if (chunks.length === 0) return null;

    const buffers = chunks.map((c) => c.data);
    const mimeType = session.format === 'mp3' ? 'audio/mp3' : 'audio/webm';
    const blob = new Blob(buffers, { type: mimeType });

    return { blob, format: session.format };
  }

  public async markSessionCompleted(sessionId: string, durationMs: number): Promise<void> {
    const db = await this.getDB();
    const tx = db.transaction(SESSIONS_STORE, 'readwrite');
    const store = tx.objectStore(SESSIONS_STORE);
    const session = await new Promise<ActiveSessionRecord>((resolve, reject) => {
      const req = store.get(sessionId);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

    if (session) {
      session.status = 'completed';
      session.durationMs = durationMs;
      await new Promise<void>((resolve, reject) => {
        const req = store.put(session);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    }
  }

  public async deleteSession(sessionId: string): Promise<void> {
    const db = await this.getDB();
    // Delete session
    const sTx = db.transaction(SESSIONS_STORE, 'readwrite');
    sTx.objectStore(SESSIONS_STORE).delete(sessionId);

    // Delete chunks
    const chunks = await this.getChunks(sessionId);
    const cTx = db.transaction(CHUNKS_STORE, 'readwrite');
    const cStore = cTx.objectStore(CHUNKS_STORE);
    for (const chunk of chunks) {
      cStore.delete([sessionId, chunk.chunkIndex]);
    }
  }
}

export const storageService = new StorageService();
