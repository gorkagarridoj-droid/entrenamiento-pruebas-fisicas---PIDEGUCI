// Las tres sesiones se hacen en días alternos. Cada par indica minutos de trote y marcha.
const base = [
  [6, 1, 2], [7, 1, 2], [6, 1.5, 2], [6, 1.5, 2],
  [6, 2, 1.5], [5, 3, 2], [4, 4, 2], [4, 4, 2],
  [3, 6, 2], [2, 10, 3], [2, 12, 2], [1, 25, 0],
  [1, 28, 0], [1, 30, 0],
];
// Lunes y miércoles por tiempo; sábado por distancia, con pausas de marcha.
const endurance = [
  [20, 20, 5], [25, 20, 5.5], [25, 20, 6], [20, 20, 5],
  [25, 25, 6.5], [30, 25, 7], [30, 25, 7.5], [25, 20, 6],
  [30, 25, 8], [30, 25, 8.5], [30, 20, 9], [20, 15, 10],
];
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
const options = ['paseo', 'pesas', 'trote', 'giros', 'cardio', 'circuito', 'baseLista', 'fondoListo'];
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

function strength(week, second, home, agility) {
  const easy = week % 4 === 0 || week === 26;
  const sets = week <= 2 || easy ? 1 : 2;
  const exercises = home ? (second ? homeB : homeA) : (second ? gymB : gymA);
  const steps = home
    ? [['Inicio · 5 min', 'Marcha suave en el sitio, movilidad de tobillos y círculos pequeños de hombros. Usa una silla firme y una goma en buen estado.']]
    : [['Bicicleta o elíptica · hasta 20–30 min', 'Solo si ya toleras ese tiempo. Empieza muy suave, mantén una conversación y acorta el cardio si te resta fuerza para las piernas.'],
       ['Máquinas · hasta 50 min con pausas', 'Dedica unos minutos a ajustar los apoyos y ensayar el recorrido sin carga. Termina antes si has completado la ficha.']];
  if (agility) {
    steps.push(['Agilidad opcional · 2 recorridos', 'Sustituye el último ejercicio. En suelo libre y seco, coloca tres conos separados 3 m. Camina en zigzag con giros amplios y vuelve recto. Descansa 2 min entre pasadas. Es práctica técnica, sin crono ni esprint.']);
  }
  const work = agility ? exercises.slice(0, -1) : exercises;
  work.forEach(([name, cue, unilateral], i) => {
    const count = home && i >= 3 ? 1 : sets;
    steps.push([name + ' · ' + count + ' × ' + (week <= 2 || easy ? '8' : '8–12') + (unilateral ? ' por lado' : ''), cue]);
  });
  steps.push(['Vuelta a la calma · 5 min', 'Reduce el ritmo poco a poco con marcha suave. Si necesitas más tiempo, acorta el bloque central.']);
  return {
    title: (home ? 'Casa' : 'Gimnasio') + (second ? ' B · Cadera y cadena posterior' : ' A · Piernas y glúteos'),
    short: (home ? 'Casa' : 'Fuerza') + (second ? ' B' : ' A'),
    guide: (home ? 'Hasta 25 min. Reserva 15 min para los ejercicios. ' : '') +
      'Carga ligera, con varias repeticiones en reserva. Suelta el aire al hacer fuerza. Descansa 90–120 s entre series y ejercicios, o más si lo necesitas. Si falta tiempo, omite los últimos ejercicios.',
    steps,
  };
}

function aerobic(week, slot, walking) {
  const start = ['Inicio · 5–10 min', 'Camina en llano y aumenta el paso gradualmente.'];
  const finish = ['Vuelta a la calma · 5–10 min', 'Camina cada vez más despacio. Incluye estas dos fases en tu límite total de tiempo.'];
  const guide = 'Mantén un esfuerzo cómodo que te permita hablar con frases completas. Respeta el límite pautado aunque falten metros o minutos.';
  let title, short, work;
  if (walking) {
    const minutes = [10, 15, 20, 25, 30][Math.min(week - 1, 4)];
    title = 'Marcha en llano';
    short = 'Marcha';
    work = ['Caminar · hasta ' + minutes + ' min', 'Mantén el paso cómodo. Si ya llegas al límite de duración con el calentamiento y la vuelta a la calma, omite el tramo central.'];
  } else if (week <= base.length) {
    const [times, run, walk] = base[week - 1];
    title = walk ? 'Alternar trote y marcha' : 'Carrera continua suave';
    short = walk ? 'Trote' : 'Continua';
    work = [walk ? times + ' veces · ' + String(run).replace('.', ',') + ' min de trote y ' + String(walk).replace('.', ',') + ' min de marcha' : run + ' min seguidos',
      'En terreno llano, sin buscar marca. Si necesitas caminar, hazlo. Repite esta semana antes de alargar el trote.'];
  } else {
    const [monday, wednesday, km] = endurance[week - base.length - 1];
    if (slot === 2) {
      short = String(km).replace('.', ',') + ' km';
      title = 'Salida larga · ' + short;
      work = ['Hasta ' + short + ' a ritmo cómodo', 'Alterna con marcha cuando haga falta. Elige un recorrido con puntos de regreso y acorta la salida si agotas el tiempo autorizado.'];
    } else if (slot === 1 && week >= 17 && week <= 24 && week % 4 !== 0) {
      short = '2.000 m';
      title = 'Resistencia · 2.000 m';
      work = ['5 vueltas de 400 m o 2 km medidos', 'Primera vuelta muy cómoda, tres vueltas iguales y última sin acelerar. Registra el tiempo al pasar cada vuelta. Termina a los ' + wednesday + ' min aunque falte distancia. Esta sesión sustituye al rodaje del miércoles.'];
    } else {
      short = 'Rodaje';
      title = 'Carrera continua · ' + (slot === 0 ? monday : wednesday) + ' min';
      work = ['Rodaje fácil', 'Mantén un ritmo uniforme, con zancada cómoda. Camina si pierdes la capacidad de conversar.'];
    }
  }
  return { title, short, guide, steps: [start, work, finish] };
}

const weekSelect = get('semana');
const dayButtons = weekdays.map((name, day) => {
  const button = document.createElement('button');
  button.append(document.createElement('span'), document.createElement('strong'));
  button.firstChild.textContent = name;
  button.addEventListener('click', () => {
    selected = day;
    renderCoach();
  });
  get('agenda').append(button);
  return button;
});
let selected = (new Date().getDay() + 6) % 7;
const entry = () => state.log[state.week + '-' + selected] || {};

function walkingOnly() {
  return !state.paseo || !state.trote || !state.baseLista || (state.week > base.length && !state.fondoListo);
}

function getSession(day) {
  const w = state.week;
  if (day === 4 || day === 6) {
    return { title: 'Descanso', short: 'Descanso', guide: 'Deja que se recuperen las piernas. Revisa las notas de la última sesión y prepara el material del próximo día.', steps: [], rest: true };
  }
  if (day === 1 || day === 3) {
    const second = day === 3;
    const home = state.place === 1 || (state.place === 2 && second);
    const agility = w !== 26 && state.circuito && state.giros && state.paseo && second && w >= 5 && w % 4 !== 0;
    const session = strength(w, second, home, agility);
    session.allowed = state.pesas && state.paseo && (home || state.cardio);
    if (agility) session.short += ' + circuito';
    return session;
  }
  const session = aerobic(w, [0, 2, 5].indexOf(day), walkingOnly());
  session.allowed = state.paseo;
  return session;
}

function renderCoach() {
  const w = state.week;
  const walking = walkingOnly();
  const phase = walking ? 'Marcha' : w <= 8 ? 'Caminar y correr' : w <= base.length ? 'Carrera continua' : 'Resistencia';
  get('fase').textContent = phase;
  get('nivel').textContent = !state.paseo ? 'Vista previa · Configura tus actividades antes de entrenar.' :
    walking && w > base.length ? 'Mantén la marcha. Si empiezas a trotar, vuelve a la semana 1. Para trabajar distancias revisa los requisitos de la semana 15.' :
    w === 1 ? 'Empieza con una sola serie por ejercicio. El objetivo es aprender el movimiento.' :
    w === 15 ? 'Primer bloque por distancia. Revisa antes si toleras los 5 km y el tiempo total de la sesión.' :
    'Revisa tu recuperación y la carga anterior antes de avanzar.';
  get('semana-actual').textContent = 'Semana ' + w;
  weekSelect.value = w;
  get('anterior').disabled = w === 1;
  get('posterior').disabled = w === base.length + endurance.length;
  get('enfoque').textContent = (walking
    ? 'Tres salidas a pie. Revisa los requisitos para iniciar el siguiente bloque en «Configurar mi semana».'
    : w <= base.length ? 'Tres salidas suaves. Aumenta el tiempo de trote antes de pensar en el ritmo.'
    : 'Dos rodajes cortos y una salida larga. Prioriza completar la distancia con margen.') +
    (w % 4 === 0 || w === 26 ? ' Semana de descarga en fuerza.' : '') +
    (state.circuito && !(state.giros && state.paseo) ? ' Circuito pendiente de autorización.' : '');
  const sessions = weekdays.map((name, i) => getSession(i));
  let done = 0;
  let planned = 0;
  dayButtons.forEach((button, i) => {
    const session = sessions[i];
    const completed = state.log[w + '-' + i]?.done;
    if (!session.rest && session.allowed) planned++;
    if (completed) done++;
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
  for (const [title, cue] of session.steps) {
    const item = document.createElement('li');
    const heading = document.createElement('strong');
    heading.textContent = title;
    item.append(heading, document.createElement('br'), cue);
    list.append(item);
  }
  get('pasos').replaceChildren(intro, list);
  get('registro').hidden = session.rest;
  get('hecha').checked = !!entry().done;
  get('hecha').parentElement.lastChild.textContent = entry().done && entry().session
    ? ' Completada · ' + entry().session
    : ' Sesión completada';
  get('hecha').disabled = !session.allowed && !entry().done;
  get('apunte').value = entry().note || '';
  const previous = state.log[(w - 1) + '-' + selected];
  get('previa').textContent = previous?.note ? 'Tu nota de la semana anterior · ' + previous.note : '';
  get('balance').textContent = planned && done >= planned
    ? 'Revisa la recuperación antes de cambiar de semana. Si has completado solo una parte del programa, repite el nivel antes de añadir la otra.'
    : 'Puedes volver a cualquier semana para consultar tus registros. El programa solo avanza cuando tú cambias de semana.';
}

for (let i = 1; i <= base.length + endurance.length; i++) {
  weekSelect.add(new Option('Semana ' + i + ' de 26', i));
  const row = get('progresion').insertRow();
  const heading = document.createElement('th');
  heading.scope = 'row';
  heading.textContent = i;
  row.append(heading);
  for (const slot of [0, 1, 2]) {
    const run = aerobic(i, slot, false);
    row.insertCell().textContent = i <= base.length ? run.steps[1][0] : run.title;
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
  state.week = week;
  saveCoach();
  renderCoach();
}
weekSelect.onchange = () => selectWeek(Number(weekSelect.value));
get('anterior').onclick = () => selectWeek(state.week - 1);
get('posterior').onclick = () => selectWeek(state.week + 1);
function recordSession() {
  state.log[state.week + '-' + selected] = {
    done: get('hecha').checked,
    session: entry().done ? entry().session : get('sesion-titulo').textContent,
    note: get('apunte').value,
  };
  saveCoach();
}
get('apunte').oninput = recordSession;
get('hecha').onchange = () => {
  recordSession();
  renderCoach();
};
renderCoach();
