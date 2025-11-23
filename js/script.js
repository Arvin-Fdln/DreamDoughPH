// Cart functionality
let cart = [];

// Carousel state management
const carouselStates = {};

// Load products AND settings from Firebase
function loadProducts() {
    console.log('📦 Loading products from Firebase...');
    
    // Load business settings
    loadBusinessSettings();
    
    // Load store hours
    loadStoreHours();
    
    // Load social media links
    loadSocialLinks();

    // Load all products
    database.ref('products').on('value', (snapshot) => {
        console.log('📦 Products snapshot received');
        const allProducts = [];
        
        snapshot.forEach((childSnapshot) => {
            const product = childSnapshot.val();
            console.log('Product found:', product);
            allProducts.push({
                id: childSnapshot.key,
                ...product
            });
        });
        
        console.log('Total products loaded:', allProducts.length);
        console.log('All products:', allProducts);
        
        // Separate products by category
        displayProductsByCategory(allProducts, 'cakes', 'cakesGrid');
        displayProductsByCategory(allProducts, 'cookies', 'cookiesGrid');
        displayProductsByCategory(allProducts, 'cupcakes', 'cupcakesGrid');
    }, (error) => {
        console.error('❌ Error loading products:', error);
    });
}

// Load business settings from Firebase
function loadBusinessSettings() {
    database.ref('settings/business').once('value', (snapshot) => {
        const settings = snapshot.val();
        console.log('📋 Business settings loaded:', settings);
        if (settings) {
            // Update footer with settings
            if (settings.businessPhone) {
                document.getElementById('footerPhone').textContent = `📞 ${settings.businessPhone}`;
            }
            if (settings.businessEmail) {
                document.getElementById('footerEmail').textContent = `📧 ${settings.businessEmail}`;
            }
            if (settings.businessAddress) {
                document.getElementById('footerAddress').textContent = `📍 ${settings.businessAddress}`;
            }
        }
    }).catch(error => {
        console.error('❌ Error loading business settings:', error);
    });
}

// Load store hours from Firebase - SIMPLIFIED
function loadStoreHours() {
    database.ref('settings/storeHours').once('value', (snapshot) => {
        const hoursContainer = document.querySelector('.footer-section:nth-child(2)');
        if (!hoursContainer) return;
        
        // Remove old hours
        const oldHours = hoursContainer.querySelectorAll('p[data-hours]');
        oldHours.forEach(el => el.remove());
        
        if (!snapshot.exists() || !snapshot.val()) {
            // Default hours if none set
            const defaultHours = document.createElement('p');
            defaultHours.setAttribute('data-hours', 'true');
            defaultHours.textContent = '🕐 Mon-Sat: 8AM - 10PM';
            hoursContainer.appendChild(defaultHours);
            return;
        }

        const hoursText = snapshot.val();
        const hoursLines = hoursText.split('\n').filter(line => line.trim());
        
        hoursLines.forEach(line => {
            const hoursEl = document.createElement('p');
            hoursEl.setAttribute('data-hours', 'true');
            hoursEl.textContent = `🕐 ${line.trim()}`;
            hoursContainer.appendChild(hoursEl);
        });
        
    }).catch(error => {
        console.error('❌ Error loading store hours:', error);
    });
}

// Format time from 24h to 12h format
function formatTime(time) {
    if (!time) return '';
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes}${ampm}`;
}

// Load social media links from Firebase
function loadSocialLinks() {
    database.ref('settings/socialLinks').once('value', (snapshot) => {
        const socialContainer = document.querySelector('.social-links');
        if (!socialContainer) return;
        
        socialContainer.innerHTML = ''; // Clear existing links
        
        if (!snapshot.exists() || snapshot.numChildren() === 0) {
            // Default placeholder if no links
            socialContainer.innerHTML = '<p style="color: var(--gold); font-size: 0.9rem;">Follow us on social media!</p>';
            return;
        }

        const iconMap = {
            Facebook: { icon: 'f', color: '#1877F2' },
            Instagram: { icon: '📷', color: '#E4405F' },
            Twitter: { icon: '🐦', color: '#1DA1F2' },
            TikTok: { icon: '🎵', color: '#000000' },
            YouTube: { icon: '📺', color: '#FF0000' },
            LinkedIn: { icon: '💼', color: '#0A66C2' }
        };

        snapshot.forEach((childSnapshot) => {
            const platform = childSnapshot.key;
            const url = childSnapshot.val();
            const iconData = iconMap[platform] || { icon: '🌐', color: '#8D6E63' };
            
            const link = document.createElement('a');
            link.href = url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.title = platform;
            link.textContent = iconData.icon;
            link.style.backgroundColor = iconData.color;
            
            socialContainer.appendChild(link);
        });
        
    }).catch(error => {
        console.error('❌ Error loading social links:', error);
    });
}

function displayProductsByCategory(allProducts, category, gridId) {
    const grid = document.getElementById(gridId);
    console.log(`🎯 Filtering for category: ${category}`);
    
    const categoryProducts = allProducts.filter(p => {
        const productCategory = p.category ? p.category.toLowerCase() : '';
        console.log(`Product: ${p.name}, Category: ${productCategory}`);
        return productCategory === category.toLowerCase();
    });
    
    console.log(`Found ${categoryProducts.length} products for ${category}`);
    
    if (categoryProducts.length === 0) {
        grid.innerHTML = '<p style="text-align: center; color: var(--light-brown); padding: 2rem; grid-column: 1/-1;">No products available yet.</p>';
        hideCarouselNav(gridId);
        return;
    }

    if (categoryProducts.length === 1) {
        grid.classList.add('center-single');
        hideCarouselNav(gridId);
    } else {
        grid.classList.remove('center-single');
        showCarouselNav(gridId);
    }

    grid.innerHTML = categoryProducts.map(product => createProductCard(product)).join('');
    initCarousel(gridId, categoryProducts.length);
}

function createProductCard(product) {
    const name = product.name || 'Unnamed Product';
    const description = product.description || '';
    const price = parseFloat(product.price || 0).toFixed(2);
    const category = product.category || '';
    const image = product.image || '🰰';
    const productId = product.id || '';
    
    let imageHTML;
    if (image.startsWith('http://') || image.startsWith('https://')) {
        imageHTML = `<img src="${image}" alt="${name}" style="width: 100%; height: 100%; object-fit: cover;">`;
    } else {
        imageHTML = image;
    }
    
    return `
        <div class="product-card" data-name="${name.toLowerCase()}" data-category="${category.toLowerCase()}" onclick="openProductDetails('${productId}')">
            <div class="product-image">${imageHTML}</div>
            <div class="product-info">
                <h3>${name}</h3>
                <p>${description.substring(0, 60)}${description.length > 60 ? '...' : ''}</p>
                <div class="product-price">₱${price}</div>
                <button class="add-to-cart" onclick="event.stopPropagation(); addToCart('${name.replace(/'/g, "\\'")}', ${product.price})">Add to Cart</button>
            </div>
        </div>
    `;
}

// Carousel initialization and state management
function initCarousel(gridId, totalProducts) {
    carouselStates[gridId] = {
        currentIndex: 0,
        totalProducts: totalProducts,
        cardsPerView: getCardsPerView()
    };
    updateCarouselPosition(gridId);
}

function getCardsPerView() {
    const width = window.innerWidth;
    if (width >= 1200) return 4;
    if (width >= 900) return 3;
    if (width >= 600) return 2;
    return 1;
}

function hideCarouselNav(gridId) {
    const wrapper = document.getElementById(gridId).closest('.product-carousel-wrapper');
    if (!wrapper) return;
    const prevBtn = wrapper.querySelector('.carousel-nav.prev');
    const nextBtn = wrapper.querySelector('.carousel-nav.next');
    if (prevBtn) prevBtn.classList.add('hidden');
    if (nextBtn) nextBtn.classList.add('hidden');
}

function showCarouselNav(gridId) {
    const wrapper = document.getElementById(gridId).closest('.product-carousel-wrapper');
    if (!wrapper) return;
    const prevBtn = wrapper.querySelector('.carousel-nav.prev');
    const nextBtn = wrapper.querySelector('.carousel-nav.next');
    if (prevBtn) prevBtn.classList.remove('hidden');
    if (nextBtn) nextBtn.classList.remove('hidden');
}

// FIXED: Product Carousel Navigation with proper boundaries
function scrollCarousel(gridId, direction) {
    const state = carouselStates[gridId];
    if (!state) return;

    // Calculate how many cards can fit in view
    const cardsPerView = getCardsPerView();
    const maxIndex = Math.max(0, state.totalProducts - cardsPerView);

    // Update index
    state.currentIndex += direction;
    
    // Prevent going out of bounds
    if (state.currentIndex < 0) {
        state.currentIndex = 0;
    } else if (state.currentIndex > maxIndex) {
        state.currentIndex = maxIndex;
    }

    updateCarouselPosition(gridId);
}

function updateCarouselPosition(gridId) {
    const grid = document.getElementById(gridId);
    const state = carouselStates[gridId];
    if (!state) return;

    const cardWidth = 280;
    const gap = 32;
    const totalWidth = cardWidth + gap;
    const offset = -(state.currentIndex * totalWidth);

    grid.style.transform = `translateX(${offset}px)`;
}

// Touch swipe support for mobile
let touchStartX = 0;
let touchEndX = 0;

function handleTouchStart(e, gridId) {
    touchStartX = e.changedTouches[0].screenX;
}

function handleTouchEnd(e, gridId) {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe(gridId);
}

function handleSwipe(gridId) {
    const swipeThreshold = 50;
    const diff = touchStartX - touchEndX;

    if (Math.abs(diff) > swipeThreshold) {
        if (diff > 0) {
            scrollCarousel(gridId, 1);
        } else {
            scrollCarousel(gridId, -1);
        }
    }
}

// Cart Functions
function addToCart(name, price) {
    const existingItem = cart.find(item => item.name === name);
    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({ name, price, quantity: 1 });
    }
    updateCartCount();
    showNotification(`${name} added to cart!`);
}

function updateCartCount() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cartCount').textContent = totalItems;
}

function toggleCart() {
    displayCart();
    
    // Update checkout total
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const checkoutTotalEl = document.getElementById('checkoutTotal');
    if (checkoutTotalEl) {
        checkoutTotalEl.textContent = total.toFixed(2);
    }
    
    openModal('cartModal');
}

function displayCart() {
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<p style="text-align: center; color: var(--light-brown); padding: 2rem;">Your cart is empty</p>';
        cartTotal.textContent = '0';
        return;
    }

    let html = '';
    let total = 0;

    cart.forEach((item, index) => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        html += `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; border-bottom: 1px solid var(--cream);">
                <div>
                    <h4 style="color: var(--brown);">${item.name}</h4>
                    <p style="color: var(--light-brown);">₱${item.price} × ${item.quantity}</p>
                </div>
                <div style="display: flex; gap: 1rem; align-items: center;">
                    <button onclick="changeQuantity(${index}, -1)" style="background: var(--light-brown); color: white; border: none; padding: 0.5rem 1rem; border-radius: 5px; cursor: pointer;">-</button>
                    <span style="font-weight: bold;">${item.quantity}</span>
                    <button onclick="changeQuantity(${index}, 1)" style="background: var(--light-brown); color: white; border: none; padding: 0.5rem 1rem; border-radius: 5px; cursor: pointer;">+</button>
                    <button onclick="removeFromCart(${index})" style="background: #D32F2F; color: white; border: none; padding: 0.5rem 1rem; border-radius: 5px; cursor: pointer;">Remove</button>
                </div>
            </div>
        `;
    });

    cartItems.innerHTML = html;
    cartTotal.textContent = total.toFixed(2);
}

function changeQuantity(index, change) {
    cart[index].quantity += change;
    if (cart[index].quantity <= 0) {
        cart.splice(index, 1);
    }
    updateCartCount();
    displayCart();
}

function removeFromCart(index) {
    cart.splice(index, 1);
    updateCartCount();
    displayCart();
}

function checkout() {
    if (cart.length === 0) {
        alert('Your cart is empty!');
        return;
    }
    
    // Close cart modal first
    closeModal('cartModal');
    
    // Open checkout modal
    openModal('checkoutModal');
}

// Handle checkout form submission
function handleCheckoutSubmit(event) {
    event.preventDefault();
    
    const customerName = document.getElementById('checkoutName').value.trim();
    const customerPhone = document.getElementById('checkoutPhone').value.trim();
    const customerEmail = document.getElementById('checkoutEmail').value.trim();
    const customerAddress = document.getElementById('checkoutAddress').value.trim();
    const pickupDate = document.getElementById('checkoutDate').value;
    const pickupTime = document.getElementById('checkoutTime').value;
    const specialRequests = document.getElementById('checkoutNotes').value.trim();
    
    if (!customerName || !customerPhone || !pickupDate || !pickupTime) {
        alert('Please fill in all required fields!');
        return;
    }
    
    // Calculate total
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Prepare order data
    const orderData = {
        customerName: customerName,
        customerPhone: customerPhone,
        customerEmail: customerEmail || '',
        customerAddress: customerAddress || '',
        pickupDate: pickupDate,
        pickupTime: pickupTime,
        items: cart.map(item => ({
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            category: item.category || 'Unknown'
        })),
        subtotal: subtotal,
        total: subtotal,
        status: 'pending',
        notes: specialRequests || '',
        date: new Date().toLocaleString('en-PH', { 
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        }),
        createdAt: new Date().toISOString()
    };
    
    // Show loading state
    const submitBtn = document.getElementById('checkoutSubmitBtn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Processing...';
    
    // Save to Firebase
    database.ref('orders').push(orderData)
        .then(() => {
            // Success!
            closeModal('checkoutModal');
            
            // Show success message
            showSuccessModal(orderData);
            
            // Clear cart
            cart = [];
            updateCartCount();
            
            // Reset form
            document.getElementById('checkoutForm').reset();
            submitBtn.disabled = false;
            submitBtn.textContent = 'Place Order';
        })
        .catch(error => {
            alert('Error placing order: ' + error.message);
            submitBtn.disabled = false;
            submitBtn.textContent = 'Place Order';
        });
}

// Show success confirmation modal
function showSuccessModal(orderData) {
    const modal = document.getElementById('successModal');
    document.getElementById('successOrderSummary').innerHTML = `
        <div style="text-align: center; margin-bottom: 1.5rem;">
            <div style="font-size: 4rem; margin-bottom: 1rem;">✅</div>
            <h3 style="color: var(--brown); margin-bottom: 0.5rem;">Order Placed Successfully!</h3>
            <p style="color: var(--light-brown);">Thank you, ${orderData.customerName}!</p>
        </div>
        <div style="background: var(--soft-cream); padding: 1.5rem; border-radius: 10px; border-left: 4px solid var(--gold);">
            <h4 style="color: var(--brown); margin-bottom: 1rem;">Order Details:</h4>
            <p style="margin-bottom: 0.5rem;"><strong>Pickup Date:</strong> ${orderData.pickupDate}</p>
            <p style="margin-bottom: 0.5rem;"><strong>Pickup Time:</strong> ${orderData.pickupTime}</p>
            <p style="margin-bottom: 1rem;"><strong>Total:</strong> <span style="color: var(--gold); font-size: 1.3rem; font-weight: bold;">₱${orderData.total.toFixed(2)}</span></p>
            <hr style="border: none; border-top: 1px solid var(--light-brown); margin: 1rem 0;">
            <h4 style="color: var(--brown); margin-bottom: 0.5rem;">Items:</h4>
            ${orderData.items.map(item => `
                <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                    <span>${item.quantity}x ${item.name}</span>
                    <span>₱${(item.price * item.quantity).toFixed(2)}</span>
                </div>
            `).join('')}
        </div>
        <div style="margin-top: 1.5rem; padding: 1rem; background: #E3F2FD; border-radius: 8px;">
            <p style="color: var(--brown); font-size: 0.9rem; line-height: 1.6;">
                📞 We will contact you at <strong>${orderData.customerPhone}</strong> to confirm your order.
                <br>Please wait for our confirmation before proceeding with payment.
            </p>
        </div>
    `;
    openModal('successModal');
}

// Hero Carousel functionality
let currentSlide = 0;
const slides = document.querySelectorAll('.carousel-item');
const indicators = document.querySelectorAll('.indicator');

function goToSlide(index) {
    currentSlide = index;
    updateCarousel();
}

function updateCarousel() {
    const carousel = document.getElementById('carousel');
    if (!carousel) return;
    carousel.style.transform = `translateX(-${currentSlide * 100}%)`;
    
    indicators.forEach((indicator, index) => {
        indicator.classList.toggle('active', index === currentSlide);
    });
}

function nextSlide() {
    currentSlide = (currentSlide + 1) % slides.length;
    updateCarousel();
}

setInterval(nextSlide, 5000);

// Search functionality
function searchProducts() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const productCards = document.querySelectorAll('.product-card');
    
    let hasResults = false;
    productCards.forEach(card => {
        const productName = card.getAttribute('data-name');
        const productCategory = card.getAttribute('data-category');
        
        if (productName.includes(searchTerm) || productCategory.includes(searchTerm)) {
            card.style.display = 'block';
            card.classList.add('fade-in');
            hasResults = true;
        } else {
            card.style.display = 'none';
        }
    });
    
    if (searchTerm === '') {
        productCards.forEach(card => {
            card.style.display = 'block';
        });
    }
}

// Modal functionality - UPDATED
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'flex';
        document.body.classList.add('modal-open'); // Prevent body scroll
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        document.body.classList.remove('modal-open'); // Re-enable body scroll
    }
}

// Close modal when clicking outside - UPDATED
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
        document.body.classList.remove('modal-open'); // Re-enable body scroll
    }
}

// Hamburger menu
function toggleMenu() {
    const navLinks = document.getElementById('navLinks');
    if (navLinks) {
        navLinks.classList.toggle('active');
    }
}

// Notification system
function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: var(--brown);
        color: var(--cream);
        padding: 1rem 2rem;
        border-radius: 10px;
        box-shadow: 0 4px 10px rgba(0,0,0,0.3);
        z-index: 3000;
        animation: slideIn 0.3s ease-out;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Scroll animations
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -100px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('fade-in');
        }
    });
}, observerOptions);

function observeElements() {
    document.querySelectorAll('.product-card, .feature-item').forEach(el => {
        observer.observe(el);
    });
}

window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
    }
}

// ===== SECRET ADMIN ACCESS - HIDDEN EASTER EGG =====
let secretKeys = '';
const secretCode = 'openadmin';
let secretTimeout;

document.addEventListener('keypress', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        return;
    }

    clearTimeout(secretTimeout);
    secretKeys += e.key.toLowerCase();
    
    if (secretKeys.includes(secretCode)) {
        secretKeys = '';
        console.log('🔓 Secret code detected! Redirecting to admin login...');
        showNotification('🔓 Admin access granted!');
        setTimeout(() => {
            window.location.href = 'Login.html';
        }, 800);
        return;
    }
    
    if (secretKeys.length > 20) {
        secretKeys = secretKeys.slice(-20);
    }
    
    secretTimeout = setTimeout(() => {
        secretKeys = '';
    }, 3000);
});

// Load products when page loads
window.addEventListener('DOMContentLoaded', loadProducts);

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    const dateInput = document.getElementById('checkoutDate');
    if (dateInput) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        dateInput.min = tomorrow.toISOString().split('T')[0];
    }
    const grids = ['cakesGrid', 'cookiesGrid', 'cupcakesGrid'];
    
    grids.forEach(gridId => {
        const grid = document.getElementById(gridId);
        if (grid) {
            grid.addEventListener('touchstart', (e) => handleTouchStart(e, gridId), false);
            grid.addEventListener('touchend', (e) => handleTouchEnd(e, gridId), false);
        }
    });

    window.addEventListener('resize', () => {
        Object.keys(carouselStates).forEach(gridId => {
            if (carouselStates[gridId]) {
                carouselStates[gridId].cardsPerView = getCardsPerView();
                updateCarouselPosition(gridId);
            }
        });
    });

    setTimeout(observeElements, 1000);
});

// Close modal when clicking outside or pressing ESC - ULTIMATE FIX
document.addEventListener('click', function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
        document.body.classList.remove('modal-open');
    }
});

// Close modal with ESC key
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        const modals = document.querySelectorAll('.modal');
        modals.forEach(modal => {
            if (modal.style.display === 'flex') {
                modal.style.display = 'none';
                document.body.classList.remove('modal-open');
            }
        });
    }
});

// Product Details Modal
let currentModalProduct = null;
let modalQuantity = 1;

function openProductDetails(productId) {
    // Find the product
    database.ref(`products/${productId}`).once('value', (snapshot) => {
        const product = snapshot.val();
        if (!product) return;
        
        currentModalProduct = { id: productId, ...product };
        modalQuantity = 1;
        
        // Populate modal
        const image = product.image || '🰰';
        let imageHTML;
        if (image.startsWith('http://') || image.startsWith('https://')) {
            imageHTML = `<img src="${image}" alt="${product.name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 10px;">`;
        } else {
            imageHTML = image;
        }
        
        document.getElementById('productModalImage').innerHTML = imageHTML;
        document.getElementById('productModalName').textContent = product.name;
        document.getElementById('productModalPrice').textContent = `₱${parseFloat(product.price).toFixed(2)}`;
        document.getElementById('productModalCategory').textContent = product.category;
        document.getElementById('productModalDescription').textContent = product.description || 'No description available.';
        document.getElementById('modalQuantity').textContent = modalQuantity;
        
        openModal('productModal');
    });
}

function changeModalQuantity(change) {
    modalQuantity += change;
    if (modalQuantity < 1) modalQuantity = 1;
    if (modalQuantity > 99) modalQuantity = 99;
    document.getElementById('modalQuantity').textContent = modalQuantity;
}

function addToCartFromModal() {
    if (!currentModalProduct) return;
    
    const existingItem = cart.find(item => item.name === currentModalProduct.name);
    if (existingItem) {
        existingItem.quantity += modalQuantity;
    } else {
        cart.push({ 
            name: currentModalProduct.name, 
            price: currentModalProduct.price, 
            quantity: modalQuantity 
        });
    }
    
    updateCartCount();
    showNotification(`${modalQuantity}x ${currentModalProduct.name} added to cart!`);
    closeModal('productModal');
    modalQuantity = 1;
}