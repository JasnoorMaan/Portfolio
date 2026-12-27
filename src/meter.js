const weigh = () => {
  const files = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
  const complete = files.some((f) => f.name.includes('.woff2')) && files.every((f) => f.encodedBodySize > 0)
  return complete ? Math.round(files.reduce((sum, f) => sum + f.encodedBodySize, 0) / 1000) : 0
}

export const showMeter = (el, ms) => {
  const kb = weigh()
  el.textContent = `Measured in your browser: ${ms < 0.1 ? 'under 0.1' : ms.toFixed(1)} ms to redraw this picture${kb ? `, ${kb} KB for the whole page` : ''}.`
}
