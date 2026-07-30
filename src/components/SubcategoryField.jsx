import { useMemo, useState } from 'react'

const NEW_OPTION = '__NUEVA__'
const NONE_OPTION = ''

export default function SubcategoryField({ value, options, onChange, disabled }) {
  const inOptions = Boolean(value && options.includes(value))
  const [creating, setCreating] = useState(() => Boolean(value) && !inOptions)

  const showNewInput = creating
  const selectValue = showNewInput ? NEW_OPTION : value || NONE_OPTION

  return (
    <div className="category-field">
      <select
        value={selectValue}
        disabled={disabled}
        onChange={(e) => {
          const next = e.target.value
          if (next === NEW_OPTION) {
            setCreating(true)
            onChange(null)
            return
          }
          setCreating(false)
          onChange(next || null)
        }}
      >
        <option value={NONE_OPTION}>Sin subcategoría</option>
        {options.map((sub) => (
          <option key={sub} value={sub}>
            {sub}
          </option>
        ))}
        <option value={NEW_OPTION}>+ Crear subcategoría nueva</option>
      </select>

      {showNewInput && (
        <input
          className="category-field__new"
          value={value || ''}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value.toUpperCase() || null)}
          placeholder="Ej. CLÁSICOS, NACIONALES…"
        />
      )}
    </div>
  )
}

export function useSubcategoryOptions(menu, categoria) {
  return useMemo(() => {
    if (!categoria) return []
    const subs = menu
      .filter((item) => item.categoria === categoria && item.subcategoria)
      .map((item) => String(item.subcategoria).trim())
    return [...new Set(subs)].sort()
  }, [menu, categoria])
}

export function menuForSave(menu) {
  return menu.filter((item) => String(item.nombre || '').trim())
}
