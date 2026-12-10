import appLogo from '../assets/splash-logo.jpg'
import PortalPage from './components/PortalPage'

function AboutScreen() {
  return (
    <PortalPage title="About Us">
      <div className="portal-card" style={{ textAlign: 'center' }}>
        <img src={appLogo} alt="News" width="96" height="96" style={{ borderRadius: '50%' }} />
        <h2>News</h2>
        <p>Stay Informed, Stay Ahead</p>
      </div>
      <div className="portal-card">
        <h2>Who we are</h2>
        <p>
          News delivers national, international, state and district updates in your preferred
          language.
        </p>
      </div>
      <div className="portal-card">
        <h2>What you get</h2>
        <p>Daily news, politics, elections, crime, cricket and sports.</p>
        <p>Video news, stories and the e-paper.</p>
        <p>Local reporting sent in by our reporters and checked by our editors.</p>
      </div>
    </PortalPage>
  )
}

export default AboutScreen
