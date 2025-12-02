import express from 'express';
import cors from 'cors';
import pg from 'pg';

const app = express();
const PORT = process.env.PORT || 3000;

// PostgreSQL Connection
const pool = new pg.Pool({
  host: process.env.PGHOST || 'localhost',
  port: process.env.PGPORT || 5432,
  database: process.env.PGDATABASE || 'pizzapp',
  user: process.env.PGUSER || 'pizzapp',
  password: process.env.PGPASSWORD || 'pizzappuser123',
});

// Initialize database
async function initDb() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        customer_name VARCHAR(255) NOT NULL,
        street VARCHAR(255) NOT NULL,
        city VARCHAR(255) NOT NULL,
        phone VARCHAR(50) NOT NULL,
        items JSONB NOT NULL,
        total DECIMAL(10,2) NOT NULL,
        status VARCHAR(50) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('Database initialized');
  } finally {
    client.release();
  }
}

// Middleware
app.use(cors());
app.use(express.json());

// Routes

// Health check
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'healthy' });
  } catch (error) {
    res.status(500).json({ status: 'unhealthy', error: error.message });
  }
});

// Create order
app.post('/api/orders', async (req, res) => {
  try {
    const { customerName, street, city, phone, items, total } = req.body;
    const result = await pool.query(
      `INSERT INTO orders (customer_name, street, city, phone, items, total)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [customerName, street, city, phone, JSON.stringify(items), total]
    );
    const order = result.rows[0];
    res.status(201).json({
      _id: order.id.toString(),
      customerName: order.customer_name,
      street: order.street,
      city: order.city,
      phone: order.phone,
      items: order.items,
      total: parseFloat(order.total),
      status: order.status,
      createdAt: order.created_at
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all orders (for admin)
app.get('/api/orders', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM orders ORDER BY created_at DESC');
    const orders = result.rows.map(order => ({
      _id: order.id.toString(),
      customerName: order.customer_name,
      street: order.street,
      city: order.city,
      phone: order.phone,
      items: order.items,
      total: parseFloat(order.total),
      status: order.status,
      createdAt: order.created_at
    }));
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single order
app.get('/api/orders/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM orders WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    const order = result.rows[0];
    res.json({
      _id: order.id.toString(),
      customerName: order.customer_name,
      street: order.street,
      city: order.city,
      phone: order.phone,
      items: order.items,
      total: parseFloat(order.total),
      status: order.status,
      createdAt: order.created_at
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update order status
app.patch('/api/orders/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const result = await pool.query(
      'UPDATE orders SET status = $1 WHERE id = $2 RETURNING *',
      [status, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    const order = result.rows[0];
    res.json({
      _id: order.id.toString(),
      customerName: order.customer_name,
      street: order.street,
      city: order.city,
      phone: order.phone,
      items: order.items,
      total: parseFloat(order.total),
      status: order.status,
      createdAt: order.created_at
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete order
app.delete('/api/orders/:id', async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM orders WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json({ message: 'Order deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start server
initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
