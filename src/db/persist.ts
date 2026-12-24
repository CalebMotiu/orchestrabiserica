/**
 * Asks the browser to keep IndexedDB data instead of evicting it under storage
 * pressure (progress lives only on this device). Resolves to true when storage is
 * persistent; never throws. Browsers may decide silently (Chrome uses engagement
 * and installation, Safari grants installed PWAs).
 */
export async function requestPersistentStorage(
  storage: StorageManager | undefined = globalThis.navigator?.storage,
): Promise<boolean> {
  if (!storage?.persist) return false
  try {
    if (storage.persisted && (await storage.persisted())) return true
    return await storage.persist()
  } catch {
    return false
  }
}
