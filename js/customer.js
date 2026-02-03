// customer.js - Handles customer UI, cart management, and order placement
import { menuItems, cart, orders, currentUser, saveData } from './storage.js';
import { showToast } from './toast.js';

/* ================= MENU RENDERING ================= */

export function renderMenu() {
    const container = document.getElementById('menu-items');
    if (!container) return;

    container.innerHTML = '';
    const categoryFilter = document.getElementById('category-filter').value;

    menuItems.forEach(item => {
        // Filter logic: Check availability and category match
        if (!item.available) return;
        if (categoryFilter !== 'all' && item.category !== categoryFilter) return;

        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <img src="${item.image}" class="card-img" alt="${item.name}" loading="lazy" />
            <div class="card-body">
                <h3 class="card-title">${item.name}</h3>
                <p class="card-text">${item.description}</p>
                <div class="price-tag">${item.price.toFixed(2)} Birr</div>
                <div class="action-row">
                    <input type="number" id="qty-${item.id}" class="qty-input" value="1" min="1" max="50" />
                    <button class="btn-add" data-id="${item.id}">ADD TO CART</button>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}

/* ================= CART ACTIONS ================= */

function addToCart(itemId) {
    const item = menuItems.find(i => i.id === itemId);
    const qtyInput = document.getElementById(`qty-${itemId}`);
    let quantity = parseInt(qtyInput.value);

    // Validation
    if (!item) return showToast('Item not found', 'error');
    if (isNaN(quantity) || quantity < 1) {
        quantity = 1;
        qtyInput.value = 1;
        showToast('Quantity must be at least 1', 'warning');
        return;
    }

    // Add to cart state
    if (cart[itemId]) {
        cart[itemId].quantity += quantity;
    } else {
        cart[itemId] = { ...item, quantity };
    }

    saveData();
    renderCart();
    showToast(`${quantity} x ${item.name} added to cart`, 'success');
}

export function renderCart() {
    const container = document.getElementById('cart-items');
    const totalEl = document.getElementById('cart-total');
    if (!container || !totalEl) return;

    container.innerHTML = '';
    let totalAmount = 0;
    const cartItems = Object.values(cart);

    if (cartItems.length === 0) {
        container.innerHTML = '<p class="text-muted text-center">Your cart is empty.</p>';
        totalEl.textContent = 'Total: 0.00 Birr';
        return;
    }

    cartItems.forEach(item => {
        const itemTotal = item.price * item.quantity;
        totalAmount += itemTotal;

        const row = document.createElement('div');
        row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; border-bottom:1px solid #333; padding-bottom:10px;';
        row.innerHTML = `
            <div>
                <strong style="color:var(--primary-color)">${item.name}</strong> 
                <span style="color:var(--text-muted); font-size:0.9em;">x ${item.quantity}</span>
            </div>
            <div style="display:flex; align-items:center; gap:10px;">
                <span>${itemTotal.toFixed(2)} Birr</span>
                <button class="remove-btn" data-id="${item.id}" style="color:var(--danger-color); background:none; border:none; cursor:pointer; font-size:1.1rem;">
                    <i class="fas fa-trash-alt"></i>
                </button>
            </div>
        `;
        container.appendChild(row);
    });

    totalEl.textContent = `Total: ${totalAmount.toFixed(2)} Birr`;
}

function removeFromCart(itemId) {
    if (cart[itemId]) {
        delete cart[itemId];
        saveData();
        renderCart();
        showToast('Item removed from cart', 'info');
    }
}

/* ================= ORDER PLACEMENT ================= */

function placeOrder() {
    const cartEntries = Object.values(cart);
    if (cartEntries.length === 0) {
        return showToast('Your cart is empty!', 'warning');
    }

    const addressInput = document.getElementById('delivery-address');
    const address = addressInput.value.trim();

    if (!address) {
        showToast('Please enter a delivery address', 'error');
        addressInput.focus();
        return;
    }

    const paymentMethodEl = document.querySelector('input[name="payment-method"]:checked');
    const paymentMethod = paymentMethodEl ? paymentMethodEl.value : 'Cash';

    // Calculate total
    const totalAmount = cartEntries.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    const newOrder = {
        id: orders.length + 1001,
        username: currentUser.username,
        cart: { ...cart },
        total: totalAmount,
        address: address,
        status: 'Pending',
        paymentMethod: paymentMethod,
        paymentStatus: 'Pending',
        date: new Date().toLocaleString()
    };

    orders.push(newOrder);

    // Clear cart
    Object.keys(cart).forEach(key => delete cart[key]);

    saveData();
    renderCart();
    renderCustomerOrders();

    showToast('Order placed successfully!', 'success');

    // Clear address field
    addressInput.value = '';

    // Switch tab using global helper if available, or manual dispatch
    if (window.switchTab) {
        window.switchTab('customer', 'orders');
    }
}

/* ================= ORDER HISTORY ================= */

export function renderCustomerOrders() {
    const container = document.getElementById('orders-list');
    if (!container) return;

    container.innerHTML = '';

    const userOrders = orders
        .filter(o => o.username === currentUser.username)
        .reverse();

    if (userOrders.length === 0) {
        container.innerHTML = '<p class="text-center text-muted">No past orders found.</p>';
        return;
    }

    userOrders.forEach(o => {
        const div = document.createElement('div');
        div.className = 'card';
        div.style.padding = '20px';
        div.innerHTML = `
            <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
                <h3 class="card-title" style="margin:0;">Order #${o.id}</h3>
                <span class="badge badge-${o.status.toLowerCase().replace(/\s/g, '-')}" style="font-size:0.9rem;">${o.status}</span>
            </div>
            <div style="display:grid; gap:8px; color:var(--text-muted);">
                <p><strong>Total:</strong> <span style="color:var(--text-light);">${o.total.toFixed(2)} Birr</span></p>
                <p><strong>Date:</strong> ${o.date}</p>
                <p><strong>Items:</strong> ${Object.values(o.cart).map(i => `${i.quantity}x ${i.name}`).join(', ')}</p>
            </div>
        `;
        container.appendChild(div);
    });
}

/* ================= EVENT LISTENERS ================= */

export function setupCustomerListeners() {
    // Menu listeners
    const categoryFilter = document.getElementById('category-filter');
    if (categoryFilter) {
        categoryFilter.addEventListener('change', renderMenu);
    }

    // Place Order listener
    const placeOrderBtn = document.getElementById('place-order-btn');
    if (placeOrderBtn) {
        placeOrderBtn.addEventListener('click', placeOrder);
    }

    // Delegation for "Add to Cart" in Menu
    const menuContainer = document.getElementById('menu-items');
    if (menuContainer) {
        menuContainer.addEventListener('click', (e) => {
            if (e.target.classList.contains('btn-add')) {
                const id = parseInt(e.target.dataset.id);
                addToCart(id);
            }
        });
    }

    // Delegation for "Remove" in Cart
    const cartContainer = document.getElementById('cart-items');
    if (cartContainer) {
        cartContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('.remove-btn');
            if (btn) {
                const id = parseInt(btn.dataset.id);
                removeFromCart(id);
            }
        });
    }
}
