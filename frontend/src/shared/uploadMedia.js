const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

/**
 * Upload one photo/video to `path` with a Bearer token, reporting progress (0-100).
 * Resolves to { url, kind }. Uses XHR because fetch has no upload progress.
 */
export function uploadMedia(path, token, file, onProgress = () => {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${API_BASE}${path}`)
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100))
    xhr.onload = () => {
      let data = {}
      try {
        data = JSON.parse(xhr.responseText)
      } catch {
        /* non-JSON error page */
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data)
      else reject(new Error(data.error || `Upload failed (${xhr.status})`))
    }
    xhr.onerror = () => reject(new Error('Upload failed. Check your internet and try again.'))
    const body = new FormData()
    body.append('file', file)
    xhr.send(body)
  })
}
