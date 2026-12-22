import { Link } from 'react-router-dom'
import { EmptyState, NewsItem, ReporterHero } from './shared'

const greet = () => {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function DashboardPage({ data }) {
  const { reporter, totals, news } = data
  const kycVerified = reporter.kycStatus === 'verified'
  const canUpload = reporter.status === 'approved'

  return (
    <>
      <ReporterHero reporter={reporter} greeting={greet()} />

      {!kycVerified && (
        <Link to="/reporter/profile" className="rp-alert">
          <i className="fi fi-rr-exclamation" style={{ fontSize: 18, lineHeight: 1 }} aria-hidden="true" />
          <div>
            <strong>{reporter.kycStatus === 'pending' ? 'KYC under review' : 'Complete your KYC'}</strong>
            <small>
              {reporter.kycStatus === 'pending' ? 'Admin is checking your documents' : 'Needed before you can upload news'}
            </small>
          </div>
          <i className="fi fi-rr-angle-small-right" aria-hidden="true" />
        </Link>
      )}

      <Link to="/reporter/wallet" className="rp-earnings">
        <div>
          <span>Wallet balance</span>
          <strong>₹{totals.balance}</strong>
        </div>
        <div className="is-due">
          <span>Total earned</span>
          <strong>₹{totals.earned}</strong>
        </div>
      </Link>

      <div className="rp-stats">
        <div className="rp-stat">
          <span className="rp-stat-icon" aria-hidden="true">
            <i className="fi fi-rr-document" style={{ fontSize: 16, lineHeight: 1 }} />
          </span>
          <strong>{totals.news}</strong>
          <span>News sent</span>
        </div>
        <div className="rp-stat">
          <span className="rp-stat-icon" aria-hidden="true">
            <i className="fi fi-rr-eye" style={{ fontSize: 16, lineHeight: 1 }} />
          </span>
          <strong>{totals.views}</strong>
          <span>Views</span>
        </div>
        <div className="rp-stat">
          <span className="rp-stat-icon" aria-hidden="true">
            <i className="fi fi-rr-heart" style={{ fontSize: 16, lineHeight: 1 }} />
          </span>
          <strong>{totals.likes}</strong>
          <span>Likes</span>
        </div>
      </div>

      {canUpload && (
        <Link to="/reporter/upload" className="rp-cta">
          <span className="rp-cta-icon" aria-hidden="true">
            <i className="fi fi-rr-plus" style={{ fontSize: 16, lineHeight: 1 }} />
          </span>
          <div>
            <strong>Upload news</strong>
            <small>Article, video or photo story</small>
          </div>
          <i className="fi fi-rr-angle-small-right" aria-hidden="true" />
        </Link>
      )}

      <div className="rp-section-head">
        <h3>Recent news</h3>
        {news.length > 0 && <Link to="/reporter/news">See all</Link>}
      </div>
      {news.length === 0 ? (
        <EmptyState
          icon={<i className="fi fi-rr-document" style={{ fontSize: 24, color: '#64748b' }} />}
          title="No news yet"
          text="Stories you upload will show up here."
        />
      ) : (
        news.slice(0, 3).map((item) => <NewsItem key={item.id} item={item} />)
      )}
    </>
  )
}

export default DashboardPage
