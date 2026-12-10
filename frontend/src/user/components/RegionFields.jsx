import { DISTRICTS, STATES } from '../config/regions'

/** State dropdown + district dropdown (free text where no district list exists). */
function RegionFields({ state, district, onChange }) {
  const districts = DISTRICTS[state]

  return (
    <>
      <label className="portal-field">
        <span>State</span>
        <select value={state} onChange={(e) => onChange({ state: e.target.value, district: '' })}>
          <option value="">Select state</option>
          {STATES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>
      <label className="portal-field">
        <span>District</span>
        {districts ? (
          <select value={district} onChange={(e) => onChange({ state, district: e.target.value })}>
            <option value="">Select district</option>
            {districts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        ) : (
          <input
            value={district}
            onChange={(e) => onChange({ state, district: e.target.value })}
            placeholder="Type district name"
          />
        )}
      </label>
    </>
  )
}

export default RegionFields
