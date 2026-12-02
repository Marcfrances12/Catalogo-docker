const { estelaGet } = require('../estela/client');
const { HttpError } = require('../errors');

function mapImages(imagenes) {
  return Object.values(imagenes || {}).map((img) => ({
    min: img.url_min,
    med: img.url_med,
  }));
}

async function getFamilias() {
  const data = await estelaGet('es/familias');

  return Object.values(data).map((familia) => ({
    ref: familia.refFamilia,
    descripcion: familia.descripcion,
    subfamilias: (familia.subfamilias || []).map((sub) => ({
      ref: sub.refsubfamilia,
      descripcion: sub.descripcion,
    })),
  }));
}

async function getProductosEnSubfamilia(ref) {
  const data = await estelaGet(`es/productosEnSubfamilia/${encodeURIComponent(ref)}`);

  const unicos = new Map();
  for (const p of data) {
    if (!unicos.has(p.refProducto)) {
      unicos.set(p.refProducto, {
        ref: p.refProducto,
        descripcion: p.descripcion,
        imagenMin: p.img_ppal_min,
        imagenMed: p.img_ppal_med,
      });
    }
  }
  return [...unicos.values()];
}

async function getArticulo(articleId) {
  const data = await estelaGet(`es/articulo/${encodeURIComponent(articleId)}`);

  if (!data || !data.refArticulo) {
    throw new HttpError(404, `Artículo ${articleId} no encontrado`);
  }

  return {
    articleId: data.refArticulo,
    productRef: data.refProductoPadre,
    descripcion: data.descripcion,
    talla: data.descTalla,
    color: data.descColor,
    ean13: data.ean13,
    disponible: Number(data.disponible),
    pvp: data.pvp,
    pvpr: data.pvpr,
    imagenes: mapImages(data.imagenes),
  };
}

async function getProducto(ref) {
  const data = await estelaGet(`es/producto/${encodeURIComponent(ref)}`);

  if (!data || !data.refProducto) {
    throw new HttpError(404, `Producto ${ref} no encontrado`);
  }

  const articleIds = Object.keys(data.refArticulosHijos || {});
  const resultados = await Promise.allSettled(articleIds.map(getArticulo));
  const variantes = resultados
    .filter((r) => r.status === 'fulfilled')
    .map((r) => r.value);

  return {
    ref: data.refProducto,
    titulo: data.titulo,
    descripcion: data.descripcion,
    descripcionLarga: data.descripcionLarga,
    familia: { ref: data.refFamilia, descripcion: data.descFamilia },
    subfamilia: { ref: data.refSubfamilia, descripcion: data.descSubfamilia },
    outlet: data.outlet,
    imagenes: mapImages(data.imagenes),
    tallas: (data.tallas || []).map((t) => ({
      ref: t.refTalla,
      descripcion: t.descTalla,
      paraCamaDe: t.paraCamaDe,
    })),
    colores: (data.colores || []).map((c) => ({
      ref: c.refColor,
      descripcion: c.descColor,
      imagenes: mapImages(c.imagenes),
    })),
    variantes,
  };
}

module.exports = {
  getFamilias,
  getProductosEnSubfamilia,
  getProducto,
  getArticulo,
};
