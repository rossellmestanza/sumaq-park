import fallbackMenu from './menu.json'

const CATEGORY_LABELS = {
  PICARONES: 'Picarones',
  MAZAMORRAS: 'Mazamorras',
  'PONCHE DE MANÍ': 'Ponche de maní',
  ANTICUCHOS: 'Anticuchos',
  'ANTOJITOS CRIOLLOS': 'Antojitos criollos',
  SANDWICHS: 'Sándwiches',
  TAMALES: 'Tamales',
  'MONDONGO ESPECIAL': 'Mondongo especial',
  CALDOS: 'Caldos',
  GUARNCIONES: 'Guarniciones',
  COMBOS: 'Combos',
  PARRILLAS: 'Parrillas',
  CORTES: 'Cortes',
  'POLLO A LA BRASA': 'Pollo a la brasa',
  PIZZAS: 'Pizzas',
  PASTAS: 'Pastas',
  LASAGÑA: 'Lasaña',
  'LASAGÍA': 'Lasaña',
  REFRESCANTES: 'Refrescantes',
  CALIENTES: 'Calientes',
  CALIENTITOS: 'Calientitos',
  COCTELES: 'Cócteles',
  CERVEZAS: 'Cervezas',
  VINOS: 'Vinos',
}

const CATEGORY_ORDER = [
  'ANTICUCHOS',
  'ANTOJITOS CRIOLLOS',
  'PARRILLAS',
  'CORTES',
  'COMBOS',
  'POLLO A LA BRASA',
  'CALDOS',
  'PIZZAS',
  'PASTAS',
  'LASAGÑA',
  'SANDWICHS',
  'TAMALES',
  'MONDONGO ESPECIAL',
  'GUARNCIONES',
  'PICARONES',
  'MAZAMORRAS',
  'PONCHE DE MANÍ',
  'REFRESCANTES',
  'CALIENTES',
  'CALIENTITOS',
  'COCTELES',
  'CERVEZAS',
  'VINOS',
]

function titleCase(text) {
  if (!text) return ''
  return text
    .toLowerCase()
    .replace(/(^|[\s(/+-])([a-záéíóúñü])/g, (_, sep, ch) => sep + ch.toUpperCase())
}

function formatSubcategory(sub) {
  if (!sub) return null
  return titleCase(sub)
}

export function formatPrice(value) {
  if (value == null || Number.isNaN(Number(value))) return '—'
  const n = Number(value)
  const formatted = n.toLocaleString('es-PE', {
    minimumFractionDigits: n % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })
  return `S/ ${formatted}`
}

export function buildMenuCatalog(rawMenu) {
  const menuItems = rawMenu
    .filter((item) => String(item.nombre || '').trim())
    .map((item, index) => {
    const categoria = (item.categoria || 'OTROS').replace(/\s+/g, ' ').trim()
    const nombre =
      item.nombre?.trim() ||
      item.descripcion?.split(/[,.]/)[0]?.trim() ||
      CATEGORY_LABELS[categoria] ||
      categoria

    return {
      id: `plato-${index + 1}`,
      categoria,
      categoriaLabel: CATEGORY_LABELS[categoria] || titleCase(categoria),
      subcategoria: formatSubcategory(item.subcategoria),
      nombre: titleCase(nombre),
      descripcion: item.descripcion?.trim() || null,
      precio: item.precio,
      imagen: item.imagen || null,
    }
  })

  const presentCategories = [...new Set(menuItems.map((i) => i.categoria))]
  const categories = [
    ...CATEGORY_ORDER.filter((c) => presentCategories.includes(c)),
    ...presentCategories.filter((c) => !CATEGORY_ORDER.includes(c)),
  ].map((id) => ({
    id,
    label: CATEGORY_LABELS[id] || titleCase(id),
  }))

  return { menuItems, categories }
}

export const fallbackCatalog = buildMenuCatalog(fallbackMenu)

export const BASE_CATEGORIES = CATEGORY_ORDER

export const BRAND = {
  name: 'Sumaq Park',
  slogan: 'ANTICUCHOS, PICARONES Y PARRILLAS',
  tagline: 'Tradición peruana en Huancayo',
  phone: '+51 971 717 108',
  whatsapp: '51971717108',
  email: 'sumaq.park@gmail.com',
  address: 'Av. Argentina, Huancayo',
  hours: 'Lun–Sáb 12:00–23:30 · Dom 09:00–22:30',
  logo: '/brand/assets/logo-principal-slogan.png',
  logoPrincipal: '/brand/assets/logo-principal.png',
  logoMark: '/brand/assets/logo-secundario.png',
  logoCircular: '/brand/assets/logo-circular.png',
  iconAnticucho: '/brand/assets/icon-anticucho.png',
  iconFuego: '/brand/assets/icon-fuego.png',
  pattern: '/brand/assets/pattern-rombos.svg',
  hero: '/brand/assets/logo-ambiente.jpg',
  colors: {
    beige: '#F2EBDF',
    burgundy: '#6D1831',
    fire: '#DA6B41',
    magenta: '#991C46',
    corn: '#EEC481',
    gold: '#F7B454',
  },
}
