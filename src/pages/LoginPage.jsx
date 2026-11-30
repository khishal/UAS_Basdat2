
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    let users
    try {
      users = JSON.parse(localStorage.getItem('parkirTemuUsers') || '[]')
      if (!Array.isArray(users)) throw new Error('Invalid account data')
    } catch {
      setError('Data akun tidak dapat dibaca. Muat ulang halaman dan coba lagi.')
      setLoading(false)
      return
    }

    if (users.length === 0) {
      setError(
        'Belum ada akun di alamat browser ini. Gunakan alamat yang sama saat mendaftar atau buat akun terlebih dahulu.',
      )
      setLoading(false)
      return
    }

    const normalizedEmail = email.trim().toLowerCase()
    const foundUser = users.find(
      (user) =>
        String(user?.email || '').trim().toLowerCase() === normalizedEmail &&
        user?.password === password
    )

    if (!foundUser) {
      setError('Email atau password tidak sesuai.')
      setLoading(false)
      return
    }

    // Simpan pengguna yang sedang login
    const currentUser = {
      id: foundUser.id,
      name: foundUser.name,
      email: foundUser.email,
      role: foundUser.role,
    }

    localStorage.setItem('currentUser', JSON.stringify(currentUser))
    window.dispatchEvent(new Event('parkirTemuAuthChanged'))

    setLoading(false)

    if (foundUser.role === 'operator') {
      navigate('/owner-dashboard', { replace: true })
      return
    }

    // Lanjutkan pemesanan setelah pengguna masuk.
    const pendingBooking = localStorage.getItem('pendingBooking')
    if (location.state?.from === '/search' && pendingBooking) {
      navigate('/payment', { replace: true })
      return
    }

    navigate('/user-dashboard', { replace: true })
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10 dark:bg-slate-950">
      <div className="w-full max-w-md">

        <Link
          to="/"
          className="mb-8 block text-center text-3xl font-black text-blue-600"
        >
          Parkir<span className="text-slate-900 dark:text-white">Temu.</span>
        </Link>

        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900">

          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-3xl dark:bg-blue-950">
              🅿️
            </div>

            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
              Selamat Datang!
            </h1>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Masuk ke akun ParkirTemu kamu.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Email
              </label>

              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Password
              </label>

              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 py-3 font-bold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? 'Memproses...' : 'Masuk'}
            </button>

          </form>

          <div className="mt-6 text-center text-sm text-slate-500">
            Belum punya akun?{' '}
            <Link
              to="/register"
              className="font-bold text-blue-600 hover:underline"
            >
              Daftar sekarang
            </Link>
          </div>

        </div>

        <Link
          to="/search"
          className="mt-6 block text-center text-sm font-semibold text-slate-500 hover:text-blue-600"
        >
          ← Kembali mencari tempat parkir
        </Link>

      </div>
    </div>
  )
}
