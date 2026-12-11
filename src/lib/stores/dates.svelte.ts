import { createContext } from 'svelte'
import { LocalDateStorage } from './storage.svelte'

const DEFAULT_START_DATE = new Date('2027-02-15')
const DEFAULT_END_DATE = new Date('2027-06-18')

class Dates {
  #startDate = new LocalDateStorage('startDate', DEFAULT_START_DATE)
  #endDate = new LocalDateStorage('endDate', DEFAULT_END_DATE)
  daysLeft = $derived.by(() => {
    const diff = this.endDate.getTime() - new Date().getTime()
    return Math.ceil(diff / (1000 * 3600 * 24))
  })
  daysPassed = $derived.by(() => {
    const diff = new Date().getTime() - this.startDate.getTime()
    if (diff >= 0) {
      return Math.ceil(diff / (1000 * 3600 * 24))
    } else {
      return Math.floor(diff / (1000 * 3600 * 24))
    }
  })
  daysTotal = $derived.by(() => {
    const diff = this.endDate.getTime() - this.startDate.getTime()
    return Math.ceil(diff / (1000 * 3600 * 24)) + 1 // +1 because we count the start date
  })

  get startDate() {
    return this.#startDate.current
  }

  set startDate(value) {
    this.#startDate.current = value
  }

  get endDate() {
    return this.#endDate.current
  }

  set endDate(value) {
    this.#endDate.current = value
  }
}

export type { Dates }

export const getDates = () => {
  return new Dates()
}

// One Dates instance per app, created in the root layout, so the page and the footer stay in sync.
export const [getDatesContext, setDatesContext] = createContext<Dates>()

// Share links look like /?setStartDate=2027-02-01&setEndDate=2027-06-30
export const START_PARAM = 'setStartDate'
export const END_PARAM = 'setEndDate'

// Dates are stored as UTC midnight (see DateInput), so the ISO date part round-trips exactly.
export const formatShareDate = (date: Date) => date.toISOString().slice(0, 10)

export const parseShareDate = (value: string | null): Date | undefined => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return undefined
  // Reject dates some browsers roll over instead of refusing, like 2027-02-30
  if (formatShareDate(date) !== value) return undefined
  return date
}

/** Applies valid share params to the dates. Returns whether any share param was present. */
export const applyShareParams = (dates: Dates, params: Pick<URLSearchParams, 'get' | 'has'>) => {
  const startDate = parseShareDate(params.get(START_PARAM))
  const endDate = parseShareDate(params.get(END_PARAM))
  if (startDate) dates.startDate = startDate
  if (endDate) dates.endDate = endDate
  return params.has(START_PARAM) || params.has(END_PARAM)
}

export const buildShareUrl = (origin: string, dates: Dates) => {
  const url = new URL('/', origin)
  url.searchParams.set(START_PARAM, formatShareDate(dates.startDate))
  url.searchParams.set(END_PARAM, formatShareDate(dates.endDate))
  return url.toString()
}
