import { useState, useEffect, useCallback } from 'react'
import { drainSyncQueue, deleteSyncItem } from '../db'

interface UseSyncReturn {
  isOnline: boolean
  pendingCount: number
}

export function useSync(): UseSyncReturn {
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [pendingCount, setPendingCount] = useState(0)

  const flushQueue = useCallback(async () => {
    const items = await drainSyncQueue()
    setPendingCount(items.length)

    for (const item of items) {
      try {
        // When a backend exists, send item.payload to the API here.
        // For now we just acknowledge each item as "synced".
        await deleteSyncItem(item.id!)
        setPendingCount(prev => Math.max(0, prev - 1))
      } catch {
        // Leave failed items in the queue; they will retry on the next online event.
      }
    }
  }, [])

  useEffect(() => {
    // Load initial pending count
    drainSyncQueue().then(items => setPendingCount(items.length))

    const handleOnline = () => {
      setIsOnline(true)
      flushQueue()
    }
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [flushQueue])

  return { isOnline, pendingCount }
}
