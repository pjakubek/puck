import { useNavigate } from 'react-router-dom'
import { usePuckPlaylist } from '../hooks/usePuckPlaylist'

function Library({ auth }) {
  const { isLoading: authLoading, isAuthenticated, error: authError, login, accessToken } = auth
  const { series, isLoading: playlistLoading, error: playlistError } = usePuckPlaylist(accessToken)
  const navigate = useNavigate()

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0f1117]">
        <p className="text-sm text-gray-400">Loading…</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0f1117]">
        {authError && <p className="text-sm text-red-400">{authError}</p>}
        <button
          type="button"
          onClick={login}
          className="rounded-full bg-[#1DB954] px-6 py-3 text-sm font-semibold text-black"
        >
          Connect with Spotify
        </button>
      </div>
    )
  }

  if (playlistLoading) {
    return (
      <div className="min-h-screen bg-[#0f1117] p-4">
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="aspect-square animate-pulse rounded-lg bg-gray-800" />
          ))}
        </div>
      </div>
    )
  }

  if (playlistError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0f1117] p-4 text-center">
        <p className="text-sm text-red-400">{playlistError}</p>
      </div>
    )
  }

  if (series.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0f1117] p-4 text-center">
        <p className="text-sm text-gray-400">
          Found your playlist, but no episodes in it yet — add some in Spotify.
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0f1117] p-4">
      <div className="grid grid-cols-2 gap-4">
        {series.map((item) => (
          <button
            key={item.albumId}
            type="button"
            onClick={() => navigate(`/episodes/${item.albumId}`)}
            className="flex flex-col overflow-hidden rounded-lg bg-gray-900 text-left"
          >
            {item.coverUrl ? (
              <img src={item.coverUrl} alt="" className="aspect-square w-full object-cover" />
            ) : (
              <div className="aspect-square w-full bg-gray-800" />
            )}
            <span className="p-2 text-xs text-white">{item.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default Library
