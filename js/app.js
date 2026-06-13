// RubiLab — app.js | Global Application Controller & Particle Engine

// ========================================================
// 🛠️ ZARZĄDZANIE KATEGORIAMI SKLEPU
// ========================================================
// TUTAJ DODAWAJ NOWE KATEGORIE! 
// Automatycznie zaktualizują się one w Panelu Admina (dodawanie/edycja) 
// oraz w filtrach na stronie Katalogu (products.html).
window.RUBILAB_CATEGORIES = [
    { id: 'Dinusie', name: 'Dinusie' },
    { id: 'Spinery', name: 'Spinery' },
    { id: 'Breloki', name: 'Breloki' },
    { id: 'Keyrambity', name: 'Keyrambity' },
    { id: 'Smoki', name: 'Smoki' }
];

// PWA: Service Worker Registration
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js')
            .then(registration => console.log('PWA Service Worker registered:', registration.scope))
            .catch(error => console.log('PWA Service Worker registration failed:', error));
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    // --------------------------------------------------------
    // 0. LOAD DYNAMIC ANALYTICS (GA4 & Meta Pixel)
    // --------------------------------------------------------
    try {
        const doc = await window.db.collection('settings').doc('analytics').get();
        if (doc.exists) {
            const data = doc.data();
            
            // GA4
            if (data.ga4Id) {
                const gaScript1 = document.createElement('script');
                gaScript1.async = true;
                gaScript1.src = `https://www.googletagmanager.com/gtag/js?id=${data.ga4Id}`;
                document.head.appendChild(gaScript1);
                
                const gaScript2 = document.createElement('script');
                gaScript2.innerHTML = `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${data.ga4Id}');
                `;
                document.head.appendChild(gaScript2);
            }
            
            // Meta Pixel
            if (data.metaPixelId) {
                const pixelScript = document.createElement('script');
                pixelScript.innerHTML = `
                  !function(f,b,e,v,n,t,s)
                  {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                  n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                  n.queue=[];t=b.createElement(e);t.async=!0;
                  t.src=v;s=b.getElementsByTagName(e)[0];
                  s.parentNode.insertBefore(t,s)}(window, document,'script',
                  'https://connect.facebook.net/en_US/fbevents.js');
                  fbq('init', '${data.metaPixelId}');
                  fbq('track', 'PageView');
                `;
                document.head.appendChild(pixelScript);
                
                const noScript = document.createElement('noscript');
                noScript.innerHTML = `<img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${data.metaPixelId}&ev=PageView&noscript=1"/>`;
                document.head.appendChild(noScript);
            }
        }
    } catch (err) {
        console.error("Could not load analytics settings", err);
    }

    // --------------------------------------------------------
    // 1. BACKGROUND PARTICLES ENGINE (CANVAS)
    // --------------------------------------------------------
    const canvas = document.getElementById('hero-canvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        let particles = [];
        const maxParticles = 50; // Optimized count
        const connectionDistance = 110;
        let mouse = { x: null, y: null, radius: 120 };
        let isCanvasVisible = true;

        const resizeCanvas = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            initParticles();
        };

        class Particle {
            constructor() {
                this.x = Math.random() * canvas.width;
                this.y = Math.random() * canvas.height;
                this.vx = (Math.random() - 0.5) * 0.5;
                this.vy = (Math.random() - 0.5) * 0.5;
                this.radius = Math.random() * 2 + 1;
                // Alternate particle colors between ruby neon and cyber turquoise
                this.color = Math.random() > 0.5 ? '#ff0055' : '#00f0ff';
                this.glowColor = this.color === '#ff0055' ? 'rgba(255, 0, 85, 0.15)' : 'rgba(0, 240, 255, 0.15)';
            }

            draw() {
                // Optimized glow simulation: 2 simple arcs instead of GPU-heavy context shadows
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.radius * 3.5, 0, Math.PI * 2);
                ctx.fillStyle = this.glowColor;
                ctx.fill();

                ctx.beginPath();
                ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
                ctx.fillStyle = this.color;
                ctx.fill();
            }

            update() {
                // Bounce on boundaries
                if (this.x < 0 || this.x > canvas.width) this.vx = -this.vx;
                if (this.y < 0 || this.y > canvas.height) this.vy = -this.vy;

                // Mouse interaction (push away)
                if (mouse.x !== null && mouse.y !== null) {
                    const dx = this.x - mouse.x;
                    const dy = this.y - mouse.y;
                    const distance = Math.hypot(dx, dy);

                    if (distance < mouse.radius) {
                        const force = (mouse.radius - distance) / mouse.radius;
                        const angle = Math.atan2(dy, dx);
                        this.x += Math.cos(angle) * force * 1.5;
                        this.y += Math.sin(angle) * force * 1.5;
                    }
                }

                this.x += this.vx;
                this.y += this.vy;
            }
        }

        const initParticles = () => {
            particles = [];
            for (let i = 0; i < maxParticles; i++) {
                particles.push(new Particle());
            }
        };

        const drawConnections = () => {
            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const dx = particles[i].x - particles[j].x;
                    const dy = particles[i].y - particles[j].y;
                    const dist = Math.hypot(dx, dy);

                    if (dist < connectionDistance) {
                        const opacity = (connectionDistance - dist) / connectionDistance * 0.1;
                        ctx.beginPath();
                        ctx.moveTo(particles[i].x, particles[i].y);
                        ctx.lineTo(particles[j].x, particles[j].y);
                        ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
                        ctx.lineWidth = 0.6;
                        ctx.stroke();
                    }
                }
            }
        };

        let animationFrameId;
        const animate = () => {
            if (!isCanvasVisible) return;

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            particles.forEach(p => {
                p.update();
                p.draw();
            });

            drawConnections();
            animationFrameId = requestAnimationFrame(animate);
        };

        // Stop animating particles when the canvas is scrolled off-screen
        if (typeof IntersectionObserver !== 'undefined') {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    isCanvasVisible = entry.isIntersecting;
                    if (isCanvasVisible) {
                        cancelAnimationFrame(animationFrameId);
                        animationFrameId = requestAnimationFrame(animate);
                    }
                });
            }, { threshold: 0.05 });
            observer.observe(canvas);
        }

        // Debounce resize
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(resizeCanvas, 150);
        });

        window.addEventListener('mousemove', (e) => {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
        }, { passive: true });

        window.addEventListener('mouseleave', () => {
            mouse.x = null;
            mouse.y = null;
        });

        resizeCanvas();
    }

    // --------------------------------------------------------
    // 2. HEADER SCROLL & MOBILE NAVIGATION
    // --------------------------------------------------------
    const headerElement = document.getElementById('main-header');
    if (headerElement) {
        let isScrolled = false;
        window.addEventListener('scroll', () => {
            const shouldScroll = window.scrollY > 40;
            if (shouldScroll !== isScrolled) {
                isScrolled = shouldScroll;
                headerElement.classList.toggle('scrolled', isScrolled);
            }
        }, { passive: true });
    }

    const mobileBtn = document.getElementById('mobile-menu-btn');
    const navbar = document.getElementById('navbar');
    if (mobileBtn && navbar) {
        mobileBtn.addEventListener('click', () => {
            navbar.classList.toggle('mobile-active');
            // Change button text or icon
            if (navbar.classList.contains('mobile-active')) {
                mobileBtn.innerHTML = '✕';
            } else {
                mobileBtn.innerHTML = '☰';
            }
        });

        // Close navbar when nav link is clicked
        navbar.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                navbar.classList.remove('mobile-active');
                mobileBtn.innerHTML = '☰';
            });
        });
    }

    // --------------------------------------------------------
    // 3. TOAST SYSTEM
    // --------------------------------------------------------
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.id = 'app-toast';
    document.body.appendChild(toast);

    window.showToast = (message, type = 'success') => {
        const icon = type === 'success'
            ? '<span class="toast-icon success">✓</span>'
            : '<span class="toast-icon info">ℹ</span>';

        toast.innerHTML = `${icon} <span>${message}</span>`;
        toast.style.borderColor = type === 'success' ? 'var(--success)' : 'var(--primary)';
        toast.style.boxShadow = type === 'success'
            ? '0 10px 30px rgba(0, 255, 136, 0.15), 0 0 15px rgba(0, 255, 136, 0.25)'
            : '0 10px 30px rgba(255, 0, 85, 0.2), 0 0 15px var(--primary-glow)';

        toast.classList.add('active');

        setTimeout(() => {
            toast.classList.remove('active');
        }, 3000);
    };

    // --------------------------------------------------------
    // 4. KOSZYK SHOPPING CART SYSTEM
    // --------------------------------------------------------
    window.cartState = {
        items: JSON.parse(localStorage.getItem('rubilab_cart')) || [],

        save() {
            localStorage.setItem('rubilab_cart', JSON.stringify(this.items));
            this.updateCounter();
            this.render();
        },

        addItem(product, color, qty = 1) {
            const existingItem = this.items.find(item => item.id === product.id && item.color === color);
            const currentQty = existingItem ? existingItem.quantity : 0;
            const newQty = currentQty + qty;

            if (product.stock !== undefined && newQty > product.stock) {
                window.showToast(`Mamy tylko ${product.stock} szt. w magazynie!`, 'error');
                return;
            }

            if (existingItem) {
                existingItem.quantity = newQty;
                existingItem.stock = product.stock;
            } else {
                this.items.push({
                    id: product.id,
                    name: product.name,
                    price: product.price,
                    color: color,
                    quantity: qty,
                    stock: product.stock,
                    svgMarkup: product.svgMarkup
                });
            }
            this.save();
            window.showToast(`Dodano ${qty}x "${product.name}" (${color}) do koszyka!`);
        },

        removeItem(productId, color) {
            const index = this.items.findIndex(item => item.id === productId && item.color === color);
            if (index !== -1) {
                const name = this.items[index].name;
                this.items.splice(index, 1);
                this.save();
                window.showToast(`Usunięto "${name}" z koszyka.`, 'info');
            }
        },

        updateQty(productId, color, change) {
            const item = this.items.find(item => item.id === productId && item.color === color);
            if (item) {
                const newQty = item.quantity + change;
                if (change > 0 && item.stock !== undefined && newQty > item.stock) {
                    window.showToast(`Maksymalna dostępna ilość to ${item.stock} szt.`, 'error');
                    return;
                }
                item.quantity = newQty;
                if (item.quantity <= 0) {
                    this.removeItem(productId, color);
                } else {
                    this.save();
                }
            }
        },

        getCartCount() {
            return this.items.reduce((total, item) => total + item.quantity, 0);
        },

        getCartTotal() {
            return this.items.reduce((total, item) => total + (item.price * item.quantity), 0);
        },

        updateCounter() {
            const cartCountElement = document.getElementById('cart-count');
            if (cartCountElement) {
                const count = this.getCartCount();
                cartCountElement.textContent = count;
                if (count === 0) {
                    cartCountElement.classList.add('hidden');
                } else {
                    cartCountElement.classList.remove('hidden');
                }
            }
        },

        render() {
            const container = document.getElementById('cart-items-container');
            const totalElement = document.getElementById('cart-total-price');
            const subtotalElement = document.getElementById('cart-subtotal-price');

            if (!container) return;

            if (this.items.length === 0) {
                container.innerHTML = `<div class="cart-empty-message">Twój koszyk jest pusty.<br>Dodaj jakieś antystresowe gadżety!</div>`;
                if (totalElement) totalElement.textContent = '0.00 zł';
                if (subtotalElement) subtotalElement.textContent = '0.00 zł';
                return;
            }

            container.innerHTML = this.items.map(item => `
                <div class="cart-item">
                    <div class="cart-item-img-wrapper" style="color: var(--secondary);">
                        ${item.svgMarkup}
                    </div>
                    <div class="cart-item-info">
                        <h5>${item.name}</h5>
                        <div class="cart-item-spec">
                            Kolor: ${item.color}
                        </div>
                        <div class="cart-item-qty-controls">
                            <button class="qty-btn dec-qty" data-id="${item.id}" data-color="${item.color}">-</button>
                            <span class="cart-item-qty-val">${item.quantity}</span>
                            <button class="qty-btn inc-qty" data-id="${item.id}" data-color="${item.color}">+</button>
                        </div>
                    </div>
                    <div class="cart-item-right">
                        <span class="cart-item-price">${(item.price * item.quantity).toFixed(2)} zł</span>
                        <button class="cart-item-remove" data-id="${item.id}" data-color="${item.color}">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                        </button>
                    </div>
                </div>
            `).join('');

            const total = this.getCartTotal();
            if (subtotalElement) subtotalElement.textContent = `${total.toFixed(2)} zł`;

            // Aktualizacja dostawy w koszyku
            const deliveryRows = document.querySelectorAll('.cart-summary-row');
            let deliveryRow = Array.from(deliveryRows).find(row => {
                const firstSpan = row.querySelector('span');
                return firstSpan && firstSpan.textContent.trim() === 'Dostawa';
            });

            if (deliveryRow) {
                const valSpan = deliveryRow.querySelectorAll('span')[1];
                if (valSpan) {
                    if (total >= 150) {
                        valSpan.textContent = 'Darmowa';
                        valSpan.style.color = 'var(--success)';
                        valSpan.style.fontWeight = '600';
                        valSpan.style.fontSize = '';
                        if (totalElement) totalElement.textContent = `${total.toFixed(2)} zł`;
                    } else if (total > 0) {
                        valSpan.textContent = 'od 12.95 zł';
                        valSpan.style.color = 'var(--text-muted)';
                        valSpan.style.fontWeight = 'normal';
                        valSpan.style.fontSize = '0.9rem';
                        if (totalElement) totalElement.textContent = `${(total + 12.95).toFixed(2)} zł`;
                    } else {
                        valSpan.textContent = '0.00 zł';
                        valSpan.style.color = 'var(--text-muted)';
                        valSpan.style.fontWeight = 'normal';
                        valSpan.style.fontSize = '0.9rem';
                        if (totalElement) totalElement.textContent = '0.00 zł';
                    }
                }
            } else {
                if (totalElement) totalElement.textContent = `${total.toFixed(2)} zł`;
            }
            
            // Wstrzyknięcie Cross-Sellingu
            this.renderCrossSell();
        },

        async renderCrossSell() {
            const container = document.getElementById('cart-items-container');
            if (!container || this.items.length === 0) return;

            let crossSellDiv = document.getElementById('cart-cross-sell');
            if (!crossSellDiv) {
                crossSellDiv = document.createElement('div');
                crossSellDiv.id = 'cart-cross-sell';
                crossSellDiv.style.marginTop = '20px';
                crossSellDiv.style.paddingTop = '20px';
                crossSellDiv.style.borderTop = '1px dashed rgba(255,255,255,0.1)';
                container.appendChild(crossSellDiv);
            }

            try {
                // Pobieramy produkty poniżej 40 zł (np. Breloki, tańsze wersje)
                const snapshot = await window.db.collection('products')
                    .where('price', '<=', 40)
                    .limit(5)
                    .get();

                if (snapshot.empty) {
                    crossSellDiv.style.display = 'none';
                    return;
                }
                
                // Szukamy takiego, którego nie ma w koszyku
                let suggested = null;
                snapshot.forEach(doc => {
                    if (!suggested && !this.items.find(i => i.id === doc.id)) {
                        suggested = { id: doc.id, ...doc.data() };
                    }
                });

                if (!suggested) {
                    crossSellDiv.style.display = 'none';
                    return;
                }
                
                crossSellDiv.style.display = 'block';

                const defaultColorName = (suggested.colors && suggested.colors.length > 0) ? (suggested.colors[0].name || suggested.colors[0]) : 'Domyślny';
                const defaultColorHex = (suggested.colors && suggested.colors[0] && suggested.colors[0].hex) ? suggested.colors[0].hex : '#ffffff';
                
                crossSellDiv.innerHTML = `
                    <h5 style="color:var(--text-muted); font-size:0.85rem; margin-bottom:10px; text-transform:uppercase; letter-spacing:1px;">🔥 Klienci kupują również:</h5>
                    <div style="display:flex; align-items:center; gap:10px; background:rgba(0,0,0,0.3); padding:10px; border-radius:8px; border: 1px solid rgba(255,255,255,0.05);">
                        <div style="width:40px; height:40px; color:${defaultColorHex}; display:flex; align-items:center; justify-content:center;">
                            ${suggested.svgMarkup || '<div style="font-size:1.5rem;">📦</div>'}
                        </div>
                        <div style="flex-grow:1;">
                            <div style="font-size:0.9rem; font-weight:bold; line-height:1.2;">${suggested.name}</div>
                            <div style="color:var(--primary); font-size:0.85rem; font-weight:bold; margin-top:2px;">${suggested.price.toFixed(2)} zł</div>
                        </div>
                        <button class="btn btn-primary btn-sm add-cross-sell-btn" data-id="${suggested.id}" data-color="${defaultColorName}" style="padding: 6px 12px; font-size:0.8rem; border-radius:6px; box-shadow: 0 0 10px rgba(255,0,85,0.3);">
                            + Dodaj
                        </button>
                    </div>
                `;
            } catch(e) {
                console.log("Cross-sell load error", e);
            }
        }
    };

    // --------------------------------------------------------
    // 5. DRAWER CART CONTROLS
    // --------------------------------------------------------
    const cartBtn = document.getElementById('cart-btn');
    const cartDrawer = document.getElementById('cart-drawer');
    const closeCartBtn = document.getElementById('close-cart');

    if (cartBtn && cartDrawer) {
        cartBtn.addEventListener('click', () => {
            cartDrawer.classList.add('active');
        });
    }

    if (closeCartBtn && cartDrawer) {
        closeCartBtn.addEventListener('click', () => {
            cartDrawer.classList.remove('active');
        });

        // Close on clicking overlay
        cartDrawer.addEventListener('click', (e) => {
            if (e.target === cartDrawer) {
                cartDrawer.classList.remove('active');
            }
        });
    }

    // Event delegation inside cart drawer
    const cartItemsContainer = document.getElementById('cart-items-container');
    if (cartItemsContainer) {
        cartItemsContainer.addEventListener('click', (e) => {
            // Find target buttons
            const incBtn = e.target.closest('.inc-qty');
            const decBtn = e.target.closest('.dec-qty');
            const removeBtn = e.target.closest('.cart-item-remove');
            const crossSellBtn = e.target.closest('.add-cross-sell-btn');

            if (incBtn) {
                const id = incBtn.dataset.id;
                const color = incBtn.dataset.color;
                window.cartState.updateQty(id, color, 1);
            } else if (decBtn) {
                const id = decBtn.dataset.id;
                const color = decBtn.dataset.color;
                window.cartState.updateQty(id, color, -1);
            } else if (removeBtn) {
                const id = removeBtn.dataset.id;
                const color = removeBtn.dataset.color;
                window.cartState.removeItem(id, color);
            } else if (crossSellBtn) {
                const id = crossSellBtn.dataset.id;
                const color = crossSellBtn.dataset.color;
                
                // Fetch product details for correct SVG
                window.db.collection('products').doc(id).get().then(doc => {
                    if (doc.exists) {
                        const data = doc.data();
                        window.cartState.addItem({
                            id: doc.id,
                            name: data.name,
                            price: parseFloat(data.price),
                            selectedColor: color,
                            svgMarkup: data.svgMarkup || '<div style="font-size:3rem;">📦</div>'
                        });
                    }
                }).catch(err => console.error("Could not add cross-sell item", err));
            }
        });
    }

    // Checkout Button Hook
    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', async () => {
            if (window.cartState.items.length === 0) {
                window.showToast("Twój koszyk jest pusty!", "info");
                return;
            }

            checkoutBtn.disabled = true;
            checkoutBtn.textContent = "Ładowanie...";

            // CROSS-SELL LOGIC
            let crossProduct = null;
            try {
                if (window.db) {
                    const snapshot = await window.db.collection('products').limit(5).get();
                    if (!snapshot.empty) {
                        const dbProds = [];
                        snapshot.forEach(doc => {
                            dbProds.push({ id: doc.id, ...doc.data() });
                        });
                        // Wybierz produkt którego nie ma w koszyku
                        const inCartIds = window.cartState.items.map(i => i.id);
                        const available = dbProds.filter(p => !inCartIds.includes(p.id));
                        if (available.length > 0) {
                            // Wylosuj jeden
                            crossProduct = available[Math.floor(Math.random() * available.length)];
                        }
                    }
                }
            } catch (e) {
                console.error("Cross-sell error", e);
            }

            if (!crossProduct) {
                // Brak ofert dosprzedaży
                window.location.href = 'checkout.html';
                return;
            }

            // Pokaż Popup Cross-Sell
            const modal = document.createElement('div');
            // Blokada scrollowania strony w tle i zapobieganie przesuwaniu się strony (Scrollbar Shift) - tylko na desktopie
            const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
            if (window.innerWidth > 768 && scrollbarWidth > 0) {
                document.body.style.paddingRight = `${scrollbarWidth}px`;
                const header = document.getElementById('main-header');
                if (header) header.style.paddingRight = `${scrollbarWidth}px`;
            }
            document.body.style.overflow = 'hidden';

            modal.style.cssText = `
                position: fixed; inset: 0; background: rgba(0,0,0,0.85); backdrop-filter: blur(15px);
                z-index: 999999; display: flex; align-items: center; justify-content: center;
                opacity: 0; transition: opacity 0.4s ease; padding: 20px;
                overflow-y: auto; overflow-x: hidden;
            `;

            modal.innerHTML = `
                <div class="glass-panel" style="max-width: 500px; width: 100%; padding: 40px; text-align: center; position: relative; transform: scale(0.9) translateY(20px); transition: all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275); background: linear-gradient(145deg, rgba(20,20,25,0.95), rgba(10,10,15,0.98)); border: 1px solid rgba(255,0,85,0.3); box-shadow: 0 30px 60px rgba(0,0,0,0.9), inset 0 0 40px rgba(255,0,85,0.05); border-radius: 28px;">
                    <button id="cs-close" style="position: absolute; top: 20px; right: 25px; background: none; border: none; color: var(--text-muted); font-size: 32px; cursor: pointer; transition: color 0.2s; z-index: 2;">&times;</button>
                    
                    <div style="font-size: 50px; margin-bottom: 15px; filter: drop-shadow(0 0 20px rgba(255,215,0,0.5)); animation: bounce-slow 2s infinite ease-in-out;">🎁</div>
                    <h2 style="color: white; margin-bottom: 10px; font-size: 1.8rem; font-weight: 800;">Zanim przejdziesz dalej...</h2>
                    <p style="margin-bottom: 30px; color: var(--text-muted); font-size: 1.05rem;">Zauważyliśmy, że ten produkt świetnie pasuje do Twojego wyboru!</p>
                    
                    <div style="background: radial-gradient(circle, rgba(255,255,255,0.05) 0%, transparent 80%); border-radius: 20px; padding: 30px 20px; margin-bottom: 30px; border: 1px solid rgba(255,255,255,0.03); position: relative; overflow: hidden;">
                        <div style="position: absolute; top: -20px; right: -20px; background: var(--primary); color: white; font-weight: bold; font-size: 0.75rem; padding: 20px 40px; transform: rotate(45deg); box-shadow: 0 5px 15px rgba(255,0,85,0.4);">HIT!</div>
                        
                        <div style="height: 200px; display: flex; justify-content: center; align-items: center; margin-bottom: 20px;">
                            ${crossProduct.svgMarkup ? crossProduct.svgMarkup.replace('<svg', '<svg style="width: 100%; height: 100%; max-width: 180px; max-height: 180px; filter: drop-shadow(0 20px 20px rgba(0,0,0,0.8)); transition: transform 0.4s;" onmouseover="this.style.transform=\'scale(1.1)\'" onmouseout="this.style.transform=\'scale(1)\'"') : `<img src="${crossProduct.image}" style="width: 100%; height: 100%; object-fit: contain; max-width: 180px; filter: drop-shadow(0 20px 20px rgba(0,0,0,0.8)); transition: transform 0.4s;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'">`}
                        </div>
                        <h3 style="margin-bottom: 8px; font-size: 1.5rem; font-weight: 800;">${crossProduct.name}</h3>
                        <p style="color: var(--primary); font-size: 1.8rem; font-weight: 900; margin-bottom: 5px; text-shadow: 0 0 15px rgba(255,0,85,0.3);">${parseFloat(crossProduct.price).toFixed(2)} zł</p>
                    </div>

                    <div style="display: flex; flex-direction: column; gap: 15px;">
                        <button id="cs-add" class="btn btn-primary btn-lg" style="width: 100%; font-weight: 800; font-size: 1.1rem; padding: 18px; box-shadow: 0 10px 30px rgba(255,0,85,0.3); border-radius: 14px;">
                            Dodaj ten Hit do zamówienia!
                        </button>
                        <button id="cs-skip" class="btn btn-outline" style="width: 100%; border: none; font-size: 1rem; color: var(--text-muted);">
                            Nie, dziękuję. Przejdź do kasy
                        </button>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            // Animate in
            requestAnimationFrame(() => {
                modal.style.opacity = '1';
                modal.querySelector('.glass-panel').style.transform = 'scale(1) translateY(0)';
            });

            const closeAndGo = () => {
                modal.style.opacity = '0';
                modal.querySelector('.glass-panel').style.transform = 'scale(0.9) translateY(20px)';
                setTimeout(() => {
                    modal.remove();
                    document.body.style.paddingRight = '';
                    const header = document.getElementById('main-header');
                    if (header) header.style.paddingRight = '';
                    document.body.style.overflow = '';
                    window.location.href = 'checkout.html';
                }, 300);
            };

            modal.querySelector('#cs-close').addEventListener('click', closeAndGo);
            modal.querySelector('#cs-skip').addEventListener('click', closeAndGo);

            modal.querySelector('#cs-add').addEventListener('click', () => {
                const addBtn = modal.querySelector('#cs-add');
                addBtn.textContent = "Dodano!";
                addBtn.style.background = "var(--success)";
                addBtn.style.color = "#000";

                // add to cart
                const addedColorObj = crossProduct.colors && crossProduct.colors[0] ? crossProduct.colors[0] : null;
                const finalColor = addedColorObj ? (typeof addedColorObj === 'object' ? addedColorObj.name : addedColorObj) : 'Domyślny';
                const finalStock = addedColorObj && typeof addedColorObj === 'object' && addedColorObj.stock !== undefined ? addedColorObj.stock : crossProduct.stock;
                
                window.cartState.addItem({
                    id: crossProduct.id,
                    name: crossProduct.name,
                    price: parseFloat(crossProduct.price),
                    stock: finalStock,
                    svgMarkup: `<img src="${crossProduct.image}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 12px;">`
                }, finalColor);

                setTimeout(() => {
                    closeAndGo();
                }, 600);
            });

            checkoutBtn.disabled = false;
            checkoutBtn.textContent = "Przejdź do kasy";
        });
    }

    // --------------------------------------------------------
    // 7. PRODUCT MODAL (Quick View)
    // --------------------------------------------------------
    window.openProductModal = (product, preselectedColorName = null) => {
        // Blokada scrollowania strony w tle i zapobieganie przesuwaniu się strony (Scrollbar Shift) - tylko na desktopie
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        if (window.innerWidth > 768 && scrollbarWidth > 0) {
            document.body.style.paddingRight = `${scrollbarWidth}px`;
            const header = document.getElementById('main-header');
            if (header) header.style.paddingRight = `${scrollbarWidth}px`;
        }
        document.body.style.overflow = 'hidden';

        // Create Modal Overlay
        const modal = document.createElement('div');
        modal.id = 'product-modal';
        modal.style.cssText = `
            position: fixed; inset: 0; background: rgba(5,5,8,0.85); backdrop-filter: blur(25px);
            z-index: 999999; display: flex; align-items: flex-start; justify-content: center;
            opacity: 0; transition: opacity 0.3s ease; padding: 40px 20px;
            overflow-y: auto; overflow-x: hidden;
        `;

        // Ustal domyślny kolor
        let activeColor = preselectedColorName;
        if (!activeColor && product.colors && product.colors.length > 0) {
            activeColor = product.colors[0].name;
        }

        // Pokaż kolory
        const colorsHtml = (product.colors && product.colors.length > 0) ? product.colors.map(c => {
            let bgStyle = `background-color: ${c.hex || '#ccc'};`;
            if (c.name && c.name.toLowerCase().includes('galaxy')) {
                bgStyle = `background: linear-gradient(45deg, #4A00E0, #8E2DE2, #FF007F);`;
            } else if (c.hex2) {
                bgStyle = `background: linear-gradient(135deg, ${c.hex || '#ccc'} 50%, ${c.hex2} 50%);`;
            }
            return `
            <div class="pm-color-option ${c.name === activeColor ? 'active' : ''}" 
                 data-color-name="${c.name}" 
                 style="${bgStyle}"
                 title="${c.name}">
            </div>
            `;
        }).join('') : '<span style="color:var(--text-muted);">Standardowy</span>';

        let isAdmin = false;
        try {
            const currentUser = firebase.auth().currentUser;
            if (currentUser && currentUser.email === 'rubilab3dd@gmail.com') {
                isAdmin = true;
            }
        } catch (e) { }

        const adminEditBtnHtml = isAdmin ? `
            <a href="admin-edit-product.html?id=${product.id}" target="_blank" style="display: flex; align-items: center; justify-content: center; gap: 10px; background: rgba(255, 204, 0, 0.1); border: 1px solid #ffcc00; color: #ffcc00; padding: 12px; border-radius: 8px; text-decoration: none; font-weight: bold; margin-bottom: 25px; transition: background 0.2s;">
                <span>✏️ Tryb Admina: Edytuj ten produkt</span>
            </a>
        ` : '';

        modal.innerHTML = `
            <style>
                #pm-inner-panel {
                    grid-template-columns: 1fr 1.15fr;
                }
                
                /* Premium Scrollbars */
                #pm-reviews-container::-webkit-scrollbar {
                    width: 5px;
                }
                #pm-reviews-container::-webkit-scrollbar-track {
                    background: rgba(255, 255, 255, 0.01);
                }
                #pm-reviews-container::-webkit-scrollbar-thumb {
                    background: rgba(255, 255, 255, 0.1);
                    border-radius: 10px;
                }
                #pm-reviews-container::-webkit-scrollbar-thumb:hover {
                    background: var(--primary);
                }

                .pm-color-option {
                    width: 36px;
                    height: 36px;
                    border-radius: 50%;
                    cursor: pointer;
                    border: 2px solid rgba(255,255,255,0.15);
                    transition: var(--transition);
                }
                .pm-color-option:hover {
                    transform: scale(1.15);
                    border-color: rgba(255, 255, 255, 0.6);
                }
                .pm-color-option.active {
                    border-color: var(--primary);
                    box-shadow: 0 0 15px var(--primary-glow), inset 0 0 0 2px rgba(10,10,15,0.95);
                    transform: scale(1.1);
                }

                /* Mobile responsive overrides */
                @media (max-width: 768px) {
                    #product-modal {
                        padding: 15px 10px !important;
                    }
                    #pm-inner-panel {
                        grid-template-columns: 1fr !important;
                        padding: 24px 16px !important;
                        gap: 24px !important;
                        border-radius: 20px !important;
                    }
                    #pm-img-container {
                        padding: 15px !important;
                        aspect-ratio: auto !important;
                        height: 220px !important;
                    }
                    #pm-img-container svg, #pm-img-container img {
                        max-height: 180px !important;
                    }
                    #pm-close {
                        top: 10px !important;
                        right: 10px !important;
                        width: 34px !important;
                        height: 34px !important;
                        font-size: 20px !important;
                    }
                }
            </style>
            <div id="pm-inner-panel" style="max-width: 900px; width: 100%; display: grid; gap: 25px; padding: 25px; position: relative; transform: scale(0.95); transition: transform 0.4s cubic-bezier(0.165, 0.84, 0.44, 1); background: rgba(13,13,20,0.95); border: 1px solid rgba(255, 0, 85, 0.25); border-radius: 24px; box-shadow: 0 30px 70px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.1), 0 0 30px rgba(255, 0, 85, 0.05); margin: auto;">
                <button id="pm-close" style="position: absolute; top: 15px; right: 15px; width: 36px; height: 36px; border-radius: 50%; background: rgba(255,255,255,0.05); border: 1px solid var(--border-glass); color: var(--text-main); font-size: 20px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: var(--transition); z-index: 10;" onmouseover="this.style.background='rgba(255,0,85,0.2)'; this.style.borderColor='var(--primary)'; this.style.transform='rotate(90deg)'" onmouseout="this.style.background='rgba(255,255,255,0.05)'; this.style.borderColor='var(--border-glass)'; this.style.transform='rotate(0deg)'">&times;</button>
                
                <!-- Lewa strona: Zdjęcie -->
                <div style="display: flex; flex-direction: column; gap: 10px; justify-content: center;">
                    <div id="pm-img-container" style="background: radial-gradient(circle at center, rgba(255,0,85,0.06) 0%, rgba(0,240,255,0.02) 70%, rgba(0,0,0,0.4) 100%); border: 1px solid rgba(255,255,255,0.04); box-shadow: inset 0 0 40px rgba(0,0,0,0.6), 0 15px 35px rgba(0,0,0,0.4); border-radius: 18px; padding: 20px; width: 100%; display: flex; align-items: center; justify-content: center; position: relative; aspect-ratio: 1/1; transition: var(--transition); overflow: hidden;">
                        ${product.svgMarkup ? product.svgMarkup.replace('<svg', `<svg style="width: 100%; height: auto; max-width: 300px; max-height: 300px; filter: drop-shadow(0 20px 20px rgba(0,0,0,0.8)); transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);" onmouseover="if(window.innerWidth>768) this.style.transform='scale(1.08) rotate(1deg)'" onmouseout="if(window.innerWidth>768) this.style.transform='scale(1) rotate(0deg)'"`) : `<img src="${product.image}" style="width: 100%; height: auto; object-fit: contain; max-width: 300px; max-height: 300px; filter: drop-shadow(0 20px 20px rgba(0,0,0,0.8)); border-radius: 12px; transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);" onmouseover="if(window.innerWidth>768) this.style.transform='scale(1.08) rotate(1deg)'" onmouseout="if(window.innerWidth>768) this.style.transform='scale(1) rotate(0deg)'">`}
                    </div>
                </div>

                <!-- Prawa strona: Informacje -->
                <div style="display: flex; flex-direction: column;">
                    <div style="color: var(--secondary); font-size: 0.8rem; font-weight: bold; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 4px;">${product.category || 'RubiLab 3D'}</div>
                    ${product.author ? `<div style="font-size: 0.75rem; color: #00f0ff; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px; border: 1px solid rgba(0, 240, 255, 0.3); display: inline-block; padding: 2px 6px; border-radius: 4px; background: rgba(0, 240, 255, 0.1);">Zaprojektowane przez: ${product.author}</div>` : ''}
                    <h2 style="font-size: 1.8rem; font-weight: 800; margin-bottom: 8px; line-height: 1.25; background: linear-gradient(120deg, #fff, #8e8e9f); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">${product.name}</h2>
                    
                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px; color: #ffcc00; font-size: 1rem;">
                        <span>${'★'.repeat(Math.round(product.rating || 5))}<span style="color:rgba(255,255,255,0.2)">${'★'.repeat(5 - Math.round(product.rating || 5))}</span></span>
                        <span style="color: var(--text-muted); font-size: 0.85rem; font-weight:bold;">${parseFloat(product.rating || 5).toFixed(1)} / 5.0</span>
                    </div>

                    <div style="display: flex; align-items: baseline; gap: 12px; margin-bottom: 10px;">
                        <div style="font-size: 2.1rem; font-weight: 900; color: #fff; text-shadow: 0 0 20px rgba(255,255,255,0.1);">
                            ${product.price ? parseFloat(product.price).toFixed(2) : '0.00'} <span style="font-size: 1.1rem; color: var(--text-muted); font-weight: 500;">zł</span>
                        </div>
                        ${product.oldPrice ? `<s style="color: var(--text-muted); font-size: 1.1rem;">${parseFloat(product.oldPrice).toFixed(2)} zł</s>` : ''}
                    </div>
                    
                    <div style="font-size: 0.75rem; font-weight: 700; color: #ffcc00; margin-bottom: 15px; border: 1px solid rgba(255,204,0,0.3); padding: 4px 8px; border-radius: 6px; display: inline-block; background: rgba(255,204,0,0.1);">⚠️ Produkt dla osób powyżej 14 lat (nie jest zabawką)</div>
                    
                    <div style="font-size: 0.85rem; margin-bottom: 20px; display: flex; align-items: center; gap: 6px; color: ${product.stock > 0 ? 'var(--text-muted)' : '#ff4444'};">
                        <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: ${product.stock > 0 ? 'var(--success)' : '#ff4444'}; box-shadow: 0 0 8px ${product.stock > 0 ? 'var(--success)' : '#ff4444'};"></span>
                        Dostępność: <strong style="color: ${product.stock > 0 ? '#fff' : '#ff4444'}; font-weight: 600;">${product.stock > 0 ? product.stock + ' szt.' : 'Brak na magazynie'}</strong>
                    </div>

                    <!-- Wybór koloru -->
                    <div style="margin-bottom: 20px;">
                        <div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 6px; font-weight: bold; text-transform: uppercase;">Wybierz kolor</div>
                        <div style="display: flex; gap: 10px;" id="pm-colors-container">
                            ${colorsHtml}
                        </div>
                    </div>

                    <!-- Ilość i Dodaj -->
                    ${adminEditBtnHtml}
                    <div style="display: flex; gap: 12px; margin-bottom: 20px; align-items: center;">
                        <div style="display: flex; align-items: center; background: rgba(255,255,255,0.05); border: 1px solid var(--border-glass); border-radius: 10px; overflow: hidden; ${product.stock > 0 ? '' : 'opacity:0.3; pointer-events:none;'}">
                            <button id="pm-qty-minus" style="width: 36px; height: 44px; background: none; border: none; color: white; font-size: 1.1rem; cursor: pointer; transition: background 0.2s;">-</button>
                            <input type="number" id="pm-qty-input" value="1" min="1" max="${product.stock || 99}" style="width: 44px; height: 44px; background: none; border: none; color: white; text-align: center; font-size: 1rem; font-weight: bold; -moz-appearance: textfield; outline: none;">
                            <button id="pm-qty-plus" style="width: 36px; height: 44px; background: none; border: none; color: white; font-size: 1.1rem; cursor: pointer; transition: background 0.2s;">+</button>
                        </div>
                        <button id="pm-add-to-cart" class="btn ${product.stock > 0 ? 'btn-primary' : ''}" ${product.stock > 0 ? '' : 'disabled'} style="flex: 1; height: 44px; font-size: 1rem; font-weight: 800; border-radius: 10px; transition: var(--transition); ${product.stock > 0 ? 'background: linear-gradient(135deg, var(--primary) 0%, #ff007f 100%); border: none; box-shadow: 0 8px 20px rgba(255, 0, 85, 0.4);' : 'background: rgba(150,150,150,0.1); color: #888; border: 1px solid #555; cursor: not-allowed; box-shadow: none;'}">
                            ${product.stock > 0 ? 'Kup Teraz 🛒' : 'Wyprzedane'}
                        </button>
                    </div>

                    <!-- Korzyści i płatności -->
                    <div style="border-top: 1px dashed var(--border-glass); padding-top: 15px; font-size: 0.8rem; color: var(--text-muted);">
                        <div style="margin-bottom: 12px; display: flex; flex-direction: column; gap: 6px;">
                            <div style="display: flex; align-items: center; gap: 6px; color: var(--success);"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg> Darmowa dostawa od 150 zł</div>
                            <div style="display: flex; align-items: center; gap: 6px;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg> Wysyłka w 24h</div>
                        </div>

                        <div style="background: rgba(255,255,255,0.01); border: 1px solid var(--border-glass); border-radius: 10px; padding: 10px 12px; text-align: center;">
                            <div style="font-weight: bold; margin-bottom: 8px; color: white; font-size: 0.7rem; letter-spacing: 1px; text-transform: uppercase;">GWARANCJA BEZPIECZNEGO ZAKUPU</div>
                            <div style="display: flex; gap: 12px; justify-content: center; align-items: center; flex-wrap: wrap;">
                                <span style="padding: 2px 6px; background: white; color: #0033a0; border-radius: 4px; font-weight: bold; font-size: 0.7rem;">VISA</span>
                                <span style="padding: 2px 6px; background: white; color: #eb001b; border-radius: 4px; font-weight: bold; font-size: 0.7rem;">Mastercard</span>
                                <span style="padding: 2px 6px; background: #005499; color: white; border-radius: 4px; font-weight: bold; font-size: 0.7rem;">PayU</span>
                                <span style="padding: 2px 6px; background: white; color: black; border-radius: 4px; font-weight: bold; font-size: 0.7rem;">blik</span>
                            </div>
                        </div>
                    </div>

                    <!-- Sekcja Opinii -->
                    <div style="margin-top: 20px; border-top: 1px solid var(--border-glass); padding-top: 15px;">
                        <h3 style="font-size: 1.1rem; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center;">
                            Opinie Klientów
                            <button id="pm-write-review-btn" class="btn btn-outline btn-sm" style="font-size: 0.75rem; padding: 4px 8px; border-radius: 6px;">Napisz opinię</button>
                        </h3>
                        
                        <div id="pm-reviews-container" style="max-height: 140px; overflow-y: auto; padding-right: 8px; display: flex; flex-direction: column; gap: 12px;">
                            <div style="text-align: center; color: var(--text-muted); font-size: 0.85rem;">Ładowanie opinii...</div>
                        </div>

                        <!-- Formularz dodawania opinii (ukryty) -->
                        <div id="pm-review-form-container" style="display: none; margin-top: 12px; background: rgba(0,0,0,0.3); padding: 12px; border-radius: 8px; border: 1px solid var(--border-glass);">
                            <div style="margin-bottom: 8px; display: flex; gap: 4px; cursor: pointer;" id="pm-star-rating">
                                <span class="pm-star" data-val="1" style="font-size: 1.3rem; color: #ffcc00; transition: transform 0.1s;">★</span>
                                <span class="pm-star" data-val="2" style="font-size: 1.3rem; color: #ffcc00; transition: transform 0.1s;">★</span>
                                <span class="pm-star" data-val="3" style="font-size: 1.3rem; color: #ffcc00; transition: transform 0.1s;">★</span>
                                <span class="pm-star" data-val="4" style="font-size: 1.3rem; color: #ffcc00; transition: transform 0.1s;">★</span>
                                <span class="pm-star" data-val="5" style="font-size: 1.3rem; color: rgba(255,255,255,0.2); transition: transform 0.1s;">★</span>
                            </div>
                            <textarea id="pm-review-text" placeholder="Co sądzisz o produkcie?" style="width: 100%; background: rgba(255,255,255,0.05); border: 1px solid var(--border-glass); color: white; border-radius: 6px; padding: 8px; margin-bottom: 8px; resize: vertical; min-height: 60px; font-family: var(--font-family); outline: none; font-size: 0.85rem;"></textarea>
                            <button id="pm-submit-review" class="btn btn-primary btn-sm" style="width: 100%; font-size: 0.85rem; height: 36px; font-weight: bold;">Opublikuj opinię</button>
                        </div>
                    </div>

                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Animate in
        requestAnimationFrame(() => {
            modal.style.opacity = '1';
            const panel = modal.querySelector('#pm-inner-panel');
            if (panel) {
                panel.style.transform = 'scale(1)';
            }
        });

        const closeBtn = modal.querySelector('#pm-close');
        const closeModal = () => {
            modal.style.opacity = '0';
            const panel = modal.querySelector('#pm-inner-panel');
            if (panel) {
                panel.style.transform = 'scale(0.95)';
            }
            setTimeout(() => {
                modal.remove();
                document.body.style.paddingRight = ''; // Usuwanie kompensacji
                const header = document.getElementById('main-header');
                if (header) header.style.paddingRight = '';
                document.body.style.overflow = ''; // Przywrócenie scrollowania
            }, 300);
        };

        closeBtn.addEventListener('click', closeModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });

        // --- LOGIKA RECENZJI ---
        const reviewsContainer = modal.querySelector('#pm-reviews-container');
        const writeBtn = modal.querySelector('#pm-write-review-btn');
        const formContainer = modal.querySelector('#pm-review-form-container');
        const stars = modal.querySelectorAll('.pm-star');
        const submitReviewBtn = modal.querySelector('#pm-submit-review');
        const reviewText = modal.querySelector('#pm-review-text');
        let selectedRating = 4;

        // Fetch reviews
        if (window.db) {
            window.db.collection('reviews').where('productId', '==', product.id).get()
                .then(snapshot => {
                    if (snapshot.empty) {
                        reviewsContainer.innerHTML = '<div style="text-align:center; color:var(--text-muted); font-size:0.9rem;">Brak opinii. Bądź pierwszą osobą!</div>';
                    } else {
                        let html = '';
                        // Sortowanie po stronie klienta (aby uniknąć błędu brakującego indeksu composite)
                        const docs = snapshot.docs.map(doc => doc.data());
                        docs.sort((a, b) => {
                            const timeA = a.createdAt ? a.createdAt.toMillis() : 0;
                            const timeB = b.createdAt ? b.createdAt.toMillis() : 0;
                            return timeB - timeA; // malejąco
                        });

                        const escapeHTML = (str) => {
                            if (!str) return '';
                            return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
                        };

                        docs.forEach(r => {
                            const starsStr = '★'.repeat(r.rating) + '<span style="color:rgba(255,255,255,0.1)">' + '★'.repeat(5 - r.rating) + '</span>';
                            const dateStr = r.createdAt ? r.createdAt.toDate().toLocaleDateString('pl-PL') : '';
                            const safeName = escapeHTML(r.authorName || 'Klient');
                            const safeComment = escapeHTML(r.comment);
                            html += `
                            <div style="background: rgba(255,255,255,0.03); border: 1px solid var(--border-glass); padding: 12px; border-radius: 8px;">
                                <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                                    <strong style="color:var(--primary); font-size:0.9rem;">${safeName}</strong>
                                    <span style="color:#ffcc00; font-size:0.9rem;">${starsStr}</span>
                                </div>
                                <div style="font-size:0.85rem; color:var(--text-main); margin-bottom:5px;">${safeComment}</div>
                                <div style="font-size:0.7rem; color:var(--text-muted);">${dateStr}</div>
                            </div>
                        `;
                        });
                        reviewsContainer.innerHTML = html;
                    }
                })
                .catch(e => {
                    console.error('Błąd pobierania recenzji', e);
                    reviewsContainer.innerHTML = '<div style="color:var(--danger); font-size:0.9rem;">Błąd ładowania opinii.</div>';
                });
        }

        // Star rating UI
        stars.forEach(star => {
            star.addEventListener('click', (e) => {
                selectedRating = parseInt(e.target.dataset.val);
                stars.forEach(s => {
                    if (parseInt(s.dataset.val) <= selectedRating) {
                        s.style.color = '#ffcc00';
                        s.style.transform = 'scale(1.2)';
                        setTimeout(() => s.style.transform = 'scale(1)', 150);
                    } else {
                        s.style.color = 'rgba(255,255,255,0.2)';
                    }
                });
            });
        });

        // Toggle form
        writeBtn.addEventListener('click', () => {
            if (!firebase.auth().currentUser) {
                window.showToast("Zaloguj się, aby dodać recenzję!", "error");
                setTimeout(() => window.location.href = 'login.html', 1500);
                return;
            }
            formContainer.style.display = formContainer.style.display === 'none' ? 'block' : 'none';
        });

        // Submit review
        submitReviewBtn.addEventListener('click', async () => {
            const user = firebase.auth().currentUser;
            if (!user) return;
            const text = reviewText.value.trim();
            if (text.length < 5) {
                window.showToast("Napisz chociaż kilka słów!", "error");
                return;
            }

            // --- Cenzura Wulgaryzmów ---
            const badWords = ['kurw', 'jeb', 'pierdol', 'chuj', 'pizd', 'dziwk', 'szmat', 'cwel', 'zjeb', 'rucha'];
            let censoredText = text;
            badWords.forEach(bad => {
                const regex = new RegExp(bad, 'gi');
                censoredText = censoredText.replace(regex, (match) => '*'.repeat(match.length));
            });

            submitReviewBtn.disabled = true;
            submitReviewBtn.textContent = 'Wysyłanie...';

            try {
                const authorName = user.displayName || user.email.split('@')[0];
                await window.db.collection('reviews').add({
                    productId: product.id,
                    userId: user.uid,
                    authorName: authorName,
                    rating: selectedRating,
                    comment: censoredText,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });

                // Update average rating in products
                const snapshot = await window.db.collection('reviews').where('productId', '==', product.id).get();
                let sum = 0;
                let count = snapshot.size;
                snapshot.forEach(doc => { sum += doc.data().rating; });
                const newAvg = count > 0 ? (sum / count).toFixed(1) : 5.0;

                await window.db.collection('products').doc(product.id).update({
                    rating: parseFloat(newAvg)
                });

                window.showToast("Opinia dodana, dziękujemy!", "success");
                setTimeout(() => {
                    closeModal();
                    // To see changes dynamically, ideally we would reload the products state.
                    // But for now, we just close it and let user re-open it or refresh page.
                    setTimeout(() => window.location.reload(), 300);
                }, 1000);
            } catch (e) {
                console.error(e);
                window.showToast("Błąd przy dodawaniu opinii", "error");
                submitReviewBtn.disabled = false;
                submitReviewBtn.textContent = 'Opublikuj opinię';
            }
        });
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });

        // Interakcje Kolorów
        const colorDots = modal.querySelectorAll('.pm-color-option');
        colorDots.forEach(dot => {
            dot.addEventListener('click', () => {
                colorDots.forEach(d => {
                    d.classList.remove('active');
                });
                dot.classList.add('active');
                activeColor = dot.dataset.colorName;

                const imgContainer = document.getElementById('pm-img-container');
                if (imgContainer) {
                    if (product.colorImages && product.colorImages[activeColor.toLowerCase()]) {
                        const newSrc = product.colorImages[activeColor.toLowerCase()];
                        imgContainer.innerHTML = `<img src="${newSrc}" style="width: 100%; height: auto; object-fit: contain; max-width: 320px; max-height: 320px; filter: drop-shadow(0 30px 30px rgba(0,0,0,0.9)); border-radius: 16px; transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);" onmouseover="if(window.innerWidth>768) this.style.transform='scale(1.1) rotate(2deg)'" onmouseout="if(window.innerWidth>768) this.style.transform='scale(1) rotate(0deg)'">`;
                    } else {
                        imgContainer.innerHTML = product.svgMarkup ? product.svgMarkup.replace('<svg', `<svg style="width: 100%; height: auto; max-width: 320px; max-height: 320px; filter: drop-shadow(0 30px 30px rgba(0,0,0,0.9)); transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);" onmouseover="if(window.innerWidth>768) this.style.transform='scale(1.1) rotate(2deg)'" onmouseout="if(window.innerWidth>768) this.style.transform='scale(1) rotate(0deg)'"`) : `<img src="${product.image}" style="width: 100%; height: auto; object-fit: contain; max-width: 320px; max-height: 320px; filter: drop-shadow(0 30px 30px rgba(0,0,0,0.9)); border-radius: 16px; transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);" onmouseover="if(window.innerWidth>768) this.style.transform='scale(1.1) rotate(2deg)'" onmouseout="if(window.innerWidth>768) this.style.transform='scale(1) rotate(0deg)'">`;
                    }
                }
            });
        });

        // Interakcje Ilości
        const qtyInput = modal.querySelector('#pm-qty-input');
        modal.querySelector('#pm-qty-minus').addEventListener('click', () => {
            let val = parseInt(qtyInput.value);
            if (val > 1) qtyInput.value = val - 1;
        });
        modal.querySelector('#pm-qty-plus').addEventListener('click', () => {
            let val = parseInt(qtyInput.value);
            if (val < product.stock) {
                qtyInput.value = val + 1;
            } else {
                window.showToast("Maksymalna ilość w magazynie to " + product.stock, "error");
            }
        });
        qtyInput.addEventListener('change', () => {
            let val = parseInt(qtyInput.value);
            if (isNaN(val) || val < 1) val = 1;
            if (val > product.stock) {
                val = product.stock;
                window.showToast("Maksymalna ilość w magazynie to " + product.stock, "error");
            }
            qtyInput.value = val;
        });

        // Dodawanie do koszyka
        const addToCartBtn = modal.querySelector('#pm-add-to-cart');
        addToCartBtn.addEventListener('click', () => {
            const qty = parseInt(qtyInput.value) || 1;

            // Format produktu
            const cartProduct = {
                id: product.id,
                name: product.name,
                price: parseFloat(product.price),
                stock: product.stock,
                svgMarkup: product.svgMarkup || `<img src="${product.image}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 12px;">`
            };

            for (let i = 0; i < qty; i++) {
                window.cartState.addItem(cartProduct, activeColor || 'Domyślny');
            }

            // MIKRO-INTERAKCJA: Zmiana wyglądu przycisku
            const originalText = addToCartBtn.innerHTML;
            const originalBg = addToCartBtn.style.background;
            
            addToCartBtn.innerHTML = '✓ Dodano!';
            addToCartBtn.style.background = 'var(--success)';
            addToCartBtn.style.color = '#000';
            addToCartBtn.style.boxShadow = '0 0 20px rgba(0, 255, 136, 0.6)';
            addToCartBtn.style.transform = 'scale(1.05)';

            setTimeout(() => {
                addToCartBtn.innerHTML = originalText;
                addToCartBtn.style.background = originalBg;
                addToCartBtn.style.color = '';
                addToCartBtn.style.boxShadow = '';
                addToCartBtn.style.transform = 'scale(1)';
                closeModal();
            }, 600); // Zamknięcie po animacji
        });
    };

    // Initialize Global Cart view
    window.cartState.updateCounter();
    window.cartState.render();
    // --------------------------------------------------------
    // 7. COOKIES BANNER
    // --------------------------------------------------------
    if (!localStorage.getItem('rubilab_cookies_accepted')) {
        const cookiesBanner = document.createElement('div');
        cookiesBanner.className = 'cookies-banner glass-panel';
        cookiesBanner.innerHTML = `
            <div class="cookies-content">
                <p>Używamy ciasteczek 🍪 i technologii śledzących (tzw. glass-cookies) by działać szybko, personalizować treści i analizować ruch. Kontynuując korzystanie ze sklepu, zgadzasz się na naszą <a href="polityka.html" style="color:#00f0ff; text-decoration:none; font-weight:bold;">Politykę Prywatności</a>.</p>
                <button class="btn btn-primary" id="accept-cookies" style="white-space: nowrap;">Rozumiem, akceptuję</button>
            </div>
        `;
        document.body.appendChild(cookiesBanner);

        document.getElementById('accept-cookies').addEventListener('click', () => {
            localStorage.setItem('rubilab_cookies_accepted', 'true');
            cookiesBanner.style.opacity = '0';
            cookiesBanner.style.transform = 'translateY(100%)';
            setTimeout(() => cookiesBanner.remove(), 400);
        });
    }

    // --------------------------------------------------------
    // 8. RUBICLUB (Global Modal)
    // --------------------------------------------------------
    const rubiClubModal = document.createElement('div');
    rubiClubModal.className = 'modal-overlay';
    rubiClubModal.id = 'rubiclub-modal';
    rubiClubModal.innerHTML = `
        <div class="modal-content glass-panel" style="max-width: 450px; text-align: center; border-color: rgba(0, 240, 255, 0.6); box-shadow: 0 0 50px rgba(0, 240, 255, 0.25), inset 0 0 20px rgba(0, 240, 255, 0.1); background: rgba(10, 10, 15, 0.85); backdrop-filter: blur(20px); border-radius: 20px; padding: 40px 30px; position: relative; overflow: hidden;">
            <div style="position: absolute; top: -50px; left: -50px; width: 150px; height: 150px; background: rgba(0, 240, 255, 0.3); filter: blur(60px); border-radius: 50%;"></div>
            <div style="position: absolute; bottom: -50px; right: -50px; width: 150px; height: 150px; background: rgba(255, 0, 85, 0.3); filter: blur(60px); border-radius: 50%;"></div>
            
            <button class="close-btn" id="close-rubiclub" style="position: absolute; top: 15px; right: 15px; background: rgba(255,255,255,0.1); border-radius: 50%; width: 35px; height: 35px; display: flex; align-items: center; justify-content: center; font-size: 14px; transition: all 0.3s; z-index: 10;">✕</button>
            
            <div style="position: relative; z-index: 5;">
                <div style="font-size: 3rem; margin-bottom: 10px; filter: drop-shadow(0 0 10px rgba(0,240,255,0.6));">💎</div>
                <h2 style="margin-bottom: 15px; color: #fff; font-size: 2.2rem; font-weight: 900; letter-spacing: 1px;">Rubi<span style="color: #00f0ff; text-shadow: 0 0 15px rgba(0, 240, 255, 0.8);">Club</span></h2>
                <p style="color: #ccc; font-size: 1rem; line-height: 1.5; margin-bottom: 30px;">Dołącz do elitarnego grona VIP! Odbierz <strong style="color: #ff0055; text-shadow: 0 0 8px rgba(255,0,85,0.6);">-10% zniżki</strong> na pierwsze zamówienie i zyskaj wcześniejszy dostęp do limitowanych nowości.</p>
                
                <div id="rubiclub-form-box">
                    <div style="position: relative; margin-bottom: 20px;">
                        <input type="email" id="rubiclub-email" placeholder="Twój najlepszy e-mail" style="width: 100%; padding: 16px 20px; border-radius: 12px; border: 1px solid rgba(0, 240, 255, 0.3); background: rgba(0,0,0,0.4); color: #fff; font-size: 1rem; outline: none; transition: all 0.3s; box-shadow: inset 0 2px 5px rgba(0,0,0,0.5);">
                    </div>
                    <button class="btn btn-primary" id="join-rubiclub-btn" style="width: 100%; padding: 16px; font-size: 1.1rem; font-weight: 800; text-transform: uppercase; letter-spacing: 2px; border-radius: 12px; background: linear-gradient(135deg, #00f0ff, #ff0055); box-shadow: 0 8px 25px rgba(255,0,85,0.4); border: none; cursor: pointer; transition: all 0.3s;">Dołączam do Elity</button>
                    <p style="font-size: 0.75rem; color: #666; margin-top: 15px;">Nie wysyłamy spamu. Szanujemy Twój inbox.</p>
                </div>
                <div id="rubiclub-success-box" style="display: none; padding: 20px 0; animation: fadeInUp 0.5s ease forwards;">
                    <div style="font-size: 3rem; margin-bottom: 10px;">🚀</div>
                    <h3 style="color: #00ff88; font-size: 1.8rem; margin-bottom: 15px; text-shadow: 0 0 10px rgba(0,255,136,0.4);">Witamy na pokładzie!</h3>
                    <p style="color: #ddd; font-size: 1rem;">Twój jednorazowy kod rabatowy to:</p>
                    <div style="font-size: 2rem; font-weight: 900; letter-spacing: 5px; color: #ff0055; margin: 25px 0; padding: 15px; background: rgba(255,0,85,0.1); border-radius: 12px; border: 2px dashed #ff0055; text-shadow: 0 0 15px rgba(255,0,85,0.4);">START10</div>
                    <p style="font-size: 0.9rem; color: #bbb;">Skopiuj kod i użyj go podczas składania zamówienia w koszyku!</p>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(rubiClubModal);

    const closeRubiClubBtn = document.getElementById('close-rubiclub');
    closeRubiClubBtn.addEventListener('click', () => {
        rubiClubModal.classList.remove('active');
    });

    // Ekstrakcja logiki do globalnej funkcji, aby można było jej użyć w innych miejscach (np. footerze)
    window.subscribeToRubiClub = async (email, buttonElement, onSuccessCallback) => {
        if (!email || !email.includes('@')) {
            window.showToast('Podaj prawidłowy adres e-mail', 'error');
            return false;
        }

        // --- ANTI-SPAM (Rate Limiting) ---
        const lastSignup = localStorage.getItem('rubilab_last_signup');
        if (lastSignup) {
            const timeSinceLast = Date.now() - parseInt(lastSignup);
            // Limit: 1 zapis na 24 godziny z danej przeglądarki
            if (timeSinceLast < 24 * 60 * 60 * 1000) {
                window.showToast('Już się zapisałeś! Spróbuj ponownie jutro.', 'info');
                return false;
            }
        }

        const originalBtnText = buttonElement.innerText;
        buttonElement.disabled = true;
        buttonElement.innerText = 'Dołączanie...';

        try {
            await window.db.collection('newsletter').add({
                email: email,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });

            // Wywołaj funkcję HTTP, aby wysłać powitalny email z kodem rabatowym
            const response = await fetch("https://us-central1-rubilab-e9195.cloudfunctions.net/apiSendWelcomePromoCode", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ customerEmail: email })
            });

            if (!response.ok) {
                throw new Error("Błąd podczas wysyłania e-maila.");
            }

            localStorage.setItem('rubilab_last_signup', Date.now().toString());
            window.showToast('Zapisano do klubu!', 'success');
            
            if (onSuccessCallback) {
                onSuccessCallback();
            }
            return true;
        } catch (error) {
            console.error("Błąd zapisu do klubu:", error);
            window.showToast('Wystąpił błąd serwera. Spróbuj ponownie później.', 'error');
            return false;
        } finally {
            buttonElement.disabled = false;
            buttonElement.innerText = originalBtnText;
        }
    };

    const joinRubiClubBtn = document.getElementById('join-rubiclub-btn');
    joinRubiClubBtn.addEventListener('click', async () => {
        const email = document.getElementById('rubiclub-email').value.trim();
        await window.subscribeToRubiClub(email, joinRubiClubBtn, () => {
            document.getElementById('rubiclub-form-box').style.display = 'none';
            document.getElementById('rubiclub-success-box').style.display = 'block';
        });
    });

    // Wysłuchanie na jakikolwiek przycisk klasy .rubiclub-trigger
    document.addEventListener('click', (e) => {
        if (e.target && e.target.classList.contains('rubiclub-trigger')) {
            e.preventDefault();
            rubiClubModal.classList.add('active');
        }
    });
});
