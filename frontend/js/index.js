import { apiRequest } from './api.js';
import './utils/header.js';

const menuFamiliasEl = document.getElementById('menuFamilias');
const estadoFamiliasEl = document.getElementById('estadoFamilias');
const estadoProductosEl = document.getElementById('estadoProductos');
const productosEl = document.getElementById('productos');
const bienvenidaEl = document.getElementById('bienvenidaCatalogo');
const filtrosEl = document.getElementById('filtros');
const filtroTextoEl = document.getElementById('filtroTexto');
const filtroOrdenEl = document.getElementById('filtroOrden');
let productosCargados = [];

let subfamiSelecRef = null;

async function cargarFamilias() {
  try {
    const familias = await apiRequest('/catalog/familias');
    const lista = document.createDocumentFragment();
    console.log(familias);
    
    for (const familia of familias) {
      const item = document.createElement('li');
      const boton = document.createElement('button')
      boton.type = 'button';
      boton.textContent = familia.descripcion;
      
      const listaSubfamilia = document.createElement('ul');
      listaSubfamilia.hidden = true;

       boton.addEventListener('click', () => {
        if (listaSubfamilia.hidden) {
          mostrarSubfamilias(familia, listaSubfamilia);
          listaSubfamilia.hidden = false;
        } else {
          listaSubfamilia.hidden = true;
        }
      });
      item.append(boton, listaSubfamilia);
      lista.appendChild(item);
    }

    menuFamiliasEl.replaceChildren(lista);
    estadoFamiliasEl.textContent = `${familias.length} familias`;
  } catch (error) {
    estadoFamiliasEl.textContent = `No se pudieron cargar las familias: ${error.message}`;
  }
}

async function mostrarSubfamilias(familia, lista) {
  lista.replaceChildren();
  
  for(const subfamilia of familia.subfamilias){
    const item = document.createElement('li');
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.textContent = subfamilia.descripcion;
    boton.setAttribute(
      'aria-pressed',
      String(subfamilia.ref === subfamiSelecRef)
    );

    boton.addEventListener('click', () => {
      subfamiSelecRef = subfamilia.ref;      
      lista.querySelectorAll('button').forEach((otroBoton) => {
        otroBoton.setAttribute('aria-pressed', 'false');
      });
      boton.setAttribute('aria-pressed', 'true');
      cargarProductos(subfamilia.ref);
    });
    item.appendChild(boton);
    lista.appendChild(item);
  }
  
}

function normalizar(texto) {
  return (texto ?? '').toString().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

const FILTROS_KEY = 'filtrosCatalogo';

function guardarFiltros() {
  try {
    localStorage.setItem(FILTROS_KEY, JSON.stringify({
      texto: filtroTextoEl.value,
      orden: filtroOrdenEl.value,
    }));
  } catch {
    
  }
}

function restaurarFiltros() {
  try {
    const guardado = JSON.parse(localStorage.getItem(FILTROS_KEY));
    if (!guardado) return;
    filtroTextoEl.value = guardado.texto ?? '';
    filtroOrdenEl.value = guardado.orden ?? '';
  } catch {
    
  }
}

function aplicarFiltros() {
  const texto = normalizar(filtroTextoEl.value.trim());

  let lista = productosCargados.filter((p) =>
    normalizar(`${p.descripcion} ${p.ref}`).includes(texto)
  );

  const orden = filtroOrdenEl.value;
  if (orden) {
    lista = [...lista].sort((a, b) =>
      (a.descripcion || '').localeCompare(b.descripcion || '', 'es')
    );
    if (orden === 'za') lista.reverse();
  }

  pintarProductos(lista);
}

function pintarProductos(productos) {
  estadoProductosEl.classList.remove('sin-productos');

  if (productos.length === 0) {
    estadoProductosEl.classList.add('sin-productos');
    estadoProductosEl.textContent = 'Ningún producto coincide con los filtros.';
    productosEl.replaceChildren();
    return;
  }

  estadoProductosEl.textContent = `Productos encontrados: ${productos.length}`;

  const tarjetas = document.createDocumentFragment();

  for (const producto of productos) {
    const tarjeta = document.createElement('article');
    tarjeta.classList.add('tarjeta-producto');

    const titulo = document.createElement('h2');
    titulo.textContent = producto.descripcion || 'Producto sin descripción';
    tarjeta.appendChild(titulo);

    const referencia = document.createElement('p');
    referencia.textContent = `Referencia: ${producto.ref ?? 'No disponible'}`;
    tarjeta.appendChild(referencia);

    const imagenUrl = producto.imagenMed || producto.imagenMin;
    if (imagenUrl) {
      const imagen = document.createElement('img');
      imagen.src = imagenUrl;
      imagen.alt = producto.descripcion || 'Imagen del producto';
      imagen.loading = 'lazy';
      tarjeta.appendChild(imagen);
    }

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.textContent = 'Ver variantes';
    boton.addEventListener('click', () => {
      window.location.href = `variantes.html?ref=${encodeURIComponent(producto.ref)}`;
    });
    tarjeta.appendChild(boton);

    tarjetas.appendChild(tarjeta);
  }

  productosEl.replaceChildren(tarjetas);
}

async function cargarProductos(refSubfamilia) {
  bienvenidaEl.hidden = true;
  filtrosEl.hidden = true;
  productosCargados = [];
  estadoProductosEl.classList.remove('sin-productos');
  estadoProductosEl.textContent = 'Cargando productos…';
  productosEl.replaceChildren();

  try {
    const productos = await apiRequest(
      `/catalog/subfamilias/${encodeURIComponent(refSubfamilia)}/productos`
    );

    if (productos.length === 0) {
      estadoProductosEl.classList.add('sin-productos');
      estadoProductosEl.textContent = 'No hay productos en esta subfamilia.';
      return;
    }

    productosCargados = productos;
    filtrosEl.hidden = false;
    restaurarFiltros();
    aplicarFiltros();
    //cargarFamilias();
  } catch (error) {
    estadoProductosEl.textContent = `Error al cargar productos: ${error.message}`;
  }
}

document.getElementById('limpiarFiltros').addEventListener('click', () => {
  filtroTextoEl.value = '';
  filtroOrdenEl.value = '';
  guardarFiltros();
  aplicarFiltros();
});

filtroTextoEl.addEventListener('input', () => {
  guardarFiltros();
  aplicarFiltros();
});

filtroOrdenEl.addEventListener('change', () => {
  guardarFiltros();
  aplicarFiltros();
});


cargarFamilias();
