import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom'
import Dashboard from './components/Dashboard'
import Calendar from './components/Calendar'
import ClientList from './components/ClientList'
import Settings from './components/Settings'
import Login from './components/Login'

function App() {
  const isAuthenticated = !!localStorage.getItem('token')

  if (!isAuthenticated) {
    return <Login />
  }

  return (
    <Router>
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="w-64 bg-gray-800 text-white p-4">
          <h1 className="text-2xl font-bold mb-8">TurnosUY</h1>
          <nav className="space-y-2">
            <Link to="/" className="block py-2 px-4 rounded hover:bg-gray-700">
              Dashboard
            </Link>
            <Link to="/calendar" className="block py-2 px-4 rounded hover:bg-gray-700">
              Calendario
            </Link>
            <Link to="/clients" className="block py-2 px-4 rounded hover:bg-gray-700">
              Clientes
            </Link>
            <Link to="/settings" className="block py-2 px-4 rounded hover:bg-gray-700">
              Configuración
            </Link>
          </nav>
          <button
            onClick={() => localStorage.removeItem('token')}
            className="mt-8 w-full py-2 px-4 rounded bg-red-600 hover:bg-red-700"
          >
            Cerrar Sesión
          </button>
        </aside>

        {/* Main content */}
        <main className="flex-1 p-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/clients" element={<ClientList />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </Router>
  )
}

export default App
