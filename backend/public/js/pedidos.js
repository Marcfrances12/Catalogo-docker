import { getToken, clearToken, apiRequest } from './api.js';
import './utils/header.js';

if (!getToken()) {
  window.location.replace('login.html?next=pedidos.html');
  throw new Error('Se requiere autenticación');
}

const estadoEl = document.getElementById('estadoPedidos');
const listaEl = document.getElementById('listaPedidos');

const ETIQUETAS_ESTADO = {
  confirmado: 'Confirmado',
  preparando: 'En preparación',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

function crearEstadoBadge(status) {
  const badge = document.createElement('span');
  badge.className = `estado-badge estado-${status}`;
  badge.textContent = ETIQUETAS_ESTADO[status] || status;
  return badge;
}

function formatearFecha(fecha) {
  return fecha ? new Date(fecha).toLocaleString('es-ES') : '—';
}

function crearDato(etiqueta, valor) {
  const dato = document.createElement('p');
  const rotulo = document.createElement('strong');
  rotulo.textContent = `${etiqueta}: `;
  dato.append(rotulo, document.createTextNode(valor));
  return dato;
}

function crearTablaLineas(lineas) {
  const tabla = document.createElement('table');

  const thead = document.createElement('thead');
  const filaCabecera = document.createElement('tr');
  for (const titulo of ['Artículo', 'Descripción', 'Talla', 'Color', 'Cantidad', 'Precio', 'Subtotal']) {
    const th = document.createElement('th');
    th.textContent = titulo;
    filaCabecera.appendChild(th);
  }
  thead.appendChild(filaCabecera);

  const tbody = document.createElement('tbody');
  for (const linea of lineas) {
    const fila = document.createElement('tr');
    const precio = Number(linea.unit_price);
    const valores = [
      linea.article_id,
      linea.descripcion,
      linea.talla,
      linea.color,
      linea.quantity,
      `${precio.toFixed(2)} €`,
      `${(precio * Number(linea.quantity)).toFixed(2)} €`,
    ];

    for (const valor of valores) {
      const celda = document.createElement('td');
      celda.textContent = valor ?? '—';
      fila.appendChild(celda);
    }
    tbody.appendChild(fila);
  }

  tabla.append(thead, tbody);
  return tabla;
}

function crearPedido(pedido) {
  const articulo = document.createElement('article');
  articulo.className = 'pedido';

  const cabecera = document.createElement('div');
  cabecera.className = 'pedido-cabecera';
  cabecera.append(
    crearDato('Pedido', `#${pedido.id}`),
    crearDato('Fecha', formatearFecha(pedido.created_at)),
    crearDato('Total', `${Number(pedido.total).toFixed(2)} €`),
    crearDato('Estado', '')
  );
  cabecera.lastElementChild.appendChild(crearEstadoBadge(pedido.status));
  articulo.appendChild(cabecera);

  if (pedido.lineas?.length) {
    const titulo = document.createElement('h2');
    titulo.textContent = 'Artículos';
    articulo.append(titulo, crearTablaLineas(pedido.lineas));
  }

  return articulo;
}

async function cargarPedidos() {
  estadoEl.textContent = 'Cargando pedidos…';

  try {
    const { orders } = await apiRequest('/orders/mine');

    if (orders.length === 0) {
      estadoEl.textContent = 'Todavía no has hecho ningún pedido.';
      return;
    }

    estadoEl.textContent = `${orders.length} pedido(s).`;
    const fragmentos = document.createDocumentFragment();
    for (const pedido of orders) {
      fragmentos.appendChild(crearPedido(pedido));
    }
    listaEl.replaceChildren(fragmentos);
  } catch (error) {
    if (error.status === 401) {
      clearToken();
      window.location.replace('login.html?next=pedidos.html');
      return;
    }
    estadoEl.textContent = `Error al cargar los pedidos: ${error.message}`;
  }
}

cargarPedidos();
