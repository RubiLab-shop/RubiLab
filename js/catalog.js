// RubiLab — catalog.js | Catalog Page Controller & Modal Manager

document.addEventListener('DOMContentLoaded', () => {
    // Check if we are on the products page
    const catalogGrid = document.getElementById('catalog-products-grid');
    if (!catalogGrid) return;

    // DOM Elements
    const searchInput = document.getElementById('search-input');
    const sortSelect = document.getElementById('sort-select');
    const resultsCount = document.getElementById('results-count');

    // Dynamiczne Kategorie z app.js
    const dynamicCategoriesBox = document.getElementById('dynamic-category-filters');
    if (dynamicCategoriesBox && window.RUBILAB_CATEGORIES) {
        const fullCategories = [
            { id: 'Wszystkie', name: 'Wszystkie' },
            { id: 'Nowości', name: 'Nowości ✨' },
            ...window.RUBILAB_CATEGORIES
        ];
        
        dynamicCategoriesBox.innerHTML = fullCategories.map(cat => `
            <label class="filter-checkbox-label">
                <input type="checkbox" class="category-filter" value="${cat.id}" ${cat.id === 'Wszystkie' ? 'checked' : ''}>
                ${cat.name}
            </label>
        `).join('');
    }
    const categoryFilters = document.querySelectorAll('.category-filter');

    // Modal Active State
    let activeProduct = null;
    let activeColor = '';
    let activeQty = 1;

    // --------------------------------------------------------
    // 1. FETCH PRODUCTS FROM FIRESTORE
    // --------------------------------------------------------
    let allProducts = [];

    const getColorHex = (colorName) => {
        const map = {
            'czerwony': '#ff3366', 'niebieski': '#00f0ff', 'zielony': '#00ff88',
            'czarny': '#333333', 'biały': '#ffffff', 'szary': '#888888',
            'żółty': '#ffcc00', 'fioletowy': '#a200ff', 'różowy': '#ff66b2',
            'pomarańczowy': '#ff9900'
        };
        return map[colorName.trim().toLowerCase()] || '#ffffff'; // domyślnie biały
    };

    const fetchProducts = async () => {
        // --- SKELETON LOADER ---
        catalogGrid.innerHTML = Array(6).fill(`
            <div class="product-card glass-panel skeleton-loader">
                <div class="skeleton-img"></div>
                <div class="skeleton-text" style="width: 40%; margin-top: 15px;"></div>
                <div class="skeleton-text" style="width: 80%;"></div>
                <div class="skeleton-text" style="width: 60%;"></div>
                <div class="skeleton-box" style="height: 40px; margin-top: 20px;"></div>
            </div>
        `).join('');

        // Jeśli nie ma DB, używamy mocków z products-data.js
        if (!window.db) {
            if (typeof products !== 'undefined') {
                allProducts = products;
                updateCatalog();
            }
            return;
        }

        try {
            const snapshot = await window.db.collection('products').orderBy('createdAt', 'desc').get();
            if (snapshot.empty) {
                // Brak produktów w bazie – fallback lub po prostu pusta lista
                if (typeof products !== 'undefined') allProducts = products;
            } else {
                allProducts = [];
                snapshot.forEach(doc => {
                    const data = doc.data();
                    allProducts.push({
                        id: doc.id,
                        name: data.name,
                        price: data.price,
                        description: data.description,
                        category: data.category || 'ADHD',
                        rating: data.rating || 5.0,
                        colors: (data.colors || ['Domyślny']).map(c => ({
                            name: c,
                            hex: getColorHex(c)
                        })),
                        features: ["Unikalny design", "Druk 3D", "Antystresowy"],
                        oldPrice: (data.oldPrice && data.oldPrice > data.price) ? data.oldPrice : null,
                        promoUntil: (data.oldPrice && data.oldPrice > data.price) ? (data.promoUntil || null) : null,
                        stock: data.stock !== undefined ? parseInt(data.stock) : 0,
                        image: data.image,
                        createdAt: data.createdAt ? data.createdAt.toMillis() : Date.now(),
                        // Wykorzystujemy URL zdjęcia od Admina
                        svgMarkup: `<img src="${data.image}" alt="${data.name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 12px;">`
                    });
                });
            }
            updateCatalog();
        } catch (error) {
            console.error("Błąd pobierania produktów z Firestore:", error);
            if (typeof products !== 'undefined') {
                allProducts = products;
                updateCatalog();
            }
        }
    };

    // --------------------------------------------------------
    // 2. FILTERING & SORTING ENGINE
    // --------------------------------------------------------
    const getActiveFilters = () => {
        const categories = [];
        categoryFilters.forEach(cb => {
            if (cb.checked) categories.push(cb.value);
        });

        return {
            query: searchInput.value.toLowerCase().trim(),
            categories: categories,
            sortBy: sortSelect.value
        };
    };

    const updateCatalog = () => {
        const filters = getActiveFilters();
        
        // Filter products
        let filtered = allProducts.filter(product => {
            // Match category
            let isNew = false;
            if (product.createdAt) {
                const ageInDays = (Date.now() - product.createdAt) / (1000 * 60 * 60 * 24);
                isNew = ageInDays <= 7; // Produkt jest Nowością przez 7 dni
            }
            
            const matchCategory = filters.categories.length === 0 || 
                                  filters.categories.includes('Wszystkie') || 
                                  filters.categories.includes(product.category) ||
                                  (filters.categories.includes('Nowości') && isNew);
            
            // Match search query (search in title, description, features)
            const matchSearch = product.name.toLowerCase().includes(filters.query) || 
                                product.description.toLowerCase().includes(filters.query) ||
                                product.category.toLowerCase().includes(filters.query) ||
                                (product.features && product.features.some(f => f.toLowerCase().includes(filters.query)));
            
            return matchCategory && matchSearch;
        });

        // Sort products
        if (filters.sortBy === 'price-asc') {
            filtered.sort((a, b) => a.price - b.price);
        } else if (filters.sortBy === 'price-desc') {
            filtered.sort((a, b) => b.price - a.price);
        } else if (filters.sortBy === 'rating') {
            filtered.sort((a, b) => b.rating - a.rating);
        }

        // Update results text
        resultsCount.textContent = `Znaleziono ${filtered.length} ${filtered.length === 1 ? 'produkt' : (filtered.length > 1 && filtered.length < 5 ? 'produkty' : 'produktów')}`;

        renderProducts(filtered);
        injectJSONLD(filtered);
    };

    // --------------------------------------------------------
    // 2.5 SEO - JSON-LD GENERATOR
    // --------------------------------------------------------
    const injectJSONLD = (productsList) => {
        // Usuwamy stary skrypt jeśli istnieje
        const oldScript = document.getElementById('json-ld-products');
        if (oldScript) oldScript.remove();

        if (productsList.length === 0) return;

        const itemListElements = productsList.map((p, index) => ({
            "@type": "ListItem",
            "position": index + 1,
            "item": {
                "@type": "Product",
                "name": p.name,
                "description": p.description,
                "image": p.image || window.location.origin + "/assets/logo.png",
                "offers": {
                    "@type": "Offer",
                    "price": p.price.toFixed(2),
                    "priceCurrency": "PLN",
                    "availability": p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
                    "url": window.location.origin + "/products.html?product=" + p.id
                },
                "aggregateRating": {
                    "@type": "AggregateRating",
                    "ratingValue": p.rating || 5.0,
                    "reviewCount": Math.floor(Math.random() * 50) + 10 // Mock dla MVP
                }
            }
        }));

        const jsonLd = {
            "@context": "https://schema.org",
            "@type": "ItemList",
            "itemListElement": itemListElements
        };

        const script = document.createElement('script');
        script.id = 'json-ld-products';
        script.type = 'application/ld+json';
        script.text = JSON.stringify(jsonLd);
        document.head.appendChild(script);
    };

    // --------------------------------------------------------
    // 2. RENDER CATALOG CARDS
    // --------------------------------------------------------
    const renderProducts = (list) => {
        if (list.length === 0) {
            catalogGrid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 60px 0; color: var(--text-muted);">
                    <h3>Brak wyników</h3>
                    <p style="margin-top: 10px;">Spróbuj dostosować filtry lub wyczyścić pole wyszukiwania.</p>
                </div>
            `;
            return;
        }

        catalogGrid.innerHTML = list.map(p => {
            const defaultColor = p.colors[0];
            const isSoldOut = p.stock !== undefined && p.stock <= 0;
            
            return `
                <div class="product-card glass-panel animate-fade-in-up" data-id="${p.id}" style="${isSoldOut ? 'opacity: 0.6; filter: grayscale(80%);' : ''}">
                    ${isSoldOut ? `<div style="position:absolute; top:20px; right:20px; background:#ff2a2a; color:white; padding:5px 10px; border-radius:6px; font-weight:900; z-index:10; font-size:0.75rem; letter-spacing:1px; box-shadow:0 0 15px rgba(255,0,0,0.5);">WYPRZEDANE</div>` : ''}
                    <div class="product-img-wrapper" style="color: ${defaultColor.hex};">
                        ${p.svgMarkup}
                    </div>
                    <div class="product-info">
                        <span class="product-category">${p.category}</span>
                        ${p.author ? `<div style="font-size: 0.65rem; color: #00f0ff; margin: 4px 0; text-transform: uppercase; letter-spacing: 0.5px;">By: ${p.author}</div>` : ''}
                        <h3 style="${p.author ? 'margin-top: 2px;' : ''}">
                            ${p.name}
                            ${p.oldPrice ? `<span class="promo-badge" style="float:right; font-size:0.75rem; background:rgba(255,0,85,0.2); color:var(--primary); padding:2px 6px; border-radius:4px;">-${Math.round((1 - p.price/p.oldPrice)*100)}%</span>` : ''}
                        </h3>
                        <p class="product-description">${p.description}</p>
                        
                        <div style="font-size: 0.8rem; margin: 8px 0 4px 0; color: ${p.stock > 0 ? 'var(--text-muted)' : '#ff4444'};">
                            ${p.stock > 0 && p.stock <= 3 
                                ? `<strong class="fomo-text">🔥 Ostatnie ${p.stock} sztuki! Pospiesz się!</strong>` 
                                : `Dostępność: <strong style="color: ${p.stock > 0 ? '#fff' : '#ff4444'};">${p.stock > 0 ? p.stock + ' szt.' : 'Chwilowy brak'}</strong>`
                            }
                        </div>
                        <div class="product-rating">
                            <span class="stars" style="color: #ffcc00; letter-spacing: 2px;">${'★'.repeat(Math.round(p.rating || 5))}<span style="color:rgba(255,255,255,0.2)">${'★'.repeat(5 - Math.round(p.rating || 5))}</span></span>
                            <span class="rating-val" style="font-weight:bold; margin-left:8px;">${parseFloat(p.rating || 5).toFixed(1)}</span>
                        </div>
                        
                        <div class="catalog-colors">
                            ${p.colors.map((c, i) => `
                                <span class="catalog-color-dot ${i === 0 ? 'active' : ''}" 
                                      style="background-color: ${c.hex}; color: ${c.hex};" 
                                      title="${c.name}"
                                      data-color-name="${c.name}"></span>
                            `).join('')}
                        </div>
                        <div class="product-footer">
                            <div class="product-price">
                                ${p.oldPrice ? `<s style="color:var(--text-muted); font-size:0.8rem; margin-right:5px;">${p.oldPrice.toFixed(2)} zł</s>` : ''}
                                ${p.price.toFixed(2)} <span>zł</span>
                            </div>
                            <button class="btn btn-primary btn-sm quick-add-btn" style="width: 100%; border-radius: 8px; font-weight: bold; box-shadow: 0 4px 15px rgba(255, 0, 85, 0.4);" data-id="${p.id}" ${isSoldOut ? 'disabled style="opacity:0.5; cursor:not-allowed; background: #333; box-shadow: none;"' : ''}>
                                ${isSoldOut ? 'Wyprzedane' : 'Kup Teraz 🛒'}
                            </button>
                        </div>
                        ${p.oldPrice ? `<div style="text-align:right; font-size:0.7rem; color:var(--primary); margin-top:5px; font-weight:bold;">
                            ${p.promoUntil ? `Promocja do: ${p.promoUntil}` : 'Oferta Specjalna!'}
                        </div>` : ''}
                    </div>
                </div>
            `;
        }).join('');
    };

    // --------------------------------------------------------
    // 3. EVENT DELEGATION IN CATALOG GRID
    // --------------------------------------------------------
    catalogGrid.addEventListener('click', (e) => {
        const target = e.target;
        
        // A. Clicked color dot
        const colorDot = target.closest('.catalog-color-dot');
        if (colorDot) {
            e.stopPropagation();
            const dots = colorDot.parentElement.querySelectorAll('.catalog-color-dot');
            dots.forEach(d => d.classList.remove('active'));
            colorDot.classList.add('active');
            
            // Dynamically color preview SVG
            const card = colorDot.closest('.product-card');
            const wrapper = card.querySelector('.product-img-wrapper');
            wrapper.style.color = colorDot.style.backgroundColor;
            return;
        }

        // B. Clicked quick-add button
        const quickAddBtn = target.closest('.quick-add-btn');
        if (quickAddBtn) {
            e.stopPropagation();
            const id = quickAddBtn.dataset.id;
            const product = allProducts.find(p => p.id === id);
            
            // Find currently active color on card
            const card = quickAddBtn.closest('.product-card');
            const activeDot = card.querySelector('.catalog-color-dot.active');
            const colorName = activeDot ? activeDot.dataset.colorName : product.colors[0].name;

            if (product) {
                // Przywracamy okno personalizacji (Modal) na życzenie klienta
                window.openProductModal(product, colorName);
            }
            return;
        }

        // C. Clicked product card (anywhere else) -> Go to product page
        const card = target.closest('.product-card');
        if (card) {
            const id = card.dataset.id;
            if (id) {
                window.location.href = `product.html?id=${id}`;
            }
        }
    });

    // --------------------------------------------------------
    // (Stary modal usunięty - teraz używamy globalnego z app.js)
    // --------------------------------------------------------

    // --------------------------------------------------------
    // 5. ATTACH FILTERS & SEARCH LISTENERS
    // --------------------------------------------------------
    searchInput.addEventListener('input', updateCatalog);
    sortSelect.addEventListener('change', updateCatalog);
    categoryFilters.forEach(cb => {
        cb.addEventListener('change', (e) => {
            const wszystkieCb = Array.from(categoryFilters).find(c => c.value === 'Wszystkie');
            
            if (e.target.value === 'Wszystkie') {
                if (e.target.checked) {
                    categoryFilters.forEach(c => { if (c !== e.target) c.checked = false; });
                } else {
                    // Nie można odznaczyć "Wszystkie" jeśli nic innego nie jest wybrane
                    const anyOtherChecked = Array.from(categoryFilters).some(c => c !== e.target && c.checked);
                    if (!anyOtherChecked) {
                        e.target.checked = true; // Zmuś do pozostania zaznaczonym
                    }
                }
            } else {
                if (e.target.checked) {
                    if (wszystkieCb) wszystkieCb.checked = false;
                } else {
                    // Jeśli odznaczyliśmy inną kategorię i nic już nie jest zaznaczone -> zaznacz "Wszystkie"
                    const anyChecked = Array.from(categoryFilters).some(c => c.checked);
                    if (!anyChecked && wszystkieCb) {
                        wszystkieCb.checked = true;
                    }
                }
            }
            updateCatalog();
        });
    });

    // Initial render / fetch
    fetchProducts();
});
