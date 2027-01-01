import '@fontsource/cinzel/latin-700.css'
import '@fontsource/lato/latin-400.css'
import '@fontsource/lato/latin-700.css'
import './ui/landing.css'
import { landing as t } from './ui/it'
import { format } from './data/version'
import { slot } from './persistence/slot'

const root = document.getElementById('root')!
root.innerHTML = `<main class="landing">
<div class="title"><img src="/crest.svg" alt="" width="50" height="50">
<h1>${t.title}</h1><p>${t.subtitle}</p></div>
<div class="choices"><div id="options"></div><small role="status">${t.loading}</small></div>
<dialog><h2>${t.credits}</h2><p>${t.authors}</p><p>${t.source}</p><a href="/licenses/terrain.txt" target="_blank" rel="noreferrer">${t.sources}</a>
<p>${t.tools}</p><div>${['three', 'react', 'react-dom', 'scheduler', 'zustand', 'lucide-react', 'cinzel', 'lato'].map((name) => `<a href="/licenses/${name}.txt" target="_blank" rel="noreferrer">${name}</a>`).join(' · ')}</div>
<form method="dialog"><button>${t.back}</button></form></dialog></main>`

async function menu() {
  const options = root.querySelector('#options')!
  const status = root.querySelector('small')!
  const [auto, manual] = await Promise.all([slot(undefined, 'automatic'), slot()]).catch(() => [
    null,
    null,
  ])
  const resume = auto?.format === format
  status.textContent = auto === null ? t.storage : auto && !resume ? t.incompatible : t.local
  function button(label: string, click: () => void, disabled = false) {
    const b = document.createElement('button')
    b.textContent = label
    b.disabled = disabled
    b.onclick = click
    options.append(b)
  }
  async function enter(saved?: NonNullable<typeof auto>) {
    if (resume && auto !== saved && !confirm(t.replace)) return
    status.textContent = t.loading
    options.setAttribute('inert', '')
    try {
      const { play } = await import('./play')
      play(root, saved)
    } catch {
      options.removeAttribute('inert')
      status.textContent = t.error
    }
  }
  if (resume) button(t.resume, () => enter(auto))
  button(t.fresh, () => enter())
  button(t.manual, () => enter(manual ?? undefined), manual?.format !== format)
  button(t.credits, () => root.querySelector('dialog')!.showModal())
}
void menu()
