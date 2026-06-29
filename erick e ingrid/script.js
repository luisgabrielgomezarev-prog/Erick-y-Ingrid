let tareas = [];
let idContador = 1;

// ── CARGAR tareas.json ────────────────────────────────────────────────────

async function cargarJSON() {
  try {
    const r = await fetch('tareas.json');
    const d = await r.json();
    tareas = d.tareas || [];
    idContador = d.idContador || (tareas.length + 1);
  } catch {
    tareas = [];
    idContador = 1;
  }
  renderizar();
}

// ── EXPORTAR / IMPORTAR / LIMPIAR ─────────────────────────────────────────

function exportarJSON() {
  const contenido = JSON.stringify({ idContador, tareas }, null, 2);
  const url = URL.createObjectURL(new Blob([contenido], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'tareas.json'; a.click();
  URL.revokeObjectURL(url);
}

function importarJSON(event) {
  const archivo = event.target.files[0];
  if (!archivo) return;
  const lector = new FileReader();
  lector.onload = e => {
    try {
      const d = JSON.parse(e.target.result);
      if (d.tareas && Array.isArray(d.tareas)) {
        tareas = d.tareas;
        idContador = d.idContador || (tareas.length + 1);
        renderizar();
        alert('✅ Tareas importadas correctamente.');
      } else {
        alert('❌ El pergamino no tiene el formato correcto.');
      }
    } catch { alert('❌ Error al leer el archivo.'); }
  };
  lector.readAsText(archivo);
  event.target.value = '';
}

function limpiarDatos() {
  if (confirm('¿Eliminar todas las tareas registradas?')) {
    tareas = []; idContador = 1; renderizar();
  }
}

// ── LÓGICA PRINCIPAL ──────────────────────────────────────────────────────

function calcularDias(fechaLimite) {
  const hoy = new Date(); hoy.setHours(0,0,0,0);
  const lim = new Date(fechaLimite); lim.setHours(0,0,0,0);
  return Math.round((lim - hoy) / 86400000);
}

function crearTarjetaHTML(tarea) {
  const dias = calcularDias(tarea.fecha);
  let claseDias, textoDias;

  if (dias < 0)       { claseDias = 'dias-urgente'; textoDias = `⛩ Venció hace ${Math.abs(dias)} día(s)`; }
  else if (dias === 0){ claseDias = 'dias-urgente'; textoDias = '⛩ Vence hoy — entrega inmediata'; }
  else if (dias <= 3) { claseDias = 'dias-cerca';   textoDias = `⚔ ${dias} día(s) — entrega próxima`; }
  else                { claseDias = 'dias-ok';       textoDias = `🌿 ${dias} día(s) restante(s)`; }

  const urgenciaLabel = { alta: '⛩ Alta prioridad', media: '⚔ Prioridad media', baja: '🌿 Baja prioridad' };

  let botones = '';
  if (tarea.columna !== 'porhacer')
    botones += `<button class="btn-mover" onclick="moverTarea(${tarea.id},'porhacer')">← Pendiente</button>`;
  if (tarea.columna !== 'enproceso')
    botones += `<button class="btn-mover" onclick="moverTarea(${tarea.id},'enproceso')">⚔ En batalla</button>`;
  if (tarea.columna !== 'terminado')
    botones += `<button class="btn-mover" onclick="moverTarea(${tarea.id},'terminado')">勝 Completar</button>`;

  return `
    <div class="tarjeta" id="tarjeta-${tarea.id}">
      <div class="tarjeta-ref">忍 ${String(tarea.id).padStart(3,'0')} · ${tarea.fecha}</div>
      <div class="tarjeta-titulo">${tarea.nombre}</div>
      <div class="tarjeta-meta">
        <span class="tag tag-clan">${tarea.materia}</span>
        <span class="tag tag-${tarea.prioridad}">${urgenciaLabel[tarea.prioridad]}</span>
      </div>
      <div class="dias-restantes ${claseDias}">${textoDias}</div>
      <div class="tarjeta-botones">
        ${botones}
        <button class="btn-eliminar" onclick="eliminarTarea(${tarea.id})">✕</button>
      </div>
    </div>
  `;
}

function renderizar() {
  const filtroMateria = document.getElementById('filtro-materia').value;
  const filtroOrden   = document.getElementById('filtro-orden').value;

  let filtradas = tareas.filter(t => !filtroMateria || t.materia === filtroMateria);

  if (filtroOrden === 'urgente') {
    filtradas.sort((a, b) => calcularDias(a.fecha) - calcularDias(b.fecha));
  } else if (filtroOrden === 'prioridad') {
    const ord = { alta: 0, media: 1, baja: 2 };
    filtradas.sort((a, b) => ord[a.prioridad] - ord[b.prioridad]);
  }

  ['porhacer', 'enproceso', 'terminado'].forEach(col => {
    const lista    = document.getElementById(`col-${col}`);
    const contador = document.getElementById(`cnt-${col}`);
    const del_col  = filtradas.filter(t => t.columna === col);
    contador.textContent = del_col.length;
    lista.innerHTML = del_col.length === 0
      ? '<div class="vacia">— El pergamino está en blanco —</div>'
      : del_col.map(crearTarjetaHTML).join('');
  });

  actualizarFiltroMaterias();
}

function agregarTarea() {
  const nombre    = document.getElementById('input-nombre').value.trim();
  const materia   = document.getElementById('input-materia').value.trim();
  const fecha     = document.getElementById('input-fecha').value;
  const prioridad = document.getElementById('input-prioridad').value;

  if (!nombre || !materia || !fecha) {
    alert('⚠ Completa todos los campos para registrar la tarea.');
    return;
  }

  tareas.push({ id: idContador++, nombre, materia, fecha, prioridad, columna: 'porhacer' });

  document.getElementById('input-nombre').value   = '';
  document.getElementById('input-materia').value  = '';
  document.getElementById('input-fecha').value    = '';
  document.getElementById('input-prioridad').value = 'media';

  renderizar();
}

function moverTarea(id, col) {
  const t = tareas.find(t => t.id === id);
  if (t) { t.columna = col; renderizar(); }
}

function eliminarTarea(id) {
  tareas = tareas.filter(t => t.id !== id);
  renderizar();
}

function actualizarFiltroMaterias() {
  const select = document.getElementById('filtro-materia');
  const actual = select.value;
  const materias = [...new Set(tareas.map(t => t.materia))];
  select.innerHTML = '<option value="">Todas las materias</option>';
  materias.forEach(m => {
    const op = document.createElement('option');
    op.value = m; op.textContent = m;
    if (m === actual) op.selected = true;
    select.appendChild(op);
  });
}

document.getElementById('filtro-materia').addEventListener('change', renderizar);
document.getElementById('filtro-orden').addEventListener('change', renderizar);

document.getElementById('input-fecha').addEventListener('click', function() {
  if (this.showPicker) this.showPicker();
});

cargarJSON();