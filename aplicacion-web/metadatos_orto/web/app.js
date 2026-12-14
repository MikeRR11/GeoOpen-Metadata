"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const form = $("#formulario");
let OPC = {};
let ultimoAnalisis = null;
const producto = () => $('input[name="producto"]:checked').value;
const API_PRODUCTO = { orto: "/api", mdt: "/api/mdt", mds: "/api/mds", gdb: "/api/gdb" };
const TEXTOS_PRODUCTO = {
  orto: { raster: "Ortoimagen (GeoTIFF)", fecha: "Fecha del vuelo", nombre: "Orto{GSD}_{DIVIPOLA}_{AAAAMMDD}", escala: "según el GSD",
          titulo: "Ortoimagen. Departamento de … GSD … cm. Año …", resumen: "Se redacta con ubicación, área, GSD, escala, sensor y fecha del vuelo." },
  mdt: { raster: "Modelo digital de terreno (GeoTIFF)", fecha: "Fecha del vuelo", nombre: "MDT{malla}_{DIVIPOLA}_{AAAAMMDD}", escala: "según la malla",
         titulo: "Modelo Digital de Terreno. Departamento de … Malla … m. Año …", resumen: "Se redacta con ubicación, área, malla, escala, insumo y fecha del vuelo." },
  mds: { raster: "Modelo digital de superficie (GeoTIFF)", fecha: "Fecha del vuelo", nombre: "MDS{malla}_{DIVIPOLA}_{AAAAMMDD}", escala: "según la malla",
         titulo: "Modelo Digital de Superficie. Departamento de … Malla … m. Año …", resumen: "Se redacta con ubicación, área, resolución, elevaciones, insumo y fecha del vuelo." },
  gdb: { raster: "", fecha: "Fecha de las imágenes fuente", nombre: "Carto{escala}_{DIVIPOLA}_{AAAAMMDD}", escala: "la del nombre Carto{escala}_…",
         titulo: "Cartografía básica vectorial. Departamento de … Escala 1:… Año …", resumen: "Se redacta con ubicación, área, escala, modo de captura, sensor y fechas." },
};

// ------------------------------------------------------------------ utilidades
async function api(ruta, cuerpo, metodo) {
  const r = await fetch(ruta, cuerpo === undefined ? {} : {
    method: metodo || "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo),
  });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(datos.detalle || `Error ${r.status}`), { estado: r.status, datos });
  return datos;
}
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const num = (v, d = 2) => Number(v).toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });
const opcion = (valor, texto) => `<option value="${esc(valor)}">${esc(texto)}</option>`;
const llenar = (sel, mapa) => { sel.innerHTML = Object.entries(mapa).map(([v, t]) => opcion(v, t)).join(""); };
function estado(el, texto, clase = "tenue") { el.textContent = texto; el.className = clase; }
function ocupado(boton, si) { boton.disabled = si; }

// ------------------------------------------------------------------ formulario <-> objeto
function poner(obj, ruta, valor) {
  const partes = ruta.split(".");
  let o = obj;
  for (const p of partes.slice(0, -1)) o = (o[p] ??= {});
  o[partes.at(-1)] = valor;
}
function leerCampo(el) {
  if (el.type === "checkbox") return el.checked;
  const v = el.value.trim();
  if ("lista" in el.dataset) return v.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
  if ("pasos" in el.dataset) return v.split("\n").map((s) => s.trim()).filter(Boolean).map((descripcion) => ({ descripcion }));
  if (el.type === "number") return v === "" ? null : Number(v);
  if (el.type === "date") return v === "" ? null : v;
  return v;
}
function leerFormulario() {
  const datos = {};
  for (const el of $$("[name]", form)) if (!el.closest("[data-solo].oculto, [data-si].oculto")) poner(datos, el.name, leerCampo(el));
  datos.categorias = $$("#categorias input:checked").map((c) => c.value);
  datos.informes = $$("#informes .informe").map((caja) => {
    const inf = {};
    for (const el of $$("[data-i]", caja)) {
      let v = leerCampo(el);
      if (el.dataset.i === "conforme") v = v === "" ? null : v === "true";
      inf[el.dataset.i] = v;
    }
    return inf;
  });
  return datos;
}
function escribirCampo(el, v) {
  if (v === null || v === undefined) return;
  if (el.type === "checkbox") el.checked = Boolean(v);
  else if ("lista" in el.dataset) el.value = Array.isArray(v) ? v.join(", ") : v;
  else if ("pasos" in el.dataset) el.value = Array.isArray(v) ? v.map((p) => p.descripcion).join("\n") : v;
  else el.value = v;
}
function aplicarPerfil(datos, prefijo = "") {
  for (const [k, v] of Object.entries(datos || {})) {
    const nombre = prefijo + k;
    if (k === "categorias" && Array.isArray(v)) {
      $$("#categorias input").forEach((c) => { c.checked = v.includes(c.value); });
    } else if (v && typeof v === "object" && !Array.isArray(v)) {
      aplicarPerfil(v, nombre + ".");
    } else {
      const el = form.elements[nombre];
      if (el && el.name) escribirCampo(el, v);
    }
  }
}
function limpiarErrores() {
  $$(".invalido", form).forEach((e) => e.classList.remove("invalido"));
  $$(".msj-campo", form).forEach((e) => e.remove());
  $$(".con-error", form).forEach((e) => e.classList.remove("con-error"));
}
function marcarErrores(campos) {
  let primero = null;
  for (const { campo, mensaje } of campos) {
    const el = form.elements[campo] || form.elements[campo.split(".").slice(0, 2).join(".")];
    if (!el || !el.classList) continue;
    el.classList.add("invalido");
    el.closest("label, fieldset")?.insertAdjacentHTML("beforeend", `<span class="msj-campo">${esc(mensaje)}</span>`);
    el.closest("details.sub:not([open])")?.setAttribute("open", "");
    el.closest("details.bloque")?.classList.add("con-error");
    primero ??= el;
  }
  pintarPasos();
  if (!primero) return;
  const bloque = primero.closest("details.bloque");
  if (bloque) irAPaso(PASOS.indexOf(bloque) + 1, false);
  primero.scrollIntoView({ block: "center", behavior: suave() });
  primero.focus({ preventScroll: true });
}

// ------------------------------------------------------------------ asistente por pasos
// Los 7 bloques del formulario se muestran de a uno; el 8.º paso resume y genera. Ningún dato se pierde al cambiar de paso.
const PASOS = $$("details.bloque", form);
const TOTAL = PASOS.length + 1;
let pasoActual = 1;
const suave = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
const tituloPaso = (b) => [...$("summary", b).childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
const valor = (nombre) => (form.elements[nombre]?.value ?? "").trim();
// Lo obligatorio de cada paso: [nombre del campo, rótulo para el usuario]
function obligatorios(n) {
  const p = producto();
  if (n === 1) return [p === "gdb" ? ["gdb", "Base de datos vectorial"] : ["raster", p === "orto" ? "Ortoimagen (GeoTIFF)" : `${p.toUpperCase()} (GeoTIFF)`],
    ["limite", "Polígono límite"], ["carpeta_salida", "Carpeta de salida"]];
  if (n === 2) return [["departamento", "Departamento"], ["fecha_vuelo", TEXTOS_PRODUCTO[p].fecha], ["sensor", "Sensor"],
    ...(esProyecto() ? [["proyecto", "Nombre del proyecto"]] : []), ...(p === "gdb" ? [] : [["#categorias", "Categoría temática ISO"]])];
  if (n === 3) return [["organizacion.organizacion", "Nombre de la organización"]];
  if (n === 4) return [["licencia", "Licencia / condiciones de uso"]];
  if (n === 5) return [["declaracion_calidad", "Declaración de calidad y linaje"]];
  return [];
}
const faltan = (n) => obligatorios(n).filter(([c]) => c === "#categorias" ? !$$("#categorias input:checked").length : !valor(c));
function pintarPasos() {
  const lista = $("#lista-pasos");
  const titulos = [...PASOS.map(tituloPaso), "Revisar y generar"];
  let completos = 0, requeridos = 0;
  lista.innerHTML = titulos.map((t, i) => {
    const n = i + 1, req = obligatorios(n).length, f = n < TOTAL ? faltan(n).length : 0;
    const error = PASOS[i]?.classList.contains("con-error");
    if (req) { requeridos += req; completos += req - f; }
    const est = error ? ["error", "Revise los campos marcados"] : n === TOTAL ? ["", "Resumen y generación"]
      : f ? ["pendiente", `${f} obligatorio${f === 1 ? "" : "s"} por completar`] : req ? ["ok", "Completo"] : ["", "Opcional"];
    const icono = est[0] === "ok" ? `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>` : n;
    return `<li><button type="button" data-ir="${n}" class="${est[0]}"${n === pasoActual ? ' aria-current="step"' : ""}>
      <span class="num">${icono}</span><span class="txt"><strong>${esc(t)}</strong><small>${est[1]}</small></span></button></li>`;
  }).join("");
  $("#progreso-barra").style.width = `${requeridos ? Math.round((completos / requeridos) * 100) : 100}%`;
  $("#progreso-texto").textContent = `Paso ${pasoActual} de ${TOTAL} · ${completos} de ${requeridos} datos obligatorios`;
}
function irAPaso(n, enfocar = true) {
  pasoActual = Math.min(Math.max(1, n), TOTAL);
  PASOS.forEach((b, i) => { b.classList.toggle("activo", i + 1 === pasoActual); b.open = true; });
  $("#paso-revision").classList.toggle("activo", pasoActual === TOTAL);
  if (pasoActual === TOTAL) pintarRevision();
  $("#btn-anterior").disabled = pasoActual === 1;
  $("#btn-siguiente").classList.toggle("oculto", pasoActual === TOTAL);
  $("#btn-generar").classList.toggle("oculto", pasoActual !== TOTAL); // en cada paso hay una sola acción principal
  history.replaceState(null, "", `#paso-${pasoActual}`);
  if (pasoActual === 5 || pasoActual === TOTAL) setTimeout(redactarDeclaracion); // al arrancar, espera a que el resto del script esté listo
  pintarPasos();
  if (enfocar) {
    const titulo = pasoActual === TOTAL ? $("#titulo-revision") : $("summary", PASOS[pasoActual - 1]);
    $(".asistente").scrollIntoView({ behavior: suave(), block: "start" });
    titulo.focus({ preventScroll: true });
  }
}
function textoSelect(nombre) { const s = form.elements[nombre]; return s?.value ? s.selectedOptions[0].textContent : ""; }
function pintarRevision() {
  const p = producto(), d = leerFormulario();
  const pendientes = [];
  for (let n = 1; n < TOTAL; n++) for (const [, rotulo] of faltan(n)) pendientes.push([n, rotulo]);
  $("#faltantes").innerHTML = pendientes.length
    ? `<div class="aviso" role="alert"><strong>Faltan ${pendientes.length} dato${pendientes.length === 1 ? "" : "s"} obligatorio${pendientes.length === 1 ? "" : "s"}:</strong>
        <ul>${pendientes.map(([n, r]) => `<li>${esc(r)} — <button type="button" class="enlace" data-ir="${n}">ir al paso ${n}</button></li>`).join("")}</ul></div>`
    : `<p class="listo"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg> Todo lo obligatorio está completo.</p>`;
  const ubic = esProyecto() ? `Proyecto: ${d.proyecto || "—"}` :
    [textoSelect("centro_poblado"), textoSelect("municipio"), textoSelect("departamento")].filter(Boolean)[0] || "—";
  const filas = [
    [1, "Producto", $(`input[name="producto"][value="${p}"]`).closest("label").querySelector("strong").textContent],
    [1, p === "gdb" ? "Base vectorial" : "Insumo", d.gdb || d.raster || "—"],
    [1, "Límite", d.limite || "—"], [1, "Salida", d.carpeta_salida || "—"],
    [2, "Ubicación", ubic], [2, TEXTOS_PRODUCTO[p].fecha, d.fecha_vuelo?.split("-").reverse().join("/") || "—"], [2, "Sensor", d.sensor || "—"],
    [2, "Título", d.titulo || "Se redacta al generar"],
    [3, "Organización", d.organizacion?.organizacion || "—"],
    [4, "Licencia", d.licencia ? d.licencia.slice(0, 140) + (d.licencia.length > 140 ? "…" : "") : "Sin texto de licencia"],
    [5, "Informes de calidad", String(d.informes.length)],
    [6, "Salidas", ["XML", d.miniatura && "miniatura PNG", d.pdf && "PDF"].filter(Boolean).join(" · ")],
  ];
  $("#resumen").innerHTML = filas.map(([n, k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd>
    <button type="button" class="enlace" data-ir="${n}" aria-label="Editar ${esc(k)} (paso ${n})">Editar</button></div>`).join("");
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-ir]"); if (b) irAPaso(Number(b.dataset.ir)); });
$("#btn-anterior").addEventListener("click", () => irAPaso(pasoActual - 1));
$("#btn-siguiente").addEventListener("click", () => irAPaso(pasoActual + 1));
PASOS.forEach((b) => { const s = $("summary", b); s.tabIndex = -1; s.addEventListener("click", (e) => e.preventDefault()); });
let pendientePintar = 0;
const repintar = () => { cancelAnimationFrame(pendientePintar); pendientePintar = requestAnimationFrame(pintarPasos); };
form.addEventListener("input", (e) => {
  e.target.closest("details.bloque")?.classList.remove("con-error");
  if (e.target.classList.contains("invalido")) {
    e.target.classList.remove("invalido");
    $(".msj-campo", e.target.closest("label, fieldset") || form)?.remove();
  }
  repintar();
});
form.addEventListener("change", repintar);
// Enter en un campo de texto no envía el formulario: avanza al siguiente paso solo con los botones.
form.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("input:not([type=checkbox]):not([type=radio])")) e.preventDefault(); });
function mostrarError(e, elEstado) {
  if (e.datos?.codigo === "campos") marcarErrores(e.datos.campos);
  estado(elEstado, e.message, "fallo");
}

// ------------------------------------------------------------------ datos propios de cada producto y borrador
// El insumo, las fechas y los textos pertenecen a un producto: al cambiar de producto no se arrastran al otro.
const PROPIOS = ["raster", "fecha_vuelo", "fecha_vuelo_fin", "sensor", "nubes", "nombre_producto", "titulo", "resumen", "escala",
  "nombres_bandas", "declaracion_calidad"];
const CLAVE_BORRADOR = "metadatos-borrador";
let memoria = {}, base = {}, productoAnterior = "orto", borradorListo = false, esperaBorrador = 0;
const propios = () => Object.fromEntries(PROPIOS.filter((n) => form.elements[n]).map((n) => [n, form.elements[n].value]));
const ponerPropios = (v) => { for (const [n, x] of Object.entries(v)) if (form.elements[n]) form.elements[n].value = x; };
function cambiarProducto() {
  memoria[productoAnterior] = propios();
  productoAnterior = producto();
  ponerPropios(memoria[productoAnterior] || base);
  ultimoAnalisis = null;
  estado($("#estado"), "");
  aplicarProducto();
  guardarBorrador();
}
function guardarBorrador() {
  if (!borradorListo) return;
  clearTimeout(esperaBorrador);
  esperaBorrador = setTimeout(escribirBorrador, 250);
}
function escribirBorrador() {
  if (!borradorListo) return;
  const campos = Object.fromEntries($$("[name]", form).map((el) => [el.name, el.type === "checkbox" ? el.checked : el.value]));
  const informes = $$("#informes .informe").map((c) => Object.fromEntries($$("[data-i]", c).map((el) => [el.dataset.i, el.value])));
  const categorias = $$("#categorias input:checked").map((c) => c.value);
  try {
    localStorage.setItem(CLAVE_BORRADOR, JSON.stringify({ producto: producto(), ubicacion: $("#tipo-ubicacion").value, campos, categorias, informes, memoria }));
  } catch { /* sin almacenamiento disponible: el formulario funciona igual, solo no se conserva */ }
}
async function restaurarBorrador() {
  let b = null;
  try { b = JSON.parse(localStorage.getItem(CLAVE_BORRADOR)); } catch { return false; }
  if (!b?.campos) return false;
  const radio = $(`input[name="producto"][value="${b.producto}"]`);
  if (radio) radio.checked = true;
  productoAnterior = producto();
  memoria = b.memoria || {};
  $("#tipo-ubicacion").value = b.ubicacion || "municipal";
  aplicarProducto();
  for (const [nombre, v] of Object.entries(b.campos)) {
    const el = form.elements[nombre];
    if (el && el.name) escribirCampo(el, v);
  }
  $$("#categorias input").forEach((c) => { c.checked = (b.categorias || []).includes(c.value); });
  (b.informes || []).forEach(agregarInforme);
  // municipio y centro poblado dependen de las listas del departamento
  const { departamento, municipio, centro_poblado: centro } = b.campos;
  if (departamento) await cargarMunicipios(departamento);
  if (municipio) { form.elements.municipio.value = municipio; await cargarCentros(municipio); }
  if (centro) form.elements.centro_poblado.value = centro;
  return true;
}
form.addEventListener("input", guardarBorrador);
form.addEventListener("change", guardarBorrador);
form.addEventListener("click", guardarBorrador);
addEventListener("pagehide", escribirBorrador);

// ------------------------------------------------------------------ libreta de contactos
// Se pueden guardar varios y elegirlos en la organización, la entidad propietaria o el distribuidor.
let contactos = [];
function pintarContactos(elegido = "", caja = null) {
  for (const barra of $$(".libreta")) {
    const sel = $("select", barra), antes = barra.parentElement === caja ? elegido : sel.value;
    sel.innerHTML = opcion("", contactos.length ? "Elegir un contacto guardado…" : "Aún no hay contactos guardados") +
      contactos.map((c) => opcion(c.clave, c.clave)).join("");
    sel.value = contactos.some((c) => c.clave === antes) ? antes : "";
    $("[data-quitar-contacto]", barra).disabled = !sel.value;
  }
}
async function iniciarContactos() {
  for (const caja of $$(".contacto")) {
    caja.insertAdjacentHTML("afterbegin", `<div class="libreta">
      <select aria-label="Contactos guardados"></select>
      <button type="button" class="sec" data-guardar-contacto>Guardar este contacto</button>
      <button type="button" class="enlace peligro" data-quitar-contacto>Quitar de la lista</button>
      <span class="tenue" role="status" aria-live="polite"></span></div>`);
    const sel = $(".libreta select", caja), aviso = $(".libreta [role=status]", caja);
    const campos = () => $$("[data-c]", caja);
    sel.addEventListener("change", () => {
      const c = contactos.find((x) => x.clave === sel.value);
      $("[data-quitar-contacto]", caja).disabled = !c;
      if (!c) return;
      for (const el of campos()) {
        el.value = c.datos[el.dataset.c] ?? (el.dataset.c === "pais" ? "CO" : "");
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }
      estado(aviso, "");
    });
    $("[data-guardar-contacto]", caja).addEventListener("click", async () => {
      const datos = Object.fromEntries(campos().map((el) => [el.dataset.c, el.value.trim()]));
      try {
        ({ contactos } = await api("/api/contactos", datos, "PUT"));
        pintarContactos([datos.organizacion, datos.persona].filter(Boolean).join(" · "), caja);
        estado(aviso, "Contacto guardado.");
      } catch (err) { estado(aviso, err.message, "fallo"); }
    });
    $("[data-quitar-contacto]", caja).addEventListener("click", async () => {
      if (!sel.value || !confirm(`¿Quitar «${sel.value}» de los contactos guardados?`)) return;
      try {
        ({ contactos } = await api(`/api/contactos?clave=${encodeURIComponent(sel.value)}`, {}, "DELETE"));
        pintarContactos();
        estado(aviso, "Contacto quitado de la lista.");
      } catch (err) { estado(aviso, err.message, "fallo"); }
    });
  }
  try { ({ contactos } = await api("/api/contactos")); } catch { /* la libreta es opcional */ }
  pintarContactos();
}

// ------------------------------------------------------------------ inicio
async function iniciar() {
  OPC = await api("/api/opciones");
  for (const caja of $$(".contacto")) {
    caja.append($("#tpl-contacto").content.cloneNode(true));
    for (const el of $$("[data-c]", caja)) el.name = `${caja.dataset.prefijo}.${el.dataset.c}`;
    if ("obligatorio" in caja.dataset) {
      $('[data-c="organizacion"]', caja).closest("label").firstChild.after(Object.assign(document.createElement("span"), { className: "req", textContent: " *" }));
    }
  }
  await iniciarContactos();
  $$("[data-roles]").forEach((s) => llenar(s, OPC.roles));
  form.elements.rol_propietario.value = "owner";
  $$("[data-restricciones]").forEach((s) => llenar(s, OPC.restricciones));
  llenar(form.elements.clasificacion_seguridad, OPC.clasificaciones);
  llenar(form.elements.estado, OPC.estados);
  llenar(form.elements.frecuencia_mantenimiento, OPC.frecuencias);
  form.elements.remuestreo.innerHTML = opcion("", "(no declarar)") + OPC.remuestreos.map((r) => opcion(r, r)).join("");
  $("#plantilla-licencia").insertAdjacentHTML("beforeend", Object.entries(OPC.licencias).map(([k, l]) => opcion(k, l.etiqueta)).join(""));
  $("#categorias").innerHTML = Object.entries(OPC.categorias).map(([v, t]) =>
    `<label class="casilla"><input type="checkbox" value="${v}"${OPC.productos.orto.categorias.includes(v) ? " checked" : ""}> ${esc(t)}</label>`).join("");
  form.elements.departamento.innerHTML = opcion("", "Seleccione…") +
    OPC.departamentos.map((d) => opcion(d.codigo, `${d.codigo} · ${d.nombre.replace(/^(de|del) /, "")}`)).join("");

  llenar(form.elements.tipo_imagen, OPC.productos.gdb.tipos_imagen);
  form.elements.tipo_imagen.value = "aerea";
  llenar(form.elements.modo_captura, OPC.productos.gdb.modos_captura);
  form.elements.limitacion_uso.value = OPC.productos.gdb.limitacion_uso;
  $("#lista-sensores").innerHTML = OPC.sensores.map((s) => `<option value="${esc(s)}">`).join("");
  $("#lista-escalas").innerHTML = OPC.productos.gdb.escalas.map((e) => `<option value="${e}">`).join("");

  const perfil = await api("/api/perfil");
  aplicarPerfil(perfil.datos);
  aplicarProducto();
  base = { ...propios(), raster: "", titulo: "", resumen: "", nombre_producto: "" };
  const restaurado = await restaurarBorrador();
  if (restaurado) aplicarProducto();
  borradorListo = true;
  irAPaso(Number((location.hash.match(/^#paso-(\d)$/) || [])[1]) || 1, false);
  if (restaurado) {
    estado($("#estado"), "Formulario recuperado.");
    setTimeout(() => { if ($("#estado").textContent === "Formulario recuperado.") estado($("#estado"), ""); }, 5000);
  }
  else if (Object.keys(perfil.datos).length) estado($("#estado"), "Perfil de la organización cargado.");
}

// ------------------------------------------------------------------ producto
// Muestra solo los campos del producto elegido y cambia los valores por defecto que dependen de él.
const categoriasGdb = () => OPC.productos.gdb[form.elements.modo_captura.value === "digitalizacion_sin_curvas" ? "categorias_sin_curvas" : "categorias_con_curvas"];
const marcarCategorias = (lista) => $$("#categorias input").forEach((c) => { c.checked = lista.includes(c.value); });
const iguales = (a, b) => a.length === b.length && a.every((v) => b.includes(v));
// El propósito llega escrito y se puede editar: solo se reemplaza mientras siga siendo un texto precargado.
const CLAVE_PROPOSITO = "metadatos-proposito-auto";
let propositoAuto = "";
try { propositoAuto = localStorage.getItem(CLAVE_PROPOSITO) || ""; } catch { /* opcional */ }
async function precargarProposito() {
  const campo = form.elements.proposito, p = producto();
  const reemplazable = () => {
    const v = campo.value.trim();
    return !v || v === propositoAuto || Object.values(OPC.productos).some((o) => o.proposito === v);
  };
  if (!reemplazable()) return;
  const nombre = valor("proyecto");
  if (!esProyecto() || !nombre) { campo.value = OPC.productos[p].proposito; return; }
  try {
    const r = await (await fetch(`/api/proposito-proyecto?${new URLSearchParams({ producto: p, nombre })}`)).json();
    if (!reemplazable() || p !== producto() || nombre !== valor("proyecto")) return;
    campo.value = propositoAuto = r.proposito;
    localStorage.setItem(CLAVE_PROPOSITO, propositoAuto);
    guardarBorrador();
  } catch { /* sin respuesta: al generar se redacta igual */ }
}
form.elements.proyecto.addEventListener("change", precargarProposito);
$("#tipo-ubicacion").addEventListener("change", precargarProposito);

// Elementos técnicos que el toolbox del IGAC declara para cada producto. Mientras no se toquen, siguen al producto.
const CLAVE_PROCESAMIENTO = "metadatos-procesamiento-propio";
let procesamientoPropio = false;
try { procesamientoPropio = localStorage.getItem(CLAVE_PROCESAMIENTO) === "1"; } catch { /* sin almacenamiento */ }
function aplicarProcesamiento() {
  const valores = OPC.productos[producto()].procesamiento;
  if (!valores || procesamientoPropio) return;
  for (const [nombre, v] of Object.entries(valores)) {
    const el = form.elements[nombre];
    if (el.type === "checkbox") el.checked = v;
    else el.value = v;
  }
}
form.addEventListener("change", (e) => {
  if (!e.isTrusted || !OPC.productos.orto.procesamiento || !(e.target.name in OPC.productos.orto.procesamiento)) return;
  procesamientoPropio = true;
  try { localStorage.setItem(CLAVE_PROCESAMIENTO, "1"); } catch { /* sin almacenamiento */ }
});

function aplicarProducto() {
  aplicarProcesamiento();
  const p = producto(), t = TEXTOS_PRODUCTO[p], def = OPC.productos[p], todos = Object.values(OPC.productos);
  $$("[data-solo]").forEach((el) => el.classList.toggle("oculto", !el.dataset.solo.split(" ").includes(p)));
  if (t.raster) $("#rotulo-raster").textContent = t.raster;
  $("#rotulo-fecha").textContent = t.fecha;
  aplicarUbicacion();
  form.elements.escala.placeholder = t.escala;
  form.elements.titulo.placeholder = t.titulo;
  form.elements.resumen.placeholder = t.resumen;
  // Solo se reemplaza lo que sigue siendo un valor por defecto de otro producto: lo escrito a mano se respeta.
  const claves = leerCampo(form.elements.palabras_clave);
  if (!claves.length || todos.some((o) => iguales(claves, o.palabras_clave))) form.elements.palabras_clave.value = def.palabras_clave.join(", ");
  const cats = $$("#categorias input:checked").map((c) => c.value);
  // También cuentan como «por defecto» las listas de la GDB y las de versiones anteriores (borradores o perfiles guardados).
  const porDefecto = [...todos.map((o) => o.categorias), OPC.productos.gdb.categorias_con_curvas, OPC.productos.gdb.categorias_sin_curvas,
    ["imageryBaseMapsEarthCover"], ["elevation"]];
  if (!cats.length || porDefecto.some((l) => l.length && iguales(cats, l))) marcarCategorias(p === "gdb" ? categoriasGdb() : def.categorias);
  precargarProposito();
  const fmt = form.elements.formato_nombre.value.trim();
  if (!fmt || todos.some((o) => o.formato === fmt)) form.elements.formato_nombre.value = def.formato;
  form.elements.formato_nombre.placeholder = p === "gdb" ? "según el archivo (File Geodatabase o GeoPackage)" : "";
  $("#btn-proposito").classList.toggle("oculto", p !== "orto");
  $("#analisis").classList.add("oculto"); $("#resultado").classList.add("oculto"); estado($("#estado-analisis"), "");
  limpiarErrores();
  pintarPasos();
}
$$('input[name="producto"]').forEach((r) => r.addEventListener("change", cambiarProducto));

// ------------------------------------------------------------------ ubicación municipal o de proyecto
const esProyecto = () => $("#tipo-ubicacion").value === "proyecto";
function aplicarUbicacion() {
  $$("[data-si]").forEach((el) => el.classList.toggle("oculto", el.dataset.si === "proyecto" && !esProyecto()));
  form.elements.nombre_producto.placeholder = esProyecto() ? "el nombre del archivo" : TEXTOS_PRODUCTO[producto()].nombre;
}
$("#tipo-ubicacion").addEventListener("change", () => { aplicarUbicacion(); if (ultimoAnalisis) pintarAnalisis(ultimoAnalisis); });

// ------------------------------------------------------------------ DIVIPOLA
// Dos cargas pueden solaparse (al restaurar el borrador y al ubicar desde el límite): cada una reemplaza la lista
// completa al terminar y conserva la selección actual, así nunca se duplican las opciones.
function reemplazarOpciones(sel, vacia, items) {
  const actual = sel.value;
  sel.innerHTML = opcion("", vacia) + items.join("");
  if (actual && [...sel.options].some((o) => o.value === actual)) sel.value = actual;
}
async function cargarMunicipios(depto) {
  const mun = form.elements.municipio, cp = form.elements.centro_poblado;
  reemplazarOpciones(mun, "(todo el departamento)", []); reemplazarOpciones(cp, "(todo el municipio)", []);
  if (!depto) return;
  const lista = await api(`/api/divipola/municipios?depto=${encodeURIComponent(depto)}`);
  reemplazarOpciones(mun, "(todo el departamento)", lista.map((m) => opcion(m.codigo, `${m.codigo} · ${m.nombre}`)));
}
async function cargarCentros(mpio) {
  const cp = form.elements.centro_poblado;
  reemplazarOpciones(cp, "(todo el municipio)", []);
  if (!mpio) return;
  const lista = await api(`/api/divipola/centros?mpio=${encodeURIComponent(mpio)}`);
  reemplazarOpciones(cp, "(todo el municipio)", lista.map((c) => opcion(c.codigo, `${c.codigo} · ${c.nombre}${c.cabecera ? " (cabecera municipal)" : ""}`)));
}
form.elements.departamento.addEventListener("change", (e) => cargarMunicipios(e.target.value));
form.elements.municipio.addEventListener("change", (e) => cargarCentros(e.target.value));

// ------------------------------------------------------------------ ubicación desde la división del IGAC
form.elements.modo_captura.addEventListener("change", () => { if (producto() === "gdb") aplicarProducto(); });
async function ubicarDesdeLimite() {
  const est = $("#estado-ubicacion"), l = ultimoAnalisis?.limite;
  if (!l) { estado(est, "Primero indique el polígono límite y pulse «Analizar archivos».", "fallo"); return; }
  try {
    const u = await api(`/api/ubicar?lon=${(l.oeste + l.este) / 2}&lat=${(l.sur + l.norte) / 2}`);
    form.elements.departamento.value = u.departamento;
    await cargarMunicipios(u.departamento);
    form.elements.municipio.value = u.municipio;
    await cargarCentros(u.municipio);
    form.elements.centro_poblado.value = u.centro_poblado;
    estado(est, `Ubicación tomada del límite (copia del IGAC del ${u.fecha_copia}). Verifíquela.`);
    pintarPasos(); guardarBorrador();
  } catch (e) { estado(est, e.message, "fallo"); }
}
$("#btn-ubicar").addEventListener("click", ubicarDesdeLimite);
$("#btn-igac").addEventListener("click", async (e) => {
  const est = $("#estado-ubicacion");
  ocupado(e.target, true); estado(est, "Descargando del IGAC (puede tardar varios minutos)…");
  try { const r = await api("/api/igac/actualizar", {}); estado(est, `Copia del IGAC actualizada (${r.copia}).`); }
  catch (err) { estado(est, err.message, "fallo"); } finally { ocupado(e.target, false); }
});

// ------------------------------------------------------------------ análisis de archivos
function tarjeta(titulo, filas, avisos = [], fallo = null) {
  const cuerpo = fallo ? `<p class="fallo">${esc(fallo)}</p>` :
    `<dl>${filas.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join("")}</dl>` +
    avisos.map((a) => `<p class="aviso">${esc(a)}</p>`).join("");
  return `<div class="tarjeta"><h3>${esc(titulo)}</h3>${cuerpo}</div>`;
}
// En una ubicación de proyecto no hace falta avisar que el límite se reproyectó. El aviso de la Res. 471 siempre se muestra.
const avisosUtiles = (lista) => (lista || []).filter((t) => !esProyecto() || !/se reproyectó para calcular/.test(t));
function pintarAnalisis(a) {
  const caja = $("#analisis");
  let html = "";
  if (a.raster || a.errores.raster) {
    const r = a.raster;
    html += tarjeta({ mdt: "Modelo digital de terreno", mds: "Modelo digital de superficie" }[producto()] || "Ortoimagen", r ? [
      producto() !== "orto" ? ["Malla", r.crs_proyectado ? `${num(r.gsd_cm / 100, 2)} m` : "no aplica (grados)"]
        : ["GSD", r.crs_proyectado ? `${num(r.gsd_cm, r.gsd_cm < 10 ? 2 : 1)} cm` : "no aplica (grados)"],
      ["Dimensiones", `${r.columnas.toLocaleString("es-CO")} × ${r.filas.toLocaleString("es-CO")} px (${num(r.megapixeles, 1)} MP)`],
      ["Bandas", r.bandas.map((b) => `${esc(b.nombre)} (${b.bits} bits)`).join(", ")],
      ["Sistema de referencia", `${esc(r.crs_nombre)}${r.epsg ? ` · EPSG:${r.epsg}` : " · sistema local, sin código EPSG"}`],
      ...(r.crs_descripcion ? [["Parámetros", esc(r.crs_descripcion)]] : []),
      ["Esquina sup. izq.", `${num(r.esquinas[0][0], 3)} E, ${num(r.esquinas[0][1], 3)} N`],
      ["Esquina inf. der.", `${num(r.esquinas[2][0], 3)} E, ${num(r.esquinas[2][1], 3)} N`],
      ["Compresión", r.compresion ? `${esc(r.compresion.toUpperCase())}${r.compresion_con_perdida ? " (con pérdida)" : " (sin pérdida)"}` : "ninguna"],
      ["Vistas reducidas", r.vistas_reducidas.length ? r.vistas_reducidas.map((v) => `1:${v}`).join(", ") : "no tiene"],
      ["Tamaño", `${num(r.tamano_mb, 1)} MB`],
    ] : [], avisosUtiles(r?.advertencias), a.errores.raster);
  }
  if (a.gdb || a.errores.gdb) {
    const g = a.gdb;
    const conGeometria = g ? g.capas.filter((c) => c.geometria) : [];
    html += tarjeta("Base de datos vectorial", g ? [
      ["Formato", esc(g.formato)],
      ["Capas", `${conGeometria.length} con geometría`],
      ["Entidades", Number(g.entidades).toLocaleString("es-CO")],
      ["Sistema de referencia", `${esc(g.crs_nombre)}${g.epsg ? ` · EPSG:${g.epsg}` : ""}`],
      ["Escala del nombre", g.escala_del_nombre ? `1:${Number(g.escala_del_nombre).toLocaleString("es-CO")}` : "no se deduce: indíquela"],
      ["Tamaño", `${num(g.tamano_mb, 1)} MB`],
    ] : [], avisosUtiles(g?.advertencias), a.errores.gdb);
  }
  if (a.limite || a.errores.limite) {
    const l = a.limite;
    html += tarjeta("Límite del proyecto", l ? [
      ["Área", `${num(l.area_ha)} ha`],
      ...(l.area_nativa_ha && !l.epsg ? [["Área en su sistema", `${num(l.area_nativa_ha)} ha (la que se usa si la ubicación es un proyecto)`]] : []),
      ["Área geodésica", `${num(l.area_geodesica_ha)} ha`],
      ["Polígonos", l.entidades],
      ["Sistema de referencia", l.epsg ? `EPSG:${l.epsg}` : "sistema local, sin código EPSG"],
      ["Oeste / Este", `${l.oeste.toFixed(6)}° / ${l.este.toFixed(6)}°`],
      ["Sur / Norte", `${l.sur.toFixed(6)}° / ${l.norte.toFixed(6)}°`],
    ] : [], avisosUtiles(l?.advertencias), a.errores.limite);
  }
  caja.innerHTML = html;
  caja.classList.toggle("oculto", !html);

  const selCapa = form.elements.capa_limite;
  const anterior = selCapa.value;
  selCapa.innerHTML = a.capas.map((c) => opcion(c, c)).join("");
  if (a.capas.includes(anterior)) selCapa.value = anterior;
  $("#campo-capa").classList.toggle("oculto", a.capas.length < 2);

  if (a.raster) {
    form.elements.nombres_bandas.placeholder = a.raster.bandas.map((b) => b.nombre).join(", ");
    $("#aviso-miniatura").textContent = a.raster.miniatura_lenta
      ? `Atención: la imagen tiene ${num(a.raster.megapixeles, 0)} megapíxeles y no tiene vistas reducidas (overviews); generar la miniatura obliga a leerla completa y puede tardar varios minutos.`
      : (a.raster.vistas_reducidas.length ? "La imagen tiene vistas reducidas: la miniatura se genera al instante." : "");
  }
}
async function analizar() {
  const boton = $("#btn-analizar"), est = $("#estado-analisis");
  const d = leerFormulario();
  if (!d.raster && !d.gdb && !d.limite) { estado(est, "Indique la ruta del producto o del límite.", "fallo"); return null; }
  ocupado(boton, true); estado(est, d.gdb ? "Leyendo las capas de la base de datos (puede tardar unos segundos)…" : "Leyendo cabeceras…");
  try {
    ultimoAnalisis = await api("/api/analizar", { raster: d.raster || "", gdb: d.gdb || "", limite: d.limite, capa_limite: d.capa_limite });
    pintarAnalisis(ultimoAnalisis);
    // solo se llena sola si el usuario aún no ha elegido departamento
    if (ultimoAnalisis.limite && !form.elements.departamento.value) await ubicarDesdeLimite();
    const fallos = Object.keys(ultimoAnalisis.errores).length;
    limpiarErrores();
    const marcados = Object.entries(ultimoAnalisis.errores).filter(([campo]) => ["raster", "gdb", "limite"].includes(campo))
      .map(([campo, mensaje]) => ({ campo, mensaje }));
    if (marcados.length) marcarErrores(marcados); else pintarPasos();
    estado(est, fallos ? Object.values(ultimoAnalisis.errores).join(" ") : "Archivos leídos correctamente.", fallos ? "fallo" : "tenue");
    return ultimoAnalisis;
  } catch (e) { estado(est, e.message, "fallo"); return null; } finally { ocupado(boton, false); }
}
$("#btn-analizar").addEventListener("click", analizar);
form.elements.capa_limite.addEventListener("change", analizar);

// ------------------------------------------------------------------ textos propuestos
// La declaración de calidad se redacta sola; lo que se haya escrito a mano no se toca (salvo «Redactar de nuevo»).
const CLAVE_DECLARACION = "metadatos-declaracion-auto";
let declaracionAuto = "";
try { declaracionAuto = localStorage.getItem(CLAVE_DECLARACION) || ""; } catch { /* sin almacenamiento */ }
function ponerDeclaracion(texto) {
  form.elements.declaracion_calidad.value = declaracionAuto = texto;
  try { localStorage.setItem(CLAVE_DECLARACION, texto); } catch { /* sin almacenamiento */ }
  guardarBorrador();
  pintarPasos();
  if (pasoActual === TOTAL) pintarRevision();
}
async function redactarDeclaracion(forzar = false) {
  const campo = form.elements.declaracion_calidad, est = $("#estado-declaracion");
  const reemplazable = () => forzar || !campo.value.trim() || campo.value === declaracionAuto;
  if (!reemplazable()) return;
  const pendientes = [1, 2].flatMap((n) => faltan(n).map(([, rotulo]) => `${rotulo} (paso ${n})`));
  if (pendientes.length) { estado(est, `Para redactarla falta: ${pendientes.join(", ")}.`); return; }
  estado(est, "Redactando…");
  try {
    const p = await api(`${API_PRODUCTO[producto()]}/proponer`, leerFormulario());
    if (reemplazable()) ponerDeclaracion(p.declaracion);
    estado(est, "");
  } catch (err) { estado(est, err.message, "fallo"); }
}
$("#btn-redactar").addEventListener("click", () => redactarDeclaracion(true));
form.elements.declarar_cumplimiento.addEventListener("change", () => redactarDeclaracion());
$("#btn-proponer").addEventListener("click", async (e) => {
  limpiarErrores(); ocupado(e.target, true); estado($("#estado"), "Calculando…");
  try {
    const p = await api(`${API_PRODUCTO[producto()]}/proponer`, leerFormulario());
    form.elements.nombre_producto.value = p.nombre;
    form.elements.titulo.value = p.titulo;
    form.elements.resumen.value = p.resumen;
    const calidad = form.elements.declaracion_calidad;
    if (!calidad.value.trim() || calidad.value === declaracionAuto) ponerDeclaracion(p.declaracion);
    if (p.proposito && esProyecto()) form.elements.proposito.value = p.proposito;
    if (p.nombres_bandas && producto() === "orto" && !form.elements.nombres_bandas.value) form.elements.nombres_bandas.value = p.nombres_bandas.join(", ");
    estado($("#estado"), `Textos propuestos${p.escala ? ` (escala aplicable ${p.escala})` : ""}. Puede editarlos antes de generar.`);
  } catch (err) { mostrarError(err, $("#estado")); } finally { ocupado(e.target, false); }
});
$("#btn-proposito").addEventListener("click", () => { form.elements.proposito.value = OPC.proposito_toolbox; });
$("#plantilla-licencia").addEventListener("change", (e) => {
  const l = OPC.licencias[e.target.value];
  if (!l) return;
  const org = form.elements["organizacion.organizacion"].value.trim() || "la organización productora";
  form.elements.licencia.value = l.texto.replace("{organizacion}", org);
  form.elements.licencia.dispatchEvent(new Event("input", { bubbles: true }));
  form.elements.restriccion_acceso.value = l.acceso;
  form.elements.restriccion_uso.value = l.uso;
});

// ------------------------------------------------------------------ informes de calidad
function agregarInforme(datos = {}) {
  const nodo = $("#tpl-informe").content.cloneNode(true);
  const caja = $(".informe", nodo);
  llenar($('[data-i="tipo"]', caja), OPC.tipos_informe);
  llenar($('[data-i="metodo_tipo"]', caja), OPC.metodos_evaluacion);
  for (const [k, v] of Object.entries(datos)) { const el = $(`[data-i="${k}"]`, caja); if (el && v !== null) el.value = String(v); }
  $("[data-quitar]", caja).addEventListener("click", () => caja.remove());
  $("#informes").append(nodo);
}
$("#btn-informe").addEventListener("click", () => agregarInforme());

// ------------------------------------------------------------------ perfil
$("#btn-perfil").addEventListener("click", async (e) => {
  ocupado(e.target, true);
  try {
    const datos = leerFormulario();
    // Lo que depende del producto solo se guarda desde la ortoimagen, que es el producto con que abre la aplicación.
    if (producto() !== "orto") for (const k of ["palabras_clave", "categorias", "proposito", "formato_nombre"]) delete datos[k];
    const r = await api("/api/perfil", datos, "PUT");
    estado($("#estado"), `Perfil guardado en ${r.ruta}`);
  } catch (err) { estado($("#estado"), err.message, "fallo"); } finally { ocupado(e.target, false); }
});

$("#btn-limpiar").addEventListener("click", () => {
  if (!confirm("¿Borrar todo lo escrito en el formulario?\n(El perfil guardado de la organización se conserva.)")) return;
  borradorListo = false;
  try { localStorage.removeItem(CLAVE_PROCESAMIENTO); localStorage.removeItem(CLAVE_AUTO); } catch { /* sin almacenamiento */ }
  clearTimeout(esperaBorrador);
  localStorage.removeItem(CLAVE_BORRADOR);
  history.replaceState(null, "", "#paso-1");
  location.reload();
});

// ------------------------------------------------------------------ resultado
function pintarReporte(rep) {
  const sello = rep.valido
    ? `<span class="sello ok">✔ Válido · ISO 19139</span>`
    : `<span class="sello mal">✘ No válido · ${rep.errores} error${rep.errores === 1 ? "" : "es"}</span>`;
  const detalle = `XSD: ${rep.valido_xsd ? "conforme" : "con errores"} · ${rep.errores} errores · ${rep.advertencias} advertencias`;
  const filas = rep.hallazgos.map((h) => `<tr><td><span class="etq ${h.nivel}">${h.nivel}</span></td><td>${esc(h.origen)}</td>
    <td>${h.linea ?? ""}</td><td>${esc(h.mensaje)}${h.ruta ? `<div class="ruta-xml">${esc(h.ruta)}</div>` : ""}</td></tr>`).join("");
  const tabla = rep.hallazgos.length
    ? `<table class="hallazgos"><thead><tr><th>Nivel</th><th>Origen</th><th>Línea</th><th>Detalle</th></tr></thead><tbody>${filas}</tbody></table>`
    : `<p class="tenue">Sin errores ni advertencias: cumple los XSD oficiales, las listas de códigos y las reglas condicionales de ISO 19115.</p>`;
  return `<div class="veredicto">${sello}<span class="tenue">${detalle}</span></div>${tabla}`;
}
// ------------------------------------------------------------------ editor del metadato
// Dos vistas del mismo XML: «Documento» (las secciones y rótulos del PDF, con cada valor editable en su sitio)
// y «XML» (el texto completo, para cambios de estructura). Lo usan el resultado y «Abrir un XML».
const OPCIONES_SI_NO = { true: "Yes", false: "No" };
function controlDoc(c) {
  const atr = `data-ruta="${esc(c.ruta)}" aria-label="${esc(c.rotulo || "Valor")}"`;
  const v = c.valor;
  if (c.control === "parrafo") return `<textarea class="doc-in" rows="2" ${atr}>${esc(v)}</textarea>`;
  if (c.control === "opciones" || c.control === "booleano") {
    const op = c.control === "booleano" ? OPCIONES_SI_NO : c.opciones;
    return `<select class="doc-in" ${atr}>${Object.entries(op).map(([k, t]) =>
      `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
  }
  if (c.control === "fecha" && /^\d{4}-\d{2}-\d{2}$/.test(v)) return `<input class="doc-in" type="date" value="${esc(v)}" ${atr}>`;
  if (c.control === "fechahora" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(v))
    return `<input class="doc-in" type="datetime-local" step="1" value="${esc(v)}" ${atr}>`;
  const extra = c.control === "numero" ? ' inputmode="decimal"' : "";
  return `<input class="doc-in" type="text" value="${esc(v)}" size="${Math.max(6, Math.min(v.length + 2, 60))}"${extra} ${atr}>` +
    (c.unidad ? `<span class="doc-unidad">${esc(c.unidad)}</span>` : "");
}
function elementoDoc(e) {
  const nivel = e.nivel ? ` nivel-${e.nivel}` : "";
  if (e.tipo === "subtitulo") return e.nivel === 2 ? `<p class="doc-cat${nivel}">${esc(e.texto)}</p>` : `<h4 class="doc-h3">${esc(e.texto)}</h4>`;
  if (e.tipo === "vacio") return `<p class="doc-vacio">${esc(e.texto)}</p>`;
  if (e.tipo === "info") return `<p class="doc-info${nivel}"><b>${esc(e.rotulo)}</b> ${e.valor ? `${esc(e.valor)}
    <span class="doc-ro" title="Este valor se calcula al generar el PDF; no se edita aquí">solo lectura</span>`
    : `<i>${esc(e.vacio || "")}</i> <span class="doc-ro" title="El XML no tiene este elemento; agréguelo en la vista XML si lo necesita">no está en el XML</span>`}</p>`;
  if (e.tipo === "rejilla") return `<div class="doc-rejilla">${e.campos.map((c) =>
    `<label><span>${esc(c.rotulo)}</span>${controlDoc(c)}</label>`).join("")}</div>`;
  if (e.tipo === "lista") return `<div class="doc-campo doc-lista${nivel}"><b>${esc(e.rotulo)}</b>
    <div class="doc-items${e.campos.some((c) => c.control === "parrafo") ? " bloquesito" : ""}">${e.campos.map(controlDoc).join("")}</div></div>`;
  if (e.control === "parrafo" && !e.nivel) return `<div class="doc-campo doc-parrafo"><h4 class="doc-h3">${esc(e.rotulo)}</h4>${controlDoc(e)}</div>`;
  return `<div class="doc-campo${nivel}"><b>${esc(e.rotulo)}</b> ${controlDoc(e)}</div>`;
}
function pintarHoja(hoja, doc) {
  const [cabecera, ...resto] = doc.secciones;
  const titulo = cabecera.elementos.find((e) => e.tipo === "campo" && e.rotulo === "Title");
  const sinTitulo = cabecera.elementos.filter((e) => e !== titulo);
  hoja.innerHTML = (titulo ? `<textarea class="doc-in doc-titulo" rows="1" data-ruta="${esc(titulo.ruta)}" aria-label="Título">${esc(titulo.valor)}</textarea>` : "") +
    `<hr>${sinTitulo.map(elementoDoc).join("")}` +
    resto.map((s, i) => `<section class="doc-seccion" id="doc-sec-${i}"><h3>${esc(s.titulo)}</h3><hr>${s.elementos.map(elementoDoc).join("")}</section>`).join("");
  $$("textarea.doc-in", hoja).forEach(crecer);
  return resto.map((s, i) => [`doc-sec-${i}`, s.titulo]);
}
function crecer(t) { t.style.height = "auto"; t.style.height = `${t.scrollHeight + 2}px`; }

function montarEditor(caja, r, raster) {
  caja.innerHTML = `<div class="editor">
    <div class="editor-barra">
      <div class="segmentos" role="tablist" aria-label="Vista del metadato">
        <button type="button" role="tab" aria-selected="true" data-v="doc">Documento (como el PDF)</button>
        <button type="button" role="tab" aria-selected="false" data-v="pdf">PDF</button>
        <button type="button" role="tab" aria-selected="false" data-v="xml">XML</button>
      </div>
      <label class="ir-seccion">Ir a <select data-a="secciones" aria-label="Ir a la sección"></select></label>
      <span class="contador" data-a="contador" aria-live="polite"></span>
    </div>
    <p class="ayuda doc-ayuda">Haga clic en cualquier valor para corregirlo. Los rótulos son los del PDF; lo marcado «solo lectura» se calcula al generar el PDF.
      Para agregar o quitar elementos use la vista XML.</p>
    <div class="hoja-marco" data-panel="doc"><article class="hoja" aria-label="Metadato con el diseño del PDF"><p class="doc-vacio">Cargando…</p></article></div>
    <div class="pdf-marco oculto" data-panel="pdf">
      <p class="aviso oculto" data-a="pdf-aviso"></p>
      <iframe class="visor-pdf" title="Vista previa del PDF del metadato" data-a="visor"></iframe>
    </div>
    <textarea class="xml oculto" data-panel="xml" spellcheck="false" aria-label="XML del metadato"></textarea>
    <div class="acciones-linea editor-acciones">
      <button type="button" class="principal" data-a="guardar" disabled>Guardar cambios</button>
      <button type="button" class="sec" data-a="pdf">Generar PDF</button>
      <button type="button" class="sec" data-a="validar">Validar</button>
      <button type="button" class="sec" data-a="descartar" disabled>Descartar cambios</button>
      <a class="boton sec oculto" target="_blank" rel="noopener" data-a="ver">Ver PDF</a>
      <button type="button" class="enlace" data-a="copiar">Copiar XML</button>
      <span class="tenue" data-a="estado" role="status" aria-live="polite"></span></div>
    <div class="reporte-editor"></div></div>`;
  const b = (a) => $(`[data-a="${a}"]`, caja);
  const area = $('[data-panel="xml"]', caja), hoja = $(".hoja", caja), est = b("estado"), rep = $(".reporte-editor", caja);
  let guardado = r.xml, xml = r.xml, vista = "doc";
  const cambios = new Map();
  area.value = xml;
  const pendiente = () => cambios.size > 0 || xml !== guardado || area.value !== xml;
  let rutaPdf = r.ruta_pdf || "", pdfAlDia = Boolean(r.ruta_pdf); // ¿el PDF incluye lo último guardado?
  const actualizar = () => {
    const n = cambios.size, p = pendiente();
    b("guardar").disabled = !p; b("descartar").disabled = !p;
    b("contador").textContent = n ? `${n} valor${n === 1 ? "" : "es"} modificado${n === 1 ? "" : "s"} sin guardar` : p ? "Cambios sin guardar" : "";
    b("pdf").textContent = p ? "Guardar y actualizar PDF" : rutaPdf ? "Actualizar PDF" : "Generar PDF";
    const aviso = p ? "El PDF no incluye los cambios sin guardar: pulse «Guardar y actualizar PDF» para verlos aquí."
      : rutaPdf && !pdfAlDia ? "El PDF es anterior a los últimos cambios guardados: pulse «Actualizar PDF»." : "";
    b("pdf-aviso").textContent = aviso;
    b("pdf-aviso").classList.toggle("oculto", !aviso);
  };
  const urlPdf = () => `/api/pdf?ruta=${encodeURIComponent(rutaPdf)}&t=${Date.now()}`;
  const verPdf = (ruta) => {
    rutaPdf = ruta;
    b("ver").href = urlPdf(); b("ver").classList.remove("oculto");
    if (vista === "pdf") b("visor").src = `${b("ver").href}#navpanes=0&view=FitH`;
  };
  if (r.ruta_pdf) verPdf(r.ruta_pdf);
  async function generarPdf() {
    const p = await api("/api/xml/pdf", { ruta: r.ruta_xml, raster: (typeof raster === "function" ? raster() : raster) || "" });
    pdfAlDia = true;
    verPdf(p.ruta_pdf);
    return p;
  }

  async function cargarDocumento() {
    const d = await api("/api/xml/documento", { contenido: xml });
    const secciones = pintarHoja(hoja, d);
    b("secciones").innerHTML = opcion("", "Sección…") + secciones.map(([id, t]) => opcion(id, t)).join("");
    cambios.clear(); actualizar();
  }
  // Pasa al XML los valores editados en el documento (no guarda el archivo).
  async function aplicarCambios() {
    if (!cambios.size) return;
    const a = await api("/api/xml/aplicar", { contenido: xml, cambios: [...cambios].map(([ruta, valor]) => ({ ruta, valor })) });
    xml = a.xml; area.value = xml; cambios.clear();
  }
  async function textoActual() {
    if (vista === "xml") xml = area.value; else await aplicarCambios();
    return xml;
  }
  hoja.addEventListener("input", (e) => {
    const el = e.target.closest("[data-ruta]");
    if (!el) return;
    if (el.tagName === "TEXTAREA") crecer(el);
    cambios.set(el.dataset.ruta, el.value);
    // el mismo valor puede aparecer en dos sitios del PDF (p. ej. la extensión): se mantienen iguales
    $$("[data-ruta]", hoja).forEach((otro) => {
      if (otro !== el && otro.dataset.ruta === el.dataset.ruta) { otro.value = el.value; otro.classList.add("editado"); }
    });
    el.classList.add("editado");
    actualizar();
  });
  area.addEventListener("input", actualizar);
  b("secciones").addEventListener("change", (e) => {
    if (!e.target.value) return;
    $(`#${e.target.value}`, hoja).scrollIntoView({ behavior: suave(), block: "start" });
    e.target.value = "";
  });

  const accion = async (boton, texto, f) => {
    ocupado(boton, true); estado(est, texto);
    try { await f(); } catch (e) { estado(est, e.message, "fallo"); } finally { ocupado(boton, false); actualizar(); }
  };
  async function cambiarVista(nueva) {
    if (nueva === vista) return;
    // al salir del XML con cambios, el documento se vuelve a armar con ellos
    if (vista === "xml" && area.value !== xml) { const previo = xml; xml = area.value; try { await cargarDocumento(); } catch (e) { xml = previo; throw e; } }
    if (nueva === "xml") { await aplicarCambios(); area.value = xml; }
    // la primera vez que se pide la vista PDF se genera (del XML guardado; no escribe el XML)
    if (nueva === "pdf" && !rutaPdf) { estado(est, "Generando el PDF…"); await generarPdf(); }
    vista = nueva;
    $$("[data-v]", caja).forEach((t) => t.setAttribute("aria-selected", String(t.dataset.v === vista)));
    $(".hoja-marco", caja).classList.toggle("oculto", vista !== "doc");
    $(".pdf-marco", caja).classList.toggle("oculto", vista !== "pdf");
    area.classList.toggle("oculto", vista !== "xml");
    $(".ir-seccion", caja).classList.toggle("oculto", vista !== "doc");
    $(".doc-ayuda", caja).classList.toggle("oculto", vista !== "doc");
    if (vista === "pdf") b("visor").src = `${urlPdf()}#navpanes=0&view=FitH`;
    estado(est, "");
  }
  $$("[data-v]", caja).forEach((t) => t.addEventListener("click", () =>
    accion(t, "", () => cambiarVista(t.dataset.v)).then(() => { if (est.className === "fallo") est.textContent = `No se puede mostrar el documento: ${est.textContent}`; })));

  b("validar").addEventListener("click", (e) => accion(e.target, "Validando…", async () => {
    rep.innerHTML = pintarReporte(await api("/api/validar", { contenido: await textoActual() }));
    estado(est, pendiente() ? "Validado (los cambios aún no están guardados)." : "Validado.");
  }));
  const guardar = async () => {
    const contenido = await textoActual();
    const g = await api("/api/xml/guardar", { ruta: r.ruta_xml, contenido });
    guardado = contenido;
    pdfAlDia = false;
    $$(".editado", hoja).forEach((x) => x.classList.remove("editado"));
    rep.innerHTML = pintarReporte(g.reporte);
    estado(est, `Cambios guardados en el XML.${rutaPdf ? " Pulse «Actualizar PDF» para que el PDF los incluya." : ""}${
      r.desde_formulario ? " Si vuelve a generar desde el formulario, estas correcciones se reemplazan." : ""}`, "ok-texto");
  };
  b("guardar").addEventListener("click", (e) => accion(e.target, "Guardando…", guardar));
  b("descartar").addEventListener("click", (e) => accion(e.target, "Descartando…", async () => {
    if (!confirm("¿Descartar los cambios sin guardar y volver al XML guardado?")) return estado(est, "");
    xml = guardado; area.value = guardado;
    await cargarDocumento();
    estado(est, "Cambios descartados.");
  }));
  // Un solo paso: guarda lo editado (si hay) y vuelve a sacar el PDF, que se ve en la pestaña PDF.
  b("pdf").addEventListener("click", (e) => accion(e.target, "Actualizando el PDF…", async () => {
    const habiaCambios = pendiente();
    if (habiaCambios) await guardar();
    const p = await generarPdf();
    const enVista = vista === "pdf" ? "" : " Véalo en la pestaña PDF.";
    estado(est, `${habiaCambios ? "Cambios guardados y PDF actualizado." : "PDF actualizado."}${enVista}${
      p.advertencias.length ? " — " + p.advertencias.join(" ") : ""}`, "ok-texto");
  }));
  b("copiar").addEventListener("click", (e) => accion(e.target, "", async () => {
    await navigator.clipboard.writeText(await textoActual());
    estado(est, "XML copiado al portapapeles.");
  }));
  cargarDocumento().catch((e) => { hoja.innerHTML = `<p class="fallo">No se pudo armar la vista de documento: ${esc(e.message)}. Use la vista XML.</p>`; });
}
function pintarResultado(r) {
  const caja = $("#resultado");
  const avisos = r.advertencias.map((a) => `<p class="aviso">${esc(a)}</p>`).join("");
  const mini = r.ruta_miniatura ? `<img class="mini" alt="Miniatura de la ortoimagen" src="/api/miniatura?ruta=${encodeURIComponent(r.ruta_miniatura)}&t=${Date.now()}">` : "";
  // Cabecera compacta: veredicto, archivos y miniatura en poco alto, para que el documento editable quede a la vista.
  caja.innerHTML = `<div class="resultado-cab"><div class="resultado-txt">
      <h2>Metadato generado</h2>
      ${pintarReporte(r.reporte)}${avisos}
      <div class="acciones-linea resultado-archivos"><button type="button" class="sec" id="btn-abrir">Abrir carpeta de salida</button>
        <details class="archivos"><summary>Archivos generados</summary>
          <p class="rutas">${esc(r.ruta_xml)}${r.ruta_miniatura ? `<br>${esc(r.ruta_miniatura)}` : ""}${r.ruta_pdf ? `<br>${esc(r.ruta_pdf)}` : ""}</p></details></div>
    </div>${mini}</div>
    <div class="caja-editor"></div>`;
  const raster = (producto() === "gdb" ? form.elements.gdb : form.elements.raster).value.trim();
  montarEditor($(".caja-editor", caja), { ...r, desde_formulario: true }, raster);
  $("#btn-abrir").addEventListener("click", () => api("/api/abrir", { ruta: r.ruta_xml }).catch((e) => alert(e.message)));
  caja.classList.remove("oculto");
  if (matchMedia("(min-width: 1280px)").matches) { caja.scrollTop = 0; $(".asistente").scrollIntoView({ behavior: suave(), block: "start" }); }
  else caja.scrollIntoView({ behavior: suave(), block: "start" });
}
async function generar(forzar = false) {
  const boton = $("#btn-generar"), est = $("#estado");
  limpiarErrores(); ocupado(boton, true); estado(est, "Generando y validando…");
  const datos = leerFormulario();
  datos.forzar_miniatura = forzar;
  if (esProyecto() && !datos.proyecto) {
    marcarErrores([{ campo: "proyecto", mensaje: "Escriba el sitio o nombre del proyecto, o cambie el tipo de ubicación a municipal." }]);
    estado(est, "Falta el sitio o nombre del proyecto.", "fallo"); ocupado(boton, false); return;
  }
  try {
    const r = await api(`${API_PRODUCTO[producto()]}/generar`, datos);
    pintarResultado(r);
    estado(est, r.reporte.valido ? "Metadato generado y válido." : "Metadato generado con errores de validación.", r.reporte.valido ? "tenue" : "fallo");
  } catch (e) {
    if (e.datos?.codigo === "miniatura") {
      ocupado(boton, false);
      if (confirm(`${e.message}\n\n¿Generar la miniatura de todos modos?\n(Cancelar genera el metadato sin miniatura.)`)) return generar(true);
      form.elements.miniatura.checked = false;
      return generar(false);
    }
    mostrarError(e, est);
  } finally { ocupado(boton, false); }
}
form.addEventListener("submit", (e) => { e.preventDefault(); generar(); });

// ------------------------------------------------------------------ validar XML existente
$("#btn-validar").addEventListener("click", async (e) => {
  const est = $("#estado-validar"), caja = $("#resultado-validar");
  $("#lista-pdf").innerHTML = "";
  ocupado(e.target, true); estado(est, "Validando…");
  try {
    const r = await api("/api/xml/leer", { ruta: $("#ruta-xml").value.trim() });
    caja.innerHTML = `<h2>Resultado de la validación</h2><p class="rutas">${esc(r.ruta_xml)}</p>${pintarReporte(r.reporte)}<div class="caja-editor"></div>`;
    montarEditor($(".caja-editor", caja), r, () => $("#raster-xml").value.trim());
    caja.classList.remove("oculto"); estado(est, "");
  } catch (err) { estado(est, err.message, "fallo"); caja.classList.add("oculto"); } finally { ocupado(e.target, false); }
});
$$(".pestanas button").forEach((b) => b.addEventListener("click", () => {
  $$(".pestanas button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
  $$(".vista").forEach((v) => v.classList.toggle("oculto", v.id !== `vista-${b.dataset.vista}`));
}));

$("#btn-pdf-lote").addEventListener("click", async (e) => {
  const est = $("#estado-validar"), lista = $("#lista-pdf");
  lista.innerHTML = "";
  ocupado(e.target, true); estado(est, "Generando…");
  try {
    const { resultados } = await api("/api/pdf-lote", { ruta: $("#ruta-xml").value.trim(), raster: $("#raster-xml").value.trim() });
    const bien = resultados.filter((r) => !r.error).length;
    estado(est, `${bien} de ${resultados.length} PDF generados.`);
    lista.innerHTML = `<table class="hallazgos"><thead><tr><th>Archivo</th><th>Resultado</th></tr></thead><tbody>${resultados.map((r) =>
      `<tr><td title="${esc(r.ruta_xml)}">${esc(r.ruta_xml.split(/[\\/]/).pop())}</td><td>${r.error ? `<span class="etq error">Error</span> ${esc(r.error)}`
        : `<a href="/api/pdf?ruta=${encodeURIComponent(r.ruta_pdf)}" target="_blank" rel="noopener">Ver PDF</a> ${esc(r.advertencias.join(" "))}`}</td></tr>`).join("")}</tbody></table>`;
  } catch (err) { estado(est, err.message, "fallo"); } finally { ocupado(e.target, false); }
});

// ------------------------------------------------------------------ selector de Windows
// El navegador no entrega rutas completas: el servidor local abre el selector nativo y devuelve la ruta.
const CLAVE_CARPETA = "metadatos-ultima-carpeta";
const carpetaDe = (ruta) => ruta.replace(/[\\/][^\\/]*$/, "").replace(/^([A-Za-z]:)$/, "$1\\");
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-examinar]");
  if (!b) return;
  const tipo = b.dataset.examinar;
  const destino = b.dataset.para.startsWith("#") ? $(b.dataset.para) : form.elements[b.dataset.para];
  let ultima = "";
  try { ultima = localStorage.getItem(CLAVE_CARPETA) || ""; } catch { /* opcional */ }
  const inicial = [destino.value, form.elements.raster.value, form.elements.gdb.value, form.elements.limite.value,
    ultima, form.elements.carpeta_salida.value].map((x) => x.trim()).find(Boolean) || "";
  const aviso = destino.form === form ? $("#estado") : $("#estado-validar");
  ocupado(b, true); estado(aviso, "Elija en la ventana de Windows que se abrió…");
  try {
    const { ruta } = await api("/api/dialogo", { tipo, inicial });
    estado(aviso, "");
    if (!ruta) return;
    try { localStorage.setItem(CLAVE_CARPETA, tipo.startsWith("carpeta") ? ruta : carpetaDe(ruta)); } catch { /* opcional */ }
    destino.value = ruta;
    destino.dispatchEvent(new Event("input", { bubbles: true }));
    destino.dispatchEvent(new Event("change", { bubbles: true }));
  } catch (err) { estado(aviso, err.message, "fallo"); } finally { ocupado(b, false); }
});
for (const nombre of ["raster", "gdb", "limite"]) form.elements[nombre].addEventListener("change", analizar);

// ------------------------------------------------------------------ llenado automático desde la ruta del insumo
// Al indicar el insumo se proponen la carpeta de salida (junto al insumo) y, si el nombre trae una fecha AAAAMMDD
// (Orto10_15806_20250315.tif, Carto2000_15759006_20250225.gdb), la fecha del vuelo. Solo se llenan campos vacíos
// o que aún tienen el valor propuesto antes: lo escrito a mano nunca se reemplaza.
const CLAVE_AUTO = "metadatos-insumo-auto";
let auto = {};
try { auto = JSON.parse(localStorage.getItem(CLAVE_AUTO)) || {}; } catch { /* sin almacenamiento */ }
const unirRuta = (carpeta, nombre) => `${carpeta}${/[\\/]$/.test(carpeta) ? "" : carpeta.includes("/") && !carpeta.includes("\\") ? "/" : "\\"}${nombre}`;
function fechaDelNombre(ruta) {
  const nombre = ruta.replace(/[\\/]+$/, "").split(/[\\/]/).pop();
  const m = nombre.match(/(?:^|\D)((?:19|20)\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?!\d)/);
  if (!m) return "";
  const iso = `${m[1]}-${m[2]}-${m[3]}`, d = new Date(`${iso}T00:00:00`);
  return d.getDate() === Number(m[3]) && d <= new Date() ? iso : ""; // descarta 31/02 y fechas futuras
}
function proponerDesdeInsumo() {
  const ruta = valor(producto() === "gdb" ? "gdb" : "raster");
  if (!ruta) return;
  const llenados = [];
  const salida = form.elements.carpeta_salida;
  if (!salida.value.trim() || salida.value === auto.carpeta) {
    salida.value = auto.carpeta = unirRuta(carpetaDe(ruta.replace(/[\\/]+$/, "")), "metadatos");
    llenados.push("la carpeta de salida (junto al insumo)");
  }
  const fecha = fechaDelNombre(ruta), campoFecha = form.elements.fecha_vuelo;
  if (fecha && (!campoFecha.value || campoFecha.value === auto.fecha)) {
    campoFecha.value = auto.fecha = fecha;
    llenados.push(`la ${TEXTOS_PRODUCTO[producto()].fecha.toLowerCase()} (del nombre del archivo)`);
  }
  try { localStorage.setItem(CLAVE_AUTO, JSON.stringify(auto)); } catch { /* sin almacenamiento */ }
  if (!llenados.length) return;
  estado($("#estado"), `Se propuso ${llenados.join(" y ")}. Verifíquelo.`);
  guardarBorrador();
  repintar();
}
for (const nombre of ["raster", "gdb"]) form.elements[nombre].addEventListener("change", proponerDesdeInsumo);

iniciar().catch((e) => estado($("#estado"), `No se pudo iniciar la interfaz: ${e.message}`, "fallo"));
