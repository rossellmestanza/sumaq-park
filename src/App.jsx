import { useEffect, useMemo, useRef, useState } from 'react'
import { BRAND, formatPrice } from './data/catalog'
import { useMenu } from './hooks/useMenu'
import { buildWhatsAppUrl, cartTotals } from './lib/whatsapp'
import InstallPrompt from './components/InstallPrompt'
import './App.css'

function DishImage({ src, alt }) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div className="dish-image dish-image--fallback" aria-hidden="true">
        <img src={BRAND.iconFuego} alt="" />
      </div>
    )
  }

  return (
    <img
      className="dish-image"
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  )
}

const emptyCustomer = {
  nombre: '',
  telefono: '',
  mesa: '',
  direccion: '',
}

function App() {
  const { menuItems, categories, loading } = useMenu()
  const [activeCategory, setActiveCategory] = useState('')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [qty, setQty] = useState(1)
  const [cart, setCart] = useState([])
  const [panel, setPanel] = useState(null) // cart | checkout | null
  const [orderType, setOrderType] = useState('mesa')
  const [customer, setCustomer] = useState(emptyCustomer)
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState({})
  const [scrolled, setScrolled] = useState(false)
  const sectionRefs = useRef({})
  const navRef = useRef(null)
  const chipRefs = useRef({})
  const suppressScroll = useRef(false)

  const { count: cartCount, total: cartTotal } = useMemo(
    () => cartTotals(cart),
    [cart],
  )

  useEffect(() => {
    if (categories.length && !activeCategory) {
      setActiveCategory(categories[0].id)
    }
  }, [categories, activeCategory])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return menuItems
    return menuItems.filter((item) => {
      const haystack = [
        item.nombre,
        item.descripcion,
        item.categoriaLabel,
        item.subcategoria,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [query, menuItems])

  const grouped = useMemo(() => {
    return categories
      .map((cat) => {
        const items = filtered.filter((item) => item.categoria === cat.id)
        if (!items.length) return null

        const bySub = new Map()
        for (const item of items) {
          const key = item.subcategoria || ''
          if (!bySub.has(key)) bySub.set(key, [])
          bySub.get(key).push(item)
        }

        return {
          ...cat,
          groups: [...bySub.entries()].map(([sub, dishes]) => ({
            sub,
            dishes,
          })),
        }
      })
      .filter(Boolean)
  }, [filtered, categories])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (query) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        if (suppressScroll.current) return
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)
        if (visible[0]?.target?.id) {
          const id = visible[0].target.id.replace('cat-', '')
          setActiveCategory(id)
        }
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: [0.15, 0.35, 0.6] },
    )

    categories.forEach((cat) => {
      const el = sectionRefs.current[cat.id]
      if (el) observer.observe(el)
    })

    return () => observer.disconnect()
  }, [query, grouped.length, categories])

  useEffect(() => {
    const chip = chipRefs.current[activeCategory]
    const nav = navRef.current
    if (!chip || !nav) return
    const left = chip.offsetLeft - nav.clientWidth / 2 + chip.clientWidth / 2
    nav.scrollTo({ left: Math.max(0, left), behavior: 'smooth' })
  }, [activeCategory])

  useEffect(() => {
    const open = selected || panel
    if (!open) {
      document.body.style.overflow = ''
      return undefined
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (selected) setSelected(null)
        else setPanel(null)
      }
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [selected, panel])

  const scrollToCategory = (id) => {
    setActiveCategory(id)
    setQuery('')
    suppressScroll.current = true
    const el = sectionRefs.current[id]
    if (el) {
      const offset = window.innerWidth < 720 ? 140 : 150
      const top = el.getBoundingClientRect().top + window.scrollY - offset
      window.scrollTo({ top, behavior: 'smooth' })
    }
    window.setTimeout(() => {
      suppressScroll.current = false
    }, 700)
  }

  const openDish = (dish) => {
    setSelected(dish)
    setQty(1)
  }

  const addToCart = (dish, amount = 1) => {
    setCart((prev) => {
      const found = prev.find((i) => i.id === dish.id)
      if (found) {
        return prev.map((i) =>
          i.id === dish.id ? { ...i, qty: i.qty + amount } : i,
        )
      }
      return [
        ...prev,
        {
          id: dish.id,
          nombre: dish.nombre,
          precio: dish.precio,
          imagen: dish.imagen,
          qty: amount,
        },
      ]
    })
  }

  const setItemQty = (id, next) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: next } : i))
        .filter((i) => i.qty > 0),
    )
  }

  const validateCheckout = () => {
    const next = {}
    if (!customer.nombre.trim()) next.nombre = 'Ingresa tu nombre'
    if (!customer.telefono.trim() || customer.telefono.trim().length < 6) {
      next.telefono = 'Ingresa un teléfono válido'
    }
    if (orderType === 'mesa' && !customer.mesa.trim()) {
      next.mesa = 'Indica el número de mesa'
    }
    if (orderType === 'delivery' && !customer.direccion.trim()) {
      next.direccion = 'Ingresa la dirección de entrega'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const sendWhatsApp = () => {
    if (!cart.length || !validateCheckout()) return
    const url = buildWhatsAppUrl({ cart, orderType, customer, note })
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="app">
      {loading && (
        <div className="menu-loading" aria-live="polite">
          Cargando carta…
        </div>
      )}
      <div
        className="atmosphere"
        aria-hidden="true"
        style={{ backgroundImage: `url(${BRAND.pattern})` }}
      />

      <header className={`topbar ${scrolled ? 'topbar--solid' : ''}`}>
        <img className="topbar__logo" src={BRAND.logo} alt={BRAND.name} />
        <div className="topbar__actions">
          <button
            type="button"
            className="topbar__cart"
            onClick={() => setPanel('cart')}
            aria-label={`Ver carrito, ${cartCount} productos`}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path
                fill="currentColor"
                d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM6.2 6l.3 2h12.9l-1.2 7H8.1L6.2 6Zm-1-3H2v2h2.3l3.6 12h11.4l2.1-11H5.5L5.2 3Z"
              />
            </svg>
            {cartCount > 0 && <i>{cartCount}</i>}
          </button>
        </div>
      </header>

      <section className="hero">
        <div
          className="hero__media"
          style={{ backgroundImage: `url(${BRAND.hero})` }}
        />
        <div className="hero__veil" />
        <img
          className="hero__deco hero__deco--anticucho"
          src={BRAND.iconAnticucho}
          alt=""
          aria-hidden="true"
        />
        <img
          className="hero__deco hero__deco--fuego"
          src={BRAND.iconFuego}
          alt=""
          aria-hidden="true"
        />
        <div className="hero__content">
          <img className="hero__brand" src={BRAND.logoPrincipal} alt={BRAND.name} />
          <p className="hero__slogan">{BRAND.slogan}</p>
          <p className="hero__meta">Carta digital · Pedidos por WhatsApp · Soles (S/)</p>
        </div>
      </section>

      <div className="controls">
        <label className="search">
          <span className="search__icon" aria-hidden="true">
            ⌕
          </span>
          <input
            type="search"
            placeholder="Buscar plato, combo o bebida…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Buscar en la carta"
          />
        </label>

        {!query && (
          <nav className="chips" ref={navRef} aria-label="Categorías">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                ref={(el) => {
                  chipRefs.current[cat.id] = el
                }}
                className={`chip ${activeCategory === cat.id ? 'chip--active' : ''}`}
                onClick={() => scrollToCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </nav>
        )}
      </div>

      <main className={`menu ${cartCount ? 'menu--cart-pad' : ''}`}>
        {grouped.length === 0 && (
          <p className="empty">No encontramos platos con “{query}”.</p>
        )}

        {grouped.map((section) => (
          <section
            key={section.id}
            id={`cat-${section.id}`}
            className="category"
            ref={(el) => {
              sectionRefs.current[section.id] = el
            }}
          >
            <header className="category__head">
              <img src={BRAND.iconFuego} alt="" className="category__mark" aria-hidden="true" />
              <h2>{section.label}</h2>
              <span>{section.groups.reduce((n, g) => n + g.dishes.length, 0)}</span>
            </header>

            {section.groups.map((group) => (
              <div key={`${section.id}-${group.sub || 'main'}`} className="subgroup">
                {group.sub && <h3 className="subgroup__title">{group.sub}</h3>}
                <ul className="dish-list">
                  {group.dishes.map((dish, i) => (
                    <li key={dish.id}>
                      <article
                        className="dish"
                        style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
                      >
                        <button
                          type="button"
                          className="dish__main"
                          onClick={() => openDish(dish)}
                        >
                          <DishImage src={dish.imagen} alt={dish.nombre} />
                          <div className="dish__body">
                            <div className="dish__row">
                              <h4>{dish.nombre}</h4>
                              <strong>{formatPrice(dish.precio)}</strong>
                            </div>
                            {dish.descripcion && (
                              <p className="dish__desc">{dish.descripcion}</p>
                            )}
                          </div>
                        </button>
                        <button
                          type="button"
                          className="dish__add"
                          onClick={() => addToCart(dish, 1)}
                          aria-label={`Agregar ${dish.nombre} al carrito`}
                        >
                          +
                        </button>
                      </article>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))}
      </main>

      <InstallPrompt />

      <footer className="footer">
        <img src={BRAND.logoCircular} alt="" className="footer__icon" />
        <div>
          <img className="footer__logo" src={BRAND.logoMark} alt={BRAND.name} />
          <p className="footer__slogan">{BRAND.slogan}</p>
          <p>{BRAND.address}</p>
          <p>{BRAND.hours}</p>
          <p>
            <a href={`https://wa.me/${BRAND.whatsapp}`} target="_blank" rel="noreferrer">
              WhatsApp {BRAND.phone}
            </a>
          </p>
        </div>
      </footer>

      {cartCount > 0 && panel !== 'cart' && panel !== 'checkout' && (
        <button
          type="button"
          className="cart-bar"
          onClick={() => setPanel('cart')}
        >
          <span>
            Ver carrito · {cartCount} {cartCount === 1 ? 'producto' : 'productos'}
          </span>
          <strong>{formatPrice(cartTotal)}</strong>
        </button>
      )}

      {selected && (
        <div
          className="modal-backdrop"
          onClick={() => setSelected(null)}
          role="presentation"
        >
          <article
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dish-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal__close"
              onClick={() => setSelected(null)}
              aria-label="Cerrar"
            >
              ×
            </button>
            <DishImage src={selected.imagen} alt={selected.nombre} />
            <div className="modal__body">
              <p className="modal__cat">
                {selected.categoriaLabel}
                {selected.subcategoria ? ` · ${selected.subcategoria}` : ''}
              </p>
              <h2 id="dish-title">{selected.nombre}</h2>
              {selected.descripcion && <p>{selected.descripcion}</p>}
              <p className="modal__price">{formatPrice(selected.precio)}</p>

              <div className="qty">
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Menos">
                  −
                </button>
                <span>{qty}</span>
                <button type="button" onClick={() => setQty((q) => q + 1)} aria-label="Más">
                  +
                </button>
              </div>

              <button
                type="button"
                className="btn btn--primary btn--block"
                onClick={() => {
                  addToCart(selected, qty)
                  setSelected(null)
                  setPanel('cart')
                }}
              >
                Agregar · {formatPrice(selected.precio * qty)}
              </button>
            </div>
          </article>
        </div>
      )}

      {panel && (
        <div
          className="modal-backdrop"
          onClick={() => setPanel(null)}
          role="presentation"
        >
          <aside
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={panel === 'cart' ? 'Carrito' : 'Confirmar pedido'}
            onClick={(e) => e.stopPropagation()}
          >
            <header className="sheet__head">
              <h2>{panel === 'cart' ? 'Tu carrito' : 'Confirmar pedido'}</h2>
              <button type="button" className="modal__close" onClick={() => setPanel(null)} aria-label="Cerrar">
                ×
              </button>
            </header>

            {panel === 'cart' && (
              <div className="sheet__body">
                {cart.length === 0 ? (
                  <p className="empty">Tu carrito está vacío.</p>
                ) : (
                  <ul className="cart-list">
                    {cart.map((item) => (
                      <li key={item.id} className="cart-item">
                        <DishImage src={item.imagen} alt={item.nombre} />
                        <div className="cart-item__body">
                          <h4>{item.nombre}</h4>
                          <p>{formatPrice(item.precio * item.qty)}</p>
                          <div className="qty qty--sm">
                            <button type="button" onClick={() => setItemQty(item.id, item.qty - 1)} aria-label="Menos">
                              −
                            </button>
                            <span>{item.qty}</span>
                            <button type="button" onClick={() => setItemQty(item.id, item.qty + 1)} aria-label="Más">
                              +
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {panel === 'checkout' && (
              <div className="sheet__body">
                <p className="field-label">¿Cómo deseas tu pedido?</p>
                <div className="order-types" role="radiogroup" aria-label="Tipo de pedido">
                  {[
                    { id: 'mesa', label: 'En mesa' },
                    { id: 'llevar', label: 'Para llevar' },
                    { id: 'delivery', label: 'Delivery' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={orderType === opt.id}
                      className={`order-type ${orderType === opt.id ? 'order-type--active' : ''}`}
                      onClick={() => {
                        setOrderType(opt.id)
                        setErrors({})
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <label className="field">
                  <span>Nombre</span>
                  <input
                    value={customer.nombre}
                    onChange={(e) =>
                      setCustomer((c) => ({ ...c, nombre: e.target.value }))
                    }
                    placeholder="Tu nombre"
                    autoComplete="name"
                  />
                  {errors.nombre && <em>{errors.nombre}</em>}
                </label>

                <label className="field">
                  <span>Teléfono</span>
                  <input
                    type="tel"
                    value={customer.telefono}
                    onChange={(e) =>
                      setCustomer((c) => ({ ...c, telefono: e.target.value }))
                    }
                    placeholder="Ej. 987654321"
                    autoComplete="tel"
                  />
                  {errors.telefono && <em>{errors.telefono}</em>}
                </label>

                {orderType === 'mesa' && (
                  <label className="field">
                    <span>Número de mesa</span>
                    <input
                      value={customer.mesa}
                      onChange={(e) =>
                        setCustomer((c) => ({ ...c, mesa: e.target.value }))
                      }
                      placeholder="Ej. 12"
                      inputMode="numeric"
                    />
                    {errors.mesa && <em>{errors.mesa}</em>}
                  </label>
                )}

                {orderType === 'delivery' && (
                  <label className="field">
                    <span>Dirección de entrega</span>
                    <textarea
                      value={customer.direccion}
                      onChange={(e) =>
                        setCustomer((c) => ({ ...c, direccion: e.target.value }))
                      }
                      placeholder="Calle, referencia, distrito…"
                      rows={3}
                    />
                    {errors.direccion && <em>{errors.direccion}</em>}
                  </label>
                )}

                <label className="field">
                  <span>Nota (opcional)</span>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Sin ají, punto de carne, etc."
                    rows={2}
                  />
                </label>

                <div className="checkout-summary">
                  <span>{cartCount} productos</span>
                  <strong>{formatPrice(cartTotal)}</strong>
                </div>
              </div>
            )}

            <footer className="sheet__foot">
              {panel === 'cart' && (
                <>
                  <div className="sheet__total">
                    <span>Total</span>
                    <strong>{formatPrice(cartTotal)}</strong>
                  </div>
                  <button
                    type="button"
                    className="btn btn--primary btn--block"
                    disabled={!cart.length}
                    onClick={() => setPanel('checkout')}
                  >
                    Continuar pedido
                  </button>
                </>
              )}

              {panel === 'checkout' && (
                <>
                  <button
                    type="button"
                    className="btn btn--ghost btn--block"
                    onClick={() => setPanel('cart')}
                  >
                    Volver al carrito
                  </button>
                  <button
                    type="button"
                    className="btn btn--whatsapp btn--block"
                    onClick={sendWhatsApp}
                  >
                    Enviar pedido por WhatsApp
                  </button>
                </>
              )}
            </footer>
          </aside>
        </div>
      )}
    </div>
  )
}

export default App
