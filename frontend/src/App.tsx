import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import HostRoom from './pages/HostRoom'
import GuestRoom from './pages/GuestRoom'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/host/:roomId" element={<HostRoom />} />
        <Route path="/room/:roomId" element={<GuestRoom />} />
      </Routes>
    </BrowserRouter>
  )
}
