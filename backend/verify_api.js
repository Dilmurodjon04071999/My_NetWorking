import { exec } from 'child_process';

const BASE_URL = 'http://localhost:5001/api';

async function runTests() {
  console.log("🚀 Starting backend verification tests...");

  try {
    // 1. Register a standard user
    console.log("\n1. Testing User Registration...");
    const regUserRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'John Doe',
        email: `john_${Date.now()}@example.com`,
        password: 'password123',
        role: 'user'
      })
    });
    const regUserData = await regUserRes.json();
    console.log("User Reg Status:", regUserRes.status, regUserData);

    // 2. Register admin (no passcode required)
    console.log("\n2. Testing Admin Registration (no passcode required)...");
    const adminEmail = `admin_${Date.now()}@example.com`;
    const regAdminRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Main Admin',
        email: adminEmail,
        password: 'adminpassword123',
        role: 'admin'
      })
    });
    const regAdminData = await regAdminRes.json();
    console.log("Admin Reg Status:", regAdminRes.status, regAdminData);

    // 4. Log in as admin
    console.log("\n4. Testing Admin Login...");
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: adminEmail,
        password: 'adminpassword123'
      })
    });
    const loginData = await loginRes.json();
    console.log("Login Status:", loginRes.status);
    if (!loginData.token) {
      throw new Error("❌ Failed: Login response did not contain a token.");
    }
    const adminToken = loginData.token;
    console.log("✅ Logged in successfully. Token acquired.");

    // 5. Test CRUD: Create Product (Admin only)
    console.log("\n5. Testing CRUD: Create Product...");
    const createRes = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        title: 'Cyber Trenchcoat',
        description: 'An elegant long coat built with techwear fabric and reflective piping.',
        price: 189.99,
        category: 'Outerwear',
        image: 'https://example.com/coat.jpg',
        stock: 10
      })
    });
    const createdProduct = await createRes.json();
    console.log("Create Product Status:", createRes.status, createdProduct);
    if (!createdProduct.id) {
      throw new Error("❌ Failed: Product creation did not return a product object with an ID.");
    }
    console.log("✅ Product created with ID:", createdProduct.id);

    // 6. Test CRUD: Update Product (Admin only)
    console.log("\n6. Testing CRUD: Update Product...");
    const updateRes = await fetch(`${BASE_URL}/products/${createdProduct.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        price: 175.50,
        stock: 5
      })
    });
    const updatedProduct = await updateRes.json();
    console.log("Update Product Status:", updateRes.status, updatedProduct);
    if (updatedProduct.price !== 175.50 || updatedProduct.stock !== 5) {
      throw new Error("❌ Failed: Product updates did not apply.");
    }
    console.log("✅ Product price updated to 175.50 and stock updated to 5.");

    // 7. Test CRUD: Delete Product (Admin only)
    console.log("\n7. Testing CRUD: Delete Product...");
    const deleteRes = await fetch(`${BASE_URL}/products/${createdProduct.id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${adminToken}`
      }
    });
    const deleteData = await deleteRes.json();
    console.log("Delete Product Status:", deleteRes.status, deleteData);
    console.log("✅ CRUD tests completed successfully.");

    // 8. Test checkout simulation
    console.log("\n8. Testing Checkout Simulation...");
    const checkoutRes = await fetch(`${BASE_URL}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        cart: [
          { id: 'prod_1', quantity: 2 },
          { id: 'prod_3', quantity: 1 }
        ]
      })
    });
    const checkoutData = await checkoutRes.json();
    console.log("Checkout Status:", checkoutRes.status, checkoutData);
    if (checkoutRes.status === 200 && checkoutData.orderId) {
      console.log(`✅ Checkout test passed. Order ID: ${checkoutData.orderId}`);
    } else {
      throw new Error("❌ Failed: Checkout endpoint failed.");
    }

    // 9. Test retrieve order history for user
    console.log("\n9. Testing Get User Order History...");
    const userOrdersRes = await fetch(`${BASE_URL}/orders`, {
      headers: {
        'Authorization': `Bearer ${adminToken}`
      }
    });
    const userOrders = await userOrdersRes.json();
    console.log("User Orders Status:", userOrdersRes.status, "Count:", userOrders.length);
    const orderFound = userOrders.find(o => o.id === checkoutData.orderId);
    if (!orderFound) {
      throw new Error("❌ Failed: Created order was not found in user's order history.");
    }
    console.log("✅ Order successfully verified in user's history.");

    // 10. Test retrieve all orders for admin
    console.log("\n10. Testing Get Admin Orders List...");
    const adminOrdersRes = await fetch(`${BASE_URL}/admin/orders`, {
      headers: {
        'Authorization': `Bearer ${adminToken}`
      }
    });
    const adminOrders = await adminOrdersRes.json();
    console.log("Admin Orders Status:", adminOrdersRes.status, "Count:", adminOrders.length);
    const adminOrderFound = adminOrders.find(o => o.id === checkoutData.orderId);
    if (!adminOrderFound) {
      throw new Error("❌ Failed: Created order was not found in admin's global orders list.");
    }
    console.log("✅ Order successfully verified in admin's global orders list.");

    console.log("\n🎉 All backend API tests completed successfully!");
  } catch (err) {
    console.error("\n❌ Test Suite Failed:", err.message);
    process.exit(1);
  }
}

runTests();
