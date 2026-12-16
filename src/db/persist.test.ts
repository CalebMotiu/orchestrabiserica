import { requestPersistentStorage } from './persist'

function storage(over: Partial<StorageManager>): StorageManager {
  return over as StorageManager
}

describe('requestPersistentStorage', () => {
  it('returns false when the API is missing', async () => {
    expect(await requestPersistentStorage(undefined)).toBe(false)
    expect(await requestPersistentStorage(storage({}))).toBe(false)
  })

  it('does not ask again when already persistent', async () => {
    const persist = vi.fn(async () => true)
    const s = storage({ persisted: async () => true, persist })
    expect(await requestPersistentStorage(s)).toBe(true)
    expect(persist).not.toHaveBeenCalled()
  })

  it('asks and reports the browser decision', async () => {
    const granted = storage({ persisted: async () => false, persist: async () => true })
    const denied = storage({ persisted: async () => false, persist: async () => false })
    expect(await requestPersistentStorage(granted)).toBe(true)
    expect(await requestPersistentStorage(denied)).toBe(false)
  })

  it('never throws', async () => {
    const s = storage({
      persisted: async () => false,
      persist: async () => {
        throw new Error('SecurityError')
      },
    })
    expect(await requestPersistentStorage(s)).toBe(false)
  })
})
