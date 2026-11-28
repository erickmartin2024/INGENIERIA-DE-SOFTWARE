'use strict';

const root = document.querySelector('#app');
const prefix = 'recuperaulima.s1.';

// Cuentas de demostración y catálogos del campus
const accounts = [{
  id: 'ana',
  name: 'Ana Torres',
  role: 'Usuario general',
  mail: 'ana.torres@aloe.ulima.edu.pe',
  hash: 'da44b417290db9856d4912ffeec49357988459ed25939da039228793f8c93381'
}, {
  id: 'luis',
  name: 'Luis Rojas',
  role: 'Personal administrativo',
  mail: 'luis.rojas@ulima.edu.pe',
  hash: 'eb7fc47efdc9f199645f25a92dfad28d8608dcfa72b6970d4d27f35239c763ca'
}, {
  id: 'custodia',
  name: 'Personal autorizado',
  role: 'Personal autorizado',
  mail: 'custodia@ulima.edu.pe',
  hash: 'd43bb27d0cb43a21be0265468e363253f04ab3613ef21eb59bb0a61d0b9b2abe'
}];
const categories = ['Electrónicos', 'Llaves', 'Documentos', 'Accesorios', 'Ropa', 'Libros y útiles', 'Otros'];
const places = ['Biblioteca, piso 2', 'Biblioteca, piso 1', 'Cafetería', 'Aulas', 'Laboratorios', 'Zona deportiva', 'Estacionamiento', 'Otro lugar del campus'];

// Persistencia local y creación de reportes
const get = k => JSON.parse(localStorage.getItem(prefix + k));
const put = (k, v) => localStorage.setItem(prefix + k, JSON.stringify(v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})[c]);
const user = () => get('cuentas').find(a => a.id === get('sesion'));

function report(author, title, category, date, place, description, photo = '', created = new Date().toISOString()) {
  const id = crypto.randomUUID();
  return {
    id,
    author,
    title,
    category,
    date,
    place,
    description,
    photo,
    created,
    state: 'Perdido',
    active: true,
    history: [{
      report: id,
      previous: null,
      state: 'Perdido',
      date: created,
      author
    }]
  };
}

function init() {
  if (!get('cuentas')) {
    put('cuentas', accounts);
  }
  if (!get('ejemplos')) {
    const samples = [report('ana', 'Laptop HP gris', 'Electrónicos', '2026-11-10', places[0], 'Laptop HP color gris, con stickers de programación en la tapa y funda negra.', '', '2026-11-10T17:00:00Z'), report('ana', 'Llavero con 3 llaves', 'Llaves', '2026-11-03', 'Cafetería', 'Llavero con 3 llaves.', '', '2026-11-03T17:00:00Z')];
    samples.forEach((record, i) => {
      record.id = 'ejemplo-' + i;
      record.history[0].report = record.id;
      put('reporte.' + record.id, record);
    });
    put('ejemplos', true);
  }
}

function reports(currentUser) {
  return Object.keys(localStorage).filter(k => k.startsWith(prefix + 'reporte.')).map(k => JSON.parse(localStorage.getItem(k))).filter(record => record.author === currentUser.id).sort((a, b) => b.created.localeCompare(a.created));
}
const $ = s => document.querySelector(s);
const go = p => {
  if (location.hash === '#' + p) {
    render();
  } else {
    location.hash = p;
  }
};
const tag = '<span class="tag">Perdido</span>';
const admin = currentUser => currentUser.id === 'luis' && currentUser.role === 'Personal administrativo';
let saved = '';

// Inicio de sesión
function login() {
  root.innerHTML = `
      <main class="login">
        <section class="brand">
          <span class="campus">Universidad de Lima · Campus Monterrico</span>
          <h1>RecuperaULima</h1>
          <p>Reporta, busca y recupera tus objetos perdidos dentro del campus de la Universidad de Lima.</p>
          <small>La entrega de los objetos es siempre presencial en la oficina de objetos perdidos.</small>
        </section>
        <section class="signin">
          <div class="card">
            <h1>Iniciar sesión</h1><span class="small">Usa tu correo institucional</span>
            <form id="login" novalidate>
              <div hidden class="error" role="alert" id="loginError"></div>
              <label>Correo institucional
                <input name="email" type="email" autocomplete="username" placeholder="usuario@aloe.ulima.edu.pe" required><span class="fieldError" id="mailHint"></span>
              </label>
              <label>Contraseña
                <input name="pass" type="password" autocomplete="current-password" placeholder="••••••••" required>
              </label>
              <button>Ingresar</button>
            </form>
            <p class="login-note">Acceso exclusivo para integrantes con cuenta institucional habilitada.</p>
            <details>
              <summary>Cuentas de demostración</summary>${accounts.map(a => '<p><b>' + a.role + '</b><br>' + a.mail + '</p>').join('')}
              <p>Contraseña de prueba: <b>Recupera01!</b>
              </p>
            </details>
          </div>
        </section>
      </main>
    `;
  $('#login').onsubmit = async e => {
    e.preventDefault();
    const formElement = e.currentTarget;
    const mail = formElement.email.value.trim().toLowerCase();
    const a = get('cuentas').find(a => a.mail === mail);
    const domain = /^[^@\s]+@(aloe\.)?ulima\.edu\.pe$/.test(mail);
    const messageBox = $('#loginError');
    formElement.querySelector('button').disabled = true;
    try {
      if (a && domain) {
        const encoder = new TextEncoder();
        const key = await crypto.subtle.importKey('raw', encoder.encode(formElement.pass.value), 'PBKDF2', false, ['deriveBits']);
        const bits = await crypto.subtle.deriveBits({
          name: 'PBKDF2',
          hash: 'SHA-256',
          salt: encoder.encode('RecuperaULima-' + a.id),
          iterations: 120000
        }, key, 256);
        if (Array.from(new Uint8Array(bits), x => x.toString(16).padStart(2, '0')).join('') === a.hash) {
          put('sesion', a.id);
          go(admin(a) ? 'panel' : 'inicio');
          return;
        }
      }
      messageBox.textContent = 'Acceso rechazado: el correo no pertenece a la Universidad de Lima o las credenciales son incorrectas.';
      $('#mailHint').textContent = domain ? '' : 'Solo se permiten cuentas institucionales.';
      formElement.email.setAttribute('aria-invalid', String(!domain));
    } catch {
      messageBox.textContent = 'No se pudo iniciar sesión. Abre este archivo en Edge o Chrome con almacenamiento local habilitado.';
    } finally {
      messageBox.hidden = false;
      formElement.querySelector('button').disabled = false;
    }
  };
}

// Navegación e inicio del usuario
function header(currentUser, path) {
  const links = admin(currentUser) ? [['panel', 'Panel']] : [['inicio', 'Inicio'], ['reportar', 'Reportar perdido'], ['mis-reportes', 'Mis reportes']];
  return `
      <header>
        <div class="word"><span>Recupera</span>ULima</div>
        <nav aria-label="Menú principal">${links.map(([p, n]) => `<a href="#${p}" ${p === path ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav>
        <div class="account">
          <button id="out">Cerrar sesión</button><span class="role">${admin(currentUser) ? 'Administración' : currentUser.id === 'ana' ? 'Usuario' : 'Personal'}</span><b class="avatar">${currentUser.name[0]}</b>${esc(currentUser.name)}</div>
      </header>
    `;
}

function table(rows) {
  return rows.length ? `<div class="tablebox"><table><thead><tr><th>Objeto</th><th>Categoría</th><th>Fecha</th><th>Estado</th></tr></thead><tbody>${rows.map(record => `<tr><td><a class="item" href="#reporte/${record.id}">${esc(record.title)}</a></td><td>${esc(record.category)}</td><td>${esc(record.date.split('-').reverse().join('/'))}</td><td>${tag}</td></tr>`).join('')}</tbody></table></div>` : '<p>Aún no tienes reportes. <a href="#reportar">Reportar objeto perdido</a></p>';
}

function home(currentUser) {
  return `
      <h1>Hola, ${esc(currentUser.name.split(' ')[0])}</h1>
      <p class="small">¿Qué necesitas hacer hoy?</p>
      <div class="row home">
        <section class="card">
          <h2><a href="#reportar">Reportar objeto perdido</a>
          </h2>
          <p>Cuéntanos qué perdiste, dónde y cuándo ocurrió dentro del campus.</p><a class="btn" href="#reportar">Reportar</a>
        </section>
        <section class="card">
          <h2><a href="#mis-reportes">Mis reportes</a>
          </h2>
          <p>Consulta el detalle, la fotografía adjunta y el estado de las pérdidas que registraste.</p><a href="#mis-reportes">Ver mis reportes →</a>
        </section>
      </div>
      <section class="card">
        <h2>Mis reportes recientes</h2>${table(reports(currentUser).slice(0, 5))}</section>
      <p class="notice">Tu rol actual es <b>${esc(currentUser.role)}</b>. El panel administrativo no está disponible para tu cuenta.</p>
    `;
}
const options = (values, caption) => '<option value="">' + caption + '</option>' + values.map(v => '<option>' + v + '</option>').join('');

// Registro de una pérdida
function form() {
  return `
      <h1>Reportar objeto perdido</h1>
      <p class="small">Los campos con * son obligatorios</p>
      <form id="loss" novalidate>
        <div class="row formgrid">
          <section class="card fields">
            <div class="pair">
              <label>Categoría *
                <select name="category" required>${options(categories, 'Selecciona una categoría')}</select><span class="fieldError"></span>
              </label>
              <label>Fecha aproximada *
                <input name="date" type="date" required><span class="fieldError"></span>
              </label>
            </div>
            <label>Lugar del campus *
              <select name="place" required>${options(places, 'Selecciona un lugar')}</select><span class="fieldError"></span>
            </label>
            <label>Descripción *
              <textarea name="description" required maxlength="2000" placeholder="Describe el objeto y los detalles que ayuden a reconocerlo."></textarea><span class="fieldError"></span>
            </label>
          </section>
          <section class="card"><span class="label">Fotografía (opcional)</span>
            <label class="drop"><span id="preview">Arrastra una imagen aquí<br>o haz clic para elegir</span>
              <input aria-label="Adjuntar fotografía" type="file" accept="image/jpeg,image/png">
            </label>
            <small>Formatos: JPG o PNG · Máx. 5 MB</small>
            <p id="fileError" role="alert" class="error" hidden></p>
            <button type="button" class="quiet" id="remove" hidden>Quitar fotografía</button>
          </section>
        </div>
        <div id="saveError" role="alert"></div>
        <div class="actions">
          <button id="save">Guardar reporte</button><a class="btn quiet" href="#inicio">Cancelar</a>
        </div>
      </form>
    `;
}

function bindForm(currentUser) {
  const formElement = $('#loss');
  const input = formElement.querySelector('[type=file]');
  const zone = $('.drop');
  const preview = $('#preview');
  const remove = $('#remove');
  const error = $('#fileError');
  const save = $('#save');
  let photo = '';
  let version = 0;
  async function attach(file) {
    const v = ++version;
    photo = '';
    remove.hidden = true;
    error.hidden = true;
    preview.textContent = 'Arrastra una imagen aquí o haz clic para elegir';
    save.disabled = false;
    if (!file) {
      return;
    }
    save.disabled = true;
    try {
      if (file.size > 5 * 1024 * 1024) {
        throw Error('supera el máximo de 5 MB.');
      }
      const signature = new Uint8Array(await file.slice(0, 8).arrayBuffer());
      if (!(signature[0] === 255 && signature[1] === 216 && signature[2] === 255) && signature.join(',') !== '137,80,78,71,13,10,26,10') {
        throw Error('formato no permitido.');
      }
      const url = URL.createObjectURL(file);
      const img = new Image();
      try {
        img.src = url;
        await img.decode();
        const scale = Math.min(1, 1250 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const context = canvas.getContext('2d');
        context.fillStyle = 'white';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(img, 0, 0, canvas.width, canvas.height);
        if (v !== version) {
          return;
        }
        photo = canvas.toDataURL('image/jpeg', .82);
        img.src = photo;
        img.alt = 'Vista previa de la fotografía';
        preview.replaceChildren(img);
        remove.hidden = false;
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch (e) {
      if (v !== version) {
        return;
      }
      error.textContent = '«' + file.name + '» no se guardó: ' + (e.name === 'Error' ? e.message : 'imagen dañada o ilegible.');
      error.hidden = false;
      input.value = '';
    } finally {
      if (v === version) {
        save.disabled = false;
      }
    }
  }
  input.onchange = () => attach(input.files[0]);
  remove.onclick = () => {
    input.value = '';
    attach(null);
  };
  zone.ondragover = e => {
    e.preventDefault();
    zone.classList.add('over');
  };
  zone.ondragleave = () => zone.classList.remove('over');
  zone.ondrop = e => {
    e.preventDefault();
    zone.classList.remove('over');
    attach(e.dataTransfer.files[0]);
  };
  const messages = {
    category: 'Selecciona la categoría del objeto.',
    date: 'Indica la fecha aproximada de la pérdida.',
    place: 'Falta este dato: indica dónde crees que lo perdiste.',
    description: 'Describe el objeto perdido.'
  };
  formElement.oninput = e => {
    if (messages[e.target.name] && e.target.value.trim()) {
      e.target.removeAttribute('aria-invalid');
      e.target.nextElementSibling.textContent = '';
    }
  };
  formElement.onsubmit = e => {
    e.preventDefault();
    if (save.disabled) {
      return;
    }
    if (user()?.id !== currentUser.id) {
      render();
      return;
    }
    let first;
    for (const [name, message] of Object.entries(messages)) {
      const field = formElement.elements[name];
      const invalid = !field.value.trim() || !field.validity.valid;
      field.setAttribute('aria-invalid', String(invalid));
      field.nextElementSibling.textContent = invalid ? message : '';
      if (invalid && !first) {
        first = field;
      }
    }
    if (first) {
      first.focus();
      return;
    }
    const descriptionText = formElement.description.value.trim();
    const title = descriptionText.length > 62 ? descriptionText.slice(0, 59) + '…' : descriptionText;
    const record = report(currentUser.id, title, formElement.category.value, formElement.date.value, formElement.place.value, descriptionText, photo);
    try {
      put('reporte.' + record.id, record);
      save.disabled = true;
      saved = record.id;
      go('reporte/' + record.id);
    } catch {
      $('#saveError').className = 'error';
      $('#saveError').textContent = 'No se pudo guardar el reporte. El almacenamiento local puede estar lleno. Intenta con una foto más pequeña o quítala.';
    }
  };
}

// Consulta del reporte guardado
function detail(currentUser, record) {
  const success = saved === record.id;
  saved = '';
  return `${success ? '<p class="notice success" role="status">✓ Tu reporte se guardó correctamente y ya está disponible para consulta.</p>' : ''}
      <div class="row detail">
        <div class="photo">${record.photo ? '<img alt="Fotografía de ' + esc(record.title) + '" src="' + esc(record.photo) + '">' : 'Sin fotografía adjunta'}</div>
        <section class="card">
          <h1>${esc(record.title)} ${tag}</h1>
          <dl>
            <dt>Categoría</dt>
            <dd>${esc(record.category)}</dd>
            <dt>Fecha aproximada</dt>
            <dd>${esc(record.date.split('-').reverse().join('/'))}</dd>
            <dt>Lugar del campus</dt>
            <dd>${esc(record.place)}</dd>
            <dt>Descripción</dt>
            <dd>${esc(record.description)}</dd>
            <dt>Reportado por</dt>
            <dd>${esc(currentUser.name)}</dd>
          </dl><a class="btn quiet" href="#mis-reportes">← Volver a Mis reportes</a>
        </section>
      </div>
    `;
}

// Rutas, permisos y cierre de sesión
function render() {
  const currentUser = user();
  const route = location.hash.slice(1) || 'inicio';
  if (!currentUser) {
    login();
    return;
  }
  let content;
  let active = route;
  const fallback = admin(currentUser) ? 'panel' : 'inicio';
  if (route === 'panel') {
    if (admin(currentUser)) {
      content = `
        <h1>Panel administrativo</h1>
        <section class="card admin-card" style="margin-top:20px">
          <div class="admin-head">
            <b class="avatar avatar-soft">LR</b>
            <div>
              <h2>Bienvenido, Luis</h2>
              <span class="small">Acceso verificado a la ruta protegida</span>
            </div>
          </div>
          <p>Tu cuenta tiene acceso al área administrativa de RecuperaULima.</p>
          <span class="role-pill">Rol asignado: <b>personal administrativo</b></span>
        </section>
      `;
    } else {
      content = `
        <section class="denied">
          <strong>403</strong>
          <h1>Acceso denegado</h1>
          <p>No tienes permisos de personal administrativo para acceder al panel. Si crees que es un error, comunícate con la oficina de objetos perdidos.</p>
          <a class="btn" href="#inicio">Volver al inicio</a>
        </section>
      `;
    }
  } else if (admin(currentUser)) {
    go('panel');
    return;
  } else if (route === 'inicio') {
    content = home(currentUser);
  } else if (route === 'reportar') {
    content = form();
  } else if (route === 'mis-reportes') {
    content = '<h1>Mis reportes</h1><section class="card" style="margin-top:16px">' + table(reports(currentUser)) + '</section>';
  } else if (route.startsWith('reporte/')) {
    active = 'mis-reportes';
    const record = get('reporte.' + route.slice(8));
    content = record?.author === currentUser.id ? detail(currentUser, record) : '<h1>Reporte no disponible</h1><a href="#mis-reportes">Volver a mis reportes</a>';
  } else {
    go(fallback);
    return;
  }
  root.innerHTML = header(currentUser, active) + '<main class="wrap">' + content + '</main>';
  $('#out').onclick = () => {
    localStorage.removeItem(prefix + 'sesion');
    saved = '';
    go('ingreso');
  };
  if (route === 'reportar') {
    bindForm(currentUser);
  }
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', render);
window.addEventListener('storage', e => {
  if (!e.key || e.key === prefix + 'sesion' || e.key.startsWith(prefix + 'reporte.') && location.hash !== '#reportar') {
    render();
  }
});
window.addEventListener('pageshow', e => {
  if (e.persisted) {
    render();
  }
});
try {
  init();
  render();
} catch {
  root.textContent = 'RecuperaULima necesita acceso al almacenamiento local. Habilítalo en tu navegador y vuelve a abrir la página.';
}
