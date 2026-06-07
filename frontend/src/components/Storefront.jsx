import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShoppingCart, Search, Trash2, X, Plus, Minus, CheckCircle, AlertTriangle } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function Storefront({ onOpenAuth }) {
  const { token, API_URL, addToast } = useAuth();
  
  // Products states
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filter states
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const categories = ['All', 'Streetwear', 'Outerwear', 'Activewear', 'Accessories'];

  // Cart states
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [checkoutResult, setCheckoutResult] = useState(null);

  // Order History states
  const [orderHistory, setOrderHistory] = useState([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Fetch Order History function
  const fetchOrderHistory = async () => {
    try {
      setLoadingHistory(true);
      setIsHistoryOpen(true);
      const res = await fetch(`${API_URL}/orders`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setOrderHistory(data);
      }
    } catch (err) {
      console.error("Error fetching order history:", err);
      addToast("Failed to load order history.", "error");
    } finally {
      setLoadingHistory(false);
    }
  };

  // Fetch all products
  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/products`);
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      }
    } catch (err) {
      console.error("Error fetching products:", err);
      addToast("Failed to load products.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // Filter products when search, category, or database updates
  useEffect(() => {
    let result = products;
    if (selectedCategory !== 'All') {
      result = result.filter(p => p.category === selectedCategory);
    }
    if (search.trim() !== '') {
      result = result.filter(p => 
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.description.toLowerCase().includes(search.toLowerCase())
      );
    }
    setFilteredProducts(result);
  }, [search, selectedCategory, products]);

  // Cart Handlers
  const addToCart = (product) => {
    if (product.stock === 0) {
      addToast("This item is currently out of stock.", "error");
      return;
    }

    setCart((prev) => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          addToast(`Only ${product.stock} units available in stock.`, "error");
          return prev;
        }
        addToast(`Added another "${product.title}" to cart.`);
        return prev.map(item => 
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      addToast(`Added "${product.title}" to cart.`);
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateCartQty = (productId, change) => {
    const dbProduct = products.find(p => p.id === productId);
    if (!dbProduct) return;

    setCart((prev) => {
      return prev.map(item => {
        if (item.id === productId) {
          const newQty = item.quantity + change;
          if (newQty <= 0) return null; // Will filter out nulls below
          if (newQty > dbProduct.stock) {
            addToast(`Only ${dbProduct.stock} units available in stock.`, "error");
            return item;
          }
          return { ...item, quantity: newQty };
        }
        return item;
      }).filter(Boolean);
    });
  };

  const removeFromCart = (productId) => {
    setCart(prev => prev.filter(item => item.id !== productId));
    addToast("Item removed from cart.");
  };

  // Checkout Handler
  const handleCheckout = async () => {
    if (cart.length === 0) return;
    if (!token) {
      addToast("Please register or log in to complete your checkout.", "error");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          cart: cart.map(item => ({ id: item.id, quantity: item.quantity }))
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Checkout failed');
      }

      // Checkout Success
      setCheckoutResult(data);
      setCart([]); // Reset cart
      fetchProducts(); // Refresh stock counts in store
      addToast("Checkout successful! Thank you.");

      // Confetti Explosion!
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#6366f1', '#a855f7', '#ec4899', '#10b981']
      });

    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const cartTotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  const cartItemCount = cart.reduce((count, item) => count + item.quantity, 0);

  return (
    <div>
      {/* Store Header */}
      <div className="store-header">
        <div>
          <h2 style={{ fontSize: '32px', marginBottom: '8px' }}>
            Discover <span className="gradient-text">Premium Streetwear</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            Elevate your lifestyle with our curated urban clothing line.
          </p>
        </div>

        {/* Search & Categories */}
        <div className="search-filter-bar">
          <div className="search-input-wrapper">
            <Search size={18} style={{ position: 'absolute', left: '16px', top: '14px', color: '#64748b' }} />
            <input
              type="text"
              placeholder="Search hoodies, jackets, tees..."
              className="form-input"
              style={{ paddingLeft: '48px' }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="category-list">
            {categories.map(cat => (
              <button
                key={cat}
                className={`category-btn ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Order History Button */}
          {token && (
            <button 
              className="btn btn-secondary" 
              style={{ marginLeft: 'auto', marginRight: '8px' }}
              onClick={fetchOrderHistory}
            >
              Order History
            </button>
          )}

          {/* Cart Icon Button */}
          <button 
            className="btn btn-primary" 
            style={{ position: 'relative', ...(!token && { marginLeft: 'auto' }) }}
            onClick={() => setIsCartOpen(true)}
          >
            <ShoppingCart size={18} />
            Cart
            {cartItemCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '-8px',
                right: '-8px',
                background: '#f43f5e',
                color: 'white',
                borderRadius: '999px',
                padding: '2px 8px',
                fontSize: '11px',
                fontWeight: '800',
                border: '2px solid var(--bg-main)'
              }}>
                {cartItemCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Products Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '80px', color: 'var(--text-secondary)' }}>
          <p>Loading catalog items...</p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '60px', color: 'var(--text-secondary)' }}>
          <p>No products found matching your filter criteria.</p>
        </div>
      ) : (
        <div className="product-grid">
          {filteredProducts.map(product => (
            <div key={product.id} className="product-card glass-panel glass-panel-hover">
              <div className="product-img-wrapper">
                <img src={product.image} alt={product.title} className="product-img" />
                <span className="product-tag">{product.category}</span>
                {product.stock === 0 && (
                  <div style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'rgba(10, 12, 22, 0.75)',
                    display: 'flex',
                    alignItems: 'center',
                    justifycenter: 'center',
                    display: 'flex',
                    justifyContent: 'center',
                    fontWeight: '700',
                    color: '#f43f5e'
                  }}>
                    OUT OF STOCK
                  </div>
                )}
              </div>
              <div className="product-info">
                <h3 className="product-title">{product.title}</h3>
                <p className="product-desc">{product.description}</p>
                <div className="product-footer">
                  <span className="product-price">${product.price.toFixed(2)}</span>
                  <button 
                    className="btn btn-secondary" 
                    style={{ padding: '8px 14px', fontSize: '13px' }}
                    onClick={() => addToCart(product)}
                    disabled={product.stock === 0}
                  >
                    Add to Cart
                  </button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>
                  <span>Stock: {product.stock} units</span>
                  <span>★ {product.rating} / 5</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cart Drawer Modal */}
      {isCartOpen && (
        <>
          <div className="cart-overlay" onClick={() => setIsCartOpen(false)} />
          <div className="cart-drawer">
            <div className="cart-header">
              <h3 style={{ fontSize: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShoppingCart size={22} className="gradient-text" />
                Your Shopping Cart
              </h3>
              <button 
                className="btn btn-secondary btn-icon" 
                style={{ borderRadius: '50%' }}
                onClick={() => setIsCartOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="cart-items">
              {cart.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--text-muted)' }}>
                  <ShoppingCart size={48} style={{ opacity: 0.2, marginBottom: '16px' }} />
                  <p>Your shopping cart is empty.</p>
                </div>
              ) : (
                cart.map(item => (
                  <div key={item.id} className="cart-item">
                    <img src={item.image} alt={item.title} className="cart-item-img" />
                    <div className="cart-item-details">
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                        <span className="cart-item-title">{item.title}</span>
                        <button 
                          className="btn btn-danger btn-icon" 
                          style={{ width: '28px', height: '28px', borderRadius: '6px' }}
                          onClick={() => removeFromCart(item.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="cart-item-price">${(item.price * item.quantity).toFixed(2)}</span>
                        <div className="cart-quantity-controls">
                          <button className="qty-btn" onClick={() => updateCartQty(item.id, -1)}>
                            <Minus size={12} />
                          </button>
                          <span style={{ fontSize: '14px', fontWeight: '600', minWidth: '16px', textAlign: 'center' }}>
                            {item.quantity}
                          </span>
                          <button className="qty-btn" onClick={() => updateCartQty(item.id, 1)}>
                            <Plus size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="cart-summary">
                <div className="summary-row">
                  <span style={{ color: 'var(--text-secondary)' }}>Subtotal</span>
                  <span>${cartTotal.toFixed(2)}</span>
                </div>
                <div className="summary-row">
                  <span style={{ color: 'var(--text-secondary)' }}>Shipping</span>
                  <span style={{ color: '#10b981' }}>FREE</span>
                </div>
                <div className="summary-row summary-total">
                  <span>Grand Total</span>
                  <span>${cartTotal.toFixed(2)}</span>
                </div>
                
                {token ? (
                  <button 
                    className="btn btn-primary" 
                    style={{ width: '100%', height: '48px', marginTop: '8px' }}
                    onClick={handleCheckout}
                  >
                    Place Order (Checkout)
                  </button>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                    <div style={{ 
                      background: 'rgba(234, 179, 8, 0.1)', 
                      border: '1px solid rgba(234, 179, 8, 0.2)', 
                      borderRadius: '8px', 
                      padding: '12px', 
                      color: '#f59e0b', 
                      fontSize: '13px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}>
                      <AlertTriangle size={16} />
                      <span>Please log in to complete your checkout.</span>
                    </div>
                    <button 
                      className="btn btn-primary" 
                      style={{ width: '100%', height: '48px' }}
                      onClick={onOpenAuth}
                    >
                      Log In to Checkout
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* Checkout Receipt Modal */}
      {checkoutResult && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: '450px', textAlign: 'center' }}>
            <CheckCircle size={56} style={{ color: '#10b981', marginBottom: '16px' }} />
            <h3 style={{ fontSize: '24px', marginBottom: '8px' }}>Order Confirmed!</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px' }}>
              Your order has been received and processed successfully.
            </p>

            <div className="glass-panel" style={{ padding: '20px', background: 'rgba(0,0,0,0.15)', textAlign: 'left', marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                <span>Order ID:</span>
                <span style={{ color: 'white', fontWeight: '600' }}>{checkoutResult.orderId}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                <span>Date:</span>
                <span style={{ color: 'white' }}>{new Date(checkoutResult.timestamp).toLocaleString()}</span>
              </div>
              
              <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '12px' }}>
                {checkoutResult.items.map(item => (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '6px' }}>
                    <span>{item.title} (x{item.quantity})</span>
                    <span>${(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '12px', marginTop: '12px', fontWeight: '700', fontSize: '16px' }}>
                <span>Total Paid</span>
                <span style={{ color: '#a5b4fc' }}>${checkoutResult.total.toFixed(2)}</span>
              </div>
            </div>

            <button 
              className="btn btn-primary" 
              style={{ width: '100%' }}
              onClick={() => setCheckoutResult(null)}
            >
              Continue Shopping
            </button>
          </div>
        </div>
      )}

      {/* Order History Modal */}
      {isHistoryOpen && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '20px' }} className="gradient-text">Your Order History</h3>
              <button 
                className="btn btn-secondary btn-icon" 
                style={{ borderRadius: '50%', width: '32px', height: '32px' }}
                onClick={() => setIsHistoryOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            {loadingHistory ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                <p>Loading your orders...</p>
              </div>
            ) : orderHistory.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                <p>You haven't placed any orders yet.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '60vh', overflowY: 'auto', paddingRight: '8px' }}>
                {orderHistory.map(order => (
                  <div key={order.id} className="glass-panel" style={{ padding: '16px', background: 'rgba(0,0,0,0.2)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                      <span>Order ID: <strong style={{ color: 'white' }}>{order.id}</strong></span>
                      <span>{new Date(order.created_at).toLocaleString()}</span>
                    </div>

                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '8px', paddingBottom: '8px' }}>
                      {order.items.map(item => (
                        <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '4px' }}>
                          <span>{item.title} (x{item.quantity})</span>
                          <span>${(item.price * item.quantity).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '8px', fontWeight: '700', fontSize: '15px' }}>
                      <span>Total Paid</span>
                      <span style={{ color: '#a5b4fc' }}>${order.total.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
