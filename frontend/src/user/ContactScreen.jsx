import { useState } from 'react'
import PortalPage from './components/PortalPage'
import { portalApi } from './services/portalApi'

const EMPTY = { name: '', contact: '', message: '' }

function ContactScreen() {
  const [form, setForm] = useState(EMPTY)
  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState(null)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSending(true)
    setNotice(null)
    try {
      await portalApi.sendContact(form)
      setForm(EMPTY)
      setNotice({ text: 'Message sent. We will get back to you.' })
    } catch (err) {
      setNotice({ text: err.message, error: true })
    } finally {
      setSending(false)
    }
  }

  return (
    <PortalPage title="Contact Us">
      {notice && <p className={`portal-msg ${notice.error ? 'is-error' : ''}`}>{notice.text}</p>}
      <form className="portal-card portal-form" onSubmit={handleSubmit}>
        <label className="portal-field">
          <span>Your name</span>
          <input required value={form.name} onChange={set('name')} />
        </label>
        <label className="portal-field">
          <span>Mobile number or email</span>
          <input required value={form.contact} onChange={set('contact')} />
        </label>
        <label className="portal-field">
          <span>Message</span>
          <textarea required rows="5" value={form.message} onChange={set('message')} />
        </label>
        <button type="submit" className="portal-btn" disabled={sending}>
          {sending ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </PortalPage>
  )
}

export default ContactScreen
