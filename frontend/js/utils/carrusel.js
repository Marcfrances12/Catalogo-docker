export function crearCarrusel(contenedor, urlsImagenes, { intervalo = 5000, alt = 'Imagen' } = {}) {
  contenedor.replaceChildren();

  if (urlsImagenes.length === 0) {
    const aviso = document.createElement('p');
    aviso.className = 'carrusel-sin-imagenes';
    aviso.textContent = 'Sin imágenes';
    contenedor.appendChild(aviso);
    return { destruir() {} };
  }

  const vista = document.createElement('div');
  vista.className = 'carrusel-vista';

  const pista = document.createElement('div');
  pista.className = 'carrusel-pista';

  urlsImagenes.forEach((url, indice) => {
    const slide = document.createElement('div');
    slide.className = 'carrusel-slide';

    const imagen = document.createElement('img');
    imagen.src = url;
    imagen.alt = `${alt} - imagen ${indice + 1}`;

    slide.appendChild(imagen);
    pista.appendChild(slide);
  });

  vista.appendChild(pista);
  contenedor.appendChild(vista);

  const hayVarias = urlsImagenes.length > 1;
  const botonesPunto = [];
  let indice = 0;
  let temporizador = null;

  const botonAnterior = document.createElement('button');
  botonAnterior.type = 'button';
  botonAnterior.className = 'carrusel-anterior';
  botonAnterior.textContent = '‹';
  botonAnterior.setAttribute('aria-label', 'Imagen anterior');
  botonAnterior.hidden = !hayVarias;

  const botonSiguiente = document.createElement('button');
  botonSiguiente.type = 'button';
  botonSiguiente.className = 'carrusel-siguiente';
  botonSiguiente.textContent = '›';
  botonSiguiente.setAttribute('aria-label', 'Imagen siguiente');
  botonSiguiente.hidden = !hayVarias;

  const puntos = document.createElement('div');
  puntos.className = 'carrusel-puntos';
  puntos.hidden = !hayVarias;

  urlsImagenes.forEach((_, i) => {
    const punto = document.createElement('button');
    punto.type = 'button';
    punto.className = 'carrusel-punto';
    punto.setAttribute('aria-label', `Ir a la imagen ${i + 1}`);
    punto.addEventListener('click', () => irA(i));
    puntos.appendChild(punto);
    botonesPunto.push(punto);
  });

  contenedor.append(botonAnterior, botonSiguiente, puntos);

  function irA(nuevoIndice) {
    indice = (nuevoIndice + urlsImagenes.length) % urlsImagenes.length;
    pista.style.transform = `translateX(-${indice * 100}%)`;
    botonesPunto.forEach((punto, i) => {
      punto.setAttribute('aria-current', String(i === indice));
    });
    reiniciarAutoAvance();
  }

  function reiniciarAutoAvance() {
    if (!hayVarias) return;
    clearInterval(temporizador);
    temporizador = setInterval(() => irA(indice + 1), intervalo);
  }

  botonAnterior.addEventListener('click', () => irA(indice - 1));
  botonSiguiente.addEventListener('click', () => irA(indice + 1));

  irA(0);

  return {
    destruir() {
      clearInterval(temporizador);
    },
  };
}
