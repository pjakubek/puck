import { Route, Routes } from 'react-router-dom'
import { useSpotifyAuth } from './hooks/useSpotifyAuth'
import Library from './views/Library'
import Episodes from './views/Episodes'
import Admin from './views/Admin'

function App() {
  const auth = useSpotifyAuth()

  return (
    <Routes>
      <Route path="/" element={<Library auth={auth} />} />
      <Route path="/episodes/:albumId" element={<Episodes auth={auth} />} />
      <Route path="/admin" element={<Admin auth={auth} />} />
    </Routes>
  )
}

export default App
