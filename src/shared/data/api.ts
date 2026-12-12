import raw from './catalog.json'

export interface Title {
  id: string
  name: string
  year: number
  rating: string
  duration: string
  genres: string[]
  synopsis: string
  cast: string[]
  color: string
  match: number
}

export interface Category {
  id: string
  title: string
  titleIds: string[]
}

export interface Profile {
  id: string
  name: string
}

export interface Account {
  name: string
  email: string
  plan: string
  screens: number
  profiles: Profile[]
}

export interface Catalog {
  heroId: string
  genres: string[]
  categories: Category[]
  titles: Title[]
  account: Account
}

const catalog = raw as Catalog

export function fetchCatalog(): Promise<Catalog> {
  return Promise.resolve(catalog)
}

export function titleById(data: Catalog, id: string | null): Title | undefined {
  if (id === null) return undefined
  return data.titles.find((title) => title.id === id)
}

export function titlesByIds(data: Catalog, ids: string[]): Title[] {
  const titles: Title[] = []
  for (const id of ids) {
    const title = titleById(data, id)
    if (title !== undefined) titles.push(title)
  }
  return titles
}

export function titleFacts(title: Title): {
  director: string
  audio: string
  subtitles: string
  episodes: { id: string; name: string; duration: string }[]
} {
  return {
    director: 'Studio North',
    audio: 'Stereo',
    subtitles: 'English',
    episodes: [
      { id: 'ep-1', name: `${title.name}, part 1`, duration: title.duration },
      { id: 'ep-2', name: `${title.name}, part 2`, duration: '46m' },
    ],
  }
}

/** CC0 flower clip hosted with the MDN video element examples. */
export const SAMPLE_VIDEO = {
  src: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  label: 'Flower',
  license: 'CC0',
  credit:
    'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video',
}

export function titlesForGenre(data: Catalog, genre: string): Title[] {
  return data.titles.filter((title) => title.genres.indexOf(genre) !== -1)
}

export function similarIds(data: Catalog, title: Title): string[] {
  const ids: string[] = []
  for (const candidate of data.titles) {
    if (candidate.id === title.id) continue
    const sharesGenre = candidate.genres.some(
      (genre) => title.genres.indexOf(genre) !== -1,
    )
    if (sharesGenre) ids.push(candidate.id)
  }
  return ids
}
