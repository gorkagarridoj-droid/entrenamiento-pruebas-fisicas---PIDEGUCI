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
