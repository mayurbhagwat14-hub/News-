import { engagementApi } from '../services/engagementApi'

export const storyLink = (id) => `${window.location.origin}/user/news/${id}`

/**
 * Share a news: the phone's own share menu when there is one, else this sheet.
 * Call `shareNews(article, openSheet, onShared)` from a Share button.
 */
export async function shareNews(article, openSheet, onShared) {
  const url = storyLink(article.id)
  if (navigator.share) {
    try {
      await navigator.share({ title: article.title, text: article.title, url })
      const res = await engagementApi.share(article.id, 'native')
      onShared(res.shares)
      return
    } catch (err) {
      if (err?.name === 'AbortError') return // user closed the share menu
    }
  }
  openSheet()
}
