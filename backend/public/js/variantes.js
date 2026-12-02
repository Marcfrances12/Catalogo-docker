import { apiRequest, getToken } from './api.js';
import { crearCarrusel } from './utils/carrusel.js';
import { addToCart } from './cart.js';
import { actualizarContadorCarrito } from './utils/header.js';
import './utils/header.js';

const estadoEl = document.getElementById('estadoVariantes');
const tituloProductoEl = document.getElementById('tituloProducto');
const carruselEl = document.getElementById('carruselImagenes');
const infoContenidoEl = document.getElementById('infoContenido');
const selectorVarianteEl = document.getElementById('selectorVariante');
const refProducto = new URLSearchParams(window.location.search).get('ref');
const otrosProductosEl = document.getElementById('otrosProductos');
const estadoOtrosEl = document.getElementById('estadoOtros');
const MAX_OTROS = 8;

let carruselActivo = null;
let variantesProducto = [];

async function cargarOtrosProductos(subfamiliaRef) {
  if (!subfamiliaRef) {
    estadoOtrosEl.textContent = 'No hay más productos para mostrar.';
    return;
  }

  estadoOtrosEl.textContent = 'Cargando…';

  try {
    const productos = await apiRequest(
      `/catalog/subfamilias/${encodeURIComponent(subfamiliaRef)}/productos`
    );
    const otros = productos
      .filter((p) => p.ref !== refProducto)
      .slice(0, MAX_OTROS);

    if (otros.length === 0) {
      estadoOtrosEl.textContent = 'No hay más productos en esta familia.';
      return;
    }

    estadoOtrosEl.textContent = '';
    otrosProductosEl.replaceChildren();

    for (const producto of otros) {
      const enlace = document.createElement('a');
      enlace.className = 'otro-producto';
      enlace.href = `variantes.html?ref=${encodeURIComponent(producto.ref)}`;

      const url = producto.imagenMed || producto.imagenMin;
      if (url) {
        const img = document.createElement('img');
        img.src = url;
        img.alt = producto.descripcion || 'Producto';
        img.loading = 'lazy';
        enlace.appendChild(img);
      }

      const nombre = document.createElement('p');
      nombre.textContent = producto.descripcion || producto.ref;
      enlace.appendChild(nombre);

      otrosProductosEl.appendChild(enlace);
    }
  } catch (error) {
    estadoOtrosEl.textContent = `No se pudieron cargar más productos: ${error.message}`;
  }
}

function textoPrecio(precio) {
  return precio === null || precio === undefined || precio === ''
    ? 'Precio no disponible'
    : `Precio: ${precio} €`;
}

function mostrarInfo(variante) {
  infoContenidoEl.replaceChildren();
  console.log(variante)
  if (variante.descripcion) {
    const descripcion = document.createElement('p');
    descripcion.className = 'info-descripcion';
    descripcion.textContent = variante.descripcion;
    infoContenidoEl.appendChild(descripcion);
  }

  const detalles = document.createElement('ul');
  detalles.className = 'info-detalles';

  for (const [etiqueta, valor] of [
    ['Referencia', variante.articleId],
    ['Color', variante.color],
    ['Talla', variante.talla],
  ]) {
    if (!valor) continue;

    const item = document.createElement('li');
    const nombre = document.createElement('span');
    nombre.textContent = `${etiqueta}:`;
    item.append(nombre, document.createTextNode(` ${valor}`));
    detalles.appendChild(item);
  }

  infoContenidoEl.appendChild(detalles);

  const precio = document.createElement('p');
  precio.className = 'info-precio';
  precio.textContent = textoPrecio(variante.pvp);
  infoContenidoEl.appendChild(precio);

  const disponibilidad = document.createElement('p');
  disponibilidad.className = `info-disponibilidad ${variante.disponible > 0 ? 'disponible' : 'agotado'}`;
  disponibilidad.textContent = variante.disponible > 0 ? 'Disponible' : 'Agotado';
  infoContenidoEl.appendChild(disponibilidad);

  const cantidadInput = document.createElement('input');
  cantidadInput.className = 'cantidad-input';
  cantidadInput.type = 'number';
  cantidadInput.min = '1';
  cantidadInput.max = '25';
  cantidadInput.value = '1';
  cantidadInput.setAttribute('aria-label', 'Cantidad');

  const botonCarrito = document.createElement('button');
  botonCarrito.className = 'btn-carrito';
  botonCarrito.type = 'button';
  botonCarrito.textContent = '🛒 Añadir al carrito';

  const estadoCarrito = document.createElement('p');
  estadoCarrito.className = 'estado-carrito';
  estadoCarrito.setAttribute('aria-live', 'polite');

  botonCarrito.addEventListener('click', async () => {
    const cantidad = Number(cantidadInput.value);
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 25) {
      estadoCarrito.textContent = 'La cantidad debe estar entre 1 y 25.';
      return;
    }

    if (!getToken()) {
      window.location.href = 'login.html?next=carrito.html';
      return;
    }

    botonCarrito.disabled = true;
    estadoCarrito.textContent = 'Añadiendo…';

    try {
      await addToCart(variante.articleId, cantidad);
      estadoCarrito.textContent = 'Añadido al carrito.';
      await actualizarContadorCarrito();
    } catch (error) {
      estadoCarrito.textContent = error.message || 'No se pudo añadir al carrito.';
    } finally {
      botonCarrito.disabled = false;
    }
  });

  infoContenidoEl.append(cantidadInput, botonCarrito, estadoCarrito);
}

function mostrarDetalle(variante) {
  carruselActivo?.destruir();

  const urls = (variante.imagenes || [])
    .map((imagen) => imagen.med || imagen.min)
    .filter(Boolean);

  carruselActivo = crearCarrusel(carruselEl, urls, {
    intervalo: 5000,
    alt: variante.descripcion || 'Variante',
  });

  mostrarInfo(variante);
}

function mostrarSelector(variantes) {
  selectorVarianteEl.replaceChildren();

  variantes.forEach((variante, indice) => {
    const opcion = document.createElement('option');
    opcion.value = String(indice);
    opcion.textContent = [variante.color, variante.talla]
      .filter(Boolean)
      .join(' · ') || variante.descripcion || `Variante ${indice + 1}`;
    selectorVarianteEl.appendChild(opcion);
  });
}

selectorVarianteEl.addEventListener('change', () => {
  const variante = variantesProducto[Number(selectorVarianteEl.value)];
  if (variante) mostrarDetalle(variante);
});

async function cargarVariantes() {
  if (!refProducto) {
    estadoEl.textContent = 'No se indicó la referencia del producto.';
    return;
  }

  try {
    const producto = await apiRequest(`/catalog/productos/${encodeURIComponent(refProducto)}`);
    tituloProductoEl.textContent = producto.titulo || producto.descripcion || 'Variantes del producto';

    cargarOtrosProductos(producto.subfamilia?.ref);

    const variantes = producto.variantes || [];
    if (variantes.length === 0) {
      estadoEl.textContent = 'Este producto no tiene variantes disponibles.';
      return;
    }

    estadoEl.textContent = `${variantes.length} variantes`;
    variantesProducto = variantes;
    mostrarSelector(variantes);
    mostrarDetalle(variantes[0]);
  } catch (error) {
    estadoEl.textContent = `No se pudieron cargar las variantes: ${error.message}`;
  }
}

cargarVariantes();
