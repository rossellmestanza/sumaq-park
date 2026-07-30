import { useCallback, useEffect, useState } from 'react'
import { buildMenuCatalog, fallbackCatalog } from '../data/catalog'

export function useMenu() {
  const [menuItems, setMenuItems] = useState(fallbackCatalog.menuItems)
  const [categories, setCategories] = useState(fallbackCatalog.categories)
  const [loading, setLoading] = useState(true)
  const [source, setSource] = useState('fallback')

  const applyMenu = useCallback((rawMenu, nextSource) => {
    const catalog = buildMenuCatalog(rawMenu)
    setMenuItems(catalog.menuItems)
    setCategories(catalog.categories)
    setSource(nextSource)
  }, [])

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/menu')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'No se pudo cargar la carta')
      applyMenu(data.menu, data.source || 'mongodb')
    } catch {
      setMenuItems(fallbackCatalog.menuItems)
      setCategories(fallbackCatalog.categories)
      setSource('fallback')
    } finally {
      setLoading(false)
    }
  }, [applyMenu])

  useEffect(() => {
    reload()
  }, [reload])

  return { menuItems, categories, loading, source, reload }
}
