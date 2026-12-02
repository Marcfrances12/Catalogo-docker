import { getToken, clearToken, apiRequest } from '../api.js';
import { getCartItemCount } from '../cart.js';

export function crearHeader() {
  const existente = document.querySelector('header');
  if (existente) return existente;

  const header = document.createElement('header');
  header.innerHTML = `
    <a href="index.html">
      <img class="logo" src="img/logoT.png" alt="Catalogo Telas">
    </a>
    <div class="user-actions">
      <span id="nombreUsuario" hidden></span>
      <a id="loginLink" class="login_bot" href="login.html">Login</a>
      <a id="adminLink" class="login_bot" href="admin.html" hidden>Admin</a>
      <a id="pedidosLink" class="login_bot" href="pedidos.html" hidden>Mis pedidos</a>
      <button id="logoutBtn" class="login_bot" type="button" hidden>Logout</button>
      <button class="carro" type="button" aria-label="Carrito" id="cartBtn" title="Carrito">🛒 <span id="cartCount" class="cart-count" hidden>0</span></button>
    </div>
  `;

  document.body.prepend(header);
  return header;
}

export async function cargarUsuarioActivo() {
  const nombreUsuarioEl = document.getElementById('nombreUsuario');
  const loginLinkEl = document.getElementById('loginLink');
  const adminLinkEl = document.getElementById('adminLink');
  const logoutBtnEl = document.getElementById('logoutBtn');
  const pedidosLinkEl = document.getElementById('pedidosLink');

  if (pedidosLinkEl) pedidosLinkEl.hidden = true;

  if (!getToken()) return;

  try {
    const { user } = await apiRequest('/auth/me');

    if (nombreUsuarioEl) {
      nombreUsuarioEl.textContent = user.nombre;
      nombreUsuarioEl.hidden = false;
    }
    if (loginLinkEl) loginLinkEl.hidden = true;
    if (adminLinkEl) adminLinkEl.hidden = user.role !== 'admin';
    if (pedidosLinkEl) pedidosLinkEl.hidden = false;
    if (logoutBtnEl) {
      logoutBtnEl.hidden = false;
      logoutBtnEl.onclick = () => {
        clearToken();
        localStorage.removeItem('cartId');
        window.location.reload();
      };
    }
  } catch (error) {
    if (error.status === 401) clearToken();
  }
}

export async function actualizarContadorCarrito() {
  const countEl = document.getElementById('cartCount');
  if (!countEl) return;

  if (!getToken()) {
    countEl.hidden = true;
    countEl.textContent = '0';
    return;
  }

  const count = await getCartItemCount();
  countEl.textContent = String(count);
  countEl.hidden = count === 0;
}

export function initHeader() {
  crearHeader();

  const cartBtn = document.getElementById('cartBtn');
  if (cartBtn && !cartBtn.dataset.bound) {
    cartBtn.dataset.bound = 'true';
    cartBtn.addEventListener('click', () => {
      if (!getToken()) {
        window.location.href = 'login.html?next=carrito.html';
      } else {
        window.location.href = 'carrito.html';
      }
    });
  }

  cargarUsuarioActivo();
  actualizarContadorCarrito();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHeader);
} else {
  initHeader();
}
