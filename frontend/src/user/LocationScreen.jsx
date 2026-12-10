import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PortalPage from './components/PortalPage'
import RegionFields from './components/RegionFields'
import { getSavedLocation, saveLocation } from './config/regions'

function LocationScreen() {
  const navigate = useNavigate()
  const [location, setLocation] = useState(() => {
    const saved = getSavedLocation()
    return {
      state: saved.state === 'all' ? '' : saved.state,
      district: saved.district === 'all' ? '' : saved.district,
    }
  })

  const handleSave = (e) => {
    e.preventDefault()
    saveLocation({
      state: location.state || 'all',
      district: location.district.trim() || 'all',
    })
    navigate('/user/home')
  }

  return (
    <PortalPage title="Select State & District">
      <form className="portal-card portal-form" onSubmit={handleSave}>
        <RegionFields {...location} onChange={setLocation} />
        <p>Used for the State and My Places news on your home screen.</p>
        <button type="submit" className="portal-btn">Save</button>
      </form>
    </PortalPage>
  )
}

export default LocationScreen
