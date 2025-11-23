// Dream Dough Admin Panel - Complete Firebase Integration
// Pre-Order System

// Global variables
let currentUser = null;
let menuItemsData = [];
let ordersData = [];
let currentEditingItemId = null;
let currentEditingOrderId = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    setupEventListeners();
    updatePageTitle();
});

// Check authentication
function checkAuth() {
    auth.onAuthStateChanged((user) => {
        if (user) {
            currentUser = user;
            document.getElementById('userEmail').textContent = user.email;
            
            // 📊 TRACK ADMIN LOGIN
            trackAdminLogin(user.email);
            
            loadDashboardData();
            console.log('✅ User logged in:', user.email);
        } else {
            console.log('❌ No user logged in');
            window.location.href = 'login.html';
        }
    });
}
// Setup event listeners
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const section = item.getAttribute('data-section');
            switchSection(section);
            
            // Update active state
            document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            
            // Update page title
            const titles = {
                dashboard: 'Dashboard Overview',
                menu: 'Menu Items Management',
                orders: 'Pre-Order Management',
                analytics: 'Analytics & Reports',
                settings: 'Settings'
            };
            document.getElementById('pageTitle').textContent = titles[section] || 'Dashboard';
        });
    });

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', logout);

    // Menu items
    if (document.getElementById('addProductBtn')) {
        document.getElementById('addProductBtn').addEventListener('click', () => {
            currentEditingItemId = null;
            document.getElementById('modalTitle').textContent = 'Add New Menu Item';
            document.getElementById('productForm').reset();
            openProductModal();
        });
    }

    // Product search and filter
    if (document.getElementById('productSearch')) {
        document.getElementById('productSearch').addEventListener('keyup', filterMenuItems);
    }
    if (document.getElementById('categoryFilter')) {
        document.getElementById('categoryFilter').addEventListener('change', filterMenuItems);
    }

    // Order filter
    if (document.getElementById('orderFilter')) {
        document.getElementById('orderFilter').addEventListener('change', filterOrders);
    }

    // Menu toggle (mobile)
    if (document.getElementById('menuToggle')) {
        document.getElementById('menuToggle').addEventListener('click', () => {
            document.querySelector('.sidebar').classList.toggle('active');
        });
    }
}

// Update page title based on section
function updatePageTitle() {
    const dashboardSection = document.getElementById('dashboard');
    if (dashboardSection && dashboardSection.classList.contains('active')) {
        document.getElementById('pageTitle').textContent = 'Dashboard Overview';
    }
}

// Switch between sections
function switchSection(sectionName) {
    // Get the new section FIRST
    const newSection = document.getElementById(sectionName);
    if (!newSection) return;
    
    // Add active class to new section BEFORE removing from others
    newSection.classList.add('active');
    
    // Then hide all OTHER sections
    document.querySelectorAll('.content-section').forEach(section => {
        if (section.id !== sectionName) {
            section.classList.remove('active');
        }
    });

    // Track page view
    trackPageView(sectionName);

    // Load data based on section
    switch(sectionName) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'menu':
            loadMenuItems();
            break;
        case 'orders':
            loadOrders();
            break;
        case 'analytics':
            loadAnalytics();
            break;
        case 'settings':
            loadSettings();
            break;
    }
}

// ============= DASHBOARD =============
function loadDashboardData() {
    // Load pending orders
    database.ref('orders').orderByChild('status').equalTo('pending').once('value', (snapshot) => {
        let pendingCount = 0;
        snapshot.forEach(() => pendingCount++);
        document.getElementById('pendingOrders').textContent = pendingCount;
    });

    // Load confirmed orders
    database.ref('orders').orderByChild('status').equalTo('confirmed').once('value', (snapshot) => {
        let confirmedCount = 0;
        snapshot.forEach(() => confirmedCount++);
        document.getElementById('confirmedOrders').textContent = confirmedCount;
    });

    // Load total revenue - ONLY from confirmed and completed orders
    database.ref('orders').once('value', (snapshot) => {
        let total = 0;
        ordersData = [];
        snapshot.forEach((childSnapshot) => {
            const order = childSnapshot.val();
            ordersData.push({
                id: childSnapshot.key,
                ...order
            });
            // Only count revenue from confirmed or completed orders
            if ((order.status === 'confirmed' || order.status === 'completed') && order.total) {
                total += order.total;
            }
        });
        document.getElementById('totalRevenue').textContent = total.toFixed(2);
        displayRecentOrders();
    });

    // Load total menu items
    database.ref('products').once('value', (snapshot) => {
        let count = 0;
        menuItemsData = [];
        snapshot.forEach((childSnapshot) => {
            menuItemsData.push({
                id: childSnapshot.key,
                ...childSnapshot.val()
            });
            count++;
        });
        document.getElementById('totalProducts').textContent = count;
    });
}

// Display recent orders on dashboard
function displayRecentOrders() {
    const container = document.getElementById('recentOrdersList');
    
    if (ordersData.length === 0) {
        container.innerHTML = '<p class="empty-message">No pre-orders yet</p>';
        return;
    }

    const recent = ordersData.slice(-5).reverse();
    container.innerHTML = recent.map(order => `
        <div class="order-item">
            <div class="order-info">
                <div class="order-id">Order #${order.id.substring(0, 8)}</div>
                <div class="order-customer">${order.customerName || 'Unknown'}</div>
            </div>
            <div class="order-amount">₱${(order.total || 0).toFixed(2)}</div>
            <span class="order-status status-${order.status || 'pending'}">${order.status || 'Pending'}</span>
        </div>
    `).join('');
}

// ============= MENU ITEMS =============
function loadMenuItems() {
    database.ref('products').once('value', (snapshot) => {
        menuItemsData = [];
        snapshot.forEach((childSnapshot) => {
            menuItemsData.push({
                id: childSnapshot.key,
                ...childSnapshot.val()
            });
        });
        filterMenuItems();
    }).catch(error => {
        showToast('Error loading menu items: ' + error.message, 'error');
    });
}

// Display menu items
function displayMenuItems(items) {
    const container = document.getElementById('productsList');

    if (items.length === 0) {
        container.innerHTML = '<p class="empty-message">No menu items found</p>';
        return;
    }

    const html = `
        <table>
            <thead>
                <tr>
                    <th>Item Name</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Description</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${items.map(item => `
                    <tr>
                        <td><strong>${item.name}</strong></td>
                        <td>${item.category}</td>
                        <td>₱${(item.price || 0).toFixed(2)}</td>
                        <td>${item.description ? item.description.substring(0, 40) + '...' : 'N/A'}</td>
                        <td>
                            <button class="btn-edit" onclick="editMenuItem('${item.id}')">Edit</button>
                            <button class="btn-delete" onclick="deleteMenuItem('${item.id}')">Delete</button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
    container.innerHTML = html;
}

// Filter menu items
function filterMenuItems() {
    const searchTerm = document.getElementById('productSearch').value.toLowerCase();
    const category = document.getElementById('categoryFilter').value;

    const filtered = menuItemsData.filter(item => {
        const matchName = item.name.toLowerCase().includes(searchTerm);
        const matchCategory = category === '' || item.category === category;
        return matchName && matchCategory;
    });

    displayMenuItems(filtered);
}

// Edit menu item
function editMenuItem(id) {
    const item = menuItemsData.find(i => i.id === id);
    if (!item) return;

    currentEditingItemId = id;
    document.getElementById('modalTitle').textContent = 'Edit Menu Item';
    document.getElementById('productName').value = item.name;
    document.getElementById('productDescription').value = item.description;
    document.getElementById('productCategory').value = item.category;
    document.getElementById('productPrice').value = item.price;
    document.getElementById('productImage').value = item.image || '';

    openProductModal();
}

// Delete menu item - FIXED
function deleteMenuItem(id) {
    const item = menuItemsData.find(i => i.id === id);
    
    if (confirm('Are you sure you want to delete this menu item?')) {
        showLoading(true);
        database.ref('products/' + id).remove()
            .then(() => {
                // Track product deletion
                trackProductAction('delete', item ? item.name : 'Unknown');
                
                showToast('✅ Menu item deleted successfully!');
                showLoading(false); // IMPORTANT: Hide loading BEFORE reloading
                loadMenuItems();
            })
            .catch(error => {
                showToast('❌ Error deleting item: ' + error.message, 'error');
                showLoading(false);
            });
    }
}

// Handle menu item form submission - FIXED
function handleProductSubmit(event) {
    event.preventDefault();
    showLoading(true);

    const itemData = {
        name: document.getElementById('productName').value,
        description: document.getElementById('productDescription').value,
        category: document.getElementById('productCategory').value,
        price: parseFloat(document.getElementById('productPrice').value),
        image: document.getElementById('productImage').value,
        updatedAt: new Date().toISOString()
    };

    let savePromise;
    const action = currentEditingItemId ? 'edit' : 'add';

    if (currentEditingItemId) {
        savePromise = database.ref('products/' + currentEditingItemId).update(itemData);
    } else {
        itemData.createdAt = new Date().toISOString();
        savePromise = database.ref('products').push(itemData);
    }

    savePromise
        .then(() => {
            // Track product action
            trackProductAction(action, itemData.name);
            
            showToast(currentEditingItemId ? '✅ Menu item updated!' : '✅ Menu item added!');
            showLoading(false); // IMPORTANT: Hide loading BEFORE closing modal
            closeProductModal();
            loadMenuItems();
        })
        .catch(error => {
            showToast('❌ Error saving item: ' + error.message, 'error');
            showLoading(false);
        });
}

// Modal functions for menu items
function openProductModal() {
    document.getElementById('productModal').classList.add('active');
}

function closeProductModal() {
    document.getElementById('productModal').classList.remove('active');
    document.getElementById('productForm').reset();
}

// ============= PRE-ORDERS =============
function loadOrders() {
    database.ref('orders').once('value', (snapshot) => {
        ordersData = [];
        snapshot.forEach((childSnapshot) => {
            ordersData.push({
                id: childSnapshot.key,
                ...childSnapshot.val()
            });
        });
        filterOrders();
    }).catch(error => {
        showToast('Error loading orders: ' + error.message, 'error');
    });
}

// Filter orders
function filterOrders() {
    const status = document.getElementById('orderFilter').value;
    const filtered = status === '' ? ordersData : ordersData.filter(o => o.status === status);
    displayOrders(filtered);
}

// Display orders
function displayOrders(orders) {
    const container = document.getElementById('ordersList');

    if (orders.length === 0) {
        container.innerHTML = '<p class="empty-message">No pre-orders found</p>';
        return;
    }

    const html = `
        <table>
            <thead>
                <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${orders.map(order => `
                    <tr>
                        <td>#${order.id.substring(0, 8)}</td>
                        <td>${order.customerName || 'Unknown'}</td>
                        <td>₱${(order.total || 0).toFixed(2)}</td>
                        <td><span class="order-status status-${order.status}">${order.status}</span></td>
                        <td>${order.date || 'N/A'}</td>
                        <td>
                            <button class="btn-edit" onclick="editOrder('${order.id}')">Review</button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
    container.innerHTML = html;
}

// Edit/Review order
function editOrder(id) {
    const order = ordersData.find(o => o.id === id);
    if (!order) return;

    currentEditingOrderId = id;
    document.getElementById('orderId').value = id;
    document.getElementById('customerName').value = order.customerName || '';
    document.getElementById('orderItems').value = order.items ? JSON.stringify(order.items) : '';
    document.getElementById('orderAmount').value = '₱' + (order.total || 0).toFixed(2);
    document.getElementById('orderStatus').value = order.status;
    document.getElementById('orderNotes').value = order.notes || '';

    openOrderModal();
}

// Handle order form submission - FIXED
function handleOrderSubmit(event) {
    event.preventDefault();
    showLoading(true);

    const orderUpdate = {
        status: document.getElementById('orderStatus').value,
        notes: document.getElementById('orderNotes').value,
        updatedAt: new Date().toISOString()
    };

    database.ref('orders/' + currentEditingOrderId).update(orderUpdate)
        .then(() => {
            // Track order update
            trackOrderAction('update', currentEditingOrderId, orderUpdate.status);
            
            showToast('✅ Pre-order updated successfully!');
            showLoading(false); // IMPORTANT: Hide loading BEFORE closing modal
            closeOrderModal();
            loadOrders(); // Reload orders list
            loadDashboardData(); // Refresh dashboard if on that page
        })
        .catch(error => {
            showToast('❌ Error updating order: ' + error.message, 'error');
            showLoading(false);
        });
}

// Modal functions for orders
function openOrderModal() {
    document.getElementById('orderModal').classList.add('active');
}

function closeOrderModal() {
    document.getElementById('orderModal').classList.remove('active');
}

// ============= ANALYTICS =============
function loadAnalytics() {
    // Ensure we have orders data
    database.ref('orders').once('value', (snapshot) => {
        ordersData = [];
        snapshot.forEach((childSnapshot) => {
            ordersData.push({
                id: childSnapshot.key,
                ...childSnapshot.val()
            });
        });

        // Filter only confirmed and completed orders for analytics
        const confirmedOrders = ordersData.filter(o => o.status === 'confirmed' || o.status === 'completed');

        // Category sales - ONLY from confirmed/completed orders
        const categorySales = {};
        const categoryTotals = {};
        
        confirmedOrders.forEach(order => {
            if (order.items && Array.isArray(order.items)) {
                order.items.forEach(item => {
                    const category = item.category || 'Uncategorized';
                    categorySales[category] = (categorySales[category] || 0) + 1;
                    categoryTotals[category] = (categoryTotals[category] || 0) + (item.price * item.quantity || 0);
                });
            }
        });

        let categorySalesHtml = Object.entries(categoryTotals)
            .sort((a, b) => b[1] - a[1])
            .map(([category, total]) => `
                <div class="product-summary">
                    <span>${category} (${categorySales[category]} orders)</span>
                    <strong>₱${total.toFixed(2)}</strong>
                </div>
            `)
            .join('');

        if (!categorySalesHtml) categorySalesHtml = '<p>No sales data available</p>';
        document.getElementById('categorySales').innerHTML = categorySalesHtml;

        // Top menu items - ONLY from confirmed/completed orders
        const itemStats = {};
        confirmedOrders.forEach(order => {
            if (order.items && Array.isArray(order.items)) {
                order.items.forEach(item => {
                    if (!itemStats[item.name]) {
                        itemStats[item.name] = { count: 0, revenue: 0 };
                    }
                    itemStats[item.name].count += item.quantity || 1;
                    itemStats[item.name].revenue += item.price * (item.quantity || 1);
                });
            }
        });

        let topProductsHtml = Object.entries(itemStats)
            .sort((a, b) => b[1].count - a[1].count)
            .slice(0, 5)
            .map(([name, stats]) => `
                <div class="product-summary">
                    <span>${name}</span>
                    <strong>${stats.count} orders (₱${stats.revenue.toFixed(2)})</strong>
                </div>
            `)
            .join('');

        if (!topProductsHtml) topProductsHtml = '<p>No order data available</p>';
        document.getElementById('topProducts').innerHTML = topProductsHtml;

        // Order summary - Show ALL statuses but revenue only from confirmed/completed
        const totalRevenue = confirmedOrders.reduce((sum, o) => sum + (o.total || 0), 0);
        const avgOrderValue = confirmedOrders.length > 0 ? totalRevenue / confirmedOrders.length : 0;
        
        const pendingCount = ordersData.filter(o => o.status === 'pending').length;
        const confirmedCount = ordersData.filter(o => o.status === 'confirmed').length;
        const completedCount = ordersData.filter(o => o.status === 'completed').length;
        const cancelledCount = ordersData.filter(o => o.status === 'cancelled').length;

        let summaryHtml = `
            <div class="customer-summary-item">
                <span>Total Orders</span>
                <strong>${ordersData.length}</strong>
            </div>
            <div class="customer-summary-item">
                <span>Total Revenue</span>
                <strong>₱${totalRevenue.toFixed(2)}</strong>
            </div>
            <div class="customer-summary-item">
                <span>Avg Order Value</span>
                <strong>₱${avgOrderValue.toFixed(2)}</strong>
            </div>
            <div class="customer-summary-item">
                <span>Pending Reviews</span>
                <strong>${pendingCount}</strong>
            </div>
            <div class="customer-summary-item">
                <span>Confirmed</span>
                <strong>${confirmedCount}</strong>
            </div>
            <div class="customer-summary-item">
                <span>Completed</span>
                <strong>${completedCount}</strong>
            </div>
            <div class="customer-summary-item">
                <span>Cancelled</span>
                <strong style="color: var(--danger);">${cancelledCount}</strong>
            </div>
        `;
        document.getElementById('customerSummary').innerHTML = summaryHtml;
    }).catch(error => {
        showToast('Error loading analytics: ' + error.message, 'error');
    });
}

// ============= SETTINGS - PROFESSIONAL VERSION =============
let currentEditingHourDay = null;
let currentEditingSocialPlatform = null;

function loadSettings() {
    // Load business info
    database.ref('settings/business').once('value', (snapshot) => {
        if (snapshot.exists()) {
            const settings = snapshot.val();
            document.getElementById('businessEmail').value = settings.businessEmail || '';
            document.getElementById('businessPhone').value = settings.businessPhone || '';
            document.getElementById('businessAddress').value = settings.businessAddress || '';
        }
    });

    // Load store hours
    loadStoreHours();
    
    // Load social links
    loadSocialLinks();
}

// ============= STORE HOURS MANAGEMENT - SIMPLIFIED =============
function loadStoreHours() {
    database.ref('settings/storeHours').once('value', (snapshot) => {
        const display = document.getElementById('storeHoursDisplay');
        
        if (!display) {
            console.error('❌ storeHoursDisplay element not found!');
            return;
        }
        
        if (!snapshot.exists() || !snapshot.val()) {
            display.className = 'hours-display empty';
            display.textContent = 'No store hours set yet';
            return;
        }

        const hoursText = snapshot.val();
        display.className = 'hours-display';
        display.textContent = hoursText;
    });
}

function openEditHoursModal() {
    // Load current hours into textarea
    database.ref('settings/storeHours').once('value', (snapshot) => {
        const hoursText = snapshot.val() || '';
        document.getElementById('storeHoursText').value = hoursText;
        document.getElementById('hoursModal').classList.add('active');
    });
}

function closeHoursModal() {
    document.getElementById('hoursModal').classList.remove('active');
    document.getElementById('hoursForm').reset();
}

function handleHoursSubmit(event) {
    event.preventDefault();
    showLoading(true);

    const hoursText = document.getElementById('storeHoursText').value.trim();

    if (!hoursText) {
        showToast('❌ Please enter store hours', 'error');
        showLoading(false);
        return;
    }

    database.ref('settings/storeHours').set(hoursText)
        .then(() => {
            trackSettingsUpdate('store_hours');
            showToast('✅ Store hours saved successfully!');
            closeHoursModal();
            loadStoreHours();
            showLoading(false);
        })
        .catch(error => {
            showToast('❌ Error saving hours: ' + error.message, 'error');
            showLoading(false);
        });
}

// SOCIAL MEDIA MANAGEMENT
function loadSocialLinks() {
    database.ref('settings/socialLinks').once('value', (snapshot) => {
        const container = document.getElementById('socialLinksList');
        
        if (!snapshot.exists() || snapshot.numChildren() === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <span class="icon">📱</span>
                    <p>No social media links added yet</p>
                </div>
            `;
            return;
        }

        const iconMap = {
            Facebook: '📘',
            Instagram: '📷',
            Twitter: '🐦',
            TikTok: '🎵',
            YouTube: '📺',
            LinkedIn: '💼'
        };

        let linksHtml = '';
        snapshot.forEach((childSnapshot) => {
            const platform = childSnapshot.key;
            const url = childSnapshot.val();
            linksHtml += `
                <div class="social-link-item">
                    <span class="icon">${iconMap[platform] || '🌐'}</span>
                    <div class="social-link-info">
                        <div class="platform">${platform}</div>
                        <div class="url">${url}</div>
                    </div>
                    <div class="social-link-actions">
                        <button class="btn-edit-small" onclick="editSocialLink('${platform}', '${url}')">Edit</button>
                        <button class="btn-delete-small" onclick="deleteSocialLink('${platform}')">Remove</button>
                    </div>
                </div>
            `;
        });
        container.innerHTML = linksHtml;
    });
}

function openAddSocialModal() {
    currentEditingSocialPlatform = null;
    document.getElementById('socialModalTitle').textContent = 'Add Social Media';
    document.getElementById('socialForm').reset();
    document.getElementById('socialPlatform').disabled = false;
    document.getElementById('socialModal').classList.add('active');
}

function editSocialLink(platform, url) {
    currentEditingSocialPlatform = platform;
    document.getElementById('socialModalTitle').textContent = 'Edit Social Media';
    document.getElementById('socialPlatform').value = platform;
    document.getElementById('socialPlatform').disabled = true;
    document.getElementById('socialUrl').value = url;
    document.getElementById('socialModal').classList.add('active');
}

function closeSocialModal() {
    document.getElementById('socialModal').classList.remove('active');
    document.getElementById('socialForm').reset();
    document.getElementById('socialPlatform').disabled = false;
}

function handleSocialSubmit(event) {
    event.preventDefault();
    showLoading(true);

    const platform = document.getElementById('socialPlatform').value;
    const url = document.getElementById('socialUrl').value;

    database.ref(`settings/socialLinks/${platform}`).set(url)
        .then(() => {
            trackSettingsUpdate('social_links');
            showToast('✅ Social media link saved!');
            closeSocialModal();
            loadSocialLinks();
            showLoading(false);
        })
        .catch(error => {
            showToast('❌ Error saving link: ' + error.message, 'error');
            showLoading(false);
        });
}

function deleteSocialLink(platform) {
    if (confirm(`Remove ${platform} link?`)) {
        showLoading(true);
        database.ref(`settings/socialLinks/${platform}`).remove()
            .then(() => {
                showToast('✅ Social link removed!');
                loadSocialLinks();
                showLoading(false);
            })
            .catch(error => {
                showToast('❌ Error removing link: ' + error.message, 'error');
                showLoading(false);
            });
    }
}

function saveBusinessSettings() {
    showLoading(true);
    const settings = {
        businessEmail: document.getElementById('businessEmail').value,
        businessPhone: document.getElementById('businessPhone').value,
        businessAddress: document.getElementById('businessAddress').value,
        updatedAt: new Date().toISOString()
    };

    database.ref('settings/business').set(settings)
        .then(() => {
            trackSettingsUpdate('business');
            showToast('✅ Business information saved!');
            showLoading(false);
        })
        .catch(error => {
            showToast('❌ Error saving settings: ' + error.message, 'error');
            showLoading(false);
        });
}


function changePassword() {
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (!currentPassword || !newPassword || !confirmPassword) {
        showToast('❌ Please fill in all password fields', 'error');
        return;
    }

    if (newPassword !== confirmPassword) {
        showToast('❌ New passwords do not match', 'error');
        return;
    }

    if (newPassword.length < 6) {
        showToast('❌ Password must be at least 6 characters', 'error');
        return;
    }

    showLoading(true);

    const credential = firebase.auth.EmailAuthProvider.credential(currentUser.email, currentPassword);

    currentUser.reauthenticateWithCredential(credential)
        .then(() => {
            return currentUser.updatePassword(newPassword);
        })
        .then(() => {
                        // 📊 TRACK PASSWORD CHANGE
            trackSettingsUpdate('password');
            
            showToast('✅ Password updated successfully!');
            showToast('✅ Password updated successfully!');
            document.getElementById('currentPassword').value = '';
            document.getElementById('newPassword').value = '';
            document.getElementById('confirmPassword').value = '';
            showLoading(false);
        })
        .catch(error => {
            let errorMessage = error.message;
            if (error.code === 'auth/wrong-password') {
                errorMessage = 'Current password is incorrect';
            } else if (error.code === 'auth/weak-password') {
                errorMessage = 'Password is too weak';
            }
            showToast('❌ Error: ' + errorMessage, 'error');
            showLoading(false);
        });
}

// ============= UTILITY FUNCTIONS =============
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        showLoading(true);
        auth.signOut().then(() => {
            console.log('✅ User logged out');
            window.location.href = 'login.html';
        }).catch(error => {
            showToast('Error logging out: ' + error.message, 'error');
            showLoading(false);
        });
    }
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('active');

    if (type === 'error') {
        toast.style.background = 'var(--danger)';
    } else {
        toast.style.background = 'var(--success)';
    }

    setTimeout(() => {
        toast.classList.remove('active');
    }, 4000);
}

function showLoading(show) {
    const spinner = document.getElementById('loadingSpinner');
    if (show) {
        spinner.classList.add('active');
    } else {
        spinner.classList.remove('active');
    }
}

// ============= FIREBASE ANALYTICS TRACKING =============

// Track page views when switching sections
function trackPageView(sectionName) {
    analytics.logEvent('page_view', {
        page_title: sectionName,
        page_location: window.location.href,
        page_path: `/${sectionName}`
    });
    console.log(`📊 Analytics: Viewed ${sectionName} page`);
}

// Track when products are added/edited
function trackProductAction(action, productName) {
    analytics.logEvent('product_action', {
        action: action, // 'add', 'edit', 'delete'
        product_name: productName,
        timestamp: new Date().toISOString()
    });
    console.log(`📊 Analytics: ${action} product - ${productName}`);
}

// Track when orders are updated
function trackOrderAction(action, orderId, status) {
    analytics.logEvent('order_action', {
        action: action,
        order_id: orderId,
        order_status: status,
        timestamp: new Date().toISOString()
    });
    console.log(`📊 Analytics: ${action} order ${orderId} - Status: ${status}`);
}

// Track settings changes
function trackSettingsUpdate(settingType) {
    analytics.logEvent('settings_updated', {
        setting_type: settingType, // 'business', 'delivery', 'password'
        timestamp: new Date().toISOString()
    });
    console.log(`📊 Analytics: Updated ${settingType} settings`);
}

// Track admin login
function trackAdminLogin(email) {
    analytics.logEvent('admin_login', {
        admin_email: email,
        timestamp: new Date().toISOString()
    });
    console.log(`📊 Analytics: Admin logged in - ${email}`);
}

// Website Preview Functions
function refreshPreview() {
    const iframe = document.getElementById('websitePreview');
    if (iframe) {
        iframe.src = iframe.src;
        showToast('Preview refreshed!');
    }
}

function openWebsite() {
    window.open('index.html', '_blank');
    showToast('Opening website in new tab...');
}

console.log('✅ Admin.js loaded successfully!');