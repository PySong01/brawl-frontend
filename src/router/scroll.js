let pendingScrollPosition = null

export const queuePendingScroll = (position) => {
  pendingScrollPosition = position
}

export const flushPendingScroll = () => {
  if (!pendingScrollPosition || typeof window === 'undefined') {
    return
  }

  const { left = 0, top = 0 } = pendingScrollPosition
  pendingScrollPosition = null
  window.scrollTo({ left, top, behavior: 'auto' })
}
