
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'

export default function HomePage({ isDark, toggleTheme }) {
  return (
    <div className="min-h-screen bg-white text-gray-900 transition-colors dark:bg-slate-950 dark:text-white">
      <Navbar isDark={isDark} toggleTheme={toggleTheme} />

      {/* Hero Section */}
      <section className="bg-blue-50 transition-colors dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-6 py-24 grid md:grid-cols-2 gap-12 items-center">

          <div>
            <span className="inline-block bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 px-4 py-2 rounded-full text-sm font-semibold mb-6">
              🚗 Smart Parking Solution
            </span>

            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 dark:text-white leading-tight">
              Parkir Lebih Mudah,
              <span className="text-blue-600"> Tanpa Ribet.</span>
            </h1>

            <p className="text-gray-600 dark:text-gray-300 text-lg mt-6 leading-relaxed">
              Temukan lokasi parkir, cek ketersediaan slot,
              dan ketahui tarif sebelum tiba di tujuan.
              Semua dalam satu platform.
            </p>

            <div className="flex flex-wrap gap-4 mt-8">
              <Link
                to="/login"
                className="bg-blue-600 hover:bg-blue-700 text-white px-7 py-3.5 rounded-xl font-semibold transition"
              >
                Mulai Cari Parkir →
              </Link>

              <a
                href="#fitur"
                className="border border-gray-300 dark:border-slate-600 hover:border-blue-500 px-7 py-3.5 rounded-xl font-semibold text-gray-700 dark:text-gray-200 transition"
              >
                Pelajari Fitur
              </a>
            </div>
          </div>

          {/* Parking Illustration */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl p-8 border border-blue-100 dark:border-slate-700 transition-colors">
            <div className="flex justify-between items-center mb-8">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Status Parkir</p>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Area Parkir
                </h2>
              </div>
              <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold">
                ● Tersedia
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4">
              {['A1', 'A2', 'A3', 'B1', 'B2', 'B3'].map((slot, index) => (
                <div
                  key={slot}
                  className={`rounded-xl p-5 text-center border ${
                    index === 2 || index === 4
                      ? 'bg-red-50 border-red-200 text-red-500 dark:bg-red-950/40 dark:border-red-900 dark:text-red-300'
                      : 'bg-green-50 border-green-200 text-green-600 dark:bg-green-950/40 dark:border-green-900 dark:text-green-300'
                  }`}
                >
                  <div className="text-2xl mb-2">🚗</div>
                  <p className="font-bold">{slot}</p>
                  <p className="text-xs mt-1">
                    {index === 2 || index === 4 ? 'Terisi' : 'Kosong'}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-between text-sm text-gray-500 dark:text-gray-400">
              <span>Slot tersedia</span>
              <span className="font-bold text-green-600">4 dari 6 slot</span>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="fitur" className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-12">
          <p className="text-blue-600 font-semibold mb-3">KENAPA PARKIRTEMU?</p>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
            Parkir Jadi Lebih Praktis
          </h2>
          <p className="text-gray-500 dark:text-gray-400 mt-3">
            Semua informasi parkir yang kamu butuhkan ada di sini.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              icon: '📍',
              title: 'Lokasi Terdekat',
              desc: 'Temukan lokasi parkir berdasarkan posisi dan tujuanmu.'
            },
            {
              icon: '🅿️',
              title: 'Cek Ketersediaan',
              desc: 'Lihat informasi slot parkir yang tersedia sebelum datang.'
            },
            {
              icon: '💳',
              title: 'Informasi Tarif',
              desc: 'Ketahui tarif parkir agar lebih mudah merencanakan biaya.'
            }
          ].map((feature) => (
            <div
              key={feature.title}
              className="p-8 rounded-2xl border border-gray-100 dark:border-slate-800 dark:bg-slate-900 hover:shadow-lg transition-colors"
            >
              <div className="text-4xl mb-5">{feature.icon}</div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                {feature.title}
              </h3>
              <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                {feature.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <div className="bg-blue-600 rounded-3xl p-10 md:p-16 text-center text-white">
          <h2 className="text-3xl md:text-4xl font-bold">
            Siap Menemukan Parkir?
          </h2>
          <p className="mt-4 text-blue-100">
            Mulai perjalananmu dengan pengalaman parkir yang lebih mudah.
          </p>
          <Link
            to="/register"
            className="inline-block mt-8 bg-white text-blue-700 px-8 py-3 rounded-xl font-bold hover:bg-blue-50 transition"
          >
            Buat Akun Sekarang →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 dark:border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between gap-3 text-sm text-gray-500 dark:text-gray-400">
          <p>© 2026 ParkirTemu. All rights reserved.</p>
          <p>Temukan Parkir, Tanpa Khawatir.</p>
        </div>
      </footer>
    </div>
  )
}
