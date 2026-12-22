import { useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState, NewsItem } from './shared'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Live' },
  { id: 'rejected', label: 'Rejected' },
]

function MyNewsPage({ data }) {
  const { reporter, news } = data
  const [filter, setFilter] = useState('all')
  const count = (id) => (id === 'all' ? news.length : news.filter((n) => n.status === id).length)
  const shown = filter === 'all' ? news : news.filter((n) => n.status === filter)

  return (
    <>
      <div className="rp-filters" role="tablist">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={filter === f.id}
            className={filter === f.id ? 'is-active' : ''}
            onClick={() => setFilter(f.id)}
          >
            {f.label} <span>{count(f.id)}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={<i className="fi fi-rr-document" style={{ fontSize: 20, lineHeight: 1 }} />}
          title={news.length === 0 ? 'No news yet' : 'Nothing here'}
          text={news.length === 0 ? 'Stories you upload will show up here with their status.' : 'No news with this status.'}
        >
          {news.length === 0 && reporter.status === 'approved' && (
            <Link to="/reporter/upload" className="rp-empty-btn">Upload news</Link>
          )}
        </EmptyState>
      ) : (
        shown.map((item) => <NewsItem key={item.id} item={item} />)
      )}
    </>
  )
}

export default MyNewsPage
