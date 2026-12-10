import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'

/** Newsroom data plus a helper that runs an admin action and then refreshes. */
export function useNewsroomAction() {
  const { newsroom, reloadNewsroom } = useOutletContext()
  const [error, setError] = useState('')

  const run = async (action) => {
    setError('')
    try {
      await action()
      await reloadNewsroom()
      return true
    } catch (err) {
      setError(err.message)
      return false
    }
  }

  return { newsroom, error, run }
}
