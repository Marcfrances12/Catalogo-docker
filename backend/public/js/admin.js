import { getToken, clearToken, apiRequest } from './api.js';
import { emailValido, contrasenaValida } from './utils/regex.js';
import './utils/header.js';

const ROLES = ['user', 'admin'];
const ESTADOS = ['confirmado', 'preparando', 'enviado', 'entregado', 'cancelado'];
const ETIQUETAS_ESTADO = {
  confirmado: 'Confirmado',
  preparando: 'En preparación',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

if (!getToken()) {
  window.location.replace('login.html?next=admin.html');
  throw new Error('Se requiere autenticación');
}

const estadoEl = document.getElementById('estadoAdmin');
const mensajeEl = document.getElementById('mensajeAdmin');
const clientesBody = document.querySelector('#tablaClientes tbody');
const pedidosBody = document.querySelector('#tablaPedidos tbody');
const formNuevoUsuario = document.getElementById('formNuevoUsuario');
const seccionesAdmin = document.querySelectorAll('.admin-seccion');

formNuevoUsuario.addEventListener('submit', handleNuevoUsuario);
seccionesAdmin.forEach((seccion) => {
  seccion.hidden = true;
});

function crearFila(valores) {
  const fila = document.createElement('tr');

  for (const valor of valores) {
    const celda = document.createElement('td');
    if (valor instanceof HTMLElement) {
      celda.appendChild(valor);
    } else {
      celda.textContent = valor ?? '—';
    }
    fila.appendChild(celda);
  }

  return fila;
}

function pintarTabla(body, filas) {
  body.replaceChildren();

  if (filas.length === 0) {
    const fila = document.createElement('tr');
    const celda = document.createElement('td');
    celda.colSpan = body.closest('table').querySelectorAll('thead th').length;
    celda.textContent = 'No hay datos.';
    fila.appendChild(celda);
    body.appendChild(fila);
    return;
  }

  for (const fila of filas) {
    body.appendChild(crearFila(fila));
  }
}

function crearSelect(opciones, actual, alCambiar) {
  const select = document.createElement('select');

  for (const opcion of opciones) {
    const item = document.createElement('option');
    item.value = opcion;
    item.textContent = opcion;
    item.selected = opcion === actual;
    select.appendChild(item);
  }

  select.addEventListener('change', async () => {
    const anterior = actual;
    select.disabled = true;

    try {
      await alCambiar(select.value);
      actual = select.value;
      mensajeEl.textContent = 'Cambio guardado.';
    } catch (error) {
      select.value = anterior;
      mensajeEl.textContent = `No se pudo guardar: ${error.message}`;
    } finally {
      select.disabled = false;
    }
  });

  return select;
}

function crearEstadoBadge(status) {
  const badge = document.createElement('span');
  badge.className = `estado-badge estado-${status}`;
  badge.textContent = ETIQUETAS_ESTADO[status] || status;
  return badge;
}

function formatearFecha(fecha) {
  if (!fecha) return '—';
  return new Date(fecha).toLocaleString('es-ES');
}

async function cargarAdmin() {
  estadoEl.textContent = 'Cargando…';

  try {
    const { user } = await apiRequest('/auth/me');

    if (user.role !== 'admin') {
      window.location.replace('index.html');
      return;
    }

    seccionesAdmin.forEach((seccion) => {
      seccion.hidden = false;
    });

    const [{ users }, { orders }] = await Promise.all([
      apiRequest('/admin/users'),
      apiRequest('/admin/orders'),
    ]);

    pintarTabla(
      clientesBody,
      users.map((u) => [
        u.nombre,
        u.email,
        crearSelect(ROLES, u.role, (role) =>
          apiRequest(`/admin/users/${u.id}/role`, {
            method: 'PATCH',
            body: { role },
          })
        ),
      ])
    );

    pintarTabla(
      pedidosBody,
      orders.map((o) => [
        o.id,
        o.cliente,
        o.email,
        `${Number(o.total).toFixed(2)} €`,
        crearEstadoBadge(o.status),
        formatearFecha(o.created_at),
        crearSelect(ESTADOS, o.status, (status) =>
          apiRequest(`/admin/orders/${o.id}/status`, {
            method: 'PATCH',
            body: { status },
          })
        ),
      ])
    );

    estadoEl.textContent = `${users.length} clientes y ${orders.length} pedidos.`;
  } catch (error) {
    if (error.status === 401) {
      clearToken();
      window.location.replace('login.html?next=admin.html');
      return;
    }

    estadoEl.textContent =
      error.status === 403
        ? 'No tienes permiso para ver esta página.'
        : `Error al cargar los datos: ${error.message}`;
  }
}

async function handleNuevoUsuario(event) {
  event.preventDefault();

  const nombre = document.getElementById('nuevoNombre').value.trim();
  const email = document.getElementById('nuevoEmail').value.trim().toLowerCase();
  const password = document.getElementById('nuevaContrasena').value;
  const role = document.getElementById('nuevoRol').value;

  if (!nombre) {
    mensajeEl.textContent = 'Introduce un nombre.';
    return;
  }
  if (!emailValido(email)) {
    mensajeEl.textContent = 'Introduce un email válido.';
    return;
  }
  if (!contrasenaValida(password)) {
    mensajeEl.textContent = 'La contraseña debe tener entre 8 y 72 caracteres.';
    return;
  }

  try {
    await apiRequest('/admin/users', {
      method: 'POST',
      body: { nombre, email, password, role },
    });
    mensajeEl.textContent = 'Usuario creado correctamente.';
    formNuevoUsuario.reset();
    await cargarAdmin();
  } catch (error) {
    mensajeEl.textContent = `No se pudo crear el usuario: ${error.message}`;
  }
}

cargarAdmin();
