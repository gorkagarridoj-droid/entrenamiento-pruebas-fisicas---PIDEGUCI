const walkingWeeks = 4;
const base = [
  [6, 1, 2], [7, 1, 2], [6, 1.5, 2], [6, 1.5, 2],
  [6, 2, 1.5], [5, 3, 2], [4, 4, 2], [4, 4, 2],
  [3, 6, 2], [2, 10, 3], [2, 12, 2], [1, 25, 0],
  [1, 28, 0], [1, 30, 0],
];
const endurance = [5, 5.5, 6, 6.5, 7, 8, 9, 10];
const gymA = [
  ['Prensa sentada', 'Apoya la espalda y la pelvis. Empuja con todo el pie y mantén las rodillas alineadas, sin bloquearlas.'],
  ['Remo sentado', 'Lleva los codos hacia las costillas. Vuelve despacio sin balancearte.'],
  ['Curl femoral sentado', 'Alinea la rodilla con el eje de la máquina y acerca los talones al asiento.'],
  ['Press de pecho en máquina', 'Ajusta los agarres al pecho y empuja sin despegar la espalda.'],
  ['Abducción de cadera en máquina', 'Abre las rodillas sin impulso y controla la vuelta.'],
  ['Gemelos con apoyo', 'Sube sobre las puntas de ambos pies y baja despacio, con apoyo estable.'],
];
const gymB = [
  ['Sentadilla a banco alto', 'Con un apoyo firme, lleva la cadera atrás, toca el banco y vuelve a ponerte de pie.'],
  ['Jalón al pecho', 'Baja la barra por delante hasta la parte alta del pecho, sin inclinarte hacia atrás.'],
  ['Puente de glúteos', 'Tumbado con las rodillas dobladas, eleva la pelvis sin arquear la espalda. Baja con control.'],
  ['Press de pecho en máquina', 'Empuja al soltar el aire. Mantén los hombros apoyados y relajados.'],
  ['Extensión de rodilla en máquina', 'Alinea el eje con la rodilla. Eleva el rodillo sin dar patadas ni bloquear la articulación.'],
  ['Extensión de cadera de pie', 'Con las manos apoyadas, lleva una pierna atrás sin mover el tronco.', true],
];
const homeA = [
  ['Sentarse y levantarse', 'Apoya la silla contra la pared. Inclina un poco el tronco y empuja el suelo con los pies.'],
  ['Remo con goma', 'Con la goma bien sujeta a un soporte estable, acerca los codos al cuerpo sin encoger los hombros.'],
  ['Puente de glúteos', 'Eleva la pelvis con los pies apoyados y vuelve despacio sin arquear la espalda.'],
  ['Flexión en pared', 'Apoya las manos a la altura del pecho. Acerca el cuerpo en bloque y empuja al soltar el aire.'],
  ['Abducción de pie', 'Con apoyo en la silla, separa una pierna hacia el lado sin inclinar el tronco.', true],
];
const homeB = [
  ['Bisagra de cadera', 'De espaldas a una pared cercana, lleva las caderas atrás hasta tocarla, con rodillas suaves. Vuelve a erguirte.'],
  ['Flexión en pared', 'Mantén el cuerpo recto. Flexiona los codos y vuelve a empujar sin bloquearlos.'],
  ['Media sentadilla con apoyo', 'Sujeta el respaldo de una silla estable, flexiona un poco las rodillas y vuelve a subir.'],
  ['Remo con goma', 'Comprueba el anclaje y tira hacia las costillas. Devuelve las manos despacio.'],
  ['Talones con apoyo', 'Sujeta el respaldo, eleva ambos talones y baja sin rebote.'],
];

const get = id => document.getElementById(id);
const weekdays = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const key = 'gestion-fitness.entrenador.v1';
const options = ['paseo', 'pesas', 'trote', 'giros', 'cardio', 'circuito', 'baseLista', 'fondoListo', 'cinco'];
let state = { week: 1, place: 0, log: {} };
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved && saved.log && Number.isInteger(saved.week) && saved.week >= 1 && saved.week <= 26) state = saved;
} catch {
  get('guardado').textContent = 'No se pudo recuperar el plan local. Puedes consultarlo durante esta sesión.';
}
function saveCoach() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    get('guardado').textContent = '';
  } catch {
    get('guardado').textContent = 'El navegador no pudo guardar los cambios. Se perderán al cerrar la página.';
  }
}

const gymC = [
  ['Sentarse y levantarse', 'Banco alto y estable. Empuja con ambos pies y espira al subir.'],
  ['Remo con apoyo de pecho', 'Mantén el pecho apoyado y acerca los codos a las costillas.'],
  ['Extensión de cadera con apoyo', 'Lleva el talón atrás sin arquear la espalda.', true],
  ['Flexión en pared', 'Acerca el cuerpo en bloque y suelta el aire al empujar.'],
  ['Gemelos con apoyo', 'Con apoyo estable, eleva y baja los talones despacio.'],
];

function finish() {
  return ['Vuelta a la calma · 10 min', 'Camina cada vez más despacio. Conserva este tiempo aunque llegues tarde.'];
}

// Las fotos son portadas o fotogramas públicos de las demostraciones.
const guides = {
  press: ['Ys3DUOTOuSU', 'Prensa horizontal sentada'],
  row: ['NJPIOD3xYQg', 'Remo en polea baja'],
  curl: ['iSX5utHMEdc', 'Curl femoral sentado'],
  chest: ['lRo9zZ7EwpM', 'Press de pecho sentado', 'hqdefault', 'Inglés'],
  hip: ['2JFGxckFNKM', 'Abductores en máquina'],
  calf: ['xDrezw4UkoE', 'Elevación de talones con apoyo'],
  bench: ['l9e14ATc49Y', 'Banco o silla estable'],
  pull: ['eSlKErmf5WU', 'Polea alta con barra'],
  bridge: ['FOE4eoO4nOk', 'Puente en colchoneta', '3'],
  quad: ['tPFdi8GahrU', 'Extensión de rodilla sentada', '2'],
  kick: ['QkV5YiwF9ds', 'Extensión de cadera con apoyo'],
  supported: ['rGeBwjJC8nU', 'Remo con soporte de pecho'],
  wall: ['_ifxX0U-xrM', 'Flexión contra la pared'],
  bike: ['nGtC8pJAbPk', 'Bicicleta reclinada'],
  cross: ['8UjgH8RH608', 'Elíptica'],
  walk: ['EMiuXoBa2qg', 'Marcha en cinta'],
  cones: ['DA_eeIV8COE', 'Recorrido entre conos'],
};

function coachNode(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function guideLink(code) {
  const [id, label, frame = 'hqdefault', language] = guides[code];
  const link = coachNode('a', '');
  link.className = 'exercise-video';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.href = 'https://www.youtube.com/watch?v=' + id;
  const image = new Image();
  image.loading = 'lazy';
  image.referrerPolicy = 'no-referrer';
  image.alt = label;
  image.onerror = () => { image.hidden = true; };
  image.src = 'https://i.ytimg.com/vi/' + id + '/' + frame + '.jpg';
  link.append(image, coachNode('span', label), coachNode('strong', '▶ Ver vídeo' + (language ? ' · ' + language : '') + ' ↗'));
  return link;
}

const sessionNumber = () => (state.week - 1) * 7 + selected;
const kgText = kg => String(kg).replace('.', ',') + ' kg';

function completedSet(row) {
  return row.kg !== '' && row.reps !== '' && Number.isFinite(Number(row.kg)) &&
    Number(row.kg) >= 0 && Number.isInteger(Number(row.reps)) && Number(row.reps) > 0;
}

function advice(previous, current, limits, target, easy, allowed) {
  const last = previous[0];
  if (!allowed) return 'Vista previa · Confirma tus actividades antes de usar las cargas.';
  if (current.feel === 'stop') return 'Interrumpe la sesión. Consulta antes de retomar el esfuerzo. Ante dolor de pecho, desmayo o dificultad respiratoria intensa, llama al 112.';
  if (current.feel === 'hard') return 'Deja la serie aquí y reduce la carga en la próxima sesión con tu equipo.';
  if (current.rows.some(r => r.kg !== '' && limits.max && Number(r.kg) > Number(limits.max))) return 'Superas el límite indicado. Detente y revisa el peso.';
  if (current.rows.some(r => r.reps !== '' && Number(r.reps) < 8)) return 'No fuerces la repetición. Descansa y revisa el peso antes de seguir.';
  if (!last) return 'Primera referencia · Usa la carga ligera autorizada y anota cada serie.';
  if (last.feel === 'stop') return 'Se registraron síntomas. Revisa la vuelta al ejercicio con tu equipo antes de retomar.';
  if (last.feel === 'hard' || last.rows.some(r => r.reps !== '' && Number(r.reps) < 8)) return 'Revisa la técnica y reduce la carga con tu equipo antes de repetir.';
  if (!last.rows.every(completedSet)) return 'Registro anterior incompleto. Mantén una carga cómoda y autorizada.';
  const kg = Number(last.rows[0].kg);
  if (!kg) return 'Mantén el ejercicio sin carga externa.';
  if (last.rows.some(r => Number(r.kg) !== kg)) return 'Revisa el peso de cada serie anterior antes de repetir. No se promedian las cargas.';
  if (limits.max && kg > Number(limits.max)) return 'La carga anterior supera el máximo indicado. Revisa el ajuste antes de empezar.';
  if (easy || last.light) return 'Sesión ligera · Evita subir el peso. Reduce la carga si lo necesitas.';
  if (current.rows.length > last.rows.length) return 'Añades una serie. Mantén como máximo ' + kgText(kg) + ' si lo toleras.';
  const ready = previous.length === 2 && previous.every(s => !s.light && s.feel === 'easy' && s.rows.length === current.rows.length &&
    s.rows.every(r => completedSet(r) && Number(r.kg) === kg && Number(r.reps) === target));
  if (!ready) return 'Referencia · ' + kgText(kg) + '. Consolida las repeticiones con margen y técnica estable.';
  const next = Math.round((kg + Number(limits.step)) * 100) / 100;
  if (!(Number(limits.step) > 0 && Number(limits.max) > 0 && next > kg)) return 'Objetivo cómodo dos veces. Configura el salto y el tope autorizados para valorar una subida.';
  if (current.rows.some(r => r.kg !== '' && Number(r.kg) !== kg)) return 'Ya has cambiado el peso. Registra la respuesta y evita un segundo incremento.';
  if (next > Number(limits.max)) return 'Mantén ' + kgText(kg) + '. El siguiente incremento supera tu tope.';
  return 'Si sigues recuperado y tienes autorización, valora ' + kgText(next) + ' × 8. Si subes el volumen de carrera, conserva ' + kgText(kg) + '.';
}

function setField(label, value, min, step, update) {
  const wrapper = coachNode('label', label);
  const input = document.createElement('input');
  input.type = 'number';
  input.inputMode = step === 1 ? 'numeric' : 'decimal';
  input.autocomplete = 'off';
  input.min = min;
  input.step = step;
  input.value = value;
  input.oninput = () => update(input.validity.valid ? input.value : '');
  wrapper.append(input);
  return wrapper;
}

function exerciseLog({ code, count, target, unilateral }, allowed) {
  const history = state.lifts?.[code] || {};
  const day = sessionNumber();
  const previous = Object.keys(history).map(Number).filter(n => n < day && history[n].complete)
    .sort((a, b) => b - a).slice(0, 2).map(n => history[n]);
  const current = history[day] || { rows: [], feel: '' };
  const limits = state.limits?.[code] || {};
  const panel = coachNode('div', '');
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', guides[code][1]);
  panel.className = 'lift-log';
  const hint = coachNode('p', '');
  hint.className = 'lift-tip';
  hint.role = 'status';
  const fields = document.createElement('fieldset');
  fields.disabled = !allowed;
  fields.append(coachNode('legend', 'Mis series' + (unilateral ? ' · repeticiones por lado' : '')));
  const easy = target === 8 || selected === 4;
  function refresh() {
    hint.textContent = advice(previous, current, limits, target, easy, allowed);
  }
  function save() {
    state.lifts ??= {};
    state.lifts[code] ??= {};
    current.complete = !!entry().done;
    current.light = easy;
    state.lifts[code][day] = current;
    saveCoach();
    refresh();
  }
  for (let i = 0; i < count; i++) {
    const row = current.rows[i] ??= { kg: '', reps: '' };
    const line = coachNode('div', '');
    line.className = 'lift-row';
    line.setAttribute('role', 'group');
    line.setAttribute('aria-label', 'Serie ' + (i + 1));
    line.append(coachNode('strong', 'Serie ' + (i + 1)),
      setField('kg', row.kg, 0, 0.01, value => { row.kg = value; save(); }),
      setField('Reps', row.reps, 1, 1, value => { row.reps = value; save(); }));
    fields.append(line);
  }
  const feeling = coachNode('select', '');
  for (const [value, label] of [['', 'Valora el ejercicio'], ['easy', 'Cómodo, con margen'], ['normal', 'Esfuerzo controlado'], ['hard', 'Me costó demasiado'], ['stop', 'Molestia o síntomas']]) {
    feeling.add(new Option(label, value));
  }
  feeling.value = current.feel;
  feeling.setAttribute('aria-label', 'Sensaciones');
  feeling.onchange = () => { current.feel = feeling.value; save(); };
  fields.append(feeling);
  if (previous.length) {
    const last = previous[0];
    const summary = last.rows.map(row => (row.kg ? kgText(row.kg) : '—') + ' × ' + (row.reps || '—')).join(' · ');
    panel.append(coachNode('p', 'Última sesión · ' + summary));
  }
  panel.append(fields, hint);
  if (['press', 'row', 'curl', 'chest', 'hip', 'pull', 'quad', 'supported'].includes(code)) {
    const settings = document.createElement('details');
    settings.append(coachNode('summary', 'Incremento y límite de esta máquina'));
    const controls = coachNode('div', '');
    controls.className = 'lift-row';
    for (const [name, label] of [['step', 'Salto (kg)'], ['max', 'Tope (kg)']]) {
      controls.append(setField(label, limits[name] || '', 0.01, 0.01, value => {
        limits[name] = value;
        state.limits ??= {};
        state.limits[code] = limits;
        saveCoach();
        refresh();
      }));
    }
    settings.append(controls);
    panel.append(settings);
  }
  refresh();
  return panel;
}

function strength(week, index, home, agility, lighter) {
  const easy = lighter || week % 4 === 0 || week === 26;
  const sets = week <= 4 || easy || index === 2 ? 1 : 2;
  const exercises = (home ? [homeA, homeB, gymC] : [gymA, gymB, gymC])[index];
  const steps = [['Inicio · 10 min', home ? 'Marcha suave en el sitio y movilidad de tobillos y hombros.' : 'Bici o elíptica suave. Aumenta el paso poco a poco, siempre a ritmo de conversación.']];
  if (!home) steps[0].push({ videos: ['bike', 'cross'] });
  if (agility) steps.push(['Agilidad · 2 pasadas', 'Sustituye el último ejercicio. Camina entre tres conos separados 3 m, con giros amplios. Vuelve recto. Descansa dos minutos. Sin crono.']);
  if (agility && !home) steps.at(-1).push({ videos: ['cones'] });
  const codes = [
    ['press', 'row', 'curl', 'chest', 'hip', 'calf'],
    ['bench', 'pull', 'bridge', 'chest', 'quad', 'kick'],
    ['bench', 'supported', 'kick', 'wall', 'calf'],
  ][index];
  const work = agility ? exercises.slice(0, -1) : exercises;
  work.forEach(([name, cue, unilateral], i) => {
    const count = home || i >= 4 ? 1 : sets;
    const code = codes[i];
    const target = sets === 1 ? 8 : 12;
    const guide = home ? null : { videos: [code], code, count, target, unilateral };
    steps.push([name + ' · ' + count + ' × ' + (target === 8 ? '8' : '8–12') + (unilateral ? ' por lado' : ''), cue, guide]);
  });
  const end = finish();
  if (!home) end.push({ videos: ['walk'] });
  const label = ['A', 'B', 'C'][index];
  return {
    title: (home ? 'Casa' : 'Gimnasio') + ' ' + label + ' · ' + ['Piernas, empuje y remo', 'Cadera, espalda y pecho', 'Cuerpo completo ligero'][index],
    short: (home ? 'Casa' : 'Fuerza') + ' ' + label,
    guide: 'Carga ligera. Reserva varias repeticiones, suelta el aire al hacer fuerza y descansa 90–120 s o más si hace falta. Si se agota el bloque, omite los ejercicios restantes. En casa usa una silla estable y una goma bien anclada.',
    steps: [...steps, end], home, strength: true, lighter,
  };
}

function aerobic(week, long, walking) {
  let short, title, block, minutes;
  const guide = 'En llano, a ritmo de conversación. Respeta el tiempo y esfuerzo autorizados. Si te cuesta hablar, baja el ritmo.';
  if (walking || week <= 4) {
    minutes = [10, 15, 20, 25, 30][Math.min(week - 1, 4)];
    short = 'Marcha';
    title = 'Marcha en llano';
    block = ['Caminar · hasta ' + minutes + ' min', 'Paso cómodo, sin pendiente. Acorta el tramo si lo necesitas.'];
  } else if (week <= 18) {
    const [times, run, walk] = base[week - 5];
    minutes = times * (run + walk);
    short = walk ? 'Trote' : 'Continua';
    title = walk ? 'Alternar trote y marcha' : 'Carrera continua suave';
    const min = n => String(n).replace('.', ',') + ' min';
    block = [walk ? times + ' veces · ' + min(run) + ' de trote y ' + min(walk) + ' de marcha' : min(run) + ' seguidos',
      'Si necesitas andar más tiempo, repite el nivel antes de avanzar. Evita acelerar para terminar.'];
  } else if (long) {
    short = String(endurance[week - 19]).replace('.', ',') + ' km';
    title = 'Salida larga · hasta ' + short;
    minutes = 55;
    block = [title, 'Alterna con marcha. Gira a mitad del tiempo disponible y termina al alcanzar la distancia o el límite de tiempo, lo que ocurra primero.'];
  } else if ([19, 21, 23, 25].includes(week)) {
    short = '2.000 m';
    title = 'Resistencia · 2.000 m';
    minutes = 25;
    block = ['5 vueltas de 400 m · máximo 25 min', 'Primera vuelta muy suave, tres vueltas iguales y última sin acelerar. Anota los parciales. Sin prueba máxima.'];
  } else {
    short = 'Rodaje';
    title = 'Carrera continua suave';
    minutes = week === 26 ? 15 : 20;
    block = [minutes + ' min a ritmo cómodo', 'Camina si necesitas una pausa.'];
  }
  return { title, short, guide, steps: [['Inicio · 10 min', 'Camina suave y aumenta el paso gradualmente.'], block, finish()], minutes };
}

function recovery(optional) {
  return {
    title: optional ? 'Opcional · Paseo o descanso' : 'Recuperación',
    short: optional ? 'Opcional' : 'Recuperar',
    guide: 'Descansa si estás fatigado. Si tienes permiso y te encuentras bien, puedes caminar en llano 10 min muy suaves, 5 min cómodos y 10 min cada vez más despacio. También puedes revisar tus fichas de movilidad. Sin pesas ni series extra.',
    steps: [], rest: true,
  };
}

const clock = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
function timeWindow(day = selected) {
  const start = get('inicio-gym').valueAsNumber / 60000;
  const exit = get('salida-gym').valueAsNumber / 60000;
  const margin = get('margen-gym').valueAsNumber;
  const lunch = day === selected ? get('comida-fin').valueAsNumber / 60000 : NaN;
  const ready = Number.isFinite(lunch) ? lunch + Number(get('cantidad').value) : start;
  const begin = Math.max(start, ready);
  const end = exit - margin;
  const valid = [start, exit, margin].every(Number.isInteger) && exit > start && get('margen-gym').validity.valid;
  return { begin, end, exit, valid, available: valid ? Math.max(0, end - begin) : 0 };
}

function timed(session, day) {
  if (session.rest) return session;
  if (day > 4) {
    session.guide += ' Reserva un máximo de 75 min en total, con los 20 min de inicio y vuelta a la calma incluidos. Acorta el recorrido según tus límites.';
    return session;
  }
  const { begin, end, available } = timeWindow(day);
  if (available < (session.strength ? 35 : 25)) {
    return { short: 'Aplazar', title: 'Aplaza la sesión', guide: 'Falta tiempo para completar el inicio, el trabajo y la vuelta a la calma. Descansa hoy sin juntar dos sesiones mañana.', steps: [], rest: true };
  }
  const extra = !session.lighter && session.strength && !session.home && state.week >= 5 && state.week % 4 !== 0 && state.week !== 26 && available >= 60;
  if (extra) session.steps.splice(1, 0, ['Cardio adicional · 10 min', 'Solo si ya toleras 20 minutos en total. Omítelo si te resta fuerza para las piernas.']);
  const warm = extra ? 20 : 10;
  const cap = session.strength ? (session.home ? 15 : 45) : session.minutes;
  const work = Math.min(available - warm - 10, cap);
  if (!session.strength && work < cap) {
    session.steps[1] = ['Marcha suave · ' + work + ' min', 'Hoy el bloque completo no cabe. Mantén la marcha y repite el nivel en la siguiente salida.'];
    session.short = 'Marcha';
    session.title = 'Marcha corta por tiempo disponible';
  }
  const stop = begin + warm + work;
  session.hours = clock(begin) + ' inicio · ' + clock(begin + warm) + (session.strength ? ' fuerza' : ' bloque central') +
    ' · ' + clock(stop) + ' vuelta a la calma · ' + clock(stop + 10) + ' fin';
  session.guide += ' Bloque central de hasta ' + work + ' min con pausas incluidas. Termina antes de las ' + clock(end) + '.';
  return session;
}
const weekSelect = get('semana');
const dayButtons = weekdays.map((name, day) => {
  const button = document.createElement('button');
  button.append(document.createElement('span'), document.createElement('strong'));
  button.firstChild.textContent = name;
  button.addEventListener('click', () => {
    if (day !== selected) get('comida-fin').value = '';
    selected = day;
    renderCoach();
  });
  get('agenda').append(button);
  return button;
});
let selected = (new Date().getDay() + 6) % 7;
// Las notas del programa anterior siguen disponibles sin contar las sesiones dos veces.
const slotKey = (week, day) => 'laboral-' + week + '-' + day;
const entry = () => state.log[slotKey(state.week, selected)] || {};
const expanded = () => state.week >= 4 && state.cinco;

function walkingOnly() {
  return state.week <= walkingWeeks || !expanded() || !state.paseo || !state.trote || !state.baseLista || (state.week > 18 && !state.fondoListo);
}

let recent = [];
document.addEventListener('fitness-history', event => {
  const today = new Date();
  const midnight = new Date(today.getFullYear(),today.getMonth(),today.getDate());
  const cutoff = new Date(midnight);
  cutoff.setDate(cutoff.getDate()-20);
  recent = event.detail.filter(r=>{
    const date = new Date(r.date+'T00:00:00');
    return date>=cutoff && date<=midnight && (r.sport==='Fuerza' ||
      (['Salida','Caminata','Carrera'].includes(r.sport) && r.meters>0 && r.seconds>0));
  }).sort((a,b)=>b.date.localeCompare(a.date) || b.saved-a.saved);
  renderCoach();
});

function adapt(day) {
  const week = state.week;
  const saved = state.log[slotKey(week,day)];
  if (saved?.done) return saved.adjustment || {level:week};
  const before = (week-1)*7+day;
  const lifts = Object.values(state.lifts || {}).flatMap(history=>
    Object.entries(history).filter(([n,r])=>r.complete && n<before && before-n<=7));
  const last = Math.max(...lifts.map(([n])=>Number(n)));
  const hardLift = lifts.some(([n,r])=>Number(n)===last && (['hard','stop'].includes(r.feel) ||
    r.rows.some(row=>row.reps!=='' && Number(row.reps)<8)));
  const strength = recent.find(r=>r.sport==='Fuerza');
  const outing = recent.find(r=>r.sport!=='Fuerza');
  const lighter = hardLift || strength?.effort==='hard' || outing?.effort==='hard';
  let level = week;
  if (lighter) level = Math.max(1,Math.min(week-1,4));
  if (outing && (lighter || week!==26)) {
    // Solo acortar. Una salida rápida no acredita tolerancia a un nivel superior.
    const minutes = Math.floor(outing.seconds/60);
    if (lighter || walkingOnly() || outing.sport==='Caminata') {
      if (outing.sport==='Caminata' && !walkingOnly()) level = Math.min(level,4);
      if (minutes<30) level = Math.min(level,Math.max(1,Math.floor(minutes/5)-1));
    } else if (minutes<18) level = Math.min(week,1);
    else if (week<=18) {
      while (level>5 && aerobic(level,false,false).minutes>minutes) level--;
    } else if (outing.sport==='Carrera' && outing.meters<5000) level = 4;
  }
  return {lighter,level,hardLift};
}

function explainAdaptation() {
  const outing = recent.find(r=>r.sport!=='Fuerza');
  const strength = recent.find(r=>r.sport==='Fuerza');
  const text = [];
  if (outing) {
    const pace = r=>Math.round(r.seconds*1000/r.meters);
    const secs = pace(outing);
    text.push(outing.sport+' · '+outing.date+' · '+(outing.meters/1000).toLocaleString('es-ES')+' km · '+Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0')+' min/km.');
    const previous = recent.find(r=>r.sport===outing.sport && r.date<outing.date && Math.abs(r.meters/outing.meters-1)<=0.2);
    if (previous && outing.sport!=='Salida') {
      const diff = secs-pace(previous);
      text.push(diff ? Math.abs(diff)+' s/km '+(diff<0?'más rápido':'más lento')+' que el '+previous.date+'.' : 'Mismo ritmo que el '+previous.date+'.');
    }
  }
  if (strength) text.push('Fuerza · '+strength.date+' · '+(strength.seconds ? Math.round(strength.seconds/60)+' min.' : 'duración sin registrar.'));
  get('trend').textContent = text.join(' ') || 'Guarda una salida con tiempo y distancia o importa un entrenamiento para ver la evolución.';
  const {lighter,level,hardLift} = adapt(selected);
  get('adjustment').textContent = entry().done ? 'Sesión completada. Selecciona un día pendiente para ver los ajustes.' :
    lighter ? (hardLift?'Último registro de pesas exigente o con molestias. ':'Esfuerzo elevado registrado. ')+
      'Propuesta reducida para cuando estés recuperado y autorizado. Una serie de 8 por ejercicio, sin circuito ni cardio extra. Solo marcha. Si hubo síntomas, consulta antes de retomar.' :
    level<state.week ? 'Por la duración o distancia de la última salida, se aplica el nivel '+level+' al cardio. Mantén la fuerza prevista.' :
    'Mantén el nivel previsto. Cada máquina usa tus dos últimos registros completados para proponer la carga dentro de tus límites.';
}

function getSession(day) {
  const w = state.week;
  const {lighter,level} = adapt(day);
  if (state.outside?.[slotKey(w, day)]) return { ...recovery(false), short: 'Ya entrené', guide: 'La sesión de casa o carrera cuenta como trabajo del día. Descansa y evita repetir la carga.' };
  if (day <= 4 && timeWindow(day).available < 25) {
    return { short: 'Aplazar', title: 'Sin tiempo disponible', guide: 'Descansa. No juntes dos sesiones mañana.', steps: [], rest: true };
  }
  if (state.extras?.[state.week] === String(day)) return recovery(true);
  if (state.extras?.[state.week] === 'long' && expanded() && w > 18 && !walkingOnly()) {
    if (day === 5) {
      const run = aerobic(level, true, false);
      run.allowed = state.paseo;
      return run;
    }
    if (day === 3 || day === 4) return recovery(false);
  }
  if (day > 4 || (!expanded() && day % 2)) return recovery(false);
  if (day === 1 || day === 3 || (!expanded() && day === 2)) {
    const run = aerobic(level, day === 3, walkingOnly());
    run.allowed = state.paseo;
    return timed(run, day);
  }
  const index = day === 4 && !expanded() ? 1 : day / 2;
  const home = state.place === 1 || (state.place === 2 && index !== 0);
  const agility = !lighter && index === 1 && state.circuito && state.giros && state.paseo && w >= 5 && w % 4 !== 0 && w !== 26;
  const session = strength(w, index, home, agility, lighter);
  session.allowed = state.pesas && state.paseo && (home || state.cardio);
  if (agility) session.short += ' + circuito';
  return timed(session, day);
}

function renderCoach() {
  const w = state.week;
  get('extra').value = state.extras?.[w] || '';
  const walking = walkingOnly() || adapt(selected).level<=4;
  const schedule = timeWindow();
  get('reloj').textContent = selected > 4 ? 'Fin de semana · Horario libre. Respeta las pausas tras comer.' : !schedule.valid ? 'Revisa el inicio, la salida y el margen.' :
    (schedule.available ? clock(schedule.begin) + '–' + clock(schedule.end) + ' · ' + schedule.available + ' min disponibles' : 'Sin tiempo disponible') + ' · Salida ' + clock(schedule.exit);
  get('hecho-fuera').checked = !!state.outside?.[slotKey(w, selected)];
  get('fase').textContent = walking ? 'Marcha' : w <= 18 ? 'Trote progresivo' : 'Resistencia';
  get('nivel').textContent = !state.paseo ? 'Vista previa · Configura tus actividades antes de entrenar.' :
    w <= 4 ? 'Adaptación · Camina antes de introducir el trote.' :
    walking ? 'Mantén la marcha. Cuando cumplas los requisitos, empieza el trote en la semana 5 y las distancias en la 19.' :
    'Repite el nivel si te cuesta recuperarte. No aumentes carga y distancia a la vez.';
  get('semana-actual').textContent = 'Semana ' + w;
  weekSelect.value = w;
  get('anterior').disabled = w === 1;
  get('posterior').disabled = w === 26;
  get('distribucion').textContent = expanded()
    ? 'Lunes A · Martes cardio · Miércoles B · Jueves cardio · Viernes C ligera.'
    : 'Lunes A · Martes recuperación · Miércoles marcha · Jueves recuperación · Viernes B.';
  get('enfoque').textContent = (w % 4 === 0 || w === 26 ? 'Semana de descarga en fuerza. ' : '') +
    (w >= 4 && !expanded() ? 'Mantén tres días hasta tolerarlos y tener autorización para ampliar. ' : '') +
    (state.circuito && !(state.giros && state.paseo) ? 'Circuito pendiente de autorización.' : '');
  if (state.extras?.[state.week] === 'long') {
    get('distribucion').textContent += expanded() && w > 18 && !walking
      ? ' Esta semana descansan jueves y viernes. La distancia del jueves pasa al sábado, sin horario laboral.'
      : ' Traslado al sábado disponible desde la semana 19 al cumplir los requisitos de distancia.';
  }
  explainAdaptation();
  const sessions = weekdays.map((name, i) => getSession(i));
  let done = 0;
  let planned = 0;
  dayButtons.forEach((button, i) => {
    const session = sessions[i];
    const completed = state.log[slotKey(w, i)]?.done;
    if (!session.rest && session.allowed) planned++;
    if (completed && session.allowed) done++;
    button.lastChild.textContent = (completed ? '✓ ' : '') + session.short;
    button.setAttribute('aria-pressed', String(i === selected));
  });
  get('avance').textContent = done + ' sesiones registradas · ' + planned + ' habilitadas esta semana';
  const session = sessions[selected];
  get('siguiente').textContent = weekdays[selected] + ' · ' + session.short;
  get('bloque').textContent = weekdays[selected] + ' · Semana ' + w + ' de 26';
  get('sesion-titulo').textContent = session.title;
  get('limite').hidden = session.rest || !!session.allowed;
  get('limite').textContent = 'Vista previa. Confirma en «Configurar mi semana» las actividades autorizadas para esta sesión. ' +
    (session.short.startsWith('Fuerza') ? 'El gimnasio incluye bicicleta o elíptica, marcha y fuerza.' : '');
  const intro = document.createElement('p');
  intro.textContent = session.guide;
  const list = document.createElement('ol');
  for (const [title, cue, guide] of session.steps) {
    const item = document.createElement('li');
    const heading = document.createElement('strong');
    heading.textContent = title;
    item.append(heading, document.createElement('br'), cue);
    if (guide) {
      const media = coachNode('div', '');
      media.className = 'exercise-media';
      media.append(...guide.videos.map(guideLink));
      item.append(media);
      if (guide.code) item.append(exerciseLog(guide, session.allowed));
    }
    list.append(item);
  }
  get('guia-series').hidden = !session.strength || session.home;
  get('horas').textContent = session.hours || '';
  get('pasos').replaceChildren(intro, list);
  get('registro').hidden = session.rest;
  get('hecha').checked = !!entry().done;
  get('hecha').parentElement.lastChild.textContent = entry().done && entry().session
    ? ' Completada · ' + entry().session
    : ' Sesión completada';
  get('hecha').disabled = !session.allowed && !entry().done;
  get('apunte').value = entry().note || '';
  const previous = state.log[slotKey(w - 1, selected)];
  get('previa').textContent = previous?.note ? 'Tu nota de la semana anterior · ' + previous.note : '';
  get('balance').textContent = planned && done >= planned
    ? 'Revisa la recuperación antes de cambiar de semana. Si has completado solo una parte del programa, repite el nivel antes de añadir la otra.'
    : 'Puedes volver a cualquier semana para consultar tus registros. El programa solo avanza cuando tú cambias de semana.';
}

for (let i = 1; i <= 26; i++) {
  weekSelect.add(new Option('Semana ' + i + ' de 26', i));
  const row = get('progresion').insertRow();
  const heading = document.createElement('th');
  heading.scope = 'row';
  heading.textContent = i;
  row.append(heading);
  for (const long of [false, true]) {
    const run = aerobic(i, long, false);
    row.insertCell().textContent = i <= 3 && long ? 'Recuperación' : i <= 18 ? run.steps[1][0] : run.title;
  }
}

for (const id of ['inicio-gym', 'salida-gym', 'margen-gym']) {
  const input = get(id);
  input.value = state[id] ?? input.defaultValue;
  input.onchange = () => {
    state[id] = input.value;
    saveCoach();
    renderCoach();
  };
}

get('extra').onchange = () => {
  state.extras ??= {};
  state.extras[state.week] = get('extra').value;
  saveCoach();
  renderCoach();
};
get('cantidad').onchange = renderCoach;
get('comida-fin').onchange = renderCoach;
get('hecho-fuera').onchange = () => {
  state.outside ??= {};
  state.outside[slotKey(state.week, selected)] = get('hecho-fuera').checked;
  saveCoach();
  renderCoach();
};
const old = Object.entries(state.log).filter(([id]) => /^\d+-\d$/.test(id));
if (old.length) {
  get('archivo-anterior').hidden = false;
  for (const [id, record] of old) {
    const [week, day] = id.split('-');
    const line = document.createElement('p');
    line.textContent = 'Semana ' + week + ' · ' + weekdays[day] + ' · ' + (record.done ? '✓ ' : '') + (record.session || '') + ' ' + record.note;
    get('archivo-anterior').append(line);
  }
}
get('ajustes').open = !state.paseo;
get('lugar').selectedIndex = state.place;
for (const id of options) get(id).checked = !!state[id];
get('ajustes').addEventListener('change', () => {
  for (const id of options) state[id] = get(id).checked;
  state.place = get('lugar').selectedIndex;
  saveCoach();
  renderCoach();
});
function selectWeek(week) {
  get('comida-fin').value = '';
  state.week = week;
  saveCoach();
  renderCoach();
}
weekSelect.onchange = () => selectWeek(Number(weekSelect.value));
get('anterior').onclick = () => selectWeek(state.week - 1);
get('posterior').onclick = () => selectWeek(state.week + 1);
function recordSession() {
  state.log[slotKey(state.week, selected)] = {
    adjustment: adapt(selected),
    done: get('hecha').checked,
    session: entry().done ? entry().session : get('sesion-titulo').textContent,
    note: get('apunte').value,
  };
  if (state.lifts) {
    for (const history of Object.values(state.lifts)) {
      const record = history[sessionNumber()];
      if (record) record.complete = get('hecha').checked;
    }
  }
  saveCoach();
}
get('apunte').oninput = recordSession;
get('hecha').onchange = () => {
  recordSession();
  renderCoach();
};
renderCoach();
