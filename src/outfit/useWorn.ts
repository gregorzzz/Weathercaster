import { useCallback, useEffect, useState } from 'react'
import type { Conditions } from './conditions'
import { listWorn, removeWorn, saveFeedback, wearOutfit } from './history'
import type { WornOutfit } from './learning'
import type { Outfit } from './pickOutfits'

/** What's been worn, with changes shown only once they're saved. */
export function useWorn() {
  const [worn, setWorn] = useState<WornOutfit[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  const load = useCallback(async () => {
    setLoadFailed(false)
    try {
      setWorn(await listWorn())
    } catch (error) {
      console.error(error)
      setLoadFailed(true)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function change(action: () => Promise<(current: WornOutfit[]) => WornOutfit[]>) {
    setBusy(true)
    setProblem('')
    try {
      const update = await action()
      setWorn((current) => update(current ?? []))
    } catch (error) {
      console.error(error)
      setProblem('That wasn’t saved. Check your connection and try again.')
    }
    setBusy(false)
  }

  return {
    worn,
    loadFailed,
    load,
    busy,
    problem,
    wear: (outfit: Outfit, date: string, weather: Conditions) =>
      change(async () => {
        const added = await wearOutfit(outfit, date, weather)
        return (current) => [added, ...current]
      }),
    rate: (id: string, feedback: Partial<Pick<WornOutfit, 'felt' | 'rating'>>) =>
      change(async () => {
        await saveFeedback(id, feedback)
        return (current) => current.map((outfit) => (outfit.id === id ? { ...outfit, ...feedback } : outfit))
      }),
    undo: (id: string) =>
      change(async () => {
        await removeWorn(id)
        return (current) => current.filter((outfit) => outfit.id !== id)
      }),
  }
}
