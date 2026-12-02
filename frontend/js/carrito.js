import { getToken } from './api.js';
import { fetchCart, updateCartQuantity, removeFromCart, checkoutCart, clearCartId } from './cart.js';
import { actualizarContadorCarrito } from './utils/header.js';
import './utils/header.js';

if (!getToken()) {
  window.location.replace('login.html?next=carrito.html');
  throw new Error('Se requiere autenticación');
}

const estadoEl = document.getElementById('estadoCarrito');
const lineasEl = document.getElementById('lineasCarrito');
const resumenEl = document.getElementById('resumenCarrito');
const totalEl = document.getElementById('totalCarrito');
const checkoutBtn = document.getElementById('checkoutBtn');

checkoutBtn?.addEventListener('click', handleCheckout);

await loadCart();

async function loadCart() {
  estadoEl.textContent = 'Cargando carrito…';
  lineasEl.replaceChildren();
  resumenEl.hidden = true;

  try {
    const cart = await fetchCart();
    if (!cart || !cart.lineas || cart.lineas.length === 0) {
      estadoEl.textContent = 'Tu carrito está vacío.';
      return;
    }

    estadoEl.textContent = '';
    renderCart(cart);
    resumenEl.hidden = false;
  } catch (error) {
    if (error.status === 404) {
      clearCartId();
      estadoEl.textContent = 'Tu carrito está vacío.';
      return;
    }
    estadoEl.textContent = `Error al cargar el carrito: ${error.message}`;
  }
}

function renderCart(cart) {
  totalEl.textContent = cart.total;

  const fragment = document.createDocumentFragment();

  for (const linea of cart.lineas) {
    const article = document.createElement('article');
    article.className = 'linea-carrito';

    const imagenUrl = linea.imagenes?.[0]?.med || linea.imagenes?.[0]?.min;
    if (imagenUrl) {
      const imagen = document.createElement('img');
      imagen.src = imagenUrl;
      imagen.alt = linea.descripcion || 'Producto del carrito';
      imagen.loading = 'lazy';
      article.appendChild(imagen);
    }

    const info = document.createElement('div');
    info.className = 'linea-info';

    const titulo = document.createElement('h2');
    titulo.textContent = linea.descripcion || 'Producto';
    info.appendChild(titulo);

    const detalles = document.createElement('p');
    detalles.className = 'linea-detalles';
    detalles.textContent = [linea.talla, linea.color].filter(Boolean).join(' · ');
    info.appendChild(detalles);

    const precio = document.createElement('p');
    precio.textContent = `Precio: ${linea.pvp} €`;
    info.appendChild(precio);

    const stock = document.createElement('p');
    stock.className = linea.stockOk ? 'stock-ok' : 'stock-error';
    stock.textContent = linea.stockOk ? 'Stock disponible' : 'Stock insuficiente';
    info.appendChild(stock);

    article.appendChild(info);

    const acciones = document.createElement('div');
    acciones.className = 'linea-acciones';

    const cantidadInput = document.createElement('input');
    cantidadInput.type = 'number';
    cantidadInput.min = '1';
    cantidadInput.max = '25';
    cantidadInput.value = linea.quantity;
    cantidadInput.setAttribute('aria-label', 'Cantidad');

    cantidadInput.addEventListener('change', async () => {
      const cantidad = Number(cantidadInput.value);
      if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 25) {
        await loadCart();
        return;
      }

      try {
        await updateCartQuantity(linea.articleId, cantidad);
        await loadCart();
        await actualizarContadorCarrito();
      } catch (error) {
        estadoEl.textContent = error.message;
        await loadCart();
      }
    });

    const subtotal = document.createElement('p');
    subtotal.textContent = `Subtotal: ${linea.subtotal} €`;

    const quitarBtn = document.createElement('button');
    quitarBtn.type = 'button';
    quitarBtn.className = 'btn-quitar';
    quitarBtn.textContent = 'Quitar';
    quitarBtn.addEventListener('click', async () => {
      try {
        await removeFromCart(linea.articleId);
        await loadCart();
        await actualizarContadorCarrito();
      } catch (error) {
        estadoEl.textContent = error.message;
      }
    });

    acciones.append(cantidadInput, subtotal, quitarBtn);
    article.appendChild(acciones);

    fragment.appendChild(article);
  }

  lineasEl.replaceChildren(fragment);
}

const ETIQUETAS_ESTADO = {
  confirmado: 'Confirmado',
  preparando: 'En preparación',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

function mostrarConfirmacion(order) {
  const contenidoEl = document.getElementById('contenidoCarrito');
  const confirmacionEl = document.getElementById('confirmacionPedido');

  document.getElementById('confirmacionId').textContent = `#${order.orderId}`;
  document.getElementById('confirmacionTotal').textContent =
    `${Number(order.total).toFixed(2)} €`;
  document.getElementById('confirmacionEstado').textContent =
    ETIQUETAS_ESTADO[order.status] || order.status;

  estadoEl.textContent = '';
  contenidoEl.hidden = true;
  confirmacionEl.hidden = false;
  confirmacionEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function handleCheckout() {
  checkoutBtn.disabled = true;
  estadoEl.textContent = 'Procesando compra…';

  try {
    const order = await checkoutCart();
    mostrarConfirmacion(order);
    await actualizarContadorCarrito();
  } catch (error) {
    estadoEl.textContent = `Error en checkout: ${error.message}`;
  } finally {
    checkoutBtn.disabled = false;
  }
}