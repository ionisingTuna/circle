import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowDownToLine, ArrowRight, Bell, Cake, Check, ChevronRight, CircleHelp, Clock3, Database, MessageCircle, Pencil, Plus, Search, Upload, UsersRound, X } from 'lucide-react'
import { dateKey, daysBetween, due, encode, filterPeople, isDate, KEY, lastText, latest, nextBirthday, normaliseTags, parseBackup, prettyDate } from './model.ts'
import type { Person } from './model.ts'
import pkg from './package.json'
import logo from './circle.svg'
import './style.css'

type View = 'People' | 'Birthdays' | 'Nudges'
const tabs = [{ name: 'People', icon: UsersRound }, { name: 'Birthdays', icon: Cake }, { name: 'Nudges', icon: Bell }] as const
const labels: Record<number, string> = { 0: 'Off', 7: '1 week', 14: '2 weeks', 30: '30 days', 60: '60 days', 90: '90 days' }
const empty = (): Person => ({ id: crypto.randomUUID(), name: '', met: '', birthday: '', tags: [], notes: '', lastContact: [], cadence: 30 })
function load() {
  try { const raw = localStorage.getItem(KEY); return { people: raw ? parseBackup(raw) : [], error: '' } }
  catch { return { people: [], error: 'Circle could not read its saved data. Nothing has been overwritten.' } }
}
function Avatar({ person }: { person: Person }) {
  return <span className={`avatar ink-${(person.name.codePointAt(0) ?? 0) % 5}`} aria-hidden="true">{person.name.trim().split(/\s+/).slice(0, 2).map(p => Array.from(p)[0]).join('').toUpperCase()}</span>
}
function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal(); return () => ref.current?.close() }, [])
  return <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); close() }}><div className="modal-top"><h2>{title}</h2><button className="icon-button" type="button" aria-label="Close" onClick={close}><X size={20} /></button></div>{children}</dialog>
}
function PersonForm({ person, save, close, fault }: { person?: Person; save: (p: Person) => void; close: () => void; fault: string }) {
  const today = dateKey()
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = new FormData(e.currentTarget)
    const name = String(fields.get('name') ?? '').trim()
    const birthday = String(fields.get('birthday') ?? '')
    if (!name || (birthday && (!isDate(birthday) || birthday > today))) return
    save({ ...(person ?? empty()), name, birthday, met: String(fields.get('met') ?? '').trim(), notes: String(fields.get('notes') ?? '').trim(), tags: normaliseTags(String(fields.get('tags') ?? '').split(',')), cadence: Number(fields.get('cadence')) })
  }
  return <Modal title={person ? 'Edit person' : 'Add a person'} close={close}><form className="form" onSubmit={submit}>
    <label>Name <span className="required">required</span><input name="name" defaultValue={person?.name} required pattern=".*\S.*" maxLength={100} autoFocus placeholder="e.g. Jamie Lee" /></label>
    <label>How you met<input name="met" defaultValue={person?.met} maxLength={200} placeholder="e.g. Film club" /></label>
    <div className="form-pair"><label>Birthday<input type="date" name="birthday" defaultValue={person?.birthday} min="1000-01-01" max={today} /></label><label>Nudge after<select name="cadence" defaultValue={person?.cadence ?? 30}>{Object.entries(labels).map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label></div>
    <label>Tags<input name="tags" defaultValue={person?.tags.join(', ')} maxLength={620} placeholder="e.g. Berlin, Film club" /><small>Separate tags with commas.</small></label>
    <label>Notes<textarea rows={3} name="notes" defaultValue={person?.notes} maxLength={4000} placeholder="Anything you want to remember" /></label>
    {fault && <p className="error" role="alert">{fault}</p>}
    <div className="actions"><button type="button" className="quiet" onClick={close}>Cancel</button><button className="primary" type="submit"><Check size={17} /> Save person</button></div>
  </form></Modal>
}
function App() {
  const [initial] = useState(load)
  const [people, setPeople] = useState(initial.people)
  const [fault, setFault] = useState(initial.error)
  const [storageReadable, setStorageReadable] = useState(!initial.error)
  const [view, setView] = useState<View>('People')
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('')
  const [selected, setSelected] = useState<string>()
  const [editing, setEditing] = useState<string>()
  const [backup, showBackup] = useState(false)
  const [pending, setPending] = useState<Person[]>()
  const [importError, setImportError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [notice, setNotice] = useState('')
  const [today, setToday] = useState(dateKey)
  useEffect(() => {
    const update = () => setToday(dateKey())
    const timer = window.setInterval(update, 60_000)
    window.addEventListener('focus', update)
    return () => { clearInterval(timer); window.removeEventListener('focus', update) }
  }, [])
  const detail = people.find(p => p.id === selected)
  const birthdays = people.filter(p => p.birthday).map(person => ({ person, date: nextBirthday(person.birthday, today) })).sort((a, b) => a.date.localeCompare(b.date) || a.person.name.localeCompare(b.person.name, 'en-GB'))
  const nudges = people.filter(p => due(p, today)).sort((a, b) => latest(a).localeCompare(latest(b)) || a.name.localeCompare(b.name, 'en-GB'))
  const soon = birthdays.filter(p => daysBetween(today, p.date) <= 30).length
  const tags = [...new Map(people.flatMap(p => p.tags.map(t => [t.toLowerCase(), t] as const))).entries()].sort((a, b) => a[1].localeCompare(b[1], 'en-GB'))
  const visible = filterPeople(people, query, tag).sort((a, b) => a.name.localeCompare(b.name, 'en-GB'))
  function persist(next: Person[], message: string, restore = false) {
    if (!storageReadable && !restore) { setFault('Circle could not read its saved data. Restore a backup to replace it.'); return false }
    try { localStorage.setItem(KEY, encode(next)) }
    catch { setFault('Circle could not save. Check your browser storage and try again.'); return false }
    setPeople(next); setFault(''); setStorageReadable(true); setNotice(message)
    if (!next.some(person => person.tags.some(t => t.toLowerCase() === tag))) setTag('')
    return true
  }
  function talk(person: Person, date: string, note = '') {
    if (!isDate(date) || date > dateKey() || (!note && person.lastContact.some(log => log.date === date))) return false
    return persist(people.map(p => p.id === person.id ? { ...p, lastContact: [{ date, note }, ...p.lastContact] } : p), `Logged a conversation with ${person.name}.`)
  }
  function download() {
    const url = URL.createObjectURL(new Blob([encode(people)], { type: 'application/json' }))
    const link = document.createElement('a'); link.href = url; link.download = `circle-backup-${dateKey()}.json`; link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
  function list(rows: Person[], dateById?: Map<string, string>) {
    return <ul className="people-list">{rows.map(person => {
      const next = dateById?.get(person.id)
      const logged = person.lastContact.some(log => log.date === today)
      return <li className="person-row" key={person.id}>
        <button className="person-info" onClick={() => { setSelected(person.id); setDeleting(false) }}><Avatar person={person} /><span className="person-text"><strong>{person.name}</strong><small>{person.met || (next ? 'Birthday on file' : 'How you met not added')}</small></span><ChevronRight className="chevron" size={16} aria-hidden="true" /></button>
        <div className="chips">{person.tags.map(t => <span className="chip" key={t}>{t}</span>)}</div>
        <span className="person-date">{next ? <Cake size={15} /> : <Clock3 size={15} />}{next ? daysBetween(today, next) === 0 ? 'Today' : prettyDate(next, { day: 'numeric', month: 'long' }) : lastText(person, today)}</span>
        <button className="talk" disabled={logged} onClick={() => talk(person, dateKey())} aria-label={`${logged ? 'Logged today for' : 'Talked today with'} ${person.name}`}>{logged ? <Check size={16} /> : <MessageCircle size={16} />}<span>{logged ? 'Logged' : 'Talked today'}</span></button>
      </li>
    })}</ul>
  }
  return <><header className="bar"><div className="shell bar-inner"><div className="brand"><img src={logo} alt="" width="40" height="40"/><span>Circle</span><span className="version">v{pkg.version}</span></div><button className="quiet backup" onClick={() => { setPending(undefined); setImportError(''); showBackup(true) }}><Database size={16} /> Backup</button></div></header>
  <main className="shell">
    <section className="hero"><div className="hero-inner"><div className="eyebrow"><span className="dot" /> THE FRIENDSHIP EDITION</div><h1>Your people.</h1><p>A little space for the big people in your life.</p><button className="primary" onClick={() => setEditing('new')}><Plus size={19} /> Add a person</button></div><svg className="hero-art" viewBox="0 0 400 290" fill="none" aria-hidden="true"><ellipse cx="180" cy="141" rx="138" ry="59" transform="rotate(-31 180 141)"/><ellipse cx="200" cy="152" rx="138" ry="59" transform="rotate(31 200 152)"/><ellipse cx="192" cy="151" rx="61" ry="121" transform="rotate(-6 192 151)"/><circle cx="300" cy="91" r="9" fill="var(--hero-ink)"/><circle cx="107" cy="219" r="5" fill="var(--hero-ink)"/><circle cx="193" cy="149" r="17" fill="var(--hero)"/><path d="M188 148h.01m10 0h.01m-10 7c3 3 7 3 10 0" strokeLinecap="round"/></svg></section>
    <div className="stats" aria-label="At a glance">{[{ icon: UsersRound, value: people.length, label: 'People in your circle', view: 'People' }, { icon: Cake, value: soon, label: 'Birthdays in 30 days', view: 'Birthdays' }, { icon: Bell, value: nudges.length, label: 'People to catch up with', view: 'Nudges' }].map(({ icon: Icon, value, label, view: v }) => <button key={v} className="stat" onClick={() => setView(v as View)}><span className="stat-icon"><Icon size={17} /></span><span className="stat-content"><strong>{value}</strong><small>{label}</small></span><ArrowRight size={15} className="stat-arrow" aria-hidden="true" /></button>)}</div>
    <section className="board" aria-label={`${view} view`}><div className="tabs" role="group" aria-label="Views">{tabs.map(({ name, icon: Icon }) => <button key={name} aria-pressed={view === name} onClick={() => setView(name)}><Icon size={17} />{name}{name === 'Nudges' && nudges.length > 0 && <span className="badge">{nudges.length}</span>}</button>)}</div>
    <div className="board-heading"><div><h2>{view === 'People' ? 'All people' : view === 'Birthdays' ? 'Upcoming birthdays' : 'Time to say hello'}</h2><p>{view === 'People' ? 'Find the people and little details you want to remember.' : view === 'Birthdays' ? 'Ordered by the next date, with leap-day birthdays on 28 February in other years.' : 'Based on the contact interval you choose for each person.'}</p></div></div>
    {fault && <p className="error" role="alert">{fault}</p>}
    {view === 'People' && <><div className="filters"><label className="search"><Search size={17}/><input type="search" aria-label="Search people" placeholder="Search people…" value={query} onChange={e => setQuery(e.target.value)} /></label><select aria-label="Filter by tag" value={tag} onChange={e => setTag(e.target.value)}><option value="">All tags</option>{tags.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div>{visible.length ? list(visible) : <div className="empty"><UsersRound size={24}/><h3>{people.length ? 'No people match this search.' : 'Every circle starts somewhere.'}</h3><p>{people.length ? 'Try another search or tag.' : 'Add someone and keep the little details close.'}</p>{!people.length && <button className="quiet" onClick={() => setEditing('new')}><Plus size={16} /> Add your first person</button>}</div>}</>}
    {view === 'Birthdays' && (birthdays.length ? list(birthdays.map(b => b.person), new Map(birthdays.map(b => [b.person.id, b.date]))) : <div className="empty"><Cake size={24}/><h3>No birthdays yet.</h3><p>Add a birthday to a person and it will show up here.</p></div>)}
    {view === 'Nudges' && (nudges.length ? list(nudges) : <div className="empty"><Bell size={24}/><h3>You're all caught up.</h3><p>People appear here when their nudge comes due.</p></div>)}
    </section><footer><span><span className="dot" /> STORED IN THIS BROWSER</span><span>Good friendships take little moments.</span></footer>
  </main><div className="sr-only" role="status">{notice}</div>
  {editing && <PersonForm fault={fault} person={people.find(p => p.id === editing)} close={() => setEditing(undefined)} save={person => {
    if (persist(editing === 'new' ? [...people, person] : people.map(p => p.id === person.id ? person : p), `${person.name} saved.`)) setEditing(undefined)
  }}/>} 
  {detail && !editing && <Modal title={detail.name} close={() => setSelected(undefined)}><div className="detail">
    <div className="detail-head"><Avatar person={detail} /><div><p>{detail.met || 'How you met not added'}</p><small>{lastText(detail, today)} · Nudge: {labels[detail.cadence]}</small></div><button className="quiet" onClick={() => setEditing(detail.id)}><Pencil size={16}/> Edit</button></div>
    {detail.birthday && <p className="person-date"><Cake size={16}/>{prettyDate(detail.birthday, { day: 'numeric', month: 'long' })}</p>}
    <div className="chips">{detail.tags.map(t => <span key={t} className="chip">{t}</span>)}</div>
    {detail.notes && <div className="memo"><h3>Notes</h3><p>{detail.notes}</p></div>}
    <h3>Contact log</h3><form className="form log-form" onSubmit={e => { e.preventDefault(); const fields = new FormData(e.currentTarget); if (talk(detail, String(fields.get('date')), String(fields.get('note')).trim())) e.currentTarget.reset() }}><label>Date<input name="date" type="date" required defaultValue={today} min="1000-01-01" max={today}/></label><label>Note<input name="note" maxLength={1000} placeholder="e.g. Coffee after work" /></label><button type="submit" className="quiet"><Plus size={16}/> Log contact</button></form>
    {detail.lastContact.length ? <ul className="history">{[...detail.lastContact].sort((a,b) => b.date.localeCompare(a.date)).map((entry, i) => <li key={`${entry.date}-${i}`}><strong>{prettyDate(entry.date)}</strong>{entry.note && <span>{entry.note}</span>}</li>)}</ul> : <p className="muted">No contact logged yet.</p>}
    {fault && <p className="error" role="alert">{fault}</p>}
    <div className="actions">{deleting ? <><span className="muted">Delete this person and their history?</span><button className="quiet" onClick={() => setDeleting(false)}>Cancel</button><button className="danger" onClick={() => { if (persist(people.filter(p => p.id !== detail.id), `${detail.name} removed.`)) setSelected(undefined) }}>Delete person</button></> : <button className="danger" onClick={() => setDeleting(true)}>Remove person</button>}</div>
  </div></Modal>}
  {backup && <Modal title="Backup & restore" close={() => showBackup(false)}><div className="detail backup-panel"><p>Circle saves to this browser only. Clearing site data or changing browsers can remove access to it. Export a backup to keep a copy.</p><button className="primary" onClick={download} disabled={!storageReadable}><ArrowDownToLine size={17}/> Export JSON</button><label className="quiet file-button"><Upload size={16}/> Choose a backup<input type="file" accept=".json,application/json" onChange={async e => { const file = e.target.files?.[0]; e.target.value = ''; if (!file) return; setPending(undefined); setImportError(''); try { if (file.size > 5_000_000) throw Error('This backup is too large to read.'); setPending(parseBackup(await file.text())) } catch (error) { setImportError(error instanceof Error ? error.message : 'Unable to read this backup.') } }} /></label><p className="muted"><CircleHelp size={16}/> Backups are plain text. Keep them somewhere private.</p>
  {importError && <p className="error" role="alert">{importError}</p>}{fault && <p className="error" role="alert">{fault}</p>}{pending && <div className="memo"><p>Restore {pending.length} {pending.length === 1 ? 'person' : 'people'} from this file? This replaces your current circle.</p><div className="actions"><button className="quiet" onClick={() => setPending(undefined)}>Cancel</button><button className="danger" onClick={() => { if (persist(pending, 'Backup restored.', true)) showBackup(false) }}>Replace circle</button></div></div>}</div></Modal>}
  </>
}
createRoot(document.getElementById('root')!).render(<App />)
