// one card of the rank quiz, as listed in src/routes/ranks/ranks.json
export type Rank = {
  // translation key of the rank's name
  name: string
  src: string
  // position in the hierarchy; unique, so it identifies the rank
  place: number
  lazyLoad?: boolean
}
