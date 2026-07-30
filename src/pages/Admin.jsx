import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import CategoryField, { useCategoryOptions } from '../components/CategoryField'
import { BASE_CATEGORIES, BRAND, formatPrice } from '../data/catalog'
import './Admin.css'

const TOKEN_KEY = 'sumaq-admin-token'

async function uploadImageApi(token, file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('No se pudo leer el archivo'))
    reader.readAsDataURL(file)
  })
  const base64 = dataUrl.split(',')[1]
  const res = await fetch('/api/upload-image', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      filename: file.name,
      contentType: file.type,
      data: base64,
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'No se pudo subir la imagen')
  return data.url
}

function cloneMenu(menu) {
  return menu.map((item) => ({ ...item }))
}

export default function Admin() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) || '')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  const [menu, setMenu] = useState([])
  const [loadingMenu, setLoadingMenu] = useState(false)
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('TODAS')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploadingIndex, setUploadingIndex] = useState(null)

  const categories = useCategoryOptions(menu, BASE_CATEGORIES)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return menu
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => {
        if (categoryFilter !== 'TODAS' && item.categoria !== categoryFilter) {
          return false
        }
        if (!q) return true
        return [item.nombre, item.categoria, item.descripcion, item.imagen]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q)
      })
  }, [menu, query, categoryFilter])

  useEffect(() => {
    document.title = 'Admin | Sumaq Park'
  }, [])

  useEffect(() => {
    if (!token) return undefined
    let cancelled = false
    const load = async () => {
      setLoadingMenu(true)
      setError('')
      try {
        const res = await fetch('/api/menu')
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'No se pudo cargar la carta')
        if (!cancelled) setMenu(cloneMenu(data.menu))
      } catch (err) {
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setLoadingMenu(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [token])

  const login = async (e) => {
    e.preventDefault()
    setLoginError('')
    setLoggingIn(true)
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'No se pudo iniciar sesión')
      sessionStorage.setItem(TOKEN_KEY, data.token)
      setToken(data.token)
    } catch (err) {
      setLoginError(err.message)
    } finally {
      setLoggingIn(false)
    }
  }

  const logout = () => {
    sessionStorage.removeItem(TOKEN_KEY)
    setToken('')
  }

  const updateItem = (index, patch) => {
    setMenu((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    )
    setStatus('')
    setError('')
  }

  const handleImageUpload = async (index, file) => {
    if (!file || !token) return
    if (file.size > 2 * 1024 * 1024) {
      setError('La imagen no puede superar 2 MB')
      return
    }
    setUploadingIndex(index)
    setError('')
    setStatus('')
    try {
      const url = await uploadImageApi(token, file)
      updateItem(index, { imagen: url })
      setStatus('Imagen subida. Recuerda guardar en MongoDB.')
    } catch (err) {
      setError(err.message)
    } finally {
      setUploadingIndex(null)
    }
  }

  const removeItem = (index) => {
    if (!confirm('¿Eliminar este plato de la carta?')) return
    setMenu((prev) => prev.filter((_, i) => i !== index))
    setStatus('')
    setError('')
  }

  const addItem = () => {
    setMenu((prev) => [
      {
        categoria: categoryFilter === 'TODAS' ? 'CALDOS' : categoryFilter,
        subcategoria: null,
        nombre: 'NUEVO PLATO',
        descripcion: null,
        precio: 0,
        imagen: '',
      },
      ...prev,
    ])
    setQuery('NUEVO PLATO')
  }

  const save = async () => {
    setSaving(true)
    setError('')
    setStatus('')
    try {
      const res = await fetch('/api/save-menu', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ menu }),
      })
      const data = await res.json()
      if (!res.ok) {
        if (res.status === 401) logout()
        throw new Error(data.error || 'No se pudo guardar')
      }
      setStatus(data.message || 'Guardado correctamente')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (!token) {
    return (
      <div className="admin admin--login">
        <form className="admin-login" onSubmit={login}>
          <img src={BRAND.logoMark} alt={BRAND.name} className="admin-login__logo" />
          <h1>Panel admin</h1>
          <p>Edita precios e imágenes de la carta</p>
          <label>
            Usuario
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
          </label>
          <label>
            Contraseña
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          {loginError && <p className="admin-msg admin-msg--error">{loginError}</p>}
          <button type="submit" className="admin-btn admin-btn--primary" disabled={loggingIn}>
            {loggingIn ? 'Entrando…' : 'Entrar'}
          </button>
          <Link to="/" className="admin-back">
            Volver a la carta
          </Link>
        </form>
      </div>
    )
  }

  return (
    <div className="admin">
      <header className="admin-top">
        <div>
          <h1>Admin · Sumaq Park</h1>
          <p>{menu.length} platos · los cambios se guardan en MongoDB</p>
        </div>
        <div className="admin-top__actions">
          <Link to="/" className="admin-btn admin-btn--ghost">
            Ver carta
          </Link>
          <button type="button" className="admin-btn admin-btn--ghost" onClick={logout}>
            Salir
          </button>
          <button
            type="button"
            className="admin-btn admin-btn--primary"
            onClick={save}
            disabled={saving}
          >
            {saving ? 'Guardando…' : 'Guardar en MongoDB'}
          </button>
        </div>
      </header>

      <div className="admin-toolbar">
        <input
          className="admin-search"
          type="search"
          placeholder="Buscar plato…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="TODAS">Todas las categorías</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <button type="button" className="admin-btn admin-btn--ghost" onClick={addItem}>
          + Agregar plato
        </button>
      </div>

      {loadingMenu && <p className="admin-msg">Cargando carta…</p>}
      {status && <p className="admin-msg admin-msg--ok">{status}</p>}
      {error && <p className="admin-msg admin-msg--error">{error}</p>}

      <div className="admin-list">
        {filtered.map(({ item, index }) => (
          <article key={`${index}-${item.nombre}`} className="admin-card">
            <div className="admin-card__media">
              {item.imagen ? (
                <img src={item.imagen} alt="" referrerPolicy="no-referrer" />
              ) : (
                <div className="admin-card__empty">Sin imagen</div>
              )}
            </div>
            <div className="admin-card__fields">
              <label>
                Nombre
                <input
                  value={item.nombre || ''}
                  onChange={(e) => updateItem(index, { nombre: e.target.value })}
                />
              </label>
              <label>
                Categoría
                <CategoryField
                  value={item.categoria || ''}
                  options={categories}
                  onChange={(categoria) => updateItem(index, { categoria })}
                />
              </label>
              <label>
                Precio (S/)
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={item.precio ?? 0}
                  onChange={(e) =>
                    updateItem(index, { precio: Number(e.target.value) })
                  }
                />
              </label>
              <label className="admin-card__wide admin-card__image">
                Imagen
                <div className="admin-card__image-row">
                  <input
                    value={item.imagen || ''}
                    onChange={(e) => updateItem(index, { imagen: e.target.value })}
                    placeholder="URL de imagen o sube un archivo"
                  />
                  <label className="admin-card__upload">
                    {uploadingIndex === index ? 'Subiendo…' : 'Subir archivo'}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingIndex === index}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) handleImageUpload(index, file)
                        e.target.value = ''
                      }}
                    />
                  </label>
                </div>
              </label>
              <div className="admin-card__meta">
                <span>{formatPrice(item.precio)}</span>
                <button
                  type="button"
                  className="admin-btn admin-btn--danger"
                  onClick={() => removeItem(index)}
                >
                  Eliminar
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
