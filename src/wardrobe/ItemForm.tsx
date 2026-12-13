import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  capitalise,
  COLOURS,
  GROUPS,
  MATERIALS,
  suggestWarmth,
  type Category,
  type Material,
} from './clothing'
import { deleteItem, saveItem, type Item, type ItemDraft } from './items'
import { preparePhoto } from './photo'

interface Props {
  userId: string
  item?: Item
  onDone: () => void
  onCancel: () => void
}

export function ItemForm({ userId, item, onDone, onCancel }: Props) {
  const [draft, setDraft] = useState<ItemDraft>(() => ({
    name: item?.name ?? '',
    category: (item?.category as Category | undefined) ?? 't-shirt',
    material: (item?.material as Material | undefined) ?? 'cotton',
    warmth: item?.warmth ?? suggestWarmth('t-shirt', 'cotton'),
    waterproof: item?.waterproof ?? false,
    colour: item?.colour ?? null,
  }))
  const [warmthIsMine, setWarmthIsMine] = useState(
    () => !!item && item.warmth !== suggestWarmth(item.category as Category, item.material as Material),
  )
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    if (!photo) return
    const url = URL.createObjectURL(photo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  function describe(changes: Partial<Pick<ItemDraft, 'category' | 'material'>>) {
    setDraft((current) => {
      const next = { ...current, ...changes }
      return warmthIsMine ? next : { ...next, warmth: suggestWarmth(next.category, next.material) }
    })
  }

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setBusy(true)
    setMessage('')
    try {
      setPhoto(await preparePhoto(file))
    } catch (error) {
      console.error(error)
      event.target.value = ''
      setMessage('That photo can’t be opened here. Try a JPEG or PNG.')
    }
    setBusy(false)
  }

  async function run(action: () => Promise<void>, problem: string) {
    setBusy(true)
    setMessage('')
    try {
      await action()
      onDone()
    } catch (error) {
      console.error(error)
      setMessage(problem)
      setBusy(false)
    }
  }

  function save(event: FormEvent) {
    event.preventDefault()
    const name = draft.name.trim()
    if (!name) {
      setMessage('Give the item a name.')
      return
    }
    void run(
      () => saveItem(userId, { ...draft, name }, photo, item),
      'The item wasn’t saved. Check your connection and save again.',
    )
  }

  const picture = preview ?? item?.photoUrl
  return (
    <section className="narrow">
      <h1>{item ? `Edit ${item.name}` : 'Add clothes'}</h1>
      <form className="stack" onSubmit={save}>
        <div>
          <label htmlFor="name">Name</label>
          <input
            id="name"
            required
            maxLength={80}
            placeholder="Green rain jacket"
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
          />
        </div>
        <div className="pair">
          <div>
            <label htmlFor="category">Type</label>
            <select
              id="category"
              value={draft.category}
              onChange={(event) => describe({ category: event.target.value as Category })}
            >
              {GROUPS.map((group) => (
                <optgroup key={group.name} label={group.name}>
                  {group.categories.map((category) => (
                    <option key={category} value={category}>
                      {capitalise(category)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="material">Material</label>
            <select
              id="material"
              value={draft.material}
              onChange={(event) => describe({ material: event.target.value as Material })}
            >
              {MATERIALS.map((material) => (
                <option key={material} value={material}>
                  {capitalise(material)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="colour">Main colour</label>
          <select
            id="colour"
            value={draft.colour ?? ''}
            onChange={(event) => setDraft({ ...draft, colour: event.target.value || null })}
          >
            <option value="">Not set</option>
            {Object.keys(COLOURS).map((colour) => (
              <option key={colour} value={colour}>
                {capitalise(colour)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="warmth">Warmth: {draft.warmth} out of 10</label>
          <input
            id="warmth"
            type="range"
            min={0}
            max={10}
            aria-describedby="warmth-hint"
            value={draft.warmth}
            onChange={(event) => {
              setWarmthIsMine(true)
              setDraft({ ...draft, warmth: Number(event.target.value) })
            }}
          />
          <p id="warmth-hint" className="hint">
            Set from the type and material. Move it if yours is thicker or thinner than most.
          </p>
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={draft.waterproof}
            onChange={(event) => setDraft({ ...draft, waterproof: event.target.checked })}
          />
          Waterproof
        </label>
        <div>
          <label htmlFor="photo">Photo (optional)</label>
          {picture && <img className="preview" src={picture} alt="" />}
          <input id="photo" type="file" accept="image/*" aria-describedby="photo-hint" onChange={choosePhoto} />
          <p id="photo-hint" className="hint">
            Only you can see it. The place and time it was taken are removed first.
          </p>
        </div>
        <p role="status">{message}</p>
        <div className="actions">
          <button type="submit" className="primary" disabled={busy}>
            {item ? 'Save changes' : 'Add to wardrobe'}
          </button>
          <button type="button" className="quiet" onClick={onCancel}>
            Cancel
          </button>
          {item && !confirming && (
            <button type="button" className="quiet danger" onClick={() => setConfirming(true)}>
              Delete
            </button>
          )}
        </div>
      </form>
      {item && confirming && (
        <div className="confirm" role="alert">
          <p>Delete {item.name} and its photo? This can’t be undone.</p>
          <div className="actions">
            <button
              type="button"
              className="primary danger"
              disabled={busy}
              onClick={() =>
                void run(() => deleteItem(item), 'The item wasn’t deleted. Check your connection and try again.')
              }
            >
              Delete item
            </button>
            <button type="button" className="quiet" onClick={() => setConfirming(false)}>
              Keep it
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
