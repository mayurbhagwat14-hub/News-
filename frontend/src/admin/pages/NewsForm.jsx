import { useEffect, useState } from 'react'
import { useNavigate, useOutletContext, useParams } from 'react-router-dom'
import SendNewsForm, { EMPTY_NEWS_FORM, IMAGE_PRESETS } from '../../shared/SendNewsForm'
import { adminApi } from '../adminApi'

const isPreset = (url) => IMAGE_PRESETS.some((img) => img.value === url)

function NewsForm() {
  const { id: editingId } = useParams()
  const navigate = useNavigate()
  const zones = (useOutletContext()?.newsroom?.zones || []).filter((z) => z.isActive)
  const [languages, setLanguages] = useState([])
  const [initialValues, setInitialValues] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    adminApi
      .getLanguages()
      .then((res) => setLanguages(res.languages || []))
      .catch((err) => setErrorMsg(err.message))
  }, [])

  useEffect(() => {
    if (!editingId) {
      setInitialValues(null)
      return
    }
    adminApi
      .getArticles()
      .then((res) => {
        const art = res.articles?.find((a) => a.id === editingId)
        if (!art) {
          setErrorMsg('News not found.')
          return
        }
        const loaded = Object.fromEntries(
          Object.entries(EMPTY_NEWS_FORM).map(([key, fallback]) => [key, key in art ? art[key] : fallback])
        )
        if (!loaded.images?.length) loaded.images = art.imageUrl && !isPreset(art.imageUrl) ? [art.imageUrl] : []
        if (!isPreset(loaded.imageUrl)) loaded.imageUrl = IMAGE_PRESETS[0].value
        setInitialValues(loaded)
      })
      .catch((err) => setErrorMsg(err.message))
  }, [editingId])

  const handleSubmit = async (payload) => {
    if (editingId) await adminApi.updateArticle(editingId, payload)
    else await adminApi.createArticle(payload)
    navigate('/admin/news')
  }

  return (
    <div className="adm-narrow">
      {errorMsg && <div className="admin-banner is-error">{errorMsg}</div>}
      <section className="admin-panel">
        <h2>{editingId ? 'Edit News' : 'Publish News'}</h2>
        <SendNewsForm
          mode="admin"
          initialValues={initialValues}
          languages={languages}
          zones={zones}
          submitLabel={editingId ? 'Update Article' : 'Publish Article'}
          onSubmit={handleSubmit}
          onUpload={adminApi.uploadMedia}
        />
      </section>
    </div>
  )
}

export default NewsForm
