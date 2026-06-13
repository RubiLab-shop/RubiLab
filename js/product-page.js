document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');

    if (!productId) {
        window.location.href = 'products.html';
        return;
    }

    const loader = document.getElementById('product-loader');
    const content = document.getElementById('product-content');

    // Elements
    const imgContainer = document.getElementById('product-img-container');
    const categoryEl = document.getElementById('product-category');
    const nameEl = document.getElementById('product-name');
    const priceContainer = document.getElementById('product-price-container');
    const descEl = document.getElementById('product-desc'); // Note: no desc element in the new layout, we might skip it or keep if it exists
    const ratingEl = document.getElementById('product-avg-rating');
    const reviewsCountEl = document.getElementById('product-reviews-count');
    const reviewsCountHeader = document.getElementById('reviews-count-header');
    const addToCartBtn = document.getElementById('add-to-cart-btn');
    const stockStatus = document.getElementById('product-stock-status');
    const colorSelectionContainer = document.getElementById('color-selection-container');
    const colorsContainer = document.getElementById('product-colors');

    // Qty elements
    const qtyMinus = document.getElementById('qty-minus');
    const qtyPlus = document.getElementById('qty-plus');
    const qtyInput = document.getElementById('qty-input');

    // Review elements
    const authWarning = document.getElementById('auth-warning-review');
    const addReviewContainer = document.getElementById('add-review-container');
    const submitReviewBtn = document.getElementById('submit-review-btn');
    const reviewText = document.getElementById('review-text');
    const reviewsList = document.getElementById('reviews-list');

    let currentProduct = null;
    let selectedColor = null;

    // Load Product
    try {
        const doc = await window.db.collection('products').doc(productId).get();
        if (!doc.exists) {
            window.location.href = 'products.html';
            return;
        }

        currentProduct = { id: doc.id, ...doc.data() };

        // Render basic info
        // Render basic info
        categoryEl.textContent = currentProduct.category || 'RubiLab 3D';
        nameEl.textContent = currentProduct.name;
        if (descEl) descEl.textContent = currentProduct.description;

        let priceHtml = `
            <div style="font-size: 2.1rem; font-weight: 900; color: #fff; text-shadow: 0 0 20px rgba(255,255,255,0.1);">
                ${parseFloat(currentProduct.price).toFixed(2)} <span style="font-size: 1.1rem; color: var(--text-muted); font-weight: 500;">zł</span>
            </div>
        `;
        if (currentProduct.oldPrice && currentProduct.oldPrice > currentProduct.price) {
            priceHtml += `<s style="color: var(--text-muted); font-size: 1.1rem;">${parseFloat(currentProduct.oldPrice).toFixed(2)} zł</s>`;
        }
        priceContainer.innerHTML = priceHtml;

        // Helper do mapowania kolorów
        const colorMap = {
            'biały': '#ffffff', 'czarny': '#1a1a1a', 'czerwony': '#ff0000',
            'zielony': '#00ff00', 'niebieski': '#0000ff', 'żółty': '#ffff00',
            'pomarańczowy': '#ff7b00ff', 'fioletowy': '#800080', 'różowy': '#ffc0cb',
            'szary': '#808080', 'złoty': '#ffd700', 'srebrny': '#c0c0c0',
            'brązowy': '#8b4513', 'turkusowy': '#40e0d0'
        };

        let variantImgs = currentProduct.variantImages || currentProduct.colorImages || {};

        if (currentProduct.colors && currentProduct.colors.length > 0) {
            // Normalizacja kolorów (mogą być stringami lub obiektami)
            let normalizedColors = currentProduct.colors.map(c => {
                if (typeof c === 'string') {
                    return { name: c, hex: colorMap[c.toLowerCase()] || '#cccccc', stock: currentProduct.stock || 0 };
                }
                return { ...c, hex: c.hex || colorMap[c.name.toLowerCase()] || '#cccccc', hex2: c.hex2 || null, stock: c.stock !== undefined ? c.stock : (currentProduct.stock || 0) };
            });

            selectedColor = normalizedColors[0].name;
            let currentSelectedColorStock = normalizedColors[0].stock;
            if (normalizedColors[0].hex) {
                imgContainer.style.color = normalizedColors[0].hex;
            }

            let initialImgSrc = currentProduct.image;
            if (selectedColor && variantImgs[selectedColor.toLowerCase()]) {
                initialImgSrc = variantImgs[selectedColor.toLowerCase()];
            }

            if (initialImgSrc && !currentProduct.svgMarkup) {
                imgContainer.innerHTML = `<img src="${initialImgSrc}" style="width: 100%; height: auto; object-fit: contain; max-width: 300px; max-height: 300px; filter: drop-shadow(0 20px 20px rgba(0,0,0,0.8)); border-radius: 12px; transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);" onmouseover="if(window.innerWidth>768) this.style.transform='scale(1.08) rotate(1deg)'" onmouseout="if(window.innerWidth>768) this.style.transform='scale(1) rotate(0deg)'">`;
            } else if (currentProduct.svgMarkup) {
                imgContainer.innerHTML = currentProduct.svgMarkup.replace('<svg', `<svg style="width: 100%; height: auto; max-width: 300px; max-height: 300px; filter: drop-shadow(0 20px 20px rgba(0,0,0,0.8)); transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);" onmouseover="if(window.innerWidth>768) this.style.transform='scale(1.08) rotate(1deg)'" onmouseout="if(window.innerWidth>768) this.style.transform='scale(1) rotate(0deg)'"`);
            } else {
                imgContainer.innerHTML = '<div style="font-size:3rem;">📦</div>';
            }

            colorSelectionContainer.style.display = 'block';
            colorsContainer.innerHTML = normalizedColors.map((c, i) => {
                let bgStyle = `background-color: ${c.hex || '#ccc'};`;
                if (c.name && c.name.toLowerCase().includes('galaxy')) {
                    bgStyle = `background: linear-gradient(45deg, #4A00E0, #8E2DE2, #FF007F);`;
                } else if (c.hex2) {
                    bgStyle = `background: linear-gradient(135deg, ${c.hex || '#ccc'} 50%, ${c.hex2} 50%);`;
                }
                return `
                <div class="pm-color-option ${i === 0 ? 'active' : ''}" 
                     data-name="${c.name}" data-hex="${c.hex}" data-stock="${c.stock}" title="${c.name} - ${c.stock} szt."
                     style="${bgStyle} width: 36px; height: 36px; border-radius: 50%; cursor: pointer; border: 2px solid rgba(255,255,255,0.15); transition: 0.2s;">
                </div>
                `;
            }).join('');

            colorsContainer.querySelectorAll('.pm-color-option').forEach(dot => {
                dot.addEventListener('click', (e) => {
                    colorsContainer.querySelectorAll('.pm-color-option').forEach(d => {
                        d.classList.remove('active');
                        d.style.borderColor = 'rgba(255,255,255,0.15)';
                        d.style.transform = 'scale(1)';
                    });
                    e.target.classList.add('active');
                    e.target.style.borderColor = 'var(--primary)';
                    e.target.style.transform = 'scale(1.1)';
                    selectedColor = e.target.dataset.name;
                    currentSelectedColorStock = parseInt(e.target.dataset.stock) || 0;

                    // Update image based on color
                    if (selectedColor && variantImgs[selectedColor.toLowerCase()]) {
                        const newSrc = variantImgs[selectedColor.toLowerCase()];
                        imgContainer.innerHTML = `<img src="${newSrc}" style="width: 100%; height: auto; object-fit: contain; max-width: 300px; max-height: 300px; filter: drop-shadow(0 20px 20px rgba(0,0,0,0.8)); border-radius: 12px; transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);" onmouseover="if(window.innerWidth>768) this.style.transform='scale(1.08) rotate(1deg)'" onmouseout="if(window.innerWidth>768) this.style.transform='scale(1) rotate(0deg)'">`;
                    } else {
                        imgContainer.innerHTML = `<img src="${currentProduct.image}" style="width: 100%; height: auto; object-fit: contain; max-width: 300px; max-height: 300px; filter: drop-shadow(0 20px 20px rgba(0,0,0,0.8)); border-radius: 12px; transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);" onmouseover="if(window.innerWidth>768) this.style.transform='scale(1.08) rotate(1deg)'" onmouseout="if(window.innerWidth>768) this.style.transform='scale(1) rotate(0deg)'">`;
                    }
                    updateStockUI();
                });
            });

            // Assign function to update UI
            window.updateStockUI = () => {
                if (currentSelectedColorStock <= 0) {
                    addToCartBtn.disabled = true;
                    addToCartBtn.innerHTML = 'Wyprzedane';
                    addToCartBtn.style.background = 'rgba(150,150,150,0.1)';
                    addToCartBtn.style.color = '#888';
                    addToCartBtn.style.border = '1px solid #555';
                    addToCartBtn.style.boxShadow = 'none';
                    document.getElementById('qty-wrapper').style.opacity = '0.3';
                    document.getElementById('qty-wrapper').style.pointerEvents = 'none';

                    stockStatus.innerHTML = `
                        <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #ff4444; box-shadow: 0 0 8px #ff4444;"></span>
                        <span style="color:var(--text-muted);">Dostępność: <strong style="color:#ff4444; font-weight: 600;">Brak na magazynie</strong></span>
                    `;
                } else {
                    addToCartBtn.disabled = false;
                    addToCartBtn.innerHTML = '<span style="font-size: 1.2rem;">🛒</span> Dodaj do koszyka';
                    addToCartBtn.style.background = 'linear-gradient(45deg, var(--primary), #ff0088)';
                    addToCartBtn.style.color = '#fff';
                    addToCartBtn.style.border = 'none';
                    addToCartBtn.style.boxShadow = '0 0 20px rgba(255, 0, 85, 0.4)';
                    document.getElementById('qty-wrapper').style.opacity = '1';
                    document.getElementById('qty-wrapper').style.pointerEvents = 'auto';

                    stockStatus.innerHTML = `
                        <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: var(--success); box-shadow: 0 0 8px var(--success);"></span>
                        <span style="color:var(--text-muted);">Dostępność: <strong style="color:#fff; font-weight: 600;">${currentSelectedColorStock} szt.</strong></span>
                    `;
                    qtyInput.value = 1;
                }
            };
            window.updateStockUI();

            // Quantity buttons
            qtyMinus.addEventListener('click', () => {
                let val = parseInt(qtyInput.value);
                if (val > 1) qtyInput.value = val - 1;
            });
            qtyPlus.addEventListener('click', () => {
                let val = parseInt(qtyInput.value);
                if (val < currentSelectedColorStock) {
                    qtyInput.value = val + 1;
                } else {
                    alert("Maksymalna ilość w magazynie to " + currentSelectedColorStock);
                }
            });
            qtyInput.addEventListener('change', () => {
                let val = parseInt(qtyInput.value);
                if (isNaN(val) || val < 1) val = 1;
                if (val > currentSelectedColorStock) {
                    val = currentSelectedColorStock;
                }
                qtyInput.value = val;
            });

            addToCartBtn.addEventListener('click', () => {
                const qty = parseInt(qtyInput.value) || 1;
                const itemToAdd = {
                    id: currentProduct.id,
                    name: currentProduct.name,
                    price: currentProduct.price,
                    image: currentProduct.image || '',
                    svgMarkup: currentProduct.svgMarkup || '<div style="font-size:3rem;">📦</div>',
                    stock: currentSelectedColorStock
                };

                for (let i = 0; i < qty; i++) {
                    window.cartState.addItem(itemToAdd, selectedColor || 'Domyślny');
                }

                // Open cart drawer
                const cartDrawer = document.getElementById('cart-drawer');
                if (cartDrawer) {
                    cartDrawer.classList.add('active');
                }

                const originalText = addToCartBtn.innerHTML;
                const originalBg = addToCartBtn.style.background;

                addToCartBtn.innerHTML = '✓ Dodano!';
                addToCartBtn.style.background = 'var(--success)';
                addToCartBtn.style.color = '#000';
                setTimeout(() => {
                    addToCartBtn.innerHTML = originalText;
                    addToCartBtn.style.background = originalBg;
                    addToCartBtn.style.color = '';
                }, 2000);
            });
        }

        // Admin Edit Button Logic
        firebase.auth().onAuthStateChanged(user => {
            if (user && user.email === 'rubilab3dd@gmail.com') {
                const adminBtn = document.createElement('a');
                adminBtn.href = `admin-edit-product.html?id=${currentProduct.id}`;
                adminBtn.target = "_blank";
                adminBtn.style.cssText = "display: flex; align-items: center; justify-content: center; gap: 10px; background: rgba(255, 204, 0, 0.1); border: 1px solid #ffcc00; color: #ffcc00; padding: 12px; border-radius: 8px; text-decoration: none; font-weight: bold; margin-bottom: 20px; transition: background 0.2s;";
                adminBtn.innerHTML = "<span>✏️ Tryb Admina: Edytuj ten produkt</span>";

                const qtyWrapperParent = document.getElementById('qty-wrapper').parentElement;
                qtyWrapperParent.parentNode.insertBefore(adminBtn, qtyWrapperParent);
            }
        });

        // Load Reviews
        loadReviews();

        loader.style.display = 'none';
        content.style.display = 'block';

    } catch (err) {
        console.error("Error loading product", err);
        loader.innerHTML = '<p style="color:var(--danger);">Wystąpił błąd podczas ładowania produktu.</p>';
    }

    // Reviews Logic
    firebase.auth().onAuthStateChanged(user => {
        if (user) {
            authWarning.style.display = 'none';
            addReviewContainer.style.display = 'block';
        } else {
            authWarning.style.display = 'block';
            addReviewContainer.style.display = 'none';
        }
    });

    submitReviewBtn.addEventListener('click', async () => {
        const user = firebase.auth().currentUser;
        if (!user) return;

        const ratingInput = document.querySelector('input[name="rating"]:checked');
        if (!ratingInput) {
            alert('Wybierz ocenę (ilość gwiazdek)!');
            return;
        }

        const text = reviewText.value.trim();
        if (text.length < 5) {
            alert('Napisz coś więcej w opinii (min. 5 znaków)!');
            return;
        }

        submitReviewBtn.disabled = true;
        submitReviewBtn.innerHTML = 'Wysyłanie...';

        try {
            await window.db.collection('reviews').add({
                productId: productId,
                userId: user.uid,
                userName: user.displayName || user.email.split('@')[0],
                rating: parseInt(ratingInput.value),
                comment: text,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });

            // Update product average rating (simplified logic)
            // A Cloud Function would be better for perfect accuracy, but we do client-side for now
            const newReviewCount = parseInt(reviewsCountHeader.textContent) + 1;

            reviewText.value = '';
            document.querySelectorAll('input[name="rating"]').forEach(i => i.checked = false);
            alert('Dziękujemy za opinię!');

            loadReviews(); // Reload list
        } catch (err) {
            console.error("Error adding review", err);
            alert('Błąd podczas wysyłania opinii.');
        } finally {
            submitReviewBtn.disabled = false;
            submitReviewBtn.innerHTML = 'Opublikuj opinię';
        }
    });

    async function loadReviews() {
        try {
            const snapshot = await window.db.collection('reviews')
                .where('productId', '==', productId)
                .orderBy('createdAt', 'desc')
                .get();

            if (snapshot.empty) {
                reviewsList.innerHTML = '<p style="color:var(--text-muted); text-align:center; padding: 20px 0;">Brak opinii dla tego produktu. Bądź pierwszy!</p>';
                ratingEl.innerHTML = `<span>★★★★★<span style="color:rgba(255,255,255,0.2)"></span></span>`;
                reviewsCountEl.textContent = `5.0 / 5.0 (0 opinii)`;
                reviewsCountHeader.textContent = '0';
                return;
            }

            let totalRating = 0;
            let html = '';

            snapshot.forEach(doc => {
                const rev = doc.data();
                totalRating += rev.rating;

                const stars = '★'.repeat(rev.rating) + '☆'.repeat(5 - rev.rating);
                let dateStr = "Niedawno";
                if (rev.createdAt) {
                    dateStr = rev.createdAt.toDate().toLocaleDateString('pl-PL');
                }

                html += `
                    <div class="review-card animate-fade-in-up">
                        <div class="review-header">
                            <div>
                                <span class="review-author">${rev.userName}</span>
                                <span class="review-date" style="margin-left: 10px;">${dateStr}</span>
                            </div>
                            <div class="review-stars">${stars}</div>
                        </div>
                        <p style="color: #ddd; font-size: 0.95rem; line-height: 1.5; margin-top: 10px;">${rev.comment.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>
                    </div>
                `;
            });

            const avg = parseFloat((totalRating / snapshot.size).toFixed(1));
            reviewsList.innerHTML = html;

            const roundedAvg = Math.round(avg);
            ratingEl.innerHTML = `<span>${'★'.repeat(roundedAvg)}<span style="color:rgba(255,255,255,0.2)">${'★'.repeat(5 - roundedAvg)}</span></span>`;
            reviewsCountEl.textContent = `${avg.toFixed(1)} / 5.0 (${snapshot.size} opinii)`;
            reviewsCountHeader.textContent = snapshot.size;

            // Optional: update the product document with new avg rating
            window.db.collection('products').doc(productId).update({
                rating: parseFloat(avg)
            }).catch(e => console.log('Cannot update avg rating on product doc', e));

        } catch (err) {
            console.error("Error loading reviews list", err);
            reviewsList.innerHTML = '<p style="color:var(--danger);">Błąd ładowania opinii.</p>';
        }
    }
});
