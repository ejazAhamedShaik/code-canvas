export type StorageErrorType = 'quota_exceeded' | 'permission_denied' | 'unknown' | null;

export interface StorageError {
  type: StorageErrorType;
  message: string;
  original: Error;
}

export function classifyStorageError(err: Error): StorageError {
  const msg = err.message.toLowerCase();
  const name = err.name.toLowerCase();

  if (
    name.includes('quota') ||
    msg.includes('quota') ||
    msg.includes('storage quota') ||
    msg.includes('exceeded') ||
    name.includes('quotaimplementaionexception') ||
    name === 'quotaimplementaionexception'
  ) {
    return {
      type: 'quota_exceeded',
      message: 'Storage is full. Some features may be limited.',
      original: err,
    };
  }

  if (
    name.includes('notallowed') ||
    name.includes('security') ||
    msg.includes('permission') ||
    msg.includes('not allowed') ||
    msg.includes('blocked')
  ) {
    return {
      type: 'permission_denied',
      message: 'Storage access is blocked by browser settings.',
      original: err,
    };
  }

  return {
    type: 'unknown',
    message: `Storage error: ${err.message}`,
    original: err,
  };
}

export async function withStorage<T>(
  operation: () => Promise<T>,
  onError?: (error: StorageError) => void
): Promise<T | undefined> {
  try {
    return await operation();
  } catch (err) {
    const storageError = classifyStorageError(err instanceof Error ? err : new Error(String(err)));
    onError?.(storageError);
    return undefined;
  }
}
