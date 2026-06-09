// Simple note app storing notes in localStorage
const form = document.getElementById('note-form');
const titleEl = document.getElementById('title');
const contentEl = document.getElementById('content');
const colorEl = document.getElementById('color');
const timeEl = document.getElementById('time');
const notesList = document.getElementById('notes-list');
const noteIdEl = document.getElementById('note-id');
const clearBtn = document.getElementById('clear-btn');

const STORAGE_KEY = 'gestor_notas_v1';

let notes = [];
let reminderTimers = {};

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2,7);
}

function saveNotes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

function loadNotes() {
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    notes = raw ? JSON.parse(raw) : [];
  }catch(e){
    notes = [];
  }
}

function renderNotes(){
  notesList.innerHTML = '';
  if(notes.length === 0){
    notesList.innerHTML = '<p class="small">No hay notas todavía. Crea una arriba.</p>';
    return;
  }

  const visible = applyFilters(notes.slice().reverse());
  if(visible.length === 0){
    notesList.innerHTML = '<p class="small">No hay notas que coincidan con los filtros.</p>';
    return;
  }

  visible.forEach(note => {
    const card = document.createElement('div');
    card.className = 'note-card';
    card.style.borderLeft = `6px solid ${note.color || '#ffd166'}`;
    if(note._highlight) card.classList.add('reminder');

    const title = document.createElement('h3');
    title.textContent = note.title;

    const content = document.createElement('p');
    content.textContent = note.content;

    const meta = document.createElement('div');
    meta.className = 'meta';

    const time = document.createElement('div');
    time.className = 'small';
    time.textContent = note.time || '';

    const controls = document.createElement('div');
    controls.className = 'controls';

    const editBtn = document.createElement('button');
    editBtn.className = 'control-btn';
    editBtn.textContent = 'Editar';
    editBtn.onclick = () => startEdit(note.id);

    const delBtn = document.createElement('button');
    delBtn.className = 'control-btn';
    delBtn.textContent = 'Borrar';
    delBtn.onclick = () => deleteNote(note.id);

    controls.appendChild(editBtn);
    controls.appendChild(delBtn);

    meta.appendChild(time);
    meta.appendChild(controls);

    card.appendChild(title);
    card.appendChild(content);
    card.appendChild(meta);

    notesList.appendChild(card);
  });
}

function addNote(note){
  notes.push(note);
  saveNotes();
  renderNotes();
}

function updateNote(id, patch){
  const i = notes.findIndex(n => n.id === id);
  if(i === -1) return;
  notes[i] = {...notes[i], ...patch};
  saveNotes();
  renderNotes();
}

function deleteNote(id){
  if(!confirm('¿Borrar esta nota?')) return;
  notes = notes.filter(n => n.id !== id);
  saveNotes();
  clearReminder(id);
  renderNotes();
}

function startEdit(id){
  const n = notes.find(x => x.id === id);
  if(!n) return;
  noteIdEl.value = n.id;
  titleEl.value = n.title;
  contentEl.value = n.content;
  colorEl.value = n.color || '#ffd166';
  timeEl.value = n.time || '';
  window.scrollTo({top:0,behavior:'smooth'});
}

// FILTERS & SEARCH
const searchEl = document.getElementById('search');
const filterColorEl = document.getElementById('filter-color');
const filterTimeEl = document.getElementById('filter-time');
const exportBtn = document.getElementById('export-btn');
const importFile = document.getElementById('import-file');

function applyFilters(list){
  const q = searchEl.value.trim().toLowerCase();
  const color = filterColorEl.value;
  const time = filterTimeEl.value;

  return list.filter(n => {
    if(color && n.color !== color) return false;
    if(time && n.time !== time) return false;
    if(q){
      return (n.title && n.title.toLowerCase().includes(q)) || (n.content && n.content.toLowerCase().includes(q));
    }
    return true;
  });
}

searchEl.addEventListener('input', renderNotes);
filterColorEl.addEventListener('change', renderNotes);
filterTimeEl.addEventListener('change', renderNotes);

// EXPORT / IMPORT
exportBtn.addEventListener('click', () => {
  const data = JSON.stringify(notes, null, 2);
  const blob = new Blob([data], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'notas.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

importFile.addEventListener('change', (e) => {
  const f = e.target.files[0];
  if(!f) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try{
      const imported = JSON.parse(ev.target.result);
      if(Array.isArray(imported)){
        // assign ids if missing
        imported.forEach(item => { if(!item.id) item.id = uid(); });
        notes = notes.concat(imported);
        saveNotes();
        setupAllReminders();
        renderNotes();
      }else{
        alert('JSON debe ser un array de notas');
      }
    }catch(err){
      alert('Archivo JSON inválido');
    }
  };
  reader.readAsText(f);
});

// REMINDERS
function scheduleReminder(note){
  clearReminder(note.id);
  if(!note.time) return;
  const now = new Date();
  const [hh,mm] = note.time.split(':').map(Number);
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0);
  // if target is earlier than now, set for next day
  if(target.getTime() <= now.getTime()){
    target.setDate(target.getDate() + 1);
  }
  const delay = target.getTime() - now.getTime();
  const timer = setTimeout(() => triggerReminder(note.id), delay);
  reminderTimers[note.id] = timer;
}

function clearReminder(id){
  if(reminderTimers[id]){
    clearTimeout(reminderTimers[id]);
    delete reminderTimers[id];
  }
}

function setupAllReminders(){
  // clear all
  Object.keys(reminderTimers).forEach(id => clearReminder(id));
  notes.forEach(n => scheduleReminder(n));
}

function triggerReminder(id){
  const n = notes.find(x => x.id === id);
  if(!n) return;
  // flash highlight on card
  n._highlight = true;
  renderNotes();
  // try browser notification
  if(window.Notification && Notification.permission === 'granted'){
    new Notification('Recordatorio: ' + n.title, {body: n.content});
  }else if(window.Notification && Notification.permission !== 'denied'){
    Notification.requestPermission().then(p => {
      if(p === 'granted') new Notification('Recordatorio: ' + n.title, {body: n.content});
    });
  }
  // remove highlight after 30s
  setTimeout(() => { n._highlight = false; renderNotes(); }, 30000);
  // reschedule for next day if it has time
  scheduleReminder(n);
}

// schedule reminders on load
window.addEventListener('load', () => {
  if('Notification' in window && Notification.permission !== 'granted'){
    // ask lazily
    // Notification.requestPermission(); // comment: ask when needed
  }
  setupAllReminders();
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const id = noteIdEl.value;
  const payload = {
    title: titleEl.value.trim(),
    content: contentEl.value.trim(),
    color: colorEl.value,
    time: timeEl.value
  };

  if(!payload.title || !payload.content){
    alert('Título y contenido son obligatorios');
    return;
  }

  if(id){
    updateNote(id, payload);
    noteIdEl.value = '';
  }else{
    addNote({id: uid(), ...payload});
  }

  form.reset();
});

clearBtn.addEventListener('click', () => {
  form.reset();
  noteIdEl.value = '';
});

// init
loadNotes();
renderNotes();
