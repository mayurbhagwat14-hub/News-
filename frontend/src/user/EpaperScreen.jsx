import { useEffect, useState } from 'react'
import PortalPage from './components/PortalPage'
import { portalApi } from './services/portalApi'

function EpaperScreen() {
  const [epapers, setEpapers] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    portalApi
      .getEpapers()
      .then((res) => setEpapers(res.epapers))
      .catch((err) => setError(err.message))
  }, [])

  return (
    <PortalPage title="E-Paper">
      {error && <p className="portal-msg is-error">{error}</p>}
      {!error && !epapers && <p>Loading...</p>}
      {epapers?.length === 0 && (
        <div className="portal-card">
          <p>No e-paper editions published yet.</p>
        </div>
      )}
      {epapers?.map((paper) => (
        <div key={paper.id} className="portal-card">
          <h2>{paper.title}</h2>
          <p>{paper.date}</p>
          <a className="portal-btn" href={paper.pdfUrl} target="_blank" rel="noreferrer">
            Read E-Paper
          </a>
        </div>
      ))}
    </PortalPage>
  )
}

export default EpaperScreen
