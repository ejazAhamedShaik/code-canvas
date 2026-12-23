import 'fake-indexeddb/auto';

console.log('[polyfill] fake-indexeddb/auto loaded');
const g = globalThis as unknown as { indexedDB: unknown; IDBKeyRange: unknown };
console.log('[polyfill] indexedDB:', typeof g.indexedDB);
console.log('[polyfill] IDBKeyRange:', typeof g.IDBKeyRange);
