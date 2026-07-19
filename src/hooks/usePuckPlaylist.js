import { useEffect, useState } from 'react'

const API_BASE = 'https://api.spotify.com/v1'
const PLAYLIST_NAMES = ['puck', 'wurm']

async function fetchAllPages(url, accessToken) {
  const items = []
  let next = url

  while (next) {
    const response = await fetch(next, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })

    if (!response.ok) {
      throw new Error(`Spotify API error: ${response.status}`)
    }

    const data = await response.json()
    items.push(...data.items)
    next = data.next
  }

  return items
}

function tracksToSeries(items) {
  const seriesByAlbumId = new Map()

  for (const { track } of items) {
    // Hörspiele are often distributed as podcast episodes (track.show) rather
    // than album tracks (track.album) — group by whichever is present.
    const group = track?.album ?? track?.show
    if (!group || seriesByAlbumId.has(group.id)) continue

    seriesByAlbumId.set(group.id, {
      albumId: group.id,
      name: group.name,
      coverUrl: group.images?.[0]?.url ?? null,
    })
  }

  return Array.from(seriesByAlbumId.values())
}

export function usePuckPlaylist(accessToken) {
  const [series, setSeries] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!accessToken) {
      setIsLoading(false)
      return
    }

    let cancelled = false

    async function load() {
      setIsLoading(true)
      setError(null)

      try {
        const playlists = await fetchAllPages(`${API_BASE}/me/playlists?limit=50`, accessToken)
        const playlist = playlists.find((item) =>
          PLAYLIST_NAMES.includes(item.name.trim().toLowerCase()),
        )

        if (!playlist) {
          throw new Error('No playlist named "Puck" or "Wurm" found on this account')
        }

        const fields =
          'items(track(id,name,album(id,name,images),show(id,name,images))),next'
        const tracks = await fetchAllPages(
          `${API_BASE}/playlists/${playlist.id}/tracks?fields=${encodeURIComponent(fields)}&limit=50`,
          accessToken,
        )

        if (!cancelled) setSeries(tracksToSeries(tracks))
      } catch (err) {
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [accessToken])

  return { series, isLoading, error }
}
