// Google Places (address / city suggestions, India only) shared by the KYC address and the news district fields.
import { STATES } from '../../user/config/regions'
import { loadGoogleMaps } from './googleMaps'

const norm = (s) => String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z]/g, '')

/** Google's state name -> the matching entry of our STATES list ('' when unknown). */
export function matchState(name) {
  const n = norm(name)
  if (!n) return ''
  if (n.includes('delhi')) return 'Delhi'
  return STATES.find((s) => norm(s) === n) || STATES.find((s) => n.includes(norm(s)) || norm(s).includes(n)) || ''
}

/** Address components (new or legacy Places format) -> our KYC fields. */
function toFields(components, formatted) {
  const get = (type) => {
    const c = components.find((x) => x.types.includes(type))
    return c ? c.longText ?? c.long_name ?? '' : ''
  }
  return {
    address: formatted || '',
    city: get('locality') || get('administrative_area_level_3') || get('administrative_area_level_2') || get('sublocality'),
    district: get('administrative_area_level_2'),
    pincode: get('postal_code').replace(/\D/g, '').slice(0, 6),
    state: matchState(get('administrative_area_level_1')),
  }
}

/**
 * Talks to Google Places: the new Places API (AutocompleteSuggestion) when the key has it,
 * otherwise the legacy AutocompleteService. Both are restricted to India.
 */
async function createPlaces() {
  const google = await loadGoogleMaps()
  const lib = google.maps.importLibrary ? await google.maps.importLibrary('places') : google.maps.places
  let token = new lib.AutocompleteSessionToken()
  const renew = () => { token = new lib.AutocompleteSessionToken() }

  if (lib.AutocompleteSuggestion) {
    return {
      async search(input, { regions } = {}) {
        const { suggestions } = await lib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input,
          sessionToken: token,
          includedRegionCodes: ['in'],
          ...(regions ? { includedPrimaryTypes: ['(regions)'] } : {}),
        })
        return suggestions
          .filter((s) => s.placePrediction)
          .map((s) => ({
            id: s.placePrediction.placeId,
            main: s.placePrediction.mainText?.toString() || s.placePrediction.text.toString(),
            secondary: s.placePrediction.secondaryText?.toString() || '',
            prediction: s.placePrediction,
          }))
      },
      async details(item) {
        const place = item.prediction.toPlace()
        await place.fetchFields({ fields: ['addressComponents', 'formattedAddress', 'location'] })
        renew()
        return {
          ...toFields(place.addressComponents || [], place.formattedAddress),
          lat: place.location?.lat(),
          lng: place.location?.lng(),
        }
      },
    }
  }

  const service = new lib.AutocompleteService()
  const placesService = new lib.PlacesService(document.createElement('div'))
  return {
    search: (input, { regions } = {}) =>
      new Promise((resolve) =>
        service.getPlacePredictions(
          { input, sessionToken: token, componentRestrictions: { country: 'in' }, ...(regions ? { types: ['(regions)'] } : {}) },
          (results) =>
            resolve(
              (results || []).map((p) => ({
                id: p.place_id,
                main: p.structured_formatting?.main_text || p.description,
                secondary: p.structured_formatting?.secondary_text || '',
              }))
            )
        )
      ),
    details: (item) =>
      new Promise((resolve, reject) =>
        placesService.getDetails(
          { placeId: item.id, sessionToken: token, fields: ['address_components', 'formatted_address', 'geometry'] },
          (place, status) => {
            renew()
            if (status !== 'OK' || !place) return reject(new Error('Could not load that address'))
            resolve({
              ...toFields(place.address_components || [], place.formatted_address),
              lat: place.geometry?.location?.lat(),
              lng: place.geometry?.location?.lng(),
            })
          }
        )
      ),
  }
}

let placesPromise = null
export const getPlaces = () => {
  if (!placesPromise) placesPromise = createPlaces().catch((err) => { placesPromise = null; throw err })
  return placesPromise
}
