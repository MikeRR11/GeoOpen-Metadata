// Campos de fecha: se escriben en DD/MM/AAAA o se eligen en un calendario propio (mismo tema que la aplicación).
// El <input type="date"> original sigue siendo el que guarda el valor (AAAA-MM-DD); solo queda oculto.
(() => {
  const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  const DIAS = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];
  const dos = (n) => String(n).padStart(2, "0");
  const aIso = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
  function fecha(a, m, d) {
    const f = new Date(2000, 0, 1);
    f.setFullYear(a, m - 1, d);
    return a >= 1900 && a <= 2200 && f.getMonth() === m - 1 && f.getDate() === d ? f : null;
  }
  const deIso = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ""); return m ? fecha(+m[1], +m[2], +m[3]) : null; };
  function deTexto(s) {
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
    return m ? fecha(+m[3], +m[2], +m[1]) : deIso(s.replaceAll("/", "-"));
  }
  const aTexto = (iso) => { const f = deIso(iso); return f ? `${dos(f.getDate())}/${dos(f.getMonth() + 1)}/${f.getFullYear()}` : ""; };
  function mascara(s) {
    const v = s.replace(/[-.]/g, "/").replace(/[^\d/]/g, "");
    if (/^\d{4}\/\d\d?(\/\d\d?)?$/.test(v)) return v; // pegada como AAAA-MM-DD
    const partes = [""];
    for (const c of v) {
      const i = partes.length - 1;
      if (c === "/") { if (partes[i] && i < 2) partes.push(""); continue; }
      if (partes[i].length < (i < 2 ? 2 : 4)) partes[i] += c;
      else if (i < 2) partes.push(c);
    }
    return partes.join("/");
  }

  let abierto = null; // { caja, campo, boton, mes, dia }
  function cerrar(devolverFoco) {
    if (!abierto) return;
    const { caja, boton } = abierto;
    abierto = null;
    caja.remove();
    boton.setAttribute("aria-expanded", "false");
    if (devolverFoco) boton.focus();
  }
  function ubicar() {
    const { caja, campo } = abierto;
    const r = campo.envoltura.getBoundingClientRect();
    const alto = caja.offsetHeight, ancho = caja.offsetWidth;
    const arriba = r.bottom + alto + 8 > innerHeight && r.top > alto + 8;
    caja.style.top = `${scrollY + (arriba ? r.top - alto - 4 : r.bottom + 4)}px`;
    caja.style.left = `${scrollX + Math.max(8, Math.min(r.left, document.documentElement.clientWidth - ancho - 8))}px`;
  }
  function pintar(enfocar) {
    const { caja, campo, dia } = abierto;
    const a = dia.getFullYear(), m = dia.getMonth();
    $(".cal-mes", caja).value = m;
    $(".cal-anio", caja).value = a;
    const inicio = fecha(a, m + 1, 1);
    inicio.setDate(1 - ((inicio.getDay() + 6) % 7)); // semana que empieza el lunes
    const hoy = aIso(new Date()), elegido = campo.original.value, activo = aIso(dia);
    let html = DIAS.map((d) => `<span class="cal-sem">${d}</span>`).join("");
    for (let i = 0; i < 42; i++) {
      const f = new Date(inicio);
      f.setDate(inicio.getDate() + i);
      const iso = aIso(f);
      const clases = [f.getMonth() !== m && "fuera", iso === hoy && "hoy", iso === elegido && "elegido"].filter(Boolean).join(" ");
      html += `<button type="button" data-iso="${iso}" class="${clases}" tabindex="${iso === activo ? 0 : -1}" aria-label="${aTexto(iso)}" aria-pressed="${iso === elegido}">${f.getDate()}</button>`;
    }
    $(".cal-dias", caja).innerHTML = html;
    if (enfocar) $(`[data-iso="${activo}"]`, caja)?.focus();
  }
  const $ = (s, en) => en.querySelector(s);
  function moverMes(n) {
    const d = abierto.dia;
    const f = new Date(d.getFullYear(), d.getMonth() + n, 1);
    f.setDate(Math.min(d.getDate(), new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate()));
    abierto.dia = f;
  }
  function abrir(campo, boton) {
    const era = abierto?.campo === campo;
    cerrar();
    if (era) return;
    const caja = document.createElement("div");
    caja.className = "calendario";
    caja.setAttribute("role", "dialog");
    caja.setAttribute("aria-label", "Elegir fecha");
    caja.innerHTML = `<div class="cal-cab"><button type="button" data-mes="-1" aria-label="Mes anterior">‹</button>
      <select class="cal-mes" aria-label="Mes">${MESES.map((n, i) => `<option value="${i}">${n}</option>`).join("")}</select>
      <input class="cal-anio" type="number" min="1900" max="2200" aria-label="Año">
      <button type="button" data-mes="1" aria-label="Mes siguiente">›</button></div>
      <div class="cal-dias"></div>
      <div class="cal-pie"><button type="button" data-borrar>Borrar</button><button type="button" data-hoy>Hoy</button></div>`;
    document.body.append(caja);
    abierto = { caja, campo, boton, dia: deIso(campo.original.value) || new Date() };
    boton.setAttribute("aria-expanded", "true");
    const elegir = (iso) => { campo.poner(iso); cerrar(true); };
    caja.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.iso) elegir(b.dataset.iso);
      else if (b.dataset.mes) { moverMes(+b.dataset.mes); pintar(); }
      else elegir("hoy" in b.dataset ? aIso(new Date()) : "");
    });
    caja.addEventListener("change", (e) => {
      const mes = +$(".cal-mes", caja).value, anio = +$(".cal-anio", caja).value;
      const f = fecha(anio, mes + 1, 1);
      if (f) { abierto.dia = f; pintar(); }
      e.stopPropagation();
    });
    caja.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); cerrar(true); return; }
      if (!e.target.dataset.iso) return;
      const salto = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (salto) abierto.dia.setDate(abierto.dia.getDate() + salto);
      else if (e.key === "PageUp") moverMes(-1);
      else if (e.key === "PageDown") moverMes(1);
      else return;
      e.preventDefault();
      pintar(true);
    });
    pintar();
    ubicar(); // primero se coloca: enfocar antes de tener posición desplazaría la página
    $('.cal-dias [tabindex="0"]', caja)?.focus({ preventScroll: true });
    caja.scrollIntoView({ block: "nearest" });
  }
  document.addEventListener("pointerdown", (e) => {
    if (abierto && !abierto.caja.contains(e.target) && e.target !== abierto.boton) cerrar();
  });
  document.addEventListener("focusin", (e) => {
    if (abierto && !abierto.caja.contains(e.target) && e.target !== abierto.boton) cerrar();
  });
  addEventListener("resize", () => cerrar());

  const nativo = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
  function mejorar(original) {
    if (original.dataset.mejorado) return;
    original.dataset.mejorado = "1";
    const envoltura = document.createElement("span");
    envoltura.className = "campo-fecha";
    const texto = document.createElement("input");
    texto.type = "text";
    texto.inputMode = "numeric";
    texto.placeholder = "DD/MM/AAAA";
    texto.maxLength = 10;
    texto.autocomplete = "off";
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "abrir-calendario";
    boton.setAttribute("aria-label", "Abrir calendario");
    boton.setAttribute("aria-haspopup", "dialog");
    boton.setAttribute("aria-expanded", "false");
    boton.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
    const aviso = document.createElement("span");
    aviso.className = "msj-fecha";
    aviso.setAttribute("role", "alert");
    original.before(envoltura);
    envoltura.append(texto, boton, original, aviso); // el texto va primero: es el que recibe el clic en el rótulo

    const mostrar = () => { texto.value = aTexto(nativo.get.call(original)); aviso.textContent = ""; texto.removeAttribute("aria-invalid"); };
    Object.defineProperty(original, "value", {
      get: () => nativo.get.call(original),
      set: (v) => { nativo.set.call(original, v); mostrar(); },
    });
    original.focus = (o) => texto.focus(o);
    original.scrollIntoView = (o) => envoltura.scrollIntoView(o);
    function avisar(iso) {
      if (nativo.get.call(original) === iso) return;
      nativo.set.call(original, iso);
      original.dispatchEvent(new Event("input", { bubbles: true }));
      original.dispatchEvent(new Event("change", { bubbles: true }));
    }
    const campo = { original, envoltura, poner: (iso) => { avisar(iso); mostrar(); } };
    texto.addEventListener("input", (e) => {
      e.stopPropagation();
      if (!e.inputType?.startsWith("delete") && texto.selectionStart === texto.value.length) {
        let v = mascara(texto.value);
        if (/^\d\d$|^\d{1,2}\/\d\d$/.test(v)) v += "/";
        texto.value = v;
      }
      aviso.textContent = "";
      texto.removeAttribute("aria-invalid");
      const f = deTexto(texto.value);
      avisar(f ? aIso(f) : "");
    });
    texto.addEventListener("change", (e) => e.stopPropagation());
    texto.addEventListener("blur", () => {
      if (!texto.value) return;
      if (deTexto(texto.value)) { mostrar(); return; }
      aviso.textContent = "Fecha no válida. Use DD/MM/AAAA.";
      texto.setAttribute("aria-invalid", "true");
    });
    texto.addEventListener("keydown", (e) => { if (e.altKey && e.key === "ArrowDown") { e.preventDefault(); abrir(campo, boton); } });
    boton.addEventListener("click", (e) => { e.preventDefault(); abrir(campo, boton); });
    const copiar = () => {
      texto.className = [...original.classList].filter((c) => c !== "fecha-oculta").join(" ");
      original.classList.contains("fecha-oculta") || original.classList.add("fecha-oculta");
      texto.disabled = boton.disabled = original.disabled;
      texto.readOnly = original.readOnly;
    };
    new MutationObserver(copiar).observe(original, { attributes: true, attributeFilter: ["class", "disabled", "readonly"] });
    original.classList.add("fecha-oculta");
    copiar();
    original.form?.addEventListener("reset", () => setTimeout(mostrar));
    mostrar();
  }
  const buscar = (raiz) => {
    if (raiz.matches?.('input[type="date"]')) mejorar(raiz);
    raiz.querySelectorAll?.('input[type="date"]').forEach(mejorar);
  };
  buscar(document.body);
  new MutationObserver((cambios) => cambios.forEach((c) => c.addedNodes.forEach(buscar))).observe(document.body, { childList: true, subtree: true });
})();
