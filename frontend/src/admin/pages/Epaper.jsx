import { useState } from 'react'
import { adminApi } from '../adminApi'
import { useNewsroomAction } from './useNewsroomAction'

const EMPTY = { title: '', date: '', pdfUrl: '' }

function Epaper() {
  const { newsroom, error, run } = useNewsroomAction()
  const [form, setForm] = useState(EMPTY)
  if (!newsroom) return <p className="admin-muted">Loading...</p>

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (await run(() => adminApi.addEpaper(form))) setForm(EMPTY)
  }

  const handleDelete = (paper) => {
    if (window.confirm(`Delete "${paper.title}"?`)) run(() => adminApi.deleteEpaper(paper.id))
  }

  return (
    <div className="adm-narrow">
      {error && <div className="admin-banner is-error">{error}</div>}

      <section className="admin-panel admin-lang-panel">
        <h2>Publish E-Paper</h2>
        <form className="admin-form newsroom-form" onSubmit={handleSubmit}>
          <input required placeholder="Edition title" value={form.title} onChange={set('title')} />
          <input required type="date" value={form.date} onChange={set('date')} />
          <input required type="url" placeholder="PDF link (https://...)" value={form.pdfUrl} onChange={set('pdfUrl')} />
          <button type="submit" className="admin-btn-primary">Publish</button>
        </form>
      </section>

      <section className="admin-panel">
        <h2>Editions ({newsroom.epapers.length})</h2>
        {newsroom.epapers.length === 0 && <p className="admin-muted">No editions yet.</p>}
        {newsroom.epapers.map((p) => (
          <div key={p.id} className="newsroom-row">
            <a href={p.pdfUrl} target="_blank" rel="noreferrer">{p.title} • {p.date}</a>
            <button type="button" className="admin-btn-ghost" onClick={() => handleDelete(p)}>
              Delete
            </button>
          </div>
        ))}
      </section>
    </div>
  )
}

export default Epaper
