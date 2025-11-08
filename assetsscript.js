// Updated script.js — products injection + cart + checkout logic
// Requires: products (from assets/products.js)

// Utility: format PKR
function formatPKR(n){
  try { return 'PKR ' + Number(n).toLocaleString('en-PK'); }
  catch(e){ return 'PKR ' + n; }
}

// ---------- CART STORAGE HELPERS ----------
const CART_KEY = 'glowCart_v1';

function readCart(){
  try {
    const raw = localStorage.getItem(CART_KEY);
    if(!raw) return [];
    return JSON.parse(raw);
  } catch(e){
    return [];
  }
}

function writeCart(cart){
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  renderCartCount();
  renderCartOffcanvas(); // keep UI in sync
}

// find product by id
function findProduct(id){
  return products.find(p => Number(p.id) === Number(id));
}

// ---------- CART OPERATIONS ----------
function addToCart(id, qty = 1){
  const product = findProduct(id);
  if(!product) { alert('Product not found'); return; }

  const cart = readCart();
  const existing = cart.find(item => Number(item.id) === Number(id));
  if(existing){
    existing.qty = Number(existing.qty) + Number(qty);
  } else {
    cart.push({ id: Number(id), qty: Number(qty) });
  }
  writeCart(cart);
  // optional small toast style feedback
  if(window.bootstrap) {
    // try showing a small temporary highlight (or simple alert)
    // using alert for simplicity:
    // alert(`${product.name} added to cart.`);
  } else {
    // fallback
  }
}

// set quantity (replace)
function setCartQty(id, qty){
  let cart = readCart();
  cart = cart.map(it => {
    if(Number(it.id) === Number(id)) it.qty = Number(qty);
    return it;
  }).filter(it => Number(it.qty) > 0);
  writeCart(cart);
}

// remove item
function removeFromCart(id){
  let cart = readCart();
  cart = cart.filter(it => Number(it.id) !== Number(id));
  writeCart(cart);
}

// clear cart
function clearCart(){
  writeCart([]);
}

// compute totals
function cartTotals(){
  const cart = readCart();
  let subtotal = 0;
  const items = cart.map(ci => {
    const p = findProduct(ci.id) || { price: 0 };
    const line = Number(p.price || 0) * Number(ci.qty || 0);
    subtotal += line;
    return { ...ci, product: p, line };
  });
  const shipping = (subtotal > 0) ? 200 : 0; // flat shipping demo
  const total = subtotal + shipping;
  return { items, subtotal, shipping, total };
}

// ---------- RENDER PRODUCTS (on shop page) ----------
function createProductCard(p){
  const col = document.createElement('div');
  col.className = 'col-sm-6 col-md-4 col-lg-3';

  const card = document.createElement('div');
  card.className = 'card product-card h-100 shadow-sm';

  const img = document.createElement('img');
  img.className = 'card-img-top';
  img.alt = p.name;
  img.src = p.image;

  const body = document.createElement('div');
  body.className = 'card-body';

  const title = document.createElement('h6');
  title.className = 'card-title';
  title.innerText = p.name;

  const desc = document.createElement('p');
  desc.className = 'text-muted mb-2 small';
  desc.innerText = p.desc;

  const bottom = document.createElement('div');
  bottom.className = 'd-flex justify-content-between align-items-center';

  const priceEl = document.createElement('strong');
  priceEl.innerText = formatPKR(p.price);

  const actions = document.createElement('div');

  const viewBtn = document.createElement('button');
  viewBtn.className = 'btn btn-sm btn-outline-dark me-1';
  viewBtn.innerText = 'View';
  viewBtn.addEventListener('click', () => openModal(p.id));

  const addBtn = document.createElement('button');
  addBtn.className = 'btn btn-sm btn-primary';
  addBtn.innerText = 'Add';
  addBtn.addEventListener('click', () => {
    addToCart(p.id, 1);
    // visually update cart badge immediately
    const offcanvasEl = document.getElementById('cartOffcanvas');
    // if on mobile, open small feedback? we just update count
  });

  actions.appendChild(viewBtn);
  actions.appendChild(addBtn);

  bottom.appendChild(priceEl);
  bottom.appendChild(actions);

  body.appendChild(title);
  body.appendChild(desc);
  body.appendChild(bottom);

  card.appendChild(img);
  card.appendChild(body);
  col.appendChild(card);

  return col;
}

function renderProducts(){
  const grid = document.getElementById('productGrid');
  if(!grid) return;
  grid.innerHTML = '';
  products.forEach(p => grid.appendChild(createProductCard(p)));
}

// ---------- RENDER CART (offcanvas) ----------
function renderCartCount(){
  const countEl = document.getElementById('cartCount');
  if(!countEl) return;
  const cart = readCart();
  const totalQty = cart.reduce((s, it) => s + Number(it.qty), 0);
  countEl.innerText = totalQty;
  // hide badge when zero
  countEl.style.display = totalQty > 0 ? 'inline-block' : 'none';
}

function renderCartOffcanvas(){
  const container = document.getElementById('cartItems');
  if(!container) return;
  const { items, subtotal } = cartTotals();
  container.innerHTML = '';

  if(items.length === 0){
    container.innerHTML = '<p class="text-muted">Your cart is empty.</p>';
  } else {
    items.forEach(it => {
      const row = document.createElement('div');
      row.className = 'd-flex align-items-center mb-3';

      const img = document.createElement('img');
      img.src = it.product.image;
      img.style.width = '64px';
      img.style.height = '64px';
      img.style.objectFit = 'cover';
      img.className = 'rounded me-3';

      const meta = document.createElement('div');
      meta.className = 'flex-grow-1';

      const name = document.createElement('div');
      name.innerText = it.product.name;
      name.className = 'fw-semibold';

      const qtyRow = document.createElement('div');
      qtyRow.className = 'd-flex align-items-center mt-1';

      const qtyInput = document.createElement('input');
      qtyInput.type = 'number';
      qtyInput.min = '1';
      qtyInput.value = it.qty;
      qtyInput.style.width = '70px';
      qtyInput.className = 'form-control form-control-sm me-2';
      qtyInput.addEventListener('change', (e) => {
        const newQty = Number(e.target.value) || 1;
        setCartQty(it.id, newQty);
        renderCartOffcanvas();
      });

      const removeBtn = document.createElement('button');
      removeBtn.className = 'btn btn-sm btn-outline-danger';
      removeBtn.innerText = 'Remove';
      removeBtn.addEventListener('click', () => {
        removeFromCart(it.id);
      });

      const priceSmall = document.createElement('div');
      priceSmall.className = 'text-muted small mt-1';
      priceSmall.innerText = `${formatPKR(it.product.price)} × ${it.qty} = ${formatPKR(it.line)}`;

      qtyRow.appendChild(qtyInput);
      qtyRow.appendChild(removeBtn);

      meta.appendChild(name);
      meta.appendChild(priceSmall);
      meta.appendChild(qtyRow);

      row.appendChild(img);
      row.appendChild(meta);

      container.appendChild(row);
    });
  }

  const totalEl = document.getElementById('cartTotal');
  if(totalEl) totalEl.innerText = formatPKR(subtotal);
}

// ---------- CHECKOUT PAGE RENDER ----------
function renderCheckoutPage(){
  const checkoutContainer = document.getElementById('checkoutItems');
  if(!checkoutContainer) return;
  const { items, subtotal, shipping, total } = cartTotals();
  checkoutContainer.innerHTML = '';

  if(items.length === 0){
    checkoutContainer.innerHTML = '<p class="text-muted">Your cart is empty. <a href="shop.html">Shop now</a>.</p>';
    updateSummary(subtotal, shipping, total);
    return;
  }

  items.forEach(it => {
    const li = document.createElement('div');
    li.className = 'list-group-item d-flex align-items-center';

    const img = document.createElement('img');
    img.src = it.product.image;
    img.style.width = '70px';
    img.style.height = '70px';
    img.style.objectFit = 'cover';
    img.className = 'rounded me-3';

    const meta = document.createElement('div');
    meta.className = 'flex-grow-1';

    const name = document.createElement('div');
    name.className = 'fw-semibold';
    name.innerText = it.product.name;

    const price = document.createElement('div');
    price.className = 'text-muted small';
    price.innerText = formatPKR(it.product.price);

    const controls = document.createElement('div');
    controls.className = 'd-flex align-items-center mt-2';

    const qtyInput = document.createElement('input');
    qtyInput.type = 'number';
    qtyInput.min = '1';
    qtyInput.value = it.qty;
    qtyInput.style.width = '80px';
    qtyInput.className = 'form-control form-control-sm me-2';
    qtyInput.addEventListener('change', (e) => {
      const newQty = Number(e.target.value) || 1;
      setCartQty(it.id, newQty);
      renderCheckoutPage();
      updateSummary(cartTotals().subtotal, cartTotals().shipping, cartTotals().total);
    });

    const removeBtn = document.createElement('button');
    removeBtn.className = 'btn btn-sm btn-outline-danger';
    removeBtn.innerText = 'Remove';
    removeBtn.addEventListener('click', () => {
      removeFromCart(it.id);
      renderCheckoutPage();
      updateSummary(cartTotals().subtotal, cartTotals().shipping, cartTotals().total);
    });

    controls.appendChild(qtyInput);
    controls.appendChild(removeBtn);

    meta.appendChild(name);
    meta.appendChild(price);
    meta.appendChild(controls);

    const line = document.createElement('div');
    line.className = 'fw-semibold ms-3';
    line.innerText = formatPKR(it.line);

    li.appendChild(img);
    li.appendChild(meta);
    li.appendChild(line);

    checkoutContainer.appendChild(li);
  });

  updateSummary(subtotal, shipping, total);
}

// ---------- SUMMARY UPDATE ----------
function updateSummary(subtotal, shipping, total){
  const s1 = document.getElementById('summarySubtotal');
  const s2 = document.getElementById('summaryShipping');
  const s3 = document.getElementById('summaryTotal');
  if(s1) s1.innerText = formatPKR(subtotal);
  if(s2) s2.innerText = formatPKR(shipping);
  if(s3) s3.innerText = formatPKR(total);
  // also update offcanvas total if present
  const offTotal = document.getElementById('cartTotal');
  if(offTotal) offTotal.innerText = formatPKR(subtotal);
}

// ---------- PLACE ORDER (demo) ----------
function placeOrderDemo(){
  const cart = readCart();
  if(cart.length === 0){
    alert('Your cart is empty.');
    return;
  }
  const name = document.getElementById('shipName')?.value || '';
  const email = document.getElementById('shipEmail')?.value || '';
  const address = document.getElementById('shipAddress')?.value || '';
  const phone = document.getElementById('shipPhone')?.value || '';
  if(!name || !email || !address || !phone){
    alert('Please fill shipping details.');
    return;
  }

  // Simulate order placement
  const order = {
    id: 'ORDER-' + Date.now(),
    items: cart,
    customer: { name, email, address, phone },
    totals: cartTotals()
  };

  // In a real app: send `order` to server / payment gateway.
  // Here: clear cart and show success message.
  clearCart();
  renderCheckoutPage();
  updateSummary(0, 0, 0);
  alert(`Thank you ${name}! Your order ${order.id} has been placed (demo).`);
  // Optionally redirect to a thank-you page:
  // window.location.href = 'thankyou.html';
}

// ---------- SIMPLE PRODUCT MODAL (optional) ----------
function openModal(id){
  const product = findProduct(id);
  if(!product) return;
  // Simple modal fallback: show basic prompt or alert
  const info = `${product.name}\n${product.desc}\nPrice: ${formatPKR(product.price)}`;
  const qty = prompt(info + '\n\nEnter quantity to add:', '1');
  const qNum = Number(qty) || 0;
  if(qNum > 0) addToCart(product.id, qNum);
}

// ---------- INIT ----------
document.addEventListener('DOMContentLoaded', () => {
  // render products if grid exists
  renderProducts();
  // render cart UI
  renderCartCount();
  renderCartOffcanvas();
  // if on checkout page render
  renderCheckoutPage();

  // hook clear cart button if present
  const clearBtn = document.getElementById('clearCartBtn');
  if(clearBtn) clearBtn.addEventListener('click', () => {
    if(confirm('Clear the cart?')) clearCart();
  });

  // hook place order
  const placeBtn = document.getElementById('placeOrderBtn');
  if(placeBtn) placeBtn.addEventListener('click', placeOrderDemo);
});