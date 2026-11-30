import { useState } from 'react'

const emptyProfile = { name: '', email: '', phone: '' }

function readProfile() {
  try {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'))
    const users = JSON.parse(localStorage.getItem('parkirTemuUsers') || '[]')
    if (!Array.isArray(users)) throw new Error('Invalid accounts')

    const account = users.find((user) => user.id === currentUser?.id)
    return {
      profile: {
        name: account?.name || currentUser?.name || '',
        email: account?.email || currentUser?.email || '',
        phone: account?.phone || currentUser?.phone || '',
      },
      error: '',
    }
  } catch {
    return {
      profile: emptyProfile,
      error: 'Informasi akun tidak dapat dibaca dari penyimpanan browser.',
    }
  }
}

function ProfileRow({
  label,
  value,
  field,
  editingField,
  draftValue,
  onEdit,
  onChange,
  onSave,
  onCancel,
}) {
  const isEditing = editingField === field

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 py-5 last:border-0 dark:border-slate-700">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        {isEditing ? (
          <input
            autoFocus
            name={field}
            type={field === 'email' ? 'email' : field === 'phone' ? 'tel' : 'text'}
            value={draftValue}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                onSave()
              }
              if (event.key === 'Escape') onCancel()
            }}
            className="mt-2 w-full max-w-lg rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        ) : (
          <p className="mt-1 break-words text-sm text-slate-500 dark:text-slate-400">
            {value || 'Belum diatur'}
          </p>
        )}
      </div>
      {isEditing ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onSave}
            className="text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300"
          >
            Simpan
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="text-sm font-semibold text-slate-500 hover:underline"
          >
            Batal
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onEdit(field, value)}
          className="text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300"
        >
          Edit
        </button>
      )}
    </div>
  )
}

export default function ProfileSettings({
  accountType,
  isDark,
  toggleTheme,
  onLogout,
}) {
  const [initialState] = useState(readProfile)
  const [profile, setProfile] = useState(initialState.profile)
  const [activeTab, setActiveTab] = useState('profile')
  const [editingField, setEditingField] = useState('')
  const [draftValue, setDraftValue] = useState('')
  const [feedback, setFeedback] = useState({
    error: initialState.error,
    success: '',
  })
  const [password, setPassword] = useState({
    current: '',
    next: '',
    confirmation: '',
  })

  const beginEdit = (field, value) => {
    setFeedback({ error: '', success: '' })
    setEditingField(field)
    setDraftValue(value || '')
  }

  const saveProfileField = () => {
    setFeedback({ error: '', success: '' })
    const value = draftValue.trim()
    if (!value) {
      setFeedback({ error: 'Informasi ini wajib diisi.', success: '' })
      return
    }
    if (
      editingField === 'email' &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
    ) {
      setFeedback({ error: 'Format email tidak valid.', success: '' })
      return
    }

    let users
    let currentUser
    try {
      users = JSON.parse(localStorage.getItem('parkirTemuUsers') || '[]')
      currentUser = JSON.parse(localStorage.getItem('currentUser'))
      if (!Array.isArray(users)) throw new Error('Invalid accounts')
    } catch {
      setFeedback({ error: 'Data akun tidak dapat dibaca. Silakan coba lagi.', success: '' })
      return
    }

    const accountIndex = users.findIndex((user) => user.id === currentUser?.id)
    if (accountIndex < 0 || currentUser?.role !== accountType) {
      setFeedback({ error: 'Akun tidak ditemukan. Silakan masuk kembali.', success: '' })
      return
    }

    const normalizedValue = editingField === 'email' ? value.toLowerCase() : value
    if (
      editingField === 'email' &&
      users.some(
        (user) =>
          user.id !== currentUser.id &&
          String(user.email || '').toLowerCase() === normalizedValue,
      )
    ) {
      setFeedback({ error: 'Email sudah digunakan akun lain.', success: '' })
      return
    }

    const updatedAccount = {
      ...users[accountIndex],
      [editingField]: normalizedValue,
    }
    const updatedUsers = [...users]
    updatedUsers[accountIndex] = updatedAccount
    const updatedCurrentUser = {
      ...currentUser,
      [editingField]: normalizedValue,
    }

    try {
      localStorage.setItem('parkirTemuUsers', JSON.stringify(updatedUsers))
      localStorage.setItem('currentUser', JSON.stringify(updatedCurrentUser))
    } catch {
      setFeedback({ error: 'Perubahan akun gagal disimpan. Silakan coba lagi.', success: '' })
      return
    }

    setProfile((previous) => ({ ...previous, [editingField]: normalizedValue }))
    setEditingField('')
    setFeedback({ error: '', success: 'Perubahan berhasil disimpan.' })
    window.dispatchEvent(new Event('parkirTemuAuthChanged'))
  }

  const savePassword = (event) => {
    event.preventDefault()
    setFeedback({ error: '', success: '' })
    if (password.next.length < 8) {
      setFeedback({ error: 'Password baru minimal 8 karakter.', success: '' })
      return
    }
    if (password.next !== password.confirmation) {
      setFeedback({ error: 'Konfirmasi password baru tidak cocok.', success: '' })
      return
    }

    let users
    let currentUser
    try {
      users = JSON.parse(localStorage.getItem('parkirTemuUsers') || '[]')
      currentUser = JSON.parse(localStorage.getItem('currentUser'))
      if (!Array.isArray(users)) throw new Error('Invalid accounts')
    } catch {
      setFeedback({ error: 'Data akun tidak dapat dibaca. Silakan coba lagi.', success: '' })
      return
    }

    const accountIndex = users.findIndex((user) => user.id === currentUser?.id)
    if (accountIndex < 0 || currentUser?.role !== accountType) {
      setFeedback({ error: 'Akun tidak ditemukan. Silakan masuk kembali.', success: '' })
      return
    }
    if (users[accountIndex].password !== password.current) {
      setFeedback({ error: 'Password saat ini tidak sesuai.', success: '' })
      return
    }

    const updatedUsers = [...users]
    updatedUsers[accountIndex] = {
      ...users[accountIndex],
      password: password.next,
    }
    try {
      localStorage.setItem('parkirTemuUsers', JSON.stringify(updatedUsers))
    } catch {
      setFeedback({ error: 'Password gagal diperbarui. Silakan coba lagi.', success: '' })
      return
    }

    setPassword({ current: '', next: '', confirmation: '' })
    setFeedback({ error: '', success: 'Password berhasil diperbarui.' })
  }

  const tabs = [
    { id: 'profile', label: 'Profil' },
    { id: 'personal', label: 'Info Pribadi' },
    { id: 'security', label: 'Login & Keamanan' },
  ]

  return (
    <div>
      <div
        role="tablist"
        aria-label="Pengaturan profil"
        className="flex flex-wrap gap-6 border-b border-slate-200 dark:border-slate-700"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => {
              setActiveTab(tab.id)
              setEditingField('')
              setFeedback({ error: '', success: '' })
            }}
            className={`-mb-px border-b-2 px-1 py-3 text-sm font-semibold transition ${
              activeTab === tab.id
                ? 'border-teal-600 text-teal-700 dark:text-teal-300'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="max-w-3xl">
        {activeTab === 'profile' && (
          <section aria-label="Profil akun">
            <ProfileRow
              label="Nama"
              value={profile.name}
              field="name"
              editingField={editingField}
              draftValue={draftValue}
              onEdit={beginEdit}
              onChange={setDraftValue}
              onSave={saveProfileField}
              onCancel={() => setEditingField('')}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 py-5 dark:border-slate-700">
              <div>
                <p className="text-sm font-medium">Jenis akun</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {accountType === 'operator' ? 'Owner tempat parkir' : 'Pengguna'}
                </p>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'personal' && (
          <section aria-label="Informasi pribadi">
            <ProfileRow
              label="Email"
              value={profile.email}
              field="email"
              editingField={editingField}
              draftValue={draftValue}
              onEdit={beginEdit}
              onChange={setDraftValue}
              onSave={saveProfileField}
              onCancel={() => setEditingField('')}
            />
            <ProfileRow
              label="Nomor telepon"
              value={profile.phone}
              field="phone"
              editingField={editingField}
              draftValue={draftValue}
              onEdit={beginEdit}
              onChange={setDraftValue}
              onSave={saveProfileField}
              onCancel={() => setEditingField('')}
            />
          </section>
        )}

        {activeTab === 'security' && (
          <form onSubmit={savePassword} className="space-y-4 py-5">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Gunakan minimal 8 karakter untuk password baru.
            </p>
            <label className="block text-sm font-medium">
              Password saat ini
              <input
                type="password"
                autoComplete="current-password"
                value={password.current}
                onChange={(event) =>
                  setPassword((previous) => ({ ...previous, current: event.target.value }))
                }
                required
                className="mt-1 w-full max-w-lg rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
            <label className="block text-sm font-medium">
              Password baru
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={password.next}
                onChange={(event) =>
                  setPassword((previous) => ({ ...previous, next: event.target.value }))
                }
                required
                className="mt-1 w-full max-w-lg rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
            <label className="block text-sm font-medium">
              Konfirmasi password baru
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={password.confirmation}
                onChange={(event) =>
                  setPassword((previous) => ({
                    ...previous,
                    confirmation: event.target.value,
                  }))
                }
                required
                className="mt-1 w-full max-w-lg rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"
            >
              Perbarui Password
            </button>
          </form>
        )}

        {(feedback.error || feedback.success) && (
          <p
            role={feedback.error ? 'alert' : 'status'}
            className={`mt-4 text-sm ${
              feedback.error ? 'text-red-600' : 'text-emerald-600'
            }`}
          >
            {feedback.error || feedback.success}
          </p>
        )}

        <section className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5 dark:border-slate-700">
          <div>
            <h3 className="text-sm font-bold">Preferensi & sesi</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Atur tampilan atau keluar dari akun.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              onClick={toggleTheme}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold dark:border-slate-700"
            >
              {isDark ? 'Tema gelap aktif' : 'Aktifkan tema gelap'}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg bg-red-600 px-3 py-2 text-sm font-bold text-white hover:bg-red-700"
            >
              Keluar
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
