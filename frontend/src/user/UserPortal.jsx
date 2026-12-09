import { Link } from 'react-router-dom'

/**
 * Entry page for the User News Feed (/user/feed).
 */
function UserPortal() {
  return (
    <main style={{ padding: '40px', textAlign: 'center' }}>
      <h1>User News Feed</h1>
      <p>
        Running on <code>/user/feed</code> (located in <code>src/user</code>).
      </p>
      <Link to="/user">Back to Start</Link>
    </main>
  )
}

export default UserPortal
