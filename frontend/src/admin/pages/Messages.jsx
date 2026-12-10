import { useOutletContext } from 'react-router-dom'

function Messages() {
  const { newsroom } = useOutletContext()
  if (!newsroom) return <p className="admin-muted">Loading...</p>

  return (
    <section className="admin-panel adm-narrow">
      <h2>Contact Us Messages ({newsroom.messages.length})</h2>
      {newsroom.messages.length === 0 && <p className="admin-muted">No messages yet.</p>}
      {newsroom.messages.map((m) => (
        <div key={m.id} className="newsroom-row is-stacked">
          <strong>{m.name} • {m.contact}</strong>
          <span className="admin-muted">{new Date(m.createdAt).toLocaleString('en-IN')}</span>
          <p>{m.message}</p>
        </div>
      ))}
    </section>
  )
}

export default Messages
