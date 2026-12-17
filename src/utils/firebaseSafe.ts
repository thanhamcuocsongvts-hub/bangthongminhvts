import {
  DocumentReference,
  CollectionReference,
  DocumentSnapshot,
  Firestore,
  SetOptions,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocFromServer,
  DocumentData,
} from 'firebase/firestore';
import type { Auth } from 'firebase/auth';

const QUOTA_STORAGE_KEY = 'smartboard_fs_quota_exceeded';
const QUOTA_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes cooldown to recover quickly from transient backoff

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export interface SafeWriteResult {
  ok: boolean;
  error?: string;
  isQuota?: boolean;
}

let registeredAuth: Auth | null = null;
let connectionCheckPromise: Promise<boolean> | null = null;

export function registerFirebaseAuthForErrors(authInstance: Auth | null): void {
  registeredAuth = authInstance;
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const currentUser = registeredAuth?.currentUser;
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
}

export function logFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): string {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  const serialized = JSON.stringify(errInfo);
  console.error('Firestore Error:', serialized);
  return errInfo.error;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  const serialized = JSON.stringify(errInfo);
  console.error('Firestore Error:', serialized);
  throw new Error(serialized);
}

/**
 * Startup Firestore server connectivity check (validates Firebase config early)
 */
export async function testFirestoreConnection(
  firestoreDb: Firestore,
  authInstance?: Auth | null,
  forceRefresh: boolean = false
): Promise<boolean> {
  if (authInstance) {
    registerFirebaseAuthForErrors(authInstance);
  }
  if (connectionCheckPromise && !forceRefresh) {
    return connectionCheckPromise;
  }
  connectionCheckPromise = (async () => {
    try {
      await getDocFromServer(doc(firestoreDb, 'test', 'connection'));
      clearFirestoreQuotaFlag();
      return true;
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error('Please check your Firebase configuration: the client is offline.');
      }
      return false;
    }
  })();
  return connectionCheckPromise;
}

export function clearFirestoreQuotaFlag(): void {
  try {
    localStorage.removeItem(QUOTA_STORAGE_KEY);
  } catch {}
}

/**
 * Check if Firebase Firestore free tier quota is currently exhausted
 */
export function isFirestoreQuotaExhausted(): boolean {
  try {
    const item = localStorage.getItem(QUOTA_STORAGE_KEY);
    if (!item) return false;
    const parsed = JSON.parse(item);
    if (Date.now() - parsed.timestamp < QUOTA_COOLDOWN_MS) {
      return true;
    }
    localStorage.removeItem(QUOTA_STORAGE_KEY);
    return false;
  } catch {
    return false;
  }
}

/**
 * Mark Firestore quota as exhausted to prevent write storms
 */
export function markFirestoreQuotaExhausted(reason?: string): void {
  try {
    localStorage.setItem(
      QUOTA_STORAGE_KEY,
      JSON.stringify({
        timestamp: Date.now(),
        reason: reason || 'Quota limit exceeded for free tier daily write units',
      })
    );
    console.warn(
      '[Smartboard Cloud] Firestore quota reached temporarily; pausing cloud writes briefly.',
      reason || ''
    );
    window.dispatchEvent(new CustomEvent('sync-status', { detail: 'error' }));
  } catch {}
}

/**
 * Check if an error is a Firestore quota / resource exhausted error
 */
export function isQuotaError(err: any): boolean {
  if (!err) return false;
  const code = err.code || err?.error?.code || '';
  const msg = err.message || String(err);
  return (
    code === 'resource-exhausted' ||
    code.includes('resource-exhausted') ||
    msg.includes('resource-exhausted') ||
    msg.includes('Quota limit exceeded') ||
    msg.includes('Quota exceeded') ||
    msg.includes('Free daily write units') ||
    msg.includes('Free daily read units')
  );
}

/**
 * Server-first document read to ensure re-login & cross-device loads never stick to stale local IndexedDB cache.
 * Falls back gracefully to standard getDoc when offline or server unavailable.
 */
export async function getDocServerFirst<T = DocumentData>(
  reference: DocumentReference<T>,
  pathLabel?: string
): Promise<DocumentSnapshot<T>> {
  const path = pathLabel || reference.path;
  try {
    const snap = await getDocFromServer(reference);
    clearFirestoreQuotaFlag();
    return snap;
  } catch (serverErr: any) {
    if (isQuotaError(serverErr)) {
      markFirestoreQuotaExhausted(serverErr?.message);
    } else if (serverErr?.code === 'permission-denied') {
      logFirestoreError(serverErr, OperationType.GET, path);
    }
    try {
      return await getDoc(reference);
    } catch (cacheErr: any) {
      logFirestoreError(cacheErr, OperationType.GET, path);
      throw cacheErr;
    }
  }
}

/**
 * Safe setDoc wrapper that avoids stale quota lockouts and reports real write outcome
 */
export async function safeSetDoc<T = DocumentData>(
  reference: DocumentReference<T>,
  data: any,
  options?: SetOptions & { forceBypassQuotaCooldown?: boolean }
): Promise<SafeWriteResult> {
  const force = Boolean(options?.forceBypassQuotaCooldown);
  if (!force && isFirestoreQuotaExhausted()) {
    return { ok: false, isQuota: true, error: 'Firestore quota cooldown active' };
  }

  try {
    let setOptions: SetOptions | undefined;
    if (options && 'merge' in options && options.merge !== undefined) {
      setOptions = { merge: options.merge };
    } else if (options && 'mergeFields' in options && options.mergeFields !== undefined) {
      setOptions = { mergeFields: options.mergeFields };
    }

    if (setOptions) {
      await setDoc(reference, data, setOptions);
    } else {
      await setDoc(reference, data);
    }
    clearFirestoreQuotaFlag();
    return { ok: true };
  } catch (err: any) {
    if (isQuotaError(err)) {
      markFirestoreQuotaExhausted(err?.message);
      return { ok: false, isQuota: true, error: err?.message || 'Quota exceeded' };
    }
    const msg = logFirestoreError(err, OperationType.WRITE, reference.path);
    return { ok: false, error: msg };
  }
}

/**
 * Safe addDoc wrapper that prevents quota exhaustion errors
 */
export async function safeAddDoc<T = DocumentData>(
  reference: CollectionReference<T>,
  data: any
): Promise<DocumentReference<T> | null> {
  if (isFirestoreQuotaExhausted()) {
    return null;
  }

  try {
    const res = await addDoc(reference, data);
    clearFirestoreQuotaFlag();
    return res;
  } catch (err: any) {
    if (isQuotaError(err)) {
      markFirestoreQuotaExhausted(err?.message);
      return null;
    }
    logFirestoreError(err, OperationType.CREATE, reference.path);
    return null;
  }
}

/**
 * Safe updateDoc wrapper that prevents quota exhaustion errors
 */
export async function safeUpdateDoc<T = DocumentData>(
  reference: DocumentReference<T>,
  data: any
): Promise<SafeWriteResult> {
  if (isFirestoreQuotaExhausted()) {
    return { ok: false, isQuota: true, error: 'Firestore quota cooldown active' };
  }

  try {
    await updateDoc(reference, data);
    clearFirestoreQuotaFlag();
    return { ok: true };
  } catch (err: any) {
    if (isQuotaError(err)) {
      markFirestoreQuotaExhausted(err?.message);
      return { ok: false, isQuota: true, error: err?.message || 'Quota exceeded' };
    }
    const msg = logFirestoreError(err, OperationType.UPDATE, reference.path);
    return { ok: false, error: msg };
  }
}

/**
 * Safe deleteDoc wrapper
 */
export async function safeDeleteDoc<T = DocumentData>(
  reference: DocumentReference<T>
): Promise<SafeWriteResult> {
  if (isFirestoreQuotaExhausted()) {
    return { ok: false, isQuota: true, error: 'Firestore quota cooldown active' };
  }

  try {
    await deleteDoc(reference);
    clearFirestoreQuotaFlag();
    return { ok: true };
  } catch (err: any) {
    if (isQuotaError(err)) {
      markFirestoreQuotaExhausted(err?.message);
      return { ok: false, isQuota: true, error: err?.message || 'Quota exceeded' };
    }
    const msg = logFirestoreError(err, OperationType.DELETE, reference.path);
    return { ok: false, error: msg };
  }
}

/**
 * Install global error filter to prevent Firestore SDK internal retry spam while preserving real errors
 */
export function setupFirestoreConsoleFilter(): void {
  if (typeof window === 'undefined') return;
  if ((window as any).__fsConsoleFilterInstalled) return;
  (window as any).__fsConsoleFilterInstalled = true;

  const originalConsoleError = console.error.bind(console);
  const originalConsoleWarn = console.warn.bind(console);

  const isSdkQuotaNoise = (args: any[]) => {
    const fullText = args
      .map((a) => {
        if (!a) return '';
        if (typeof a === 'string') return a;
        if (a instanceof Error) return `${a.name}: ${a.message} ${a.stack || ''}`;
        try {
          return JSON.stringify(a);
        } catch {
          return String(a);
        }
      })
      .join(' ');

    return (
      (fullText.includes('@firebase/firestore') || fullText.includes('Firestore (')) &&
      (fullText.includes('resource-exhausted') ||
        fullText.includes('Quota limit exceeded') ||
        fullText.includes('Quota exceeded'))
    );
  };

  console.error = (...args: any[]) => {
    if (isSdkQuotaNoise(args)) {
      markFirestoreQuotaExhausted('Detected SDK quota limit');
      return;
    }
    originalConsoleError(...args);
  };

  console.warn = (...args: any[]) => {
    if (isSdkQuotaNoise(args)) {
      return;
    }
    originalConsoleWarn(...args);
  };

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const msg = reason?.message || String(reason || '');
    if (
      msg.includes('resource-exhausted') ||
      msg.includes('Quota limit exceeded') ||
      msg.includes('Quota exceeded')
    ) {
      markFirestoreQuotaExhausted(msg);
      event.preventDefault();
    }
  });
}

setupFirestoreConsoleFilter();

