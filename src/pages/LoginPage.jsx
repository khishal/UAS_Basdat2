
import { Link } from 'react-router-dom'

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center px-6 py-12 transition-colors">

      <div className="w-full max-w-md">

        {/* Logo */}
        <Link to="/" className="block text-center text-3xl font-bold text-blue-600 mb-8">
          Parkir<span className="text-slate-900 dark:text-white">Temu.</span>
        </Link>

        {/* Login Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl p-8">

          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Selamat Datang!
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2">
              Masuk untuk menemukan tempat parkir terbaik.
            </p>
          </div>

          <form onSubmit={(e) => e.preventDefault()} className="space-y-5">

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Email
              </label>
              <input
                type="email"
                placeholder="nama@email.com"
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
                placeholder="Masukkan password"
                required
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500 transition"
              />
            </div>

            <div className="flex justify-between items-center text-sm">
              <label className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                <input type="checkbox" className="accent-blue-600" />
                Ingat saya
              </label>
              <a href="#" className="text-blue-600 hover:underline">
                Lupa password?
              </a>
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition shadow-lg shadow-blue-600/20"
            >
              Masuk
            </button>

          </form>

          <div className="text-center mt-7 text-sm text-slate-500 dark:text-slate-400">
            Belum punya akun?{' '}
            <Link to="/register" className="text-blue-600 font-semibold hover:underline">
              Daftar sekarang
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
