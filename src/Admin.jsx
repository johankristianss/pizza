import { useState, useEffect } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

const STATUS_LABELS = {
  pending: 'Väntar',
  preparing: 'Tillagas',
  ready: 'Klar för hämtning',
  delivered: 'Levererad'
}

const STATUS_COLORS = {
  pending: '#c9a227',
  preparing: '#ff6b35',
  ready: '#4ecdc4',
  delivered: '#2e7d32'
}

function Admin() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchOrders = async () => {
    try {
      const res = await fetch(`${API_URL}/api/orders`)
      if (!res.ok) throw new Error('Failed to fetch orders')
      const data = await res.json()
      setOrders(data)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
    const interval = setInterval(fetchOrders, 10000) // Refresh every 10s
    return () => clearInterval(interval)
  }, [])

  const updateStatus = async (orderId, newStatus) => {
    try {
      const res = await fetch(`${API_URL}/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      })
      if (!res.ok) throw new Error('Failed to update status')
      fetchOrders()
    } catch (err) {
      alert('Could not update status: ' + err.message)
    }
  }

  const deleteOrder = async (orderId) => {
    if (!confirm('Are you sure you want to delete this order?')) return
    try {
      const res = await fetch(`${API_URL}/api/orders/${orderId}`, {
        method: 'DELETE'
      })
      if (!res.ok) throw new Error('Failed to delete order')
      fetchOrders()
    } catch (err) {
      alert('Could not delete order: ' + err.message)
    }
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('sv-SE')
  }

  if (loading) {
    return (
      <div className="admin-container">
        <h1>Loading orders...</h1>
      </div>
    )
  }

  return (
    <div className="admin-container">
      <header className="admin-header">
        <h1>The Iron Pizzeria - Orders</h1>
        <p className="tagline">"A Lannister always pays his delivery fee"</p>
        <a href="/" className="back-link">← Back to Menu</a>
      </header>

      {error && <div className="error-message">Error: {error}</div>}

      <div className="orders-summary">
        <div className="stat-card">
          <span className="stat-number">{orders.length}</span>
          <span className="stat-label">Total Orders</span>
        </div>
        <div className="stat-card">
          <span className="stat-number">{orders.filter(o => o.status === 'pending').length}</span>
          <span className="stat-label">Pending</span>
        </div>
        <div className="stat-card">
          <span className="stat-number">{orders.filter(o => o.status === 'preparing').length}</span>
          <span className="stat-label">Preparing</span>
        </div>
        <div className="stat-card">
          <span className="stat-number">{orders.reduce((sum, o) => sum + o.total, 0)} kr</span>
          <span className="stat-label">Total Revenue</span>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="no-orders">
          <p>No orders yet. The ravens are silent.</p>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map(order => (
            <div key={order._id} className="order-card">
              <div className="order-header">
                <span className="order-id">#{order._id.slice(-6).toUpperCase()}</span>
                <span
                  className="order-status"
                  style={{ backgroundColor: STATUS_COLORS[order.status] }}
                >
                  {STATUS_LABELS[order.status]}
                </span>
              </div>

              <div className="order-customer">
                <strong>{order.customerName}</strong>
                <p>{order.street}, {order.city}</p>
                <p>Tel: {order.phone}</p>
              </div>

              <div className="order-items">
                <h4>Items:</h4>
                <ul>
                  {order.items.map((item, idx) => (
                    <li key={idx}>
                      {item.name} x {item.quantity} - {item.price * item.quantity} kr
                    </li>
                  ))}
                </ul>
                <div className="order-total">Total: {order.total} kr</div>
              </div>

              <div className="order-time">
                Ordered: {formatDate(order.createdAt)}
              </div>

              <div className="order-actions">
                <select
                  value={order.status}
                  onChange={(e) => updateStatus(order._id, e.target.value)}
                >
                  <option value="pending">Väntar</option>
                  <option value="preparing">Tillagas</option>
                  <option value="ready">Klar</option>
                  <option value="delivered">Levererad</option>
                </select>
                <button
                  className="delete-btn"
                  onClick={() => deleteOrder(order._id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Admin
