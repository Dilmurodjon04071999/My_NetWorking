import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { 
  initDb, 
  getUserByEmail, 
  createUser, 
  getProducts, 
  getProductById, 
  createProduct, 
  updateProduct, 
  deleteProduct, 
  processCheckout,
  getUserOrders,
  getAllOrders
} from './db.js';
import { 
  authenticateToken, 
  requireAdmin, 
  JWT_SECRET 
} from './middleware.js';

const app = express();
const PORT = process.env.PORT || 5001;

// Enable CORS and parsing of JSON request bodies
app.use(cors());
app.use(express.json());

// Initialize database storage on start
initDb().then(() => {
  console.log("Database tables checked and initialized.");
}).catch((err) => {
  console.error("Critical: Failed to initialize PostgreSQL database:", err);
});

// --------------------------------------------------------------------
// AUTHENTICATION ENDPOINTS
// --------------------------------------------------------------------

// User Registration
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'All fields (name, email, password, role) are required.' });
    }

    // Role-specific validation
    if (role !== 'admin' && role !== 'user') {
      return res.status(400).json({ message: 'Invalid role selection.' });
    }

    // Check if user already exists
    const existingUser = await getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists.' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = {
      id: 'usr_' + Date.now(),
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role
    };

    await createUser(newUser);

    res.status(201).json({ message: 'Registration successful! You can now log in.' });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ message: 'Internal server error during registration.' });
  }
});

// User Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await getUserByEmail(email);

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: 'Internal server error during login.' });
  }
});

// Check current user token validity
app.get('/api/auth/me', authenticateToken, (req, res) => {
  res.json({ user: req.user });
});

// --------------------------------------------------------------------
// PRODUCT ENDPOINTS (PUBLIC/USER READ, ADMIN CRUD WRITE)
// --------------------------------------------------------------------

// Get all products
app.get('/api/products', async (req, res) => {
  try {
    const products = await getProducts();
    res.json(products);
  } catch (err) {
    console.error("Get products error:", err);
    res.status(500).json({ message: 'Error retrieving products.' });
  }
});

// Get single product details
app.get('/api/products/:id', async (req, res) => {
  try {
    const product = await getProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    res.json(product);
  } catch (err) {
    console.error("Get product by ID error:", err);
    res.status(500).json({ message: 'Error retrieving product details.' });
  }
});

// Create product (Admin Only)
app.post('/api/products', requireAdmin, async (req, res) => {
  try {
    const { title, description, price, category, image, stock } = req.body;

    if (!title || !price || !category) {
      return res.status(400).json({ message: 'Title, price, and category are required fields.' });
    }

    const newProduct = await createProduct({
      id: 'prod_' + Date.now(),
      title,
      description,
      price: parseFloat(price),
      category,
      image: image || undefined,
      stock: parseInt(stock) || 0
    });

    res.status(201).json(newProduct);
  } catch (err) {
    console.error("Create product error:", err);
    res.status(500).json({ message: 'Error creating product.' });
  }
});

// Update product (Admin Only)
app.put('/api/products/:id', requireAdmin, async (req, res) => {
  try {
    const { title, description, price, category, image, stock } = req.body;
    
    const updated = await updateProduct(req.params.id, {
      title,
      description,
      price,
      category,
      image,
      stock
    });

    if (!updated) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    res.json(updated);
  } catch (err) {
    console.error("Update product error:", err);
    res.status(500).json({ message: 'Error updating product.' });
  }
});

// Delete product (Admin Only)
app.delete('/api/products/:id', requireAdmin, async (req, res) => {
  try {
    const success = await deleteProduct(req.params.id);
    if (!success) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    res.json({ message: 'Product successfully deleted.' });
  } catch (err) {
    console.error("Delete product error:", err);
    res.status(500).json({ message: 'Error deleting product.' });
  }
});

// --------------------------------------------------------------------
// ORDER CHECKOUT (USER SIMULATION)
// --------------------------------------------------------------------

app.post('/api/orders', authenticateToken, async (req, res) => {
  try {
    const { cart } = req.body; // Array of { id, quantity }

    if (!cart || !Array.isArray(cart) || cart.length === 0) {
      return res.status(400).json({ message: 'Cart is empty or invalid.' });
    }

    const orderId = 'ord_' + Math.random().toString(36).substr(2, 9).toUpperCase();
    const result = await processCheckout(req.user.id, orderId, cart);

    res.json({
      orderId: orderId,
      items: result.items,
      total: result.total,
      timestamp: new Date().toISOString(),
      message: 'Order placed successfully! Thank you for shopping with us.'
    });
  } catch (err) {
    console.error("Checkout order error:", err);
    res.status(400).json({ message: err.message || 'Error processing your checkout.' });
  }
});

// Get current user's order history
app.get('/api/orders', authenticateToken, async (req, res) => {
  try {
    const orders = await getUserOrders(req.user.id);
    res.json(orders);
  } catch (err) {
    console.error("Get user orders error:", err);
    res.status(500).json({ message: 'Error retrieving your order history.' });
  }
});

// Get all orders (Admin Only)
app.get('/api/admin/orders', requireAdmin, async (req, res) => {
  try {
    const orders = await getAllOrders();
    res.json(orders);
  } catch (err) {
    console.error("Get all orders error:", err);
    res.status(500).json({ message: 'Error retrieving customer orders.' });
  }
});

// Start listening
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
