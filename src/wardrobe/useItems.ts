import { useCallback, useEffect, useState } from 'react'
import { listItems, type Item } from './items'

export function useItems() {
  const [items, setItems] = useState<Item[] | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    setFailed(false)
    try {
      setItems(await listItems())
    } catch (error) {
      console.error(error)
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return { items, failed, load }
}
