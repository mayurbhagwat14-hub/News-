import { useEffect, useState } from 'react'
import { adminApi } from '../adminApi'

function Notifications() {
  const [articles, setArticles] = useState([])
  const [title, setTitle] = useState('')
  const [articleId, setArticleId] = useState('')
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    adminApi
      .getArticles()
      .then((res) => {
        setArticles(res.articles || [])
        setArticleId(res.articles?.[0]?.id || '')
      })
      .catch((err) => setNotice({ text: err.message, error: true }))
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    setNotice(null)
    try {
      await adminApi.broadcastNotification({ title: title.trim(), articleId: articleId || undefined })
      setTitle('')
      setNotice({ text: 'Notification sent to the app.' })
    } catch (err) {
      setNotice({ text: err.message, error: true })
    }
  }

  return (
    <div className="adm-narrow">
      {notice && (
        <div className={`admin-banner ${notice.error ? 'is-error' : 'is-success'}`}>{notice.text}</div>
      )}
      <section className="admin-panel">
        <h2>Send Notification</h2>
        <form className="admin-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Message</span>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Breaking update for users..." />
          </label>
          <label className="field">
            <span>Link to News</span>
            <select value={articleId} onChange={(e) => setArticleId(e.target.value)}>
              {articles.map((a) => (
                <option key={a.id} value={a.id}>{a.title.slice(0, 70)}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="admin-btn-primary">Send Notification</button>
        </form>
      </section>
    </div>
  )
}

export default Notifications
