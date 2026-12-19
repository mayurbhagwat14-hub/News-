import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { adminApi } from '../adminApi'

const when = (iso) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

/** /admin/comments: every comment on the news, newest first; ?articleId= shows one news. */
function Comments() {
  const [params, setParams] = useSearchParams()
  const articleId = params.get('articleId') || ''
  const [query, setQuery] = useState('')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(
    () =>
      adminApi
        .getComments({ articleId, q: query })
        .then(setData)
        .catch((err) => setError(err.message)),
    [articleId, query],
  )

  useEffect(() => {
    const timer = setTimeout(load, 250)
    return () => clearTimeout(timer)
  }, [load])

  const remove = async (c) => {
    if (!window.confirm(c.parentId ? 'Delete this reply?' : 'Delete this comment and all its replies?')) return
    setError('')
    try {
      await adminApi.deleteComment(c.id)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  const comments = data?.comments || []

  return (
    <>
      {error && <div className="admin-banner is-error">{error}</div>}
      <section className="admin-panel">
        <div className="panel-head">
          <h2>Comments ({data?.total ?? '…'})</h2>
          {articleId && (
            <button type="button" className="admin-btn-ghost" onClick={() => setParams({})}>Show all news</button>
          )}
        </div>
        <p className="admin-muted">
          {articleId && comments[0]
            ? <>Comments on <strong>{comments[0].articleTitle}</strong>. </>
            : null}
          Users can delete their own comments in the app; you can delete any comment here. Deleting a comment also removes its replies.
        </p>
        <div className="admin-filter-row">
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search comment text or user name..." />
        </div>

        {!data ? (
          <p className="admin-muted">Loading...</p>
        ) : comments.length === 0 ? (
          <p className="admin-muted">No comments found.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>User</th>
                  <th>Comment</th>
                  <th>News</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {comments.map((c) => (
                  <tr key={c.id}>
                    <td>{when(c.createdAt)}</td>
                    <td>
                      <strong>{c.userName}</strong>
                      {c.userPhone && <><br /><small className="admin-muted">{c.userPhone}</small></>}
                    </td>
                    <td style={{ maxWidth: 380, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                      {c.parentId && <span className="adm-pill is-zone">Reply</span>} {c.text}
                    </td>
                    <td>
                      {articleId ? (
                        c.articleTitle
                      ) : (
                        <Link to={`/admin/comments?articleId=${encodeURIComponent(c.articleId)}`}>{c.articleTitle}</Link>
                      )}
                    </td>
                    <td>
                      <button type="button" className="admin-btn-ghost" onClick={() => remove(c)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}

export default Comments
