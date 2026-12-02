export function crearFooter() {
  const existente = document.querySelector('footer');
  if (existente) return existente;

  const anio = new Date().getFullYear();
  const footer = document.createElement('footer');
  footer.innerHTML = `
    <div class="footer-inner">
      <div class="footer-marca">
        <img class="footer-logo" src="img/logoT.png" alt="esTelaCat">
        <span>esTelaCat</span>
      </div>
      <nav class="footer-enlaces" aria-label="Enlaces del pie de página">
        <a href="index.html">Catálogo</a>
        <a href="carrito.html">Carrito</a>
        <a href="mailto:info@estelacat.com">Contacto</a>
      </nav>
      <p class="footer-copy">© ${anio} esTelaCat · Todos los derechos reservados</p>
    </div>
  `;

  document.body.classList.add('con-footer');
  document.body.appendChild(footer);
  return footer;
}

export function initFooter() {
  crearFooter();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initFooter);
} else {
  initFooter();
}
