import { useMemo, useState } from 'react'

const NEW_OPTION = '__NUEVA__'

export default function CategoryField({ value, options, onChange }) {
  const inOptions = Boolean(value && options.includes(value))
  const [creating, setCreating] = useState(() => Boolean(value) && !inOptions)

  const showNewInput = creating

  const selectValue = showNewInput ? NEW_OPTION : value || ''

  return (
    <div className="category-field">
      <select
        value={selectValue}
        onChange={(e) => {
          const next = e.target.value
          if (next === NEW_OPTION) {
            setCreating(true)
            onChange('')
            return
          }
          setCreating(false)
          onChange(next)
        }}
      >
        <option value="" disabled>
          Seleccionar categoría…
        </option>
        {options.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
        <option value={NEW_OPTION}>+ Crear categoría nueva</option>
      </select>

      {showNewInput && (
        <input
          className="category-field__new"
          value={value || ''}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          placeholder="Ej. POSTRES, BEBIDAS…"
        />
      )}
    </div>
  )
}

export function useCategoryOptions(menu, baseCategories = []) {
  return useMemo(() => {
    const fromMenu = menu.map((i) => i.categoria).filter(Boolean)
    return [...new Set([...baseCategories, ...fromMenu])].sort()
  }, [menu, baseCategories])
}