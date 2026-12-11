import { browser } from '$app/env'

export const shuffleArray = (array: any[]) => {
  const newArray = [...array]
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[newArray[i], newArray[j]] = [newArray[j], newArray[i]]
  }
  return newArray
}

declare global {
  interface Window {
    umami: any
  }
}

export const trackEvent = (name: string, props?: object) => {
  if (!browser) return
  if (!window) return
  if (!window.umami) return

  if (props) {
    window.umami.track(name, props)
  } else {
    window.umami.track(name)
  }
}
