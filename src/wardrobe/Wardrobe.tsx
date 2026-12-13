import type { User } from '@supabase/supabase-js'
import { useState } from 'react'
import { supabase } from '../supabase'
import { GROUPS } from './clothing'
import { ItemForm } from './ItemForm'
import type { Item } from './items'
import { Picture } from './Picture'
import { useItems } from './useItems'

export function Wardrobe({ user }: { user: User }) {
  const { items, failed, load } = useItems()
  const [editing, setEditing] = useState<Item | 'new' | null>(null)

  function show(next: Item | 'new' | null) {
    setEditing(next)
    window.scrollTo(0, 0)
  }

  if (editing) {
    return (
      <ItemForm
        userId={user.id}
        item={editing === 'new' ? undefined : editing}
        onCancel={() => show(null)}
        onDone={() => {
          show(null)
          void load()
        }}
      />
    )
  }

  return (
    <>
      <div className="title-row">
        <h1>Your wardrobe</h1>
        {items && items.length > 0 && (
          <button type="button" className="primary" onClick={() => show('new')}>
            Add clothes
          </button>
        )}
      </div>

      {failed && (
        <div role="alert">
          <p>Your wardrobe didn’t load. Check your connection, then try again.</p>
          <button type="button" className="primary" onClick={() => void load()}>
            Try again
          </button>
        </div>
      )}
      {!items && !failed && <p role="status">Opening your wardrobe…</p>}

      {items?.length === 0 && (
        <div className="narrow">
          <p className="lead">
            It’s empty. Start with what you wear most: a couple of tops, something for your legs, shoes and a
            coat are enough for a first outfit.
          </p>
          <button type="button" className="primary" onClick={() => show('new')}>
            Add clothes
          </button>
        </div>
      )}

      {items &&
        GROUPS.map((group) => {
          const inGroup = items.filter((item) => (group.categories as readonly string[]).includes(item.category))
          return (
            inGroup.length > 0 && (
              <section key={group.name}>
                <h2>{group.name}</h2>
                <ul className="hangers">
                  {inGroup.map((item) => (
                    <li key={item.id}>
                      <button type="button" onClick={() => show(item)}>
                        <Picture item={item} />
                        <strong>{item.name}</strong>
                        <span className="hint">
                          Warmth {item.warmth}
                          {item.waterproof && ', waterproof'}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )
          )
        })}

      <p className="account">
        Signed in as {user.email}.{' '}
        <button type="button" className="quiet" onClick={() => void supabase.auth.signOut({ scope: 'local' })}>
          Sign out
        </button>
      </p>
    </>
  )
}
