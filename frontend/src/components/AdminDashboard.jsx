import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Plus, Edit2, Trash2, Package, Folder, DollarSign, Layers, X, Info } from 'lucide-react';

export default function AdminDashboard() {
  const { token, API_URL, addToast } = useAuth();
  
  // Dashboard states
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Streetwear');
  const [image, setImage] = useState('');
  const [stock, setStock] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Orders section states
  const [activeSection, setActiveSection] = useState('inventory');
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Fetch admin orders
  const fetchOrders = async () => {
    try {
      setLoadingOrders(true);
      const res = await fetch(`${API_URL}/admin/orders`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (err) {
      console.error("Error loading admin orders:", err);
      addToast("Failed to fetch customer orders.", "error");
    } finally {
      setLoadingOrders(false);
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
      console.error("Error loading products in dashboard:", err);
      addToast("Failed to fetch products for admin.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // Filter products for search
  const filteredProducts = products.filter(p => 
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  // Stats Calculations
  const totalProducts = products.length;
  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const avgPrice = products.length > 0 
    ? (products.reduce((sum, p) => sum + p.price, 0) / products.length).toFixed(2)
    : '0.00';
  const totalCategories = new Set(products.map(p => p.category)).size;

  // Open modal for adding product
  const handleAddClick = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setPrice('');
    setCategory('Streetwear');
    setImage('');
    setStock('');
    setIsModalOpen(true);
  };

  // Open modal for editing product
  const handleEditClick = (product) => {
    setEditingId(product.id);
    setTitle(product.title);
    setDescription(product.description || '');
    setPrice(product.price.toString());
    setCategory(product.category);
    setImage(product.image || '');
    setStock(product.stock.toString());
    setIsModalOpen(true);
  };

  // Form Submit (Create or Update)
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!title || !price || !category) {
      addToast("Title, Price, and Category are required.", "error");
      return;
    }

    setSubmitting(true);
    const productPayload = {
      title,
      description,
      price: parseFloat(price),
      category,
      image: image || undefined,
      stock: parseInt(stock) || 0
    };

    try {
      let response;
      if (editingId) {
        // Edit mode
        response = await fetch(`${API_URL}/products/${editingId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(productPayload)
        });
      } else {
        // Create mode
        response = await fetch(`${API_URL}/products`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(productPayload)
        });
      }

      const data = await response.json();
      if (response.ok) {
        addToast(editingId ? "Product updated successfully." : "Product created successfully.");
        setIsModalOpen(false);
        fetchProducts(); // Refresh product catalog
      } else {
        throw new Error(data.message || 'Action failed');
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete product
  const handleDeleteClick = async (productId) => {
    if (!window.confirm("Are you sure you want to delete this clothing item?")) return;

    try {
      const response = await fetch(`${API_URL}/products/${productId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();

      if (response.ok) {
        addToast("Product deleted successfully.");
        fetchProducts(); // Refresh list
      } else {
        throw new Error(data.message || 'Delete failed');
      }
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div>
      {/* Stats Widgets */}
      <div className="dashboard-grid">
        <div className="stat-card glass-panel">
          <div className="stat-icon">
            <Package size={24} />
          </div>
          <div>
            <div className="stat-label">Total Clothes Items</div>
            <div className="stat-number">{totalProducts}</div>
          </div>
        </div>

        <div className="stat-card glass-panel">
          <div className="stat-icon" style={{ color: '#10b981', background: 'rgba(16, 185, 129, 0.1)' }}>
            <Layers size={24} />
          </div>
          <div>
            <div className="stat-label">Total Stock Quantity</div>
            <div className="stat-number">{totalStock}</div>
          </div>
        </div>

        <div className="stat-card glass-panel">
          <div className="stat-icon" style={{ color: '#fbbf24', background: 'rgba(251, 191, 36, 0.1)' }}>
            <DollarSign size={24} />
          </div>
          <div>
            <div className="stat-label">Average Catalog Price</div>
            <div className="stat-number">${avgPrice}</div>
          </div>
        </div>

        <div className="stat-card glass-panel">
          <div className="stat-icon" style={{ color: '#ec4899', background: 'rgba(236, 72, 153, 0.1)' }}>
            <Folder size={24} />
          </div>
          <div>
            <div className="stat-label">Product Categories</div>
            <div className="stat-number">{totalCategories}</div>
          </div>
        </div>
      </div>

      {/* Main Admin Section */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        {/* Admin Tabs */}
        <div style={{ display: 'flex', gap: '12px', borderBottom: '1px solid rgba(255,255,255,0.08)', marginBottom: '24px', paddingBottom: '16px' }}>
          <button 
            className={`btn ${activeSection === 'inventory' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '8px 20px', borderRadius: '10px' }}
            onClick={() => setActiveSection('inventory')}
          >
            Inventory Management
          </button>
          <button 
            className={`btn ${activeSection === 'orders' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '8px 20px', borderRadius: '10px' }}
            onClick={() => {
              setActiveSection('orders');
              fetchOrders();
            }}
          >
            Customer Orders
          </button>
        </div>

        {/* Inventory Management Section */}
        {activeSection === 'inventory' && (
          <div>
            <div className="dashboard-title-row">
              <div>
                <h3 style={{ fontSize: '22px' }}>Inventory Catalog</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
                  Add, update, and remove catalog clothing products.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <input
                  type="text"
                  placeholder="Search table products..."
                  className="form-input"
                  style={{ width: '220px', padding: '8px 12px', fontSize: '14px' }}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <button className="btn btn-primary" onClick={handleAddClick}>
                  <Plus size={16} />
                  Add Product
                </button>
              </div>
            </div>

            {loading ? (
              <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-secondary)' }}>
                <p>Loading table inventory...</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
                <p>No products found.</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Rating</th>
                      <th style={{ width: '120px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map(product => (
                      <tr key={product.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                            <img src={product.image} alt={product.title} className="table-img" />
                            <div>
                              <div style={{ fontWeight: '600' }}>{product.title}</div>
                              <div style={{ fontSize: '12px', color: 'var(--text-muted)', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {product.description}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-user">{product.category}</span>
                        </td>
                        <td style={{ fontWeight: '600', color: '#a5b4fc' }}>
                          ${product.price.toFixed(2)}
                        </td>
                        <td>
                          <span style={{ 
                            fontWeight: '600', 
                            color: product.stock === 0 ? '#f43f5e' : product.stock < 10 ? '#fbbf24' : '#10b981'
                          }}>
                            {product.stock} units
                          </span>
                        </td>
                        <td>★ {product.rating}</td>
                        <td>
                          <div className="actions-cell">
                            <button 
                              className="btn btn-secondary btn-icon" 
                              style={{ width: '32px', height: '32px', borderRadius: '8px' }}
                              onClick={() => handleEditClick(product)}
                              title="Edit Product"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button 
                              className="btn btn-danger btn-icon" 
                              style={{ width: '32px', height: '32px', borderRadius: '8px' }}
                              onClick={() => handleDeleteClick(product.id)}
                              title="Delete Product"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Customer Orders Section */}
        {activeSection === 'orders' && (
          <div>
            <div className="dashboard-title-row">
              <div>
                <h3 style={{ fontSize: '22px' }}>Customer Orders</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
                  Track and review all client transactions and orders.
                </p>
              </div>
              <button className="btn btn-secondary" onClick={fetchOrders} disabled={loadingOrders}>
                Refresh Orders
              </button>
            </div>

            {loadingOrders ? (
              <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-secondary)' }}>
                <p>Loading customer orders...</p>
              </div>
            ) : orders.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
                <p>No orders found in database.</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Customer</th>
                      <th>Date</th>
                      <th>Items Purchased</th>
                      <th>Total Paid</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(order => (
                      <tr key={order.id}>
                        <td style={{ fontWeight: '700', color: 'white' }}>{order.id}</td>
                        <td>
                          <div>
                            <div style={{ fontWeight: '600' }}>{order.customer_name || 'Deleted User'}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{order.customer_email || 'N/A'}</div>
                          </div>
                        </td>
                        <td>{new Date(order.created_at).toLocaleString()}</td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {order.items.map(item => (
                              <div key={item.id} style={{ fontSize: '13px' }}>
                                • {item.title || 'Unknown Product'} <span style={{ color: 'var(--text-muted)' }}>(x{item.quantity})</span>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td style={{ fontWeight: '700', color: '#a5b4fc' }}>
                          ${order.total.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* CRUD Product Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel">
            <div className="modal-header">
              <h3 style={{ fontSize: '20px' }} className="gradient-text">
                {editingId ? 'Edit Product Details' : 'Add New Clothing Product'}
              </h3>
              <button 
                className="btn btn-secondary btn-icon" 
                style={{ borderRadius: '50%', width: '32px', height: '32px' }}
                onClick={() => setIsModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div className="form-group">
                <label>Product Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Vintage Denim Jacket"
                  className="form-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  placeholder="Tell customers about this item..."
                  className="form-input"
                  style={{ minHeight: '80px', resize: 'vertical' }}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label>Price ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="99.99"
                    className="form-input"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Initial Stock (units)</label>
                  <input
                    type="number"
                    placeholder="15"
                    className="form-input"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Category *</label>
                <select 
                  className="form-input" 
                  style={{ background: '#111628', cursor: 'pointer' }}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="Streetwear">Streetwear</option>
                  <option value="Outerwear">Outerwear</option>
                  <option value="Activewear">Activewear</option>
                  <option value="Accessories">Accessories</option>
                </select>
              </div>

              <div className="form-group">
                <label>Product Image URL</label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/... (optional)"
                  className="form-input"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                />
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                  <Info size={12} /> Leave blank for default generic clothing placeholder image.
                </span>
              </div>

              <button 
                type="submit" 
                className="btn btn-primary"
                style={{ width: '100%', height: '44px', marginTop: '16px' }}
                disabled={submitting}
              >
                {submitting ? 'Saving changes...' : (editingId ? 'Save Product Details' : 'Publish Product')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
