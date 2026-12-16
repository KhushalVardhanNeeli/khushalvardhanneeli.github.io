export function afterPaint() {
  return new Promise<void>(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)))
}

export function layoutReady() {
  return (globalThis as typeof globalThis & { portfolioLayoutReady?: Promise<void> }).portfolioLayoutReady
}
