import { useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

const MENU = [
  { id: 1, name: 'The Stark', description: 'Tomatsås, ost - Winter is coming', price: 95 },
  { id: 2, name: 'The Lannister', description: 'Skinka, guld som alltid betalar', price: 100 },
  { id: 3, name: 'The Targaryen', description: 'Skinka, champinjoner - Eld & Blod', price: 105 },
  { id: 4, name: 'Khaleesis Feast', description: 'Skinka, ananas - Mother of Dragons', price: 105 },
  { id: 5, name: 'Dothraki Rider', description: 'Kebabkött, lök, feferoni, orientdressing', price: 120 },
  { id: 6, name: 'The Wall', description: 'Inbakad med skinka - Night gathers', price: 115 },
  { id: 7, name: 'Iron Throne', description: 'Skinka, räkor, musslor, champinjoner - Rule them all', price: 125 },
  { id: 8, name: 'Garden of Highgarden', description: 'Ananas, champinjoner, lök, oliver, paprika', price: 110 },
  { id: 9, name: 'Greyjoy\'s Catch', description: 'Räkor, musslor - What is dead may never die', price: 120 },
  { id: 10, name: 'Wildfire', description: 'Kyckling, ananas, curry, currysås - Burn them all', price: 115 },
  { id: 11, name: 'The Night\'s Watch', description: 'Bacon, ägg, lök - And now my watch begins', price: 110 },
  { id: 12, name: 'King\'s Landing', description: 'Oxfilé, svamp, lök, bearnaisesås - Fit for a king', price: 135 },
]

function App() {
  const [selectedPizzas, setSelectedPizzas] = useState({})
  const [address, setAddress] = useState({
    name: '',
    street: '',
    city: '',
    phone: '',
  })
  const [orderSubmitted, setOrderSubmitted] = useState(false)
  const [orderId, setOrderId] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const handleQuantityChange = (pizzaId, quantity) => {
    setSelectedPizzas(prev => {
      if (quantity <= 0) {
        const { [pizzaId]: _, ...rest } = prev
        return rest
      }
      return { ...prev, [pizzaId]: quantity }
    })
  }

  const getQuantity = (pizzaId) => selectedPizzas[pizzaId] || 0

  const calculateTotal = () => {
    return Object.entries(selectedPizzas).reduce((total, [id, qty]) => {
      const pizza = MENU.find(p => p.id === parseInt(id))
      return total + (pizza ? pizza.price * qty : 0)
    }, 0)
  }

  const handleAddressChange = (field, value) => {
    setAddress(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (Object.keys(selectedPizzas).length === 0) {
      alert('Välj minst en pizza!')
      return
    }

    setSubmitting(true)

    const items = Object.entries(selectedPizzas).map(([id, quantity]) => {
      const pizza = MENU.find(p => p.id === parseInt(id))
      return {
        pizzaId: pizza.id,
        name: pizza.name,
        quantity,
        price: pizza.price
      }
    })

    const orderData = {
      customerName: address.name,
      street: address.street,
      city: address.city,
      phone: address.phone,
      items,
      total: calculateTotal()
    }

    try {
      const res = await fetch(`${API_URL}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
      })

      if (!res.ok) throw new Error('Failed to submit order')

      const order = await res.json()
      setOrderId(order._id)
      setOrderSubmitted(true)
    } catch (error) {
      alert('Could not submit order. Please try again.')
      console.error(error)
    } finally {
      setSubmitting(false)
    }
  }

  if (orderSubmitted) {
    return (
      <div className="container">
        <div className="confirmation">
          <h1>A Raven Has Been Sent!</h1>
          <p className="order-id-display">Order #{orderId?.slice(-6).toUpperCase()}</p>
          <h2>Ordersammanfattning</h2>
          <ul>
            {Object.entries(selectedPizzas).map(([id, qty]) => {
              const pizza = MENU.find(p => p.id === parseInt(id))
              return (
                <li key={id}>
                  {pizza.name} x {qty} - {pizza.price * qty} kr
                </li>
              )
            })}
          </ul>
          <p className="total">Totalt: {calculateTotal()} kr</p>
          <h2>Leveransadress</h2>
          <p>{address.name}</p>
          <p>{address.street}</p>
          <p>{address.city}</p>
          <p>Telefon: {address.phone}</p>
          <button onClick={() => { setOrderSubmitted(false); setSelectedPizzas({}); setOrderId(null); }}>
            Claim Another Throne
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="container">
      <h1>The Iron Pizzeria</h1>
      <p className="tagline">When you play the game of pizzas, you win or you starve.</p>
      <a href="/admin" className="admin-link">Staff Portal →</a>

      <section className="menu-section">
        <h2>Meny</h2>
        <table className="menu-table">
          <thead>
            <tr>
              <th>Pizza</th>
              <th>Innehåll</th>
              <th>Pris</th>
              <th>Antal</th>
            </tr>
          </thead>
          <tbody>
            {MENU.map(pizza => (
              <tr key={pizza.id} className={getQuantity(pizza.id) > 0 ? 'selected' : ''}>
                <td className="pizza-name">{pizza.name}</td>
                <td className="pizza-desc">{pizza.description}</td>
                <td className="pizza-price">{pizza.price} kr</td>
                <td className="pizza-qty">
                  <button
                    className="qty-btn"
                    onClick={() => handleQuantityChange(pizza.id, getQuantity(pizza.id) - 1)}
                  >
                    -
                  </button>
                  <span className="qty-value">{getQuantity(pizza.id)}</span>
                  <button
                    className="qty-btn"
                    onClick={() => handleQuantityChange(pizza.id, getQuantity(pizza.id) + 1)}
                  >
                    +
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {Object.keys(selectedPizzas).length > 0 && (
          <div className="order-total">
            Totalt: {calculateTotal()} kr
          </div>
        )}
      </section>

      <section className="address-section">
        <h2>Leveransadress</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Namn</label>
            <input
              type="text"
              id="name"
              value={address.name}
              onChange={(e) => handleAddressChange('name', e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="street">Gatuadress</label>
            <input
              type="text"
              id="street"
              value={address.street}
              onChange={(e) => handleAddressChange('street', e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="city">Stad</label>
            <input
              type="text"
              id="city"
              value={address.city}
              onChange={(e) => handleAddressChange('city', e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="phone">Telefon</label>
            <input
              type="tel"
              id="phone"
              value={address.phone}
              onChange={(e) => handleAddressChange('phone', e.target.value)}
              required
            />
          </div>
          <button type="submit" className="submit-btn" disabled={submitting}>
            {submitting ? 'Sending Raven...' : 'Send the Raven'}
          </button>
        </form>
      </section>
    </div>
  )
}

export default App
