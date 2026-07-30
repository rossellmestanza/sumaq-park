import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import CategoryField, { useCategoryOptions } from '../components/CategoryField'
import SubcategoryField, {
  menuForSave,
  useSubcategoryOptions,
} from '../components/SubcategoryField'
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

function AdminDishCard({
  item,
  index,
  categories,
  menu,
  uploadingIndex,
  onUpdate,
  onRemove,
  onImageUpload,
}) {
  const subcategories = useSubcategoryOptions(menu, item.categoria)
  const isDraft = !String(item.nombre || '').trim()

  return (
    <article className={`admin-card${isDraft ? ' admin-card--draft' : ''}`}>
      <div className="admin-card__media">
        {item.imagen ? (
          <img src={item.imagen} alt="" referrerPolicy="no-referrer" />
        ) : (
          <div className="admin-card__empty">Sin imagen</div>
        )}
      </div>
      <div className="admin-card__fields">
        {isDraft && <p className="admin-card__hint">Escribe el nombre para guardar el plato.</p>}
        <label>
          Nombre
          <input
            value={item.nombre || ''}
            onChange={(e) => onUpdate(index, { nombre: e.target.value })}
            placeholder="Nombre del plato"
          />
        </label>
        <label>
          Categoría
          <CategoryField
            value={item.categoria || ''}
            options={categories}
            onChange={(categoria) =>
              onUpdate(index, {
                categoria,
                subcategoria: null,
              })
            }
          />
        </label>
        <label>
          Subcategoría
          <SubcategoryField
            value={item.subcategoria || ''}
            options={subcategories}
            disabled={!item.categoria}
            onChange={(subcategoria) => onUpdate(index, { subcategoria })}
          />
        </label>
        <label>
          Precio (S/)
          <input
            type="number"
            min="0"
            step="0.1"
            value={item.precio ?? 0}
            onChange={(e) => onUpdate(index, { precio: Number(e.target.value) })}
          />
        </label>
        <label className="admin-card__wide admin-card__image">
          Imagen
          <div className="admin-card__image-row">
            <input
              value={item.imagen || ''}
              onChange={(e) => onUpdate(index, { imagen: e.target.value })}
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
                  if (file) onImageUpload(index, file)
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
            onClick={() => onRemove(index)}
          >
            Eliminar
          </button>
        </div>
      </div>
    </article>
  )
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

  const menuLoadedRef = useRef(false)
  const saveTimeoutRef = useRef(null)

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
        if (!cancelled) {
          setMenu(cloneMenu(data.menu))
          menuLoadedRef.current = true
        }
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

  const persistMenu = useCallback(
    async (nextMenu) => {
      if (!token) return
      const validMenu = menuForSave(nextMenu)
      setSaving(true)
      setError('')
      try {
        const res = await fetch('/api/save-menu', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ menu: validMenu }),
        })
        const data = await res.json()
        if (!res.ok) {
          if (res.status === 401) logout()
          throw new Error(data.error || 'No se pudo guardar')
        }
        setStatus('Guardado')
        window.setTimeout(() => setStatus(''), 2000)
      } catch (err) {
        setError(err.message)
      } finally {
        setSaving(false)
      }
    },
    [token],
  )

  const scheduleSave = useCallback(
    (nextMenu) => {
      if (!menuLoadedRef.current) return
      if (!menuForSave(nextMenu).length) return
      clearTimeout(saveTimeoutRef.current)
      saveTimeoutRef.current = window.setTimeout(() => {
        persistMenu(nextMenu)
      }, 800)
    },
    [persistMenu],
  )

  useEffect(
    () => () => {
      clearTimeout(saveTimeoutRef.current)
    },
    [],
  )

  const updateItem = (index, patch) => {
    setMenu((prev) => {
      const next = prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
      scheduleSave(next)
      return next
    })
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
    } catch (err) {
      setError(err.message)
    } finally {
      setUploadingIndex(null)
    }
  }

  const removeItem = (index) => {
    if (!confirm('¿Eliminar este plato de la carta?')) return
    setMenu((prev) => {
      const next = prev.filter((_, i) => i !== index)
      scheduleSave(next)
      return next
    })
    setStatus('')
    setError('')
  }

  const addItem = () => {
    setMenu((prev) => [
      {
        categoria: categoryFilter === 'TODAS' ? 'CALDOS' : categoryFilter,
        subcategoria: null,
        nombre: '',
        descripcion: null,
        precio: 0,
        imagen: '',
      },
      ...prev,
    ])
    setStatus('')
    setError('')
  }

  const save = () => {
    clearTimeout(saveTimeoutRef.current)
    persistMenu(menu)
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
          <p>
            {menu.length} platos
            {saving ? ' · Guardando…' : ''}
          </p>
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
            {saving ? 'Guardando…' : 'Guardar'}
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
          <AdminDishCard
            key={index}
            item={item}
            index={index}
            categories={categories}
            menu={menu}
            uploadingIndex={uploadingIndex}
            onUpdate={updateItem}
            onRemove={removeItem}
            onImageUpload={handleImageUpload}
          />
        ))}
      </div>
    </div>
  )
}
