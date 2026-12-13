import type { MouseEvent } from 'react'
import { NewPassword } from './auth/NewPassword'
import { SignIn } from './auth/SignIn'
import { useAuth } from './auth/useAuth'
import { Today } from './Today'
import { usePath } from './usePath'
import { Wardrobe } from './wardrobe/Wardrobe'

const PAGES = [
  { path: '/', name: 'Today' },
  { path: '/wardrobe', name: 'Wardrobe' },
]

export function App() {
  const [path, go] = usePath()
  const { user, resettingPassword, finishReset } = useAuth()

  function follow(event: MouseEvent, next: string) {
    // Leave "open in a new tab" clicks to the browser.
    if (event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    go(next)
  }

  let page = <Today user={user} onOpenWardrobe={() => go('/wardrobe')} />
  if (resettingPassword) page = <NewPassword onDone={finishReset} />
  else if (path === '/wardrobe') {
    if (user === undefined) page = <p role="status">Opening your wardrobe…</p>
    else page = user ? <Wardrobe key={user.id} user={user} /> : <SignIn />
  }

  return (
    <>
      <header>
        <span className="name">Weathercaster</span>
        <nav aria-label="Main">
          {PAGES.map(({ path: to, name }) => (
            <a
              key={to}
              href={to}
              aria-current={to === path ? 'page' : undefined}
              onClick={(event) => follow(event, to)}
            >
              {name}
            </a>
          ))}
        </nav>
      </header>
      <main>{page}</main>
      <footer>
        Weather data by <a href="https://open-meteo.com/">Open-Meteo.com</a>, licensed under{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
      </footer>
    </>
  )
}
