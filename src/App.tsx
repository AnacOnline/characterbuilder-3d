import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AboutPage, BuilderPage, NotFoundPage } from './pages'

/** Vite injects `BASE_URL` with a trailing slash; React Router wants none. */
const basename = import.meta.env.BASE_URL.replace(/\/+$/, '') || '/'

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<BuilderPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
