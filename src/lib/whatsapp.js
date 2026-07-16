import { BRAND, formatPrice } from '../data/catalog'

const ORDER_LABELS = {
  mesa: 'Para comer en mesa',
  llevar: 'Para llevar',
  delivery: 'Delivery',
}

export function buildWhatsAppUrl({ cart, orderType, customer, note }) {
  const lines = [
    `*Pedido ${BRAND.name}*`,
    '',
    `*Tipo:* ${ORDER_LABELS[orderType] || orderType}`,
  ]

  if (orderType === 'mesa') {
    lines.push(`*Mesa:* ${customer.mesa}`)
  }
  if (orderType === 'delivery') {
    lines.push(`*Dirección:* ${customer.direccion}`)
  }

  lines.push(
    `*Nombre:* ${customer.nombre}`,
    `*Teléfono:* ${customer.telefono}`,
    '',
    '*Detalle:*',
  )

  let total = 0
  for (const item of cart) {
    const subtotal = item.precio * item.qty
    total += subtotal
    lines.push(
      `• ${item.qty}x ${item.nombre} — ${formatPrice(subtotal)}`,
    )
  }

  lines.push('', `*Total:* ${formatPrice(total)}`)

  if (note?.trim()) {
    lines.push('', `*Nota:* ${note.trim()}`)
  }

  const text = encodeURIComponent(lines.join('\n'))
  return `https://wa.me/${BRAND.whatsapp}?text=${text}`
}

export function cartTotals(cart) {
  const count = cart.reduce((n, i) => n + i.qty, 0)
  const total = cart.reduce((n, i) => n + i.precio * i.qty, 0)
  return { count, total }
}
