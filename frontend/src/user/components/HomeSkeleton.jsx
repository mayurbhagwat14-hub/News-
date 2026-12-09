function HomeSkeleton() {
  return (
    <div className="home-skeleton" aria-busy="true" aria-label="Loading news">
      <div className="skeleton-box skeleton-ticker" />
      <div className="skeleton-box skeleton-featured" />
      <div className="skeleton-section-head">
        <div className="skeleton-box skeleton-title" />
        <div className="skeleton-box skeleton-link" />
      </div>
      <div className="headlines-grid">
        <div className="skeleton-box skeleton-card" />
        <div className="skeleton-box skeleton-card" />
      </div>
      <div className="skeleton-section-head">
        <div className="skeleton-box skeleton-title" />
        <div className="skeleton-box skeleton-link" />
      </div>
      <div className="trending-row">
        <div className="skeleton-box skeleton-trending" />
        <div className="skeleton-box skeleton-trending" />
      </div>
    </div>
  )
}

export default HomeSkeleton
