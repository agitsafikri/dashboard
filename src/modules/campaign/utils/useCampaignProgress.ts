export function useCampaignProgress(campaignId: string, intervalMs = 4000) {
  const store = useCampaignStore()
  let timer: number | undefined
  const TERMINAL = new Set(['FINISHED', 'CANCELLED', 'FAILED'])

  const tick = async () => {
    const p = await store.fetchProgress(campaignId)
    if (!p || TERMINAL.has(p.status)) stop()
  }

  const start = () => {
    stop()
    if (store.progress && TERMINAL.has(store.progress.status)) return
    timer = window.setInterval(tick, intervalMs)
  }

  const stop = () => {
    if (timer) { clearInterval(timer); timer = undefined }
  }

  onBeforeUnmount(stop)
  return { start, stop }
}
