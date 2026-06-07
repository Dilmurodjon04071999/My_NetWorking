import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: process.env.PGPORT || 5432,
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'postgres',
  database: process.env.PGDATABASE || 'clothing_store'
});

// Test connection and print info
pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client:', err);
});

// Ensure database tables exist
export async function initDb() {
  // 1. Connect to default 'postgres' database to check/create target database
  const clientPostgres = new pg.Client({
    host: process.env.PGHOST || 'localhost',
    port: process.env.PGPORT || 5432,
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || 'postgres',
    database: 'postgres'
  });

  try {
    await clientPostgres.connect();
    const dbName = process.env.PGDATABASE || 'clothing_store';
    const { rows } = await clientPostgres.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    
    if (rows.length === 0) {
      console.log(`Database "${dbName}" does not exist. Creating...`);
      await clientPostgres.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Database "${dbName}" created successfully.`);
    }
  } catch (err) {
    console.error("Error checking/creating database:", err);
  } finally {
    await clientPostgres.end();
  }

  // 2. Now connect to the target database and initialize tables
  const client = await pool.connect();
  try {
    // Create users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL
      )
    `);

    // Create products table
    await client.query(`
      CREATE TABLE IF NOT EXISTS products (
        id VARCHAR(50) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(10, 2) NOT NULL,
        category VARCHAR(50) NOT NULL,
        image VARCHAR(255),
        stock INT NOT NULL DEFAULT 0,
        rating DECIMAL(3, 1) NOT NULL DEFAULT 5.0
      )
    `);

    // Create orders table
    await client.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id VARCHAR(50) PRIMARY KEY,
        user_id VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
        total DECIMAL(10, 2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create order_items table
    await client.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY,
        order_id VARCHAR(50) REFERENCES orders(id) ON DELETE CASCADE,
        product_id VARCHAR(50) REFERENCES products(id) ON DELETE SET NULL,
        quantity INT NOT NULL,
        price DECIMAL(10, 2) NOT NULL
      )
    `);

    // Check if products table is empty
    const { rows } = await client.query('SELECT COUNT(*) FROM products');
    if (parseInt(rows[0].count) === 0) {
      const defaultProducts = [
        {
          id: "prod_1",
          title: "Over-Sized Essential Hoodie",
          description: "A premium heavyweight cotton hoodie designed for comfort. Features dropped shoulders, a double-lined hood, and a ribbed kangaroo pocket.",
          price: 79.99,
          category: "Streetwear",
          image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600&auto=format&fit=crop&q=80",
          stock: 25,
          rating: 4.8
        },
        {
          id: "prod_2",
          title: "Classic Urban Leather Jacket",
          description: "Crafted from soft grain faux leather. Featuring asymmetric zip closure, metal snaps, and zippered cuffs for a bold streetwear style.",
          price: 149.99,
          category: "Outerwear",
          image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600&auto=format&fit=crop&q=80",
          stock: 12,
          rating: 4.9
        },
        {
          id: "prod_3",
          title: "Minimalist Graphic Tee",
          description: "Super soft 100% organic cotton tee with a clean boxy silhouette and a subtle modern chest graphic. Pre-shrunk for the perfect fit.",
          price: 34.99,
          category: "Streetwear",
          image: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=600&auto=format&fit=crop&q=80",
          stock: 50,
          rating: 4.6
        },
        {
          id: "prod_4",
          title: "Relaxed Fit Cargo Denim",
          description: "Relaxed fit denim trousers made from durable selvedge cotton. Equipped with large cargo side pockets and utility strap styling.",
          price: 89.99,
          category: "Streetwear",
          image: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=600&auto=format&fit=crop&q=80",
          stock: 18,
          rating: 4.5
        },
        {
          id: "prod_5",
          title: "Apex Tech Runner Sneakers",
          description: "High-performance lifestyle trainers. Breathable knit upper, shock-absorbing midsole, and futuristic accent detailing.",
          price: 120.00,
          category: "Activewear",
          image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600&auto=format&fit=crop&q=80",
          stock: 15,
          rating: 4.7
        },
        {
          id: "prod_6",
          title: "Neon Cyberpunk Windbreaker",
          description: "Ultralight water-resistant shell jacket featuring high-visibility neon accents, adjustable toggle hood, and storm flaps.",
          price: 95.00,
          category: "Outerwear",
          image: "https://images.unsplash.com/photo-1548883354-7622d03aca27?w=600&auto=format&fit=crop&q=80",
          stock: 8,
          rating: 4.8
        },
        {
          id: "prod_7",
          title: "Ribbed Merino Wool Beanie",
          description: "Keep warm with this premium soft Merino wool beanie. Naturally moisture-wicking and incredibly comfortable.",
          price: 24.99,
          category: "Accessories",
          image: "https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?w=600&auto=format&fit=crop&q=80",
          stock: 40,
          rating: 4.4
        },
        {
          id: "prod_8",
          title: "All-Weather Commuter Backpack",
          description: "Waterproof roll-top canvas backpack with a padded laptop compartment and magnetic buckle closures.",
          price: 110.00,
          category: "Accessories",
          image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&auto=format&fit=crop&q=80",
          stock: 14,
          rating: 4.9
        }
      ];

      for (const p of defaultProducts) {
        await client.query(`
          INSERT INTO products (id, title, description, price, category, image, stock, rating)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `, [p.id, p.title, p.description, p.price, p.category, p.image, p.stock, p.rating]);
      }
      console.log("Default products initialized in PostgreSQL database.");
    }
  } catch (err) {
    console.error("Database initialization error:", err);
    throw err;
  } finally {
    client.release();
  }
}

// User Helpers
export async function getUserByEmail(email) {
  const { rows } = await pool.query('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email]);
  return rows[0] || null;
}

export async function createUser({ id, name, email, password, role }) {
  const { rows } = await pool.query(`
    INSERT INTO users (id, name, email, password, role)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, name, email, role
  `, [id, name, email.toLowerCase(), password, role]);
  return rows[0];
}

// Product Helpers
export async function getProducts() {
  const { rows } = await pool.query('SELECT * FROM products ORDER BY id ASC');
  // Convert price and rating decimal strings to floats for JavaScript
  return rows.map(r => ({
    ...r,
    price: parseFloat(r.price),
    rating: parseFloat(r.rating)
  }));
}

export async function getProductById(id) {
  const { rows } = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
  if (!rows[0]) return null;
  return {
    ...rows[0],
    price: parseFloat(rows[0].price),
    rating: parseFloat(rows[0].rating)
  };
}

export async function createProduct({ id, title, description, price, category, image, stock }) {
  const { rows } = await pool.query(`
    INSERT INTO products (id, title, description, price, category, image, stock, rating)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *
  `, [id, title, description || '', price, category, image || null, stock || 0, 5.0]);
  
  return {
    ...rows[0],
    price: parseFloat(rows[0].price),
    rating: parseFloat(rows[0].rating)
  };
}

export async function updateProduct(id, updates) {
  // Get existing first
  const existing = await getProductById(id);
  if (!existing) return null;

  const title = updates.title !== undefined ? updates.title : existing.title;
  const description = updates.description !== undefined ? updates.description : existing.description;
  const price = updates.price !== undefined ? parseFloat(updates.price) : existing.price;
  const category = updates.category !== undefined ? updates.category : existing.category;
  const image = updates.image !== undefined ? updates.image : existing.image;
  const stock = updates.stock !== undefined ? parseInt(updates.stock) : existing.stock;

  const { rows } = await pool.query(`
    UPDATE products
    SET title = $1, description = $2, price = $3, category = $4, image = $5, stock = $6
    WHERE id = $7
    RETURNING *
  `, [title, description, price, category, image, stock, id]);

  return {
    ...rows[0],
    price: parseFloat(rows[0].price),
    rating: parseFloat(rows[0].rating)
  };
}

export async function deleteProduct(id) {
  const { rowCount } = await pool.query('DELETE FROM products WHERE id = $1', [id]);
  return rowCount > 0;
}

// Transactional Checkout Helper
export async function processCheckout(userId, orderId, cart) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let receiptItems = [];
    let grandTotal = 0;

    for (const item of cart) {
      // Lock row FOR UPDATE to prevent race conditions on stock levels
      const { rows } = await client.query('SELECT * FROM products WHERE id = $1 FOR UPDATE', [item.id]);
      const product = rows[0];

      if (!product) {
        throw new Error(`Product with ID ${item.id} no longer exists.`);
      }

      if (product.stock < item.quantity) {
        throw new Error(`Insufficient stock for "${product.title}". Only ${product.stock} units left.`);
      }

      const price = parseFloat(product.price);
      // Deduct stock
      await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [item.quantity, item.id]);
      
      grandTotal += price * item.quantity;
      receiptItems.push({
        id: product.id,
        title: product.title,
        price: price,
        quantity: item.quantity
      });
    }

    // Save order in orders table
    await client.query(
      'INSERT INTO orders (id, user_id, total) VALUES ($1, $2, $3)',
      [orderId, userId, grandTotal]
    );

    // Save order items in order_items table
    for (const item of receiptItems) {
      await client.query(
        'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1, $2, $3, $4)',
        [orderId, item.id, item.quantity, item.price]
      );
    }

    await client.query('COMMIT');
    return {
      items: receiptItems,
      total: parseFloat(grandTotal.toFixed(2))
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Get user orders helper
export async function getUserOrders(userId) {
  const { rows: orderRows } = await pool.query(
    'SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  );
  
  const orders = [];
  for (const order of orderRows) {
    const { rows: itemRows } = await pool.query(
      `SELECT oi.*, p.title, p.image 
       FROM order_items oi 
       LEFT JOIN products p ON oi.product_id = p.id 
       WHERE oi.order_id = $1`,
      [order.id]
    );
    orders.push({
      ...order,
      total: parseFloat(order.total),
      items: itemRows.map(i => ({
        ...i,
        price: parseFloat(i.price)
      }))
    });
  }
  return orders;
}

// Get all orders helper (Admin)
export async function getAllOrders() {
  const { rows: orderRows } = await pool.query(
    `SELECT o.*, u.name as customer_name, u.email as customer_email 
     FROM orders o 
     LEFT JOIN users u ON o.user_id = u.id 
     ORDER BY o.created_at DESC`
  );
  
  const orders = [];
  for (const order of orderRows) {
    const { rows: itemRows } = await pool.query(
      `SELECT oi.*, p.title, p.image 
       FROM order_items oi 
       LEFT JOIN products p ON oi.product_id = p.id 
       WHERE oi.order_id = $1`,
      [order.id]
    );
    orders.push({
      ...order,
      total: parseFloat(order.total),
      items: itemRows.map(i => ({
        ...i,
        price: parseFloat(i.price)
      }))
    });
  }
  return orders;
}
