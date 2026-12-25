const storageKey = 'gestion-fitness.actividad.v1';
const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' });
const byId = (id) => document.getElementById(id);
const examDate = byId('fecha-pruebas');
const examKey = 'gestion-fitness.fecha-pruebas';

function showExam(today = new Date()) {
  const day = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const days = (examDate.valueAsNumber - day) / 86400000;
  const label = byId('calendario');
  const status = byId('cuenta');
  if (!examDate.value) {
    const year = today.getFullYear() + (today.getMonth() > 5 ? 1 : 0);
    label.textContent = `Pruebas físicas · Mayo y junio de ${year} (orientativo)`;
    status.textContent = '';
    return;
  }
  const selected = examDate.valueAsDate.toLocaleDateString('es-ES', { dateStyle: 'long', timeZone: 'UTC' });
  label.textContent = `Pruebas físicas · ${selected}`;
  status.textContent = days === 0 ? 'Hoy son las pruebas.' :
    new Intl.RelativeTimeFormat('es').format(days, 'day');
}

showExam();
try {
  examDate.value = localStorage.getItem(examKey) || '';
  showExam();
} catch {
  byId('cuenta').textContent = 'La fecha solo estará disponible durante esta sesión.';
}
examDate.addEventListener('change', () => {
  showExam();
  try {
    if (examDate.value) localStorage.setItem(examKey, examDate.value);
    else localStorage.removeItem(examKey);
  } catch {
    byId('cuenta').textContent += ' No se pudo guardar el cambio en este navegador.';
  }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) showExam();
});
const show = (value, formatter) => value === null ? '—' : formatter(value);

function finite(value) {
  if (value === null || String(value).trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function sum(values) {
  const available = values.filter((value) => value !== null);
  return available.length ? available.reduce((total, value) => total + value, 0) : null;
}

function totalLaps(laps, tag) {
  const values = laps.map((lap) => finite(lap.querySelector(tag)?.textContent ?? null));
  return values.includes(null) ? null : sum(values);
}

function asUnit(value, unit, factors) {
  const parsed = finite(value);
  return parsed === null || !Object.hasOwn(factors, unit) ? null : parsed * factors[unit];
}

function sportName(raw) {
  const names = new Map([
    ['running', 'Carrera'], ['walking', 'Caminata'], ['biking', 'Ciclismo'],
    ['cycling', 'Ciclismo'], ['hiking', 'Senderismo'], ['swimming', 'Natación'],
    ['traditionalstrengthtraining', 'Fuerza'], ['functionalstrengthtraining', 'Fuerza'],
  ]);
  return names.get(raw.replace(/^HKWorkoutActivityType/, '').toLowerCase()) ?? 'Otra actividad';
}

function activity(start, sport, seconds, meters, bpm, source) {
  // Apple exports include a space between the numeric offset and the time.
  const iso = start?.replace(
    /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) ([+-]\d{2})(\d{2})$/,
    '$1T$2$3:$4',
  );
  const timestamp = Date.parse(iso);
  if (!Number.isFinite(timestamp) || !sport || seconds === null || seconds <= 0) return null;
  return { timestamp, sport: sportName(sport), seconds, meters, bpm, source };
}

function readTcx(node) {
  const laps = [...node.querySelectorAll('Lap')];
  const pulse = laps.map((lap) => {
    const bpm = finite(lap.querySelector('AverageHeartRateBpm Value')?.textContent ?? null);
    const seconds = finite(lap.querySelector('TotalTimeSeconds')?.textContent ?? null);
    return { bpm, seconds };
  });
  const duration = totalLaps(laps, 'TotalTimeSeconds');
  const bpm = duration > 0 && pulse.every((lap) => lap.bpm > 0 && lap.seconds > 0)
    ? pulse.reduce((total, lap) => total + lap.bpm * lap.seconds, 0) / duration
    : null;
  return activity(
    node.querySelector('Id')?.textContent ?? laps[0]?.getAttribute('StartTime'),
    node.getAttribute('Sport'), duration, totalLaps(laps, 'DistanceMeters'), bpm, 'Garmin TCX',
  );
}

function readApple(node) {
  const distanceUnits = { m: 1, km: 1000, mi: 1609.344, yd: 0.9144 };
  const timeUnits = { s: 1, min: 60, hr: 3600, h: 3600 };
  const stats = [...node.querySelectorAll('WorkoutStatistics')];
  const distance = stats.find((entry) => /^HKQuantityTypeIdentifierDistance/.test(entry.getAttribute('type') ?? ''));
  const heart = stats.find((entry) => entry.getAttribute('type') === 'HKQuantityTypeIdentifierHeartRate');
  const meters = asUnit(node.getAttribute('totalDistance'), node.getAttribute('totalDistanceUnit'), distanceUnits)
    ?? asUnit(distance?.getAttribute('sum') ?? null, distance?.getAttribute('unit'), distanceUnits);
  const bpm = asUnit(heart?.getAttribute('average') ?? null, heart?.getAttribute('unit'), { 'count/min': 1 });
  return activity(
    node.getAttribute('startDate'), node.getAttribute('workoutActivityType'),
    asUnit(node.getAttribute('duration'), node.getAttribute('durationUnit'), timeUnits),
    meters, bpm, 'Salud de Apple',
  );
}

function parseFile(xml) {
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  if (document.querySelector('parsererror')) throw new Error('El XML no se pudo leer.');
  switch (document.documentElement.localName) {
    case 'HealthData': return [...document.querySelectorAll('Workout')].map(readApple);
    case 'TrainingCenterDatabase': return [...document.querySelectorAll('Activities > Activity')].map(readTcx);
    default: throw new Error('Selecciona un TCX de Garmin o el export.xml de Salud.');
  }
}

function duration(seconds) {
  const rounded = Math.round(seconds);
  const minutes = Math.floor(rounded / 60) % 60;
  const rest = String(rounded % 60).padStart(2, '0');
  if (rounded < 3600) return `${minutes}:${rest}`;
  return `${Math.floor(rounded / 3600)}:${String(minutes).padStart(2, '0')}:${rest}`;
}

function render() {
  byId('sesiones').textContent = number.format(records.length);
  byId('distancia').textContent = show(sum(records.map((row) => row.meters)), (meters) => `${number.format(meters / 1000)} km`);
  byId('tiempo').textContent = show(sum(records.map((row) => row.seconds)), duration);
  byId('vacio').hidden = records.length > 0;
  byId('tabla').hidden = records.length === 0;
  byId('nota-ritmo').hidden = records.length === 0;
  const rows = [...records].sort((a, b) => b.timestamp - a.timestamp).map((activity) => {
    const pace = activity.meters > 0 && ['Carrera', 'Caminata', 'Senderismo'].includes(activity.sport)
      ? `${duration(activity.seconds / (activity.meters / 1000))} min/km`
      : '—';
    const values = [
      date.format(activity.timestamp), activity.sport,
      show(activity.meters, (meters) => `${number.format(meters / 1000)} km`),
      duration(activity.seconds), pace,
      show(activity.bpm, (bpm) => `${Math.round(bpm)} lpm`), activity.source,
    ];
    const row = document.createElement('tr');
    values.forEach((value) => { row.insertCell().textContent = value; });
    const button = document.createElement('button');
    button.textContent = 'Analizar ↗';
    button.onclick = () => {
      location.hash = 'rutas';
      openWorkout(activity);
    };
    row.insertCell().append(button);
    return row;
  });
  byId('historial').replaceChildren(...rows);
}

let records = [];
let storageAvailable = true;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
  if (!Array.isArray(saved)) throw new Error('Historial ilegible');
  records = saved;
} catch {
  storageAvailable = false;
  byId('aviso').textContent = 'El historial local no se pudo abrir. La importación se puede consultar durante esta sesión.';
}

function recordKey(row) {
  return `${row.source}:${row.timestamp}:${row.sport}`;
}

byId('archivos').addEventListener('change', async (event) => {
  const input = event.currentTarget;
  const files = [...input.files];
  input.disabled = true;
  try {
    const next = new Map(records.map((row) => [recordKey(row), row]));
    const messages = [];
    let added = 0;
    let repeated = 0;
    let incomplete = 0;
    for (const file of files) {
      try {
        const entries = parseFile(await file.text());
        if (!entries.length) messages.push(`${file.name}: no contiene sesiones de entrenamiento.`);
        for (const row of entries) {
          if (!row) {
            incomplete += 1;
            continue;
          }
          const key = recordKey(row);
          if (next.has(key)) {
            repeated += 1;
            continue;
          }
          next.set(key, row);
          added += 1;
        }
      } catch (error) {
        messages.push(`${file.name}: ${error.message}`);
      }
    }
    const updated = [...next.values()];
    if (added && storageAvailable) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch {
        storageAvailable = false;
      }
    }
    if (!storageAvailable) messages.push('El navegador no pudo guardar las nuevas sesiones. Se perderán al cerrar o recargar.');
    records = updated;
    notifyCoach();
    render();
    byId('aviso').textContent = [`Nuevas: ${added}. Repetidas: ${repeated}. Incompletas: ${incomplete}.`, ...messages].join(' ');
  } finally {
    input.value = '';
    input.disabled = false;
  }
});

render();

// Las fichas y sus fotos se leen en memoria, sin enviarlas al servidor.
function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function photoDetails(photo, title) {
  const details = document.createElement('details');
  const img = document.createElement('img');
  if (!photo.startsWith('data:image/jpeg;base64,')) throw new Error('Foto no válida');
  img.src = photo;
  img.alt = title;
  img.loading = 'lazy';
  const link = element('a', 'Descargar foto');
  link.href = photo;
  link.download = title + '.jpg';
  details.append(element('summary', 'Ver foto de la ficha'), img, link);
  return details;
}

function openPlans({ routines, days, notes, photo }) {
  if (days.length !== 7 || !routines.length) throw new Error('Fichas incompletas');
  const cards = routines.map((routine) => {
    const card = document.createElement('article');
    card.className = 'panel';
    const list = document.createElement('ol');
    for (const [name, description] of routine.steps) {
      const item = document.createElement('li');
      item.append(element('strong', name), ' · ', description);
      list.append(item);
    }
    card.append(element('h3', routine.title), element('p', routine.note), list,
      photoDetails(routine.photo, routine.title));
    return card;
  });

  const day = byId('dia');
  const menus = days.map(({ meals }) => {
    const list = document.createElement('dl');
    for (const [meal, food] of meals) {
      list.append(element('dt', meal), element('dd', food));
    }
    return list;
  });
  const original = photoDetails(photo, 'Dieta semanal');
  byId('rutinas').replaceChildren(...cards);
  byId('notas-dieta').replaceChildren(element('p', notes), original);
  day.replaceChildren(...days.map(({ name }) => element('option', name)));
  day.selectedIndex = (new Date().getDay() + 6) % 7;
  day.onchange = () => byId('comidas').replaceChildren(menus[day.selectedIndex]);
  day.onchange();
  byId('menu-semanal').hidden = false;
  byId('sin-menu').hidden = true;
}

const embedded = byId('fichas-locales');
if (embedded) {
  openPlans(JSON.parse(embedded.textContent));
  byId('importar-fichas').hidden = true;
}
byId('fichas').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    openPlans(JSON.parse(await file.text()));
    byId('error-fichas').textContent = 'Fichas abiertas en este dispositivo.';
  } catch {
    byId('error-fichas').textContent = 'No se pudo leer el archivo de fichas. Selecciona el JSON de Gestión Fitness.';
  }
});
const $ = id => document.getElementById(id);
const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
const pages = [...document.querySelectorAll('main > section[id]')];
function navigate() {
  const target = $(location.hash.slice(1));
  const active = target?.closest('main > section[id]') || $('fuerza');
  for (const section of pages) section.hidden = section !== active;
  document.querySelector('.hero').hidden = active !== $('fuerza');
  for (const link of document.querySelectorAll('.top nav a')) {
    if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (target && target !== active) {
    if (target.tagName === 'DETAILS') target.open = true;
    target.scrollIntoView();
  } else window.scrollTo(0, 0);
}
window.addEventListener('hashchange', navigate);
navigate();

const db = new Promise((resolve, reject) => {
  const request = indexedDB.open('gestion-fitness.archivo', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('files', { keyPath: 'id' });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
async function archive(action, value) {
  const database = await db;
  return new Promise((resolve, reject) => {
    const tx = database.transaction('files', action === 'getAll' ? 'readonly' : 'readwrite');
    const req = tx.objectStore('files')[action](value);
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error);
  });
}

const fmt = n => n.toLocaleString('es-ES', { maximumFractionDigits: 2 });
const pace = (seconds, meters) => seconds > 0 && meters > 0 ? duration(1000 * seconds / meters) + ' /km' : '—';
function localDay(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
const value = (node, tag) => finite(node.querySelector(tag)?.textContent ?? null);

function distance(a, b) {
  const rad = Math.PI / 180;
  const x = Math.sin((b.lat - a.lat) * rad / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, x)));
}

function parseRoute(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw Error('Archivo GPS ilegible.');
  const tcx = doc.documentElement.localName === 'TrainingCenterDatabase';
  const tracks = [...doc.querySelectorAll(tcx ? 'Track' : 'trkseg, rte')];
  const segments = [];
  let meters = 0, seconds = 0, ascent = 0, validTime = true, elevation = false, first;
  const splits = [];
  let next = 1000, last = 0;
  for (const track of tracks) {
    const points = [];
    for (const node of track.querySelectorAll(tcx ? 'Trackpoint' : 'trkpt, rtept')) {
      const lat = Number(tcx ? node.querySelector('LatitudeDegrees')?.textContent : node.getAttribute('lat') ?? NaN);
      const lon = Number(tcx ? node.querySelector('LongitudeDegrees')?.textContent : node.getAttribute('lon') ?? NaN);
      if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) continue;
      const time = Date.parse(node.querySelector(tcx ? 'Time' : 'time')?.textContent);
      const ele = Number(node.querySelector(tcx ? 'AltitudeMeters' : 'ele')?.textContent);
      const point = { lat, lon, time, ele };
      const prev = points.at(-1);
      if (first == null && Number.isFinite(time)) first = time;
      if (prev) {
        const length = distance(prev, point);
        const delta = (time - prev.time) / 1000;
        if (length > 100000) throw Error('Hay un salto GPS de más de 100 km. Revisa el archivo.');
        if (Number.isFinite(ele) && Number.isFinite(prev.ele)) {
          ascent += Math.max(0, ele - prev.ele);
          elevation = true;
        }
        if (!(delta >= 0)) validTime = false;
        if (validTime) {
          while (length && meters + length >= next) {
            const at = seconds + delta * (next - meters) / length;
            splits.push({ meters: 1000, seconds: at - last, type: 'Km' });
            next += 1000;
            last = at;
          }
          seconds += delta;
        }
        meters += length;
      }
      points.push(point);
    }
    if (points.length >= 2) segments.push(points);
  }
  if (validTime && meters - next + 1000 > 1) splits.push({ meters: meters - next + 1000, seconds: seconds - last, type: 'Final' });
  const laps = [...doc.querySelectorAll('Activity > Lap')].map(lap => ({
    type: ({ Resting: 'Recuperación', Active: 'Activa' })[lap.querySelector('Intensity')?.textContent] || 'Vuelta',
    meters: value(lap, 'DistanceMeters'), seconds: value(lap, 'TotalTimeSeconds'),
    bpm: value(lap, 'AverageHeartRateBpm Value'), max: value(lap, 'MaximumHeartRateBpm Value'),
  }));
  const activity = doc.querySelector('Activities > Activity');
  const summary = activity && readTcx(activity);
  const pulses = [...doc.getElementsByTagNameNS('*',tcx ? 'HeartRateBpm' : 'hr')]
    .map(node=>Number(node.textContent)).filter(n=>n>0);
  const pulseMean = pulses.length ? pulses.reduce((s,n)=>s+n,0)/pulses.length : null;
  if (doc.querySelectorAll('Activities > Activity').length > 1) throw Error('Selecciona un TCX de una sola sesión para analizar sus series.');
  if (!segments.length && !laps.length) throw Error('Se necesita un GPX con trazado o un TCX con vueltas.');
  return { segments, meters: summary?.meters ?? meters, seconds: summary?.seconds ?? (validTime ? seconds : 0),
    ascent: elevation ? Math.round(ascent) : null, bpm: summary?.bpm ?? pulseMean, splits: validTime ? splits : [], laps, first: summary?.timestamp || first };
}

function drawTrack(segments) {
  const box = el('div', null, 'route-view');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 720 340');
  svg.setAttribute('aria-label', 'Trazado GPS con el norte arriba');
  svg.setAttribute('role', 'img');
  const points = segments.flat();
  let west = Infinity, east = -Infinity, south = Infinity, north = -Infinity;
  for (const p of points) {
    west = Math.min(west, p.lon);
    east = Math.max(east, p.lon);
    south = Math.min(south, p.lat);
    north = Math.max(north, p.lat);
  }
  const factor = Math.cos((north + south) * Math.PI / 360);
  const scale = Math.min(646 / ((east - west) * factor), 278 / (north - south), 1e8);
  const xy = p => [360 + (p.lon - (west + east) / 2) * factor * scale, 170 - (p.lat - (north + south) / 2) * scale];
  function shape(tag, attrs) {
    const node = document.createElementNS(svg.namespaceURI, tag);
    for (const [k,v] of Object.entries(attrs)) node.setAttribute(k, v);
    svg.append(node);
  }
  for (const part of segments) {
    const coords = part.map(p => xy(p).map(n => n.toFixed(1)).join(',')).join(' ');
    shape('polyline', { points: coords, fill: 'none', stroke: '#c4fb76', 'stroke-width': 4, 'stroke-linecap':'round', 'stroke-linejoin':'round' });
  }
  for (const [p,fill,r] of [[points[0], '#fff', 10],[points.at(-1), '#ff915e', 6]]) {
    const [cx, cy] = xy(p);
    shape('circle', {cx, cy, r, fill, stroke:'#12382f', 'stroke-width':2});
  }
  box.append(svg, el('small','● Inicio　🟠 Fin　 ·　Norte ↑　 ·　Trazado GPS local sin callejero'));
  const track = el('input');
  track.type = 'range';
  track.min = 0;
  track.max = points.length - 1;
  track.value = 0;
  track.setAttribute('aria-label','Recorrer los puntos del trazado');
  const readout = el('output');
  const pin = document.createElementNS(svg.namespaceURI,'circle');
  pin.setAttribute('r', 12);
  pin.setAttribute('stroke', 'white');
  pin.setAttribute('stroke-width', 3);
  pin.setAttribute('fill', 'none');
  svg.append(pin);
  const cumulative = [];
  let length = 0;
  for (const segment of segments) {
    segment.forEach((point,i)=>{
      if (i) length += distance(segment[i-1],point);
      cumulative.push(length);
    });
  }
  track.oninput = () => {
    const index = track.valueAsNumber;
    const point = points[index];
    const [x,y] = xy(point);
    pin.setAttribute('cx',x);
    pin.setAttribute('cy',y);
    readout.textContent = fmt(cumulative[index]/1000)+' km' +
      (Number.isFinite(point.ele) ? ' · Altitud '+Math.round(point.ele)+' m' : '') +
      (Number.isFinite(point.time) ? ' · '+new Date(point.time).toLocaleTimeString('es-ES') : '');
  };
  track.oninput();
  box.append(el('small','Inicio blanco　·　Fin naranja　·　Norte ↑　·　GPS sin callejero'),svg,track,readout);
  return box;
}

function analysis(rows) {
  const group = el('div');
  const active = rows.filter(r => ['Serie','Km','Activa','Vuelta'].includes(r.type) && r.meters > 0 && r.seconds > 0);
  const speed = r => r.seconds / r.meters;
  if (active.length > 1) {
    const total = active.reduce((s,r)=>s+r.meters,0);
    const effort = active.reduce((s,r)=>s+r.seconds,0);
    const rest = rows.filter(r=>r.type==='Recuperación').reduce((s,r)=>s+r.seconds,0);
    group.append(el('p',active.length+' tramos comparables · '+fmt(total)+' m · Ritmo conjunto '+pace(effort,total)+(rest?' · Recuperación '+duration(rest):'')));
  }
  if (active.length) {
    const best = active.reduce((a,b) => speed(a) < speed(b) ? a : b);
    const diff = (speed(active.at(-1)) / speed(active[0]) - 1) * 100;
    group.append(el('p', 'Mejor ritmo · ' + pace(best.seconds,best.meters) + (active.length > 1 ?
      '　·　Último tramo frente al primero: ' + fmt(Math.abs(diff)) + ' % ' + (diff > 0 ? 'más lento' : diff < 0 ? 'más rápido' : 'de diferencia') : ''), 'emphasis'));
  }
  const table = el('table');
  const head = table.createTHead().insertRow();
  for (const label of ['Tramo','Metros','Tiempo','Min/km','Pulso medio','Máx.','Ritmo relativo']) head.append(el('th',label));
  const body = table.createTBody();
  const fastest = rows.reduce((max,r) => r.seconds ? Math.max(max, r.meters / r.seconds) : max, 0);
  rows.forEach((r,i) => {
    const line = body.insertRow();
    const values = [i+1 + ' · ' + r.type, r.meters == null ? '—' : fmt(r.meters), r.seconds ? r.time || duration(r.seconds) : '—', pace(r.seconds,r.meters), r.bpm || '—', r.max || '—'];
    for (const cell of values) line.insertCell().textContent = cell;
    const bar = el('span',null,'speed-bar');
    bar.style.width = (r.seconds && fastest ? 100 * r.meters / r.seconds / fastest : 0) + '%';
    line.insertCell().append(bar);
  });
  const scroll = el('div',null,'table-wrap');
  scroll.append(table);
  group.append(scroll,el('small','Barras más largas indican más velocidad. El resumen de ritmo excluye recuperaciones y el último kilómetro incompleto.'));
  return group;
}
function addInterval(container, data = {}) {
  const row = el('div',null,'interval');
  row.innerHTML = `<label>Tipo<select name="kind"><option>Serie</option><option>Recuperación</option><option>Calentamiento</option><option>Vuelta a la calma</option><option>Resumen</option></select></label>
    <label>Metros<input type="number" min="0" step="any" name="meters" required placeholder="400"></label>
    <label>Tiempo<input name="time" required inputmode="text" placeholder="1:45" pattern="([0-9]+:)?[0-9]+:[0-5][0-9]([.,][0-9]{1,2})?"></label>
    <label>Pulso medio<input name="bpm" min="1" type="number" placeholder="lpm"></label>
    <button type="button" aria-label="Quitar tramo">×</button>`;
  row.querySelector('button').onclick = () => row.remove();
  row.querySelector('select').value = data.type || 'Serie';
  for (const input of row.querySelectorAll('input')) input.value = data[input.name] ?? '';
  if (data.details) {
    row.dataset.details = data.details;
    row.append(el('small',data.details,'source-row'));
  }
  container.append(row);
}

function showDocument(file, url) {
  const view = el('div',null,'document-view');
  const link = el('a', 'Descargar · ' + file.name);
  link.href = url;
  link.download = file.name;
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    const frame = el('iframe');
    frame.title = file.name;
    frame.setAttribute('sandbox','');
    frame.src = url;
    view.append(frame);
  } else if (file.type.startsWith('image/') || /\.(png|jpe?g|heic|webp)$/i.test(file.name)) {
    const img = new Image();
    img.alt = file.name;
    img.src = url;
    img.onerror = () => img.replaceWith(el('p','Este navegador no muestra la imagen. Puedes descargar el original.'));
    view.append(img);
  }
  view.append(link);
  return view;
}

function report(entry) {
  const view = el('div');
  const route = entry.route;
  const summary = entry.intervals.find(r=>r.type==='Resumen');
  const manual = entry.intervals.filter(r=>r.type!=='Resumen');
  if (summary) view.append(el('h3','Resumen de actividad'),el('p',summary.details || 'Actividad completa'));

  const meters = summary ? summary.meters : manual.length ? manual.reduce((s,r)=>s+r.meters,0) : route?.meters;
  const seconds = summary ? summary.seconds : manual.length ? manual.reduce((s,r)=>s+r.seconds,0) : route?.seconds;
  const measured = manual.length && manual.every(r=>r.bpm);
  const mean = summary ? summary.bpm : measured ? manual.reduce((s,r)=>s+r.seconds*r.bpm,0)/seconds : manual.length ? null : route?.bpm;
  if (meters || seconds) {
    const stats = el('div',null,'metrics');
    for (const [label, result] of [['Distancia',meters ? fmt(meters/1000)+' km':'—'],['Tiempo',seconds ? duration(seconds):'—'],
      [summary?'Ritmo calculado':'Ritmo medio',pace(seconds,meters)],['Velocidad',meters && seconds ? fmt(3.6*meters/seconds)+' km/h':'—'],
      ['Pulso medio',mean ? Math.round(mean)+' lpm':'—'],['Ascenso GPS',route?.ascent != null ? route.ascent+' m':'—']]) {
      const card = el('div');
      card.append(el('span',label),el('strong',result));
      stats.append(card);
    }
    view.append(stats);
  }
  if (route?.segments.length) view.append(drawTrack(route.segments));
  for (const [name, rows] of [['Series anotadas', manual],['Vueltas del reloj', route?.laps],['Parciales GPS',route?.splits]]) {
    if (!rows?.length) continue;
    view.append(el('h3',name),analysis(rows));
  }
  if (route) view.append(el('p','Los parciales usan la distancia GPS y el tiempo entre puntos de cada segmento. El reloj puede descontar pausas. El desnivel suma subidas sin filtrar.','muted'));
  if (summary) view.append(el('p','Los totales proceden del resumen. El ritmo calculado puede variar por redondeo o pausas. Los parciales se analizan aparte.','muted'));
  if (!summary && manual.length && route) view.append(el('p','Los totales usan los tramos escritos. El recorrido y las vueltas del archivo se muestran por separado.','muted'));
  if (!summary && !route && !manual.length) view.append(el('p','Para calcular ritmos, edita la ficha y anota los tramos o añade un GPX o TCX.'));
  return view;
}

// Tesseract.js-core and tessdata (Apache-2.0). Only the engine and model can be fetched.
// In a portable build both are embedded and no network request is made.
const ocrAssets = [
  ['https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0/tesseract-core-lstm.wasm.js', 'eef5f8b2f8e20e150680b20adaec4a60babafee3adbe8a94583c81fee46e8680'],
  ['https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0_best_int/eng.traineddata.gz', '45b4cb346724ac1774f1c36f42f182b887bcdb28ebe63e6fff90ac41f3fcff91'],
];

async function loadAsset([url, sha], i) {
  const local = document.getElementById('ocr-data-' + i);
  let bytes;
  if (local) {
    bytes = Uint8Array.from(atob(local.textContent), c => c.charCodeAt(0));
  } else {
    const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!response.ok) throw Error('Motor no disponible.');
    bytes = new Uint8Array(await response.arrayBuffer());
  }
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  if (Array.from(digest, n=>n.toString(16).padStart(2,'0')).join('') !== sha) throw Error('Recurso de lectura no válido.');
  return bytes;
}

function readInWorker() {
  self.onmessage = async ({ data }) => {
    try {
      const core = await TesseractCore();
      const decompressed = new Blob([data.language]).stream().pipeThrough(new DecompressionStream('gzip'));
      core.FS.writeFile('eng.traineddata', new Uint8Array(await new Response(decompressed).arrayBuffer()));
      const reader = new core.TessBaseAPI();
      core.FS.writeFile('/reader.conf', 'tessedit_pageseg_mode 6\n');
      if (reader.Init(null, 'eng', 1, '/reader.conf') !== 0) throw Error('Error al iniciar el lector.');
      reader.SetVariable('tessedit_pageseg_mode', '6');
      reader.SetVariable('user_defined_dpi', '250');
      core.FS.writeFile('/input',data.image);
      if (reader.SetImageFile(1,0) === 1) throw Error('Imagen ilegible.');
      reader.Recognize(null);
      self.postMessage({ text: reader.GetUTF8Text() });
    } catch (error) { self.postMessage({ error:error.message }); }
  };
}

let resources;
async function readScreenshot(file) {
  const image = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const scale = Math.min(3, 1700/image.width, 4200/image.height);
  canvas.width = Math.round(image.width*scale);
  canvas.height = Math.round(image.height*scale);
  const ctx = canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  image.close();
  const pixels = ctx.getImageData(0,0,canvas.width,canvas.height);
  const data = pixels.data;
  // Fondo oscuro para los textos blancos de las tarjetas transparentes.
  let dark = 0;
  for (let i=0;i<data.length;i+=4) {
    if (!data[i+3]) data[i]=data[i+1]=data[i+2]=0;
    data[i+3]=255;
  }
  for(let i=0;i<data.length;i+=40) if(data[i]+data[i+1]+data[i+2]<380) dark++;
  const inverse = dark > data.length/80;
  for(let i=0;i<data.length;i+=4) {
    const light = inverse ? Math.max(data[i],data[i+1],data[i+2]) : (data[i]+data[i+1]+data[i+2])/3;
    const level = Math.max(0,Math.min(255,((inverse ? 255-light : light)-110)*2+90));
    data[i]=data[i+1]=data[i+2]=level;
  }
  ctx.putImageData(pixels,0,0);
  // Los puntos guía de Strava se confunden con dígitos. Borra solo las secuencias regulares.
  ctx.fillStyle = 'white';
  const w = canvas.width;
  for (let y=0;y<canvas.height;y++) {
    let last = 0, gap = 0, count = 0, start = 0;
    for (let x=1;x<w;x++) {
      const i = 4*(y*w+x);
      if (data[i]>100 || data[i-4]<=100) continue;
      const step = x-last;
      if (step>=w/100 && step<=w/35 && Math.abs(step-gap)<=2) {
        if (++count>=9) ctx.fillRect(start-1,y-1,x-start+Math.ceil(step*.55),3);
      } else {
        count=0;
        start=last;
      }
      gap=step;
      last=x;
    }
  }
  const blob = await new Promise(resolve=>canvas.toBlob(resolve));
  resources ??= Promise.all(ocrAssets.map(loadAsset)).catch(e=>{resources=null; throw e;});
  const [engine,language] = await resources;
  const url = URL.createObjectURL(new Blob([engine,'\n;(',readInWorker.toString(),')();'],{type:'text/javascript'}));
  const worker = new Worker(url);
  let timer;
  try {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return await new Promise((resolve,reject)=>{
      timer = setTimeout(()=>reject(Error('Lectura agotada.')),60000);
      worker.onerror = () => reject(Error('Error en el lector.'));
      worker.onmessage = ({ data }) => data.error ? reject(Error(data.error)) : resolve(data.text);
      worker.postMessage({image:bytes,language},[bytes.buffer]);
    });
  } finally {
    worker.terminate();
    clearTimeout(timer);
    URL.revokeObjectURL(url);
  }
}

// Acepta solo pares de tiempo y distancia en la misma fila. El ritmo es una comprobación independiente.
function readSplits(text) {
  const rows = [], skipped = [];
  let unit = '', paceFirst = false, kmSplits = false, onlyPace = false;
  for (const raw of text.split('\n')) {
    const line = raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      .replace(/(\d)\s*['’′]\s*(\d{2})["”″]?/g,'$1:$2').replace(/\s*:\s*/g,':')
      .replace(/(\d)[,·](\d)/g,'$1.$2').replace(/(\d)\s*\.\s*(\d)/g,'$1.$2').trim();
    if (/total|summary|resumen|media general|^promedio/.test(line)) continue;
    const clocks = [...line.matchAll(/\b(?:\d+:)?\d{1,3}:[0-5]\d(?:\.\d{1,2})?/g)]
      .filter(m=>!/^\s*\/\s*(?:km|mi)/.test(line.slice(m.index+m[0].length)));
    if (!clocks.length) {
      if (/parciales|splits|kilometros|^km\b/.test(line)) kmSplits = true;
      if (/intervalos|intervals|series|vueltas|laps/.test(line)) kmSplits = false;
      if (/dist|duraci|tiempo|ritmo|pace|time/.test(line)) {
        if (/\bkm\b/.test(line)) unit='km';
        else if (/\bm\b/.test(line)) unit='m';
        const paceAt = line.search(/ritmo|pace/);
        const timeAt = line.search(/tiempo|duraci|time/);
        onlyPace = paceAt >= 0 && timeAt < 0;
        paceFirst = paceAt >= 0 && (timeAt < 0 || paceAt < timeAt);
      }
      continue;
    }
    const clean = line.replace(/\b\d{2,3}\s*(?:lpm|bpm|ppm)\b/g,' ').replace(/(?:\d+:)?\d{1,3}:[0-5]\d(?:\.\d+)?(?:\s*\/\s*(?:km|mi))?/g,' ');
    const explicit = clean.match(/\b(\d+(?:\.\d+)?)\s*(km|mi|m)\b/);
    const bare = clean.match(/\b(\d+\.\d{1,3})\b/) || clean.match(/\b(\d{3,5})\b/);
    const kmRow = kmSplits && !explicit && !bare && /^\d{1,2}\s/.test(line) && clocks.length === 2 && clocks[0][0] === clocks[1][0];
    if (!explicit && !kmRow && !bare?.[1].includes('.') && unit !== 'm') {
      if (/serie|rest|recup|vuelta|interval|lap|^\d+\s/.test(line)) skipped.push(raw);
      continue;
    }
    const amount = kmRow ? 1 : Number((explicit || bare)?.[1]);
    const units = kmRow ? 'km' : explicit?.[2] || unit || (bare?.[1].includes('.') ? 'km' : '');
    const meters = Math.round(amount*({km:1000,mi:1609.344,m:1})[units]);
    if (!(meters > 0 && meters <= 100000)) {
      if (/serie|rest|recup|vuelta|interval|lap|^\d+\s/.test(line)) skipped.push(raw);
      continue;
    }
    // Si el encabezado comienza por ritmo, toma la segunda columna solo si el ritmo no se descartó por llevar /km.
    const chosen = clocks[paceFirst && clocks.length === 2 ? 1 : 0][0];
    const seconds = chosen.split(':').reduce((n,v)=>n*60+Number(v),0);
    if (!seconds || seconds >= 86400) { skipped.push(raw); continue; }
    if (clocks.length === 1 && (onlyPace || /ritmo|pace/.test(line)) && !/tiempo|time|duraci/.test(line)) { skipped.push(raw); continue; }
    const pulse = line.match(/\b(\d{2,3})\s*(?:bpm|lpm|ppm)\b/);
    const type = /recup|rest|descans|recovery|pausa/.test(line) ? 'Recuperación'
      : /warm|calent/.test(line) ? 'Calentamiento' : /cool|vuelta a la calma|enfria/.test(line) ? 'Vuelta a la calma' : 'Serie';
    const bpm = pulse && Number(pulse[1]) <= 255 ? pulse[1] : '';
    rows.push({ type, meters, time:chosen, bpm, raw });
  }
  return {rows,skipped};
}

// Tarjetas compartidas en español. Un total nunca cuenta como serie.
function readSummary(text) {
  const clean = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/(\d),(\d)/g,'$1.$2');
  const strava = /strava|pasos.*\d+[\s\S]*tiempo.*min/.test(clean);
  const apple = /duracion del entreno|apple watch/.test(clean);
  const garmin = /tiempo total\s+velocidad media/.test(clean);
  if (!strava && !apple && !garmin) return null;
  const km = clean.match(/(\d+(?:\.\d+)?)\s*km\b(?!\s*\/)/)?.[1];
  const meters = Math.round(Number(km)*1000);
  let time, bpm = '', date;
  const details = [];
  if (strava) {
    details.push('Strava');
    const t = clean.match(/tiempo[^\d\n]*(?:(\d+)\s*h\s*)?(\d+)\s*min\s*(\d{1,2})\s*s/);
    if (t && +t[3]<60) time = duration(Number(t[1] || 0)*3600 + +t[2]*60 + +t[3]);
    else time = clean.match(/tiempo[^\d\n]*((?:\d+:)?\d+:[0-5]\d)/)?.[1];
    const steps = clean.match(/pasos[^\d\n]*([\d.]+)/)?.[1];
    if (steps) details.push(steps+' pasos');
  } else if (garmin) {
    details.push('Garmin Connect');
    time = clean.match(/((?:\d+:)?\d+:[0-5]\d)\s+\d+(?:\.\d+)?\s*km\/h/)?.[1];
    const pair = clean.match(/(\d+)\s*m\s+(\d+)\s+ascenso total/);
    if (pair) details.push(pair[1]+' m de ascenso',pair[2]+' kcal');
  } else {
    details.push('Apple Fitness');
    time = clean.match(/duracion del entreno\s+distancia\s+((?:\d+:)?\d+:[0-5]\d)/)?.[1];
    bpm = clean.match(/cardiaca media\s+(\d{2,3})\s*lpm/)?.[1] || '';
    const kcal = clean.match(/(\d+)\s*kcal\s+(\d+)\s*kcal/);
    if (kcal) details.push(kcal[1]+' kcal activas',kcal[2]+' kcal totales');
    const pace = clean.match(/(\d+)['′:]\s*(\d{2})["″]*\s*\/km/);
    if (pace) details.push('Ritmo del reloj '+pace[1]+':'+pace[2]+' /km');
  }
  if (!(meters > 0 && meters <= 100000 && time)) return null;
  const climb = clean.match(/desnivel(?: ritmo medio)?[^\d]*?(\d+)\s*m\b/);
  if (climb) details.push(climb[1]+' m de desnivel');
  if (strava) {
    const kcal = clean.match(/(\d+)\s*kcal/);
    if (kcal) details.push(kcal[1]+' kcal');
  }
  const stamp = clean.match(/\b(\d{1,2}) (?:de )?([a-z]{3})[a-z]* (?:de )?(\d{4})\b/);
  if (stamp) {
    const month = 'ene feb mar abr may jun jul ago sep oct nov dic'.split(' ').indexOf(stamp[2])+1;
    if (month) date = stamp[3]+'-'+String(month).padStart(2,'0')+'-'+stamp[1].padStart(2,'0');
  }
  return {type:'Resumen',meters,time,bpm,date,details:details.join(' · ')};
}


function attachReader(form, container) {
  const box = form.querySelector('.ocr');
  const status = box.querySelector('[role=status]');
  const fields = box.querySelector('textarea');
  const review = box.querySelector('details');

  const seen = new Set();
  let active;
  const isImage = file => file.type.startsWith('image/') || /\.(heic|png|jpe?g|webp)$/i.test(file.name);
  const rowsFromScan = () => [...container.querySelectorAll('[data-scan]')];
  function appendRows(text) {
    const summary = readSummary(text);
    const {rows, skipped} = summary ? {rows:[summary],skipped:[]} : readSplits(text);
    if (summary?.date && !form.dataset.id && !container.children.length && !form.elements.date.dataset.edited) {
      const field = form.elements.date;
      const previous = field.value;
      field.value = summary.date;
      if (!field.value) field.value = previous;
    }
    for (const data of rows) {
      addInterval(container, data);
      const line = container.lastElementChild;
      line.dataset.scan = 'true';
      if (data.raw) line.append(el('small',data.raw,'source-row'));
    }
    if (skipped.length) review.open = true;
    showEfforts();
    return rows.length;
  }
  function advice() {
    const n = [...container.querySelectorAll('select')].filter(s=>s.value==='Resumen').length;
    if (n>1) return 'Hay varios resúmenes. Guarda cada actividad en una ficha distinta.';
    if (n) return 'Resumen detectado. Comprueba la fecha y las cifras. Para comparar series añade la tabla de parciales.';
    return '';
  }
  function propose(text) {
    rowsFromScan().forEach(line=>line.remove());
    const count = text.split(/\n---\n/).reduce((n,part)=>n+appendRows(part),0);
    status.textContent = advice() || (count ?
      count+' tramos detectados. Revisa los valores con la captura antes de guardar.' + (review.open ? ' Hay filas dudosas en el texto leído.' : '') :
      'No se encontró una tabla con tiempos y distancias. Recorta la captura para incluir los parciales y sus encabezados o pega el texto reconocido.');
    review.open = true;
  }
  box.querySelector('button').onclick = () => propose(fields.value);
  const preview = el('div',null,'ocr-summary');
  box.append(preview);
  function showEfforts() {
    const all = [...container.children].map(line => {
      const [type,meters,time] = line.querySelectorAll('select,input');
      if (!time.value || !time.validity.valid || !meters.validity.valid) return null;
      const seconds = time.value.replace(',', '.').split(':').reduce((n,v)=>n*60+Number(v),0);
      return {type:type.value,meters:meters.valueAsNumber,seconds};
    }).filter(row => row?.seconds > 0 && row.meters > 0);
    preview.replaceChildren();
    const summary = all.filter(r=>r.type==='Resumen');
    if (summary.length>1) return;
    const rows = summary.length ? summary : all.filter(r=>r.type==='Serie');
    if (!rows.length) return;
    const total = rows.reduce((n,r)=>n+r.meters,0);
    const seconds = rows.reduce((n,r)=>n+r.seconds,0);
    const best = rows.reduce((a,b)=>a.seconds/a.meters <= b.seconds/b.meters ? a : b);
    for (const [label, result] of summary.length ? [['Distancia',fmt(total/1000)+' km'],['Tiempo',duration(seconds)],['Ritmo calculado',pace(seconds,total)]] : [['Trabajo',fmt(total)+' m'],['Ritmo de series',pace(seconds,total)],['Mejor serie',pace(best.seconds,best.meters)]]) {
      const cell = el('div');
      cell.append(el('small',label),el('strong',result));
      preview.append(cell);
    }
  }
  container.addEventListener('input',showEfforts);
  container.addEventListener('click',ev=>{ if (ev.target.tagName === 'BUTTON') showEfforts(); });
  const identity = file => [file.name,file.size,file.lastModified].join(':');
  function clear() {
    active = null;
    fields.value = status.textContent = '';
    delete form.elements.date.dataset.edited;
    seen.clear();
    preview.replaceChildren();
    review.open = false;
  }
  async function process(files) {
    const token = active = {};
    const failed = [];
    let added = 0;
    const images = files.filter(isImage);
    if (!images.length) return;
    for (const [i,file] of images.entries()) {
      if (seen.has(identity(file))) continue;
      status.textContent = 'Leyendo captura ' + (i+1) + ' de ' + images.length + ' en el dispositivo…';
      try {
        const text = await readScreenshot(file);
        if (token !== active) return;
        fields.value += (fields.value ? '\n---\n' : '') + text;
        seen.add(identity(file));
        added += appendRows(text);
      } catch {
        if (token !== active) return;
        failed.push(file.name);
      }
    }
    if (token !== active) return;
    if (!added || failed.length) review.open = true;
    const caution = review.open && added ? ' Hay posibles filas sin interpretar. Comprueba el texto leído.' : '';
    status.textContent = (advice() || (added ? added + ' tramos leídos. Revisa las filas y elimina solapamientos antes de guardar.' :
      'Sin filas nuevas. Usa una captura de parciales con distancia y tiempo visibles. También puedes pegar el texto de la imagen.')) +
      caution + (failed.length ? ' No se pudo leer: ' + failed.join(', ') + '. Prueba PNG o JPG, o usa Texto en Vivo del Mac.' : '');
  }
  return {clear, process, isImage};
}

function library(run) {
  const root = $(run ? 'run-library' : 'diet-library');
  const kind = run ? 'run' : 'diet';
  const empty = run ? 'Guarda tu primer recorrido' : 'Añade tu primera dieta';
  root.innerHTML = `<div class="library-tools"><select aria-label="Historial de fichas"></select><button class="primary" type="button">${run ? '+ Nueva sesión' : '+ Nueva dieta'}</button></div>
    <form class="panel studio">
      <div class="pair"><label>Nombre<input name="title" maxlength="120" placeholder="${run?'Ej. Series en pista':'Ej. Menú de primavera'}"></label>
      <label>Fecha<input type="date" name="date" required></label></div>
      <label>${run ? 'Ruta, capturas o documentos' : 'PDF, fotografías o texto'}<input type="file" name="files" multiple accept="image/*,.heic,.pdf,.txt${run?',.gpx,.tcx':''}"></label>
      ${run ? `<div class="pair"><label>Actividad<select name="sport"><option>Salida</option><option>Caminata</option><option>Carrera</option><option>Fuerza</option><option value="ignore">Excluir del plan</option></select></label>
      <label>Esfuerzo<select name="effort"><option value="">Sin valorar</option><option value="easy">Cómodo y recuperado</option><option value="normal">Controlado</option><option value="hard">Demasiado exigente</option></select></label></div>
      <small>El entrenador usa sesiones recientes. Excluye rutas previstas y ejemplos. Marca la actividad para comparar salidas del mismo tipo.</small>` : ''}
      <div class="uploads"></div>
      <label>${run ? 'Notas del entrenamiento' : 'Texto de la dieta'}<textarea rows="4" name="notes" placeholder="${run?'Sensaciones, terreno, indicaciones…':'Pega o escribe aquí el plan de alimentación…'}"></textarea></label>
      ${run ? `<div class="ocr">
        <p>Adjunta una captura de <strong>Strava, Garmin Connect o Apple Fitness</strong>. Usa una ficha por actividad. El resumen aporta los totales y la tabla de vueltas permite comparar series. También puedes pegar la imagen con ⌘V. Para el mapa, usa GPX o TCX.</p>
        <small>La lectura es local. Con el HTML personal funciona sin conexión. Revisa las filas de tiempo y distancia, especialmente las que se repiten entre dos capturas.</small>
        <p class="ocr-status" role="status" aria-live="polite"></p>
        <details><summary>Revisar texto leído o pegar una tabla</summary>
          <label>Texto de la captura<textarea rows="6" placeholder="Serie 1   0,40 km   1:48   4:30 /km"></textarea></label>
          <button type="button">Leer resumen o series</button>
          <p>Se reemplazan las filas detectadas y se conservan las manuales. Las distancias sin unidad necesitan el encabezado en km o m.</p>
        </details>
      </div>
      <details><summary>Introducir una ruta por coordenadas</summary>
      <label>Latitud y longitud en grados, una pareja por línea<textarea rows="3" name="coords" placeholder="40.4168, -3.7038&#10;40.4180, -3.7020"></textarea></label></details>
      <h3>Series y recuperaciones</h3><p class="muted">Tiempo en min:seg o h:min:seg. Ejemplo: 400 m en 1:45. Incluye las pausas para calcular el tiempo total.</p>
      <div class="intervals"></div><button type="button" class="more">+ Añadir tramo</button>` : ''}
      <div class="actions"><button class="primary">Guardar ${run?'y analizar':'dieta'}</button><button type="button" class="cancel">Cancelar</button></div>
    </form>
    <p role="status" class="feedback"></p><article class="panel result"></article>
    <p class="muted">Solo en este navegador · Guarda los originales en tu carpeta privada. Borrar los datos del navegador borra estas fichas.</p>`;
  const find = sel => root.querySelector(sel);
  const form = find('form'), picker = find('select'), result = find('.result'), message = find('.feedback');
  const field = name => form.elements.namedItem(name);
  const submit = form.querySelector('button.primary');
  const reader = run ? attachReader(form,find('.intervals')) : null;
  let useRouteDate = false, importBatch;
  field('date').oninput = () => { field('date').dataset.edited = 'true'; useRouteDate = false; };
  let entries = [], current, pending = [], urls = [];
  const create = root.querySelector('.primary');
  function display(item) {
    importBatch = null;
    reader?.clear();
    current = item;
    urls.forEach(url=>URL.revokeObjectURL(url));
    urls = [];
    form.hidden = true;
    create.hidden = false;
    picker.hidden = !item;
    result.replaceChildren();
    if (!item) {
      result.append(el('h3',empty),el('p',run?'Importa un GPX o TCX, adjunta una captura o escribe tus tiempos por serie.':'Conserva distintas versiones de tu menú por fecha.'));
      return;
    }
    picker.value = item.id;
    const actions = el('div',null,'actions');
    const edit = el('button','Editar');
    const remove = el('button','Eliminar');
    edit.onclick = () => start(item);
    remove.onclick = async () => {
      if (!confirm('¿Eliminar esta ficha y sus adjuntos del navegador?')) return;
      try {
        await archive('delete',item.id);
        entries = entries.filter(row=>row.id !== item.id);
        refresh();
      } catch { message.textContent = 'No se pudo eliminar la ficha.'; }
    };
    actions.append(edit,remove);
    result.append(el('small',item.date),el('h3',item.title), actions);
    if (item.notes) result.append(el('p',item.notes,'free-text'));
    if (run) result.append(report(item));
    for (const file of item.files) {
      const url = URL.createObjectURL(file);
      urls.push(url);
      result.append(showDocument(file,url));
    }
  }
  function refresh(id) {
    if (run) { trainingFiles = entries; notifyCoach(); }
    entries.sort((a,b)=>b.date.localeCompare(a.date) || b.saved-a.saved);
    picker.replaceChildren(...entries.map(row=>new Option(row.date+' · '+row.title, row.id)));
    display(entries.find(x=>x.id===id) || entries[0]);
  }
  function uploads() {
    const box = find('.uploads');
    box.replaceChildren();
    pending.forEach((file,i)=>{
      const row = el('div',file.name+' ');
      const remove = el('button','Quitar');
      remove.type = 'button';
      remove.onclick = () => {pending.splice(i,1); uploads();};
      row.append(remove);
      if (reader?.isImage(file)) {
        const image = new Image();
        image.className = 'ocr-preview';
        image.alt = file.name;
        const url = URL.createObjectURL(file);
        image.onload = image.onerror = () => URL.revokeObjectURL(url);
        image.src = url;
        row.append(image);
      }
      box.append(row);
    });
  }
  function start(item, fromHistory) {
    if (form.inert) return;
    importBatch = null;
    field('files').disabled = false;
    find('.uploads').inert = false;
    submit.disabled = false;
    useRouteDate = !item && !fromHistory;
    reader?.clear();
    form.reset();
    form.dataset.id = item?.id || '';
    field('title').value = item?.title || '';
    field('notes').value = item?.notes || '';
    field('date').value = item?.date || localDay();
    if (fromHistory) {
      field('title').value = fromHistory.sport + ' · ' + fromHistory.source;
      field('date').value = localDay(new Date(fromHistory.timestamp));
      field('notes').value = 'Sesión importada · ' + duration(fromHistory.seconds) +
        (fromHistory.meters ? ' · ' + fmt(fromHistory.meters) + ' m' : '') +
        (fromHistory.bpm ? ' · ' + Math.round(fromHistory.bpm) + ' lpm' : '');
    }
    pending = [...(item?.files || [])];
    uploads();
    if (run) {
      field('sport').value = item?.sport || fromHistory?.sport || 'Salida';
      if (!field('sport').value) field('sport').value = 'ignore';
      field('effort').value = item?.effort || '';
      field('coords').value = item?.coords || '';
      find('.intervals').replaceChildren();
      for (const row of item?.intervals || []) addInterval(find('.intervals'),row);
    }
    form.hidden = false;
    create.hidden = picker.hidden = result.hidden = true;
    message.textContent = '';
    field('title').focus();
  }
  if (run) openWorkout = workout => start(null,workout);
  if (run) find('.more').onclick = () => addInterval(find('.intervals'));
  field('files').onchange = async () => {
    await importFiles([...field('files').files]);
  };
  async function importFiles(files) {
    field('files').value = '';
    importBatch = files;
    submit.disabled = true;
    field('files').disabled = true;
    try {
      for (const file of files) {
        if (/\.txt$/i.test(file.name)) {
          const text = await file.text();
          if (importBatch !== files) return;
          field('notes').value += '\n' + text;
        } else pending.push(file);
      }
      uploads();
      if (reader) {
        find('.uploads').inert = true;
        await reader.process(files);
      }
    } catch {
      if (importBatch === files) message.textContent = 'No se pudo leer el archivo de texto.';
    } finally {
      if (importBatch === files) {
        importBatch = null;
        find('.uploads').inert = false;
        submit.disabled = false;
        field('files').disabled = false;
      }
    }
  };
  if (run) document.addEventListener('paste',event=>{
    if (form.hidden || importBatch || form.inert || root.closest('section').hidden) return;
    const images = [...event.clipboardData.files].filter(reader.isImage);
    if (images.length) {
      event.preventDefault();
      importFiles(images);
    }
  });
  picker.onchange = () => display(entries.find(x=>x.id===picker.value));
  create.onclick = () => start();
  find('.cancel').onclick = () => {result.hidden = false; display(current); message.textContent = '';};
  form.onsubmit = async ev => {
    ev.preventDefault();
    if (submit.disabled) return;
    form.inert = true;
    find('.cancel').disabled = true;
    submit.disabled = true;
    try {
      const entry = { id: form.dataset.id || crypto.randomUUID(), kind, date: field('date').value,
        title: field('title').value.trim() || pending[0]?.name || (run?'Entrenamiento':'Dieta'),
        notes:field('notes').value.trim(), files:pending, saved:Date.now() };
      if (run) {
        entry.sport = field('sport').value;
        entry.effort = field('effort').value;
        entry.intervals = [...find('.intervals').children].map(line=>{
          const [kind,meters,time,bpm] = line.querySelectorAll('select,input');
          const seconds = time.value.replace(',', '.').split(':').reduce((n,v)=>n*60+Number(v),0);
          if (!(seconds > 0 && seconds < 86400)) throw Error('Revisa el tiempo de cada serie.');
          return { type:kind.value, details:kind.value==='Resumen' ? line.dataset.details : undefined, meters:meters.valueAsNumber, time:time.value, seconds, bpm:bpm.valueAsNumber || null };
        });
        const summaries = entry.intervals.filter(r=>r.type==='Resumen');
        if (summaries.length>1) throw Error('Guarda cada resumen en una ficha distinta para no sumar actividades.');
        if (summaries.length && !summaries[0].meters) throw Error('Revisa la distancia total.');
        entry.coords = field('coords').value.trim();
        const gps = pending.filter(f=>/\.(gpx|tcx)$/i.test(f.name));
        if (gps.length + Number(!!entry.coords) > 1) throw Error('Usa un solo trazado por ficha.');
        if (gps.length) {
          entry.route = parseRoute(await gps[0].text());
          if (useRouteDate && entry.route.first != null) {
            entry.date = localDay(new Date(entry.route.first));
          }
        }
        if (entry.coords) {
          const points = entry.coords.split(/\n+/).map(line=>{
            const pair = line.trim().split(/[,;\s]+/).map(Number);
            if (/^[,;]|[,;]$/.test(line.trim()) || pair.length!==2 || !(Math.abs(pair[0])<=90 && Math.abs(pair[1])<=180)) throw Error('Revisa las coordenadas del recorrido.');
            return '<rtept lat="'+pair[0]+'" lon="'+pair[1]+'"/>';
          });
          entry.route = parseRoute('<gpx><rte>'+points.join('')+'</rte></gpx>');
        }
      }
      if (entry.intervals?.some(r=>r.type==='Serie' && !r.meters)) throw Error('Indica la distancia de cada serie. Puedes usar 0 m en las recuperaciones.');
      if (!entry.notes && !pending.length && !entry.route && !entry.intervals?.length) throw Error('Añade un archivo, texto o tramos para guardar.');
      if (!entry.date) throw Error('Indica la fecha de la ficha.');
      await archive('put',entry);
      entries = [entry,...entries.filter(x=>x.id!==entry.id)];
      result.hidden = false;
      refresh(entry.id);
      message.textContent = 'Guardado en este navegador.';
    } catch (e) {
      message.textContent = e.name === 'QuotaExceededError' ? 'Espacio insuficiente. Conserva una copia de los archivos.' : e.message;
    } finally {
      form.inert = false;
      find('.cancel').disabled = false;
      submit.disabled = false;
    }
  };
  display();
  archive('getAll').then(items=>{
    entries = items.filter(x=>x.kind===kind);
    if (form.hidden) refresh();
    else if (run) { trainingFiles = entries; notifyCoach(); }
  }).catch(()=>{ message.textContent = 'No se pudo abrir el archivo local. Revisa los permisos de almacenamiento del navegador.'; });
}
let openWorkout;
let trainingFiles = [];
function notifyCoach() {
  const imported = records.map(r=>({...r,date:localDay(new Date(r.timestamp)),saved:r.timestamp}));
  const sessions = trainingFiles.map(item=>{
    const rows = item.intervals || [];
    const summary = rows.find(r=>r.type==='Resumen');
    const total = key => summary?.[key] ?? (rows.length ? rows.reduce((n,r)=>n+r[key],0) : item.route?.[key]);
    return {date:item.date,saved:item.saved,sport:item.sport || 'Salida',effort:item.effort,
      meters:total('meters'),seconds:total('seconds')};
  });
  document.dispatchEvent(new CustomEvent('fitness-history',{detail:[...sessions,...imported]}));
}
setTimeout(notifyCoach,0);
library(true);
library(false);
