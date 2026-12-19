import { useEffect, useRef, useState } from 'react'
import { engagementApi } from '../services/engagementApi'
import { userSession } from '../services/userAuth'
import { formatRelativeTime } from '../utils/formatters'
import './engagement.css'

const MAX = 500

/**
 * Bottom sheet with the comments of one news: read, write, reply, delete your own.
 * `onCount(n)` reports the new total after a change; `requireLogin()` sends logged-out users to login.
 */
function CommentsSheet({ articleId, onClose, onCount, requireLogin }) {
  const [comments, setComments] = useState(null)
  const [error, setError] = useState('')
  const [textValue, setTextValue] = useState('')
  const [replyTo, setReplyTo] = useState(null) // { id, userName }
  const [open, setOpen] = useState({}) // comment id -> replies shown
  const [sending, setSending] = useState(false)
  const inputRef = useRef(null)
  const loggedIn = userSession.isLoggedIn()

  useEffect(() => {
    engagementApi
      .comments(articleId)
      .then((res) => setComments(res.comments))
      .catch((err) => setError(err.message))
  }, [articleId])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const send = async (e) => {
    e.preventDefault()
    const body = textValue.trim()
    if (!body || sending || !requireLogin()) return
    setSending(true)
    setError('')
    try {
      const res = await engagementApi.addComment(articleId, body, replyTo?.id)
      const c = res.comment
      setComments((prev) =>
        c.parentId
          ? prev.map((p) => (p.id === c.parentId ? { ...p, replies: [...p.replies, c] } : p))
          : [c, ...prev],
      )
      if (c.parentId) setOpen((o) => ({ ...o, [c.parentId]: true }))
      setTextValue('')
      setReplyTo(null)
      onCount(res.comments)
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  const remove = async (c) => {
    if (!window.confirm(c.parentId ? 'Delete this reply?' : 'Delete this comment and its replies?')) return
    try {
      const res = await engagementApi.deleteComment(c.id)
      setComments((prev) =>
        c.parentId
          ? prev.map((p) => (p.id === c.parentId ? { ...p, replies: p.replies.filter((r) => r.id !== c.id) } : p))
          : prev.filter((p) => p.id !== c.id),
      )
      if (typeof res.comments === 'number') onCount(res.comments)
    } catch (err) {
      setError(err.message)
    }
  }

  const reply = (c) => {
    if (!requireLogin()) return
    setReplyTo({ id: c.parentId || c.id, userName: c.userName })
    setTextValue(c.parentId ? `@${c.userName} ` : '')
    inputRef.current?.focus()
  }

  const row = (c) => (
    <div key={c.id} className={`cm-row${c.parentId ? ' is-reply' : ''}`}>
      <span className="cm-avatar" aria-hidden="true">{(c.userName || '?').charAt(0).toUpperCase()}</span>
      <div className="cm-body">
        <p>
          <strong>{c.userName}</strong> <time>{formatRelativeTime(c.createdAt)}</time>
        </p>
        <p className="cm-text">{c.text}</p>
        <div className="cm-actions">
          <button type="button" onClick={() => reply(c)}>Reply</button>
          {c.mine && (
            <button type="button" className="is-danger" onClick={() => remove(c)}>Delete</button>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <div className="eg-backdrop" onClick={onClose}>
      <section className="eg-sheet cm-sheet" role="dialog" aria-modal="true" aria-label="Comments" onClick={(e) => e.stopPropagation()}>
        <span className="eg-grabber" aria-hidden="true" />
        <header className="eg-sheet-head">
          <h3>Comments</h3>
          <button type="button" onClick={onClose} aria-label="Close">✕</button>
        </header>

        <div className="cm-list">
          {!comments && !error && <p className="eg-muted">Loading comments...</p>}
          {comments?.length === 0 && (
            <div className="cm-empty">
              <strong>No comments yet</strong>
              <span>Start the conversation.</span>
            </div>
          )}
          {comments?.map((c) => (
            <div key={c.id} className="cm-thread">
              {row(c)}
              {c.replies.length > 0 && (
                <button type="button" className="cm-toggle" onClick={() => setOpen((o) => ({ ...o, [c.id]: !o[c.id] }))}>
                  <i aria-hidden="true" /> {open[c.id] ? 'Hide replies' : `View ${c.replies.length} ${c.replies.length === 1 ? 'reply' : 'replies'}`}
                </button>
              )}
              {open[c.id] && c.replies.map(row)}
            </div>
          ))}
        </div>

        {error && <p className="eg-error">{error}</p>}
        {loggedIn ? (
          <form className="cm-form" onSubmit={send}>
            {replyTo && (
              <div className="cm-replying">
                Replying to <strong>{replyTo.userName}</strong>
                <button type="button" onClick={() => { setReplyTo(null); setTextValue('') }} aria-label="Cancel reply">✕</button>
              </div>
            )}
            <div className="cm-input-row">
              <input
                ref={inputRef}
                value={textValue}
                maxLength={MAX}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder={replyTo ? `Reply to ${replyTo.userName}...` : 'Add a comment...'}
              />
              <button type="submit" disabled={!textValue.trim() || sending}>{sending ? '...' : 'Post'}</button>
            </div>
          </form>
        ) : (
          <button type="button" className="cm-login" onClick={requireLogin}>Log in to comment</button>
        )}
      </section>
    </div>
  )
}

export default CommentsSheet
