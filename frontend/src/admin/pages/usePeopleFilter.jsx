import { useState } from 'react'

/** Search + zone + KYC filters shared by the users and reporters lists. */
export function usePeopleFilter(people = []) {
  const [query, setQuery] = useState('')
  const [zoneId, setZoneId] = useState('all')
  const [kyc, setKyc] = useState('all')

  const q = query.trim().toLowerCase()
  const shown = people.filter(
    (p) =>
      (zoneId === 'all' || (zoneId === 'none' ? !p.zoneId : p.zoneId === zoneId)) &&
      (kyc === 'all' || p.kycStatus === kyc) &&
      (!q || [p.name, p.phone, p.id].some((v) => String(v || '').toLowerCase().includes(q)))
  )

  const controls = (zones = []) => (
    <div className="people-filters">
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, mobile or ID..." />
      <select value={zoneId} onChange={(e) => setZoneId(e.target.value)} aria-label="Zone">
        <option value="all">All zones</option>
        <option value="none">No zone</option>
        {zones.map((z) => (
          <option key={z.id} value={z.id}>{z.name}</option>
        ))}
      </select>
      <select value={kyc} onChange={(e) => setKyc(e.target.value)} aria-label="KYC status">
        <option value="all">All KYC</option>
        <option value="pending">KYC pending</option>
        <option value="verified">KYC verified</option>
        <option value="rejected">KYC rejected</option>
        <option value="not_submitted">Not submitted</option>
      </select>
    </div>
  )

  return { shown, controls }
}
