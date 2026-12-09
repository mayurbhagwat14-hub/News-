import { Link } from 'react-router-dom'

/**
 * Entry page for the Admin Portal (/admin).
 */
function AdminPortal() {
  return (
    <main style={{ padding: '40px', textAlign: 'center' }}>
      <h1>Admin Portal</h1>
      <p>
        Running on <code>/admin</code> (located in <code>src/admin</code>).
      </p>
      <Link to="/">Back to Start</Link>
    </main>
  )
}

export default AdminPortal
