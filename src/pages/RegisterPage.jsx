
import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'

export default function RegisterPage() {
  const navigate = useNavigate()

  const [role, setRole] = useState('user')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')

  const handleRegister = (e) => {
    e.preventDefault()
    setError('')

    // Validasi password
    if (password.length < 8) {
      setError('Password minimal 8 karakter.')
      return
    }

    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak cocok.')
      return
    }

    // Ambil data akun yang sudah terdaftar
    let users = []

    try {
      users = JSON.parse(
        localStorage.getItem('parkirTemuUsers') || '[]'
      )
    } catch {
      setError('Data akun bermasalah. Silakan coba lagi.')
      return
    }

    // Cek email duplikat
    const emailExists = users.some(
      (user) => user.email.toLowerCase() === email.trim().toLowerCase()
    )

    if (emailExists) {
      setError('Email sudah terdaftar. Gunakan email lain.')
      return
    }

    // Buat akun baru
    const newUser = {
      id: Date.now(),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      password,
      role,
    }

    users.push(newUser)

    // Simpan akun
    localStorage.setItem(
      'parkirTemuUsers',
      JSON.stringify(users)
    )

    alert('Registrasi berhasil! Silakan login.')

    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center px-6 py-12 transition-colors">
      <div className="w-full max-w-lg">

        <Link to="/" className="block text-center text-3xl font-bold text-blue-600 mb-8">
          Parkir<span className="text-slate-900 dark:text-white">Temu.</span>
        </Link>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl p-8">

          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Buat Akun Baru
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2">
              Bergabung dan nikmati kemudahan parkir.
            </p>
          </div>

          <form onSubmit={handleRegister} className="space-y-5">

            {/* Pilihan Role */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                Daftar Sebagai
              </label>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('user')}
                  className={`p-4 rounded-xl border-2 text-left transition ${
                    role === 'user'
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div className="text-2xl mb-2">🚗</div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    Pengguna
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Cari dan pesan parkir
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('operator')}
                  className={`p-4 rounded-xl border-2 text-left transition ${
                    role === 'operator'
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div className="text-2xl mb-2">🏢</div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    Pengelola
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Kelola tempat parkir
                  </p>
                </button>
              </div>
            </div>

            {/* Nama */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Nama Lengkap
              </label>
              <input
                type="text"
                placeholder="Masukkan nama lengkap"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500 transition"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Email
              </label>
              <input
                type="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500 transition"
              />
            </div>

            {/* Telepon */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Nomor Telepon
              </label>
              <input
                type="tel"
                placeholder="08xxxxxxxxxx"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500 transition"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Password
              </label>
              <input
                type="password"
                placeholder="Minimal 8 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500 transition"
              />
            </div>

            {/* Konfirmasi Password */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Konfirmasi Password
              </label>
              <input
                type="password"
                placeholder="Ulangi password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
                required
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500 transition"
              />
            </div>

            {/* Pesan Error */}
            {error && (
              <div className="rounded-xl bg-red-50 dark:bg-red-950/30 p-3 text-sm text-red-600 dark:text-red-400">
                {error}
              </div>
            )}

            {/* Tombol Daftar */}
            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition shadow-lg shadow-blue-600/20"
            >
              Daftar Sekarang
            </button>

          </form>

          <div className="text-center mt-7 text-sm text-slate-500 dark:text-slate-400">
            Sudah punya akun?{' '}
            <Link to="/login" className="text-blue-600 font-semibold hover:underline">
              Masuk
            </Link>
          </div>
        </div>

        <Link to="/" className="block text-center text-sm text-slate-500 dark:text-slate-400 mt-6 hover:text-blue-600">
          ← Kembali ke Beranda
        </Link>

      </div>
    </div>
  )
}
