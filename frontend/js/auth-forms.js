import { emailValido, contrasenaValida } from './utils/regex.js';
import { apiRequest, setToken } from './api.js';
import { guardarCarrito } from './cart.js';
import './utils/header.js';


async function registrarUsuario(form) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: {
      nombre: form.querySelector('#name').value.trim(),
      email: form.querySelector('#email').value.trim(),
      password: form.querySelector('#password').value,
    },
  });
}

async function iniciarSesion(form) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: {
      email: form.querySelector('#email').value.trim(),
      password: form.querySelector('#password').value,
    },
  });
}

async function guardarSesion(respuesta) {
  setToken(respuesta.token);

  try {
    await guardarCarrito();
  } catch (error) {
    
  }

  const params = new URLSearchParams(window.location.search);
  const next = params.get('next');
  let destino = next && /^[a-zA-Z0-9_\-./]+\.html$/.test(next)
    ? next
    : 'index.html';

  if (destino === 'admin.html' && respuesta.user?.role !== 'admin') {
    destino = 'index.html';
  }

  window.location.href = destino;
}

function nombreValido(nombre) {
  const nombreLimpio = nombre.trim();
  return nombreLimpio.length > 0 && nombreLimpio.length <= 100;
}

for (const form of document.querySelectorAll('.form-log')) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = form.querySelector('#email').value;
    const contrasena = form.querySelector('#password').value;
    const nombreInput = form.querySelector('#name');
    const estadoEl = form.querySelector('.form-status');

    if (!emailValido(email)) {
      estadoEl.textContent = 'Introduce un email válido.';
      return;
    }

    if (!contrasenaValida(contrasena)) {
      estadoEl.textContent = 'La contraseña debe tener entre 8 y 72 caracteres.';
      return;
    }

    if (nombreInput && !nombreValido(nombreInput.value)) {
      estadoEl.textContent = 'Introduce un nombre de hasta 100 caracteres.';
      return;
    }

    estadoEl.textContent = 'Enviando…';

    try {
      const respuesta = form.id === 'registerForm'
        ? await registrarUsuario(form)
        : await iniciarSesion(form);

      await guardarSesion(respuesta);
    } catch (error) {
      estadoEl.textContent = error.message;
    }
  });
}
