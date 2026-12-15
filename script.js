
const SEED = [
  ['Main Library', 'Academic', 'Building A, 2nd Floor', 120, 'Available', 'Air-conditioned, Free Wi-Fi, 8,000+ books, Quiet study area, Printing service', 'Ms. Reyes'],
  ['Computer Laboratory 1', 'Laboratory', 'Building B, Room 101', 40, 'In Use', '40 desktop PCs, Air-conditioned, Projector, Fast internet, UPS backup', 'Mr. Santos'],
  ['Computer Laboratory 2', 'Laboratory', 'Building B, Room 102', 35, 'Available', '35 desktop PCs, Networking lab kit, Smart TV, Air-conditioned', 'Mr. Santos'],
  ['Science Laboratory', 'Laboratory', 'Building C, Room 201', 30, 'Available', 'Microscopes, Lab tables with sinks, Fume hood, Safety shower, First aid kit', 'Mrs. Garcia'],
  ['Gymnasium', 'Sports', 'Back campus', 500, 'Available', 'Basketball and volleyball courts, Bleachers, Sound system, Locker rooms', 'Coach Dela Cruz'],
  ['Auditorium', 'Events', 'Building A, Ground Floor', 300, 'Under Maintenance', 'Stage, Projector and screen, Sound and lighting, Air-conditioned', 'Mr. Lim'],
  ['Cafeteria', 'Services', 'Near main gate', 150, 'Available', 'Food stalls, Dining tables, Handwashing area, Water refilling station', 'Mrs. Tan'],
  ['School Clinic', 'Services', 'Building A, Room 105', 10, 'Available', '2 beds, First aid supplies, Nurse on duty, Medical records cabinet', 'Nurse Flores'],
  ['Guidance Office', 'Administrative', 'Building A, Room 103', 8, 'Available', 'Private counseling room, Student records, Career resources', 'Ms. Ramos'],
  ['Registrar Office', 'Administrative', 'Building A, Room 101', 12, 'Available', 'Records vault, Document printing, Enrollment counters', 'Mr. Villanueva'],
  ['Chapel', 'Events', 'Beside the quadrangle', 80, 'Available', 'Prayer area, Sound system, Ventilated, Open daily', 'Fr. Mercado'],
  ['Faculty Room', 'Administrative', 'Building B, Room 201', 25, 'In Use', 'Teacher workstations, Pantry, Lockers, Wi-Fi, Photocopier', 'Mrs. Aquino'],
  ['Audio-Visual Room', 'Academic', 'Building C, Room 301', 60, 'Available', 'Projector, Surround sound, Tiered seating, Air-conditioned', 'Mr. Lim']
].map((s, i) => ({
  id: i + 1,
  name: s[0],
  category: s[1],
  location: s[2],
  capacity: s[3],
  status: s[4],
  features: s[5],
  incharge: s[6]
}));

const KEY = 'school_facilities_v1';

let mem = null;
let all = [];
let editId = null;
let delId = null;

const $ = id => document.getElementById(id);

const esc = value =>
  String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);

// DATABASE FUNCTIONS

function dbGet() {
  if (mem) return mem;

  try {
    const saved = localStorage.getItem(KEY);

    if (saved) {
      mem = JSON.parse(saved);
      return mem;
    }
  } catch (error) {
    console.error('Database loading error:', error);
  }

  mem = SEED.map(item => ({ ...item }));
  dbSave();

  return mem;
}

function dbSave() {
  try {
    localStorage.setItem(KEY, JSON.stringify(mem));
  } catch (error) {
    console.error('Database saving error:', error);
    throw new Error('Unable to save facility data.');
  }
}

// MINI API

async function api(url, method = 'GET', body) {
  const db = dbGet();
  const id = Number(url.split('/')[3] || 0);

  if (method === 'GET') {
    return db;
  }

  if (method === 'DELETE') {
    mem = db.filter(item => item.id !== id);
    dbSave();
    return { ok: true };
  }

  const facility = {
    name: String(body.name || '').trim().slice(0, 80),
    category: String(body.category || '').trim() || 'General',
    location: String(body.location || '').trim(),
    capacity: Math.max(0, parseInt(body.capacity) || 0),
    status: body.status || 'Available',
    features: String(body.features || '').trim(),
    incharge: String(body.incharge || '').trim()
  };

  if (!facility.name) {
    throw new Error('Name is required');
  }

  if (method === 'POST') {
    facility.id = db.reduce(
      (max, item) => Math.max(max, item.id),
      0
    ) + 1;

    db.push(facility);
  } else if (method === 'PUT') {
    const index = db.findIndex(item => item.id === id);

    if (index === -1) {
      throw new Error('Facility not found');
    }

    db[index] = { ...facility, id };
  }

  dbSave();

  return facility;
}

// NOTIFICATION

function toast(message) {
  const element = $('toast');

  element.textContent = message;
  element.classList.add('on');

  setTimeout(() => {
    element.classList.remove('on');
  }, 2200);
}

// LOAD FACILITIES

async function load() {
  try {
    all = await api('/api/facilities');
  } catch (error) {
    toast('Error: ' + error.message);
    return;
  }

  const categories = [
    ...new Set(all.map(item => item.category))
  ].sort();

  const currentCategory = $('cat').value;

  $('cat').innerHTML =
    '<option value="">All categories</option>' +
    categories.map(category =>
      `<option${category === currentCategory ? ' selected' : ''}>${esc(category)}</option>`
    ).join('');

  $('cats').innerHTML = categories
    .map(category => `<option value="${esc(category)}">`)
    .join('');

  render();
}

// RENDER DASHBOARD

function render() {
  const query = $('q').value.toLowerCase();
  const category = $('cat').value;
  const status = $('st').value;

  const filtered = all.filter(item => {
    const matchesCategory =
      !category || item.category === category;

    const matchesStatus =
      !status || item.status === status;

    const searchable = [
      item.name,
      item.location,
      item.features,
      item.category,
      item.incharge
    ].join(' ').toLowerCase();

    const matchesSearch =
      !query || searchable.includes(query);

    return matchesCategory && matchesStatus && matchesSearch;
  });

  const countStatus = value =>
    all.filter(item => item.status === value).length;

  const totalCapacity = all.reduce(
    (total, item) => total + item.capacity,
    0
  );

  // STATISTICS

  const stats = [
    ['Total facilities', all.length],
    ['Available', countStatus('Available')],
    ['In use', countStatus('In Use')],
    ['Under maintenance', countStatus('Under Maintenance')],
    ['Total capacity', totalCapacity]
  ];

  $('stats').innerHTML = stats
    .map(([label, value]) => `
      <div class="stat">
        <b>${value}</b>
        <span>${label}</span>
      </div>
    `)
    .join('');

  // FACILITY CARDS

  $('grid').innerHTML = filtered.length
    ? filtered.map(item => `
        <article class="card">

          <span class="badge ${item.status.replace(/ /g, '-')}">
            ${esc(item.status)}
          </span>

          <h3>${esc(item.name)}</h3>

          <div class="meta">
            ${esc(item.category)} ·
            ${esc(item.location || 'No location set')}
            <br>
            Capacity: ${item.capacity}
            · In charge: ${esc(item.incharge || 'Not assigned')}
          </div>

          <div class="chips">
            ${item.features
              .split(',')
              .map(feature => feature.trim())
              .filter(Boolean)
              .map(feature => `
                <span class="chip">${esc(feature)}</span>
              `)
              .join('')}
          </div>

          <div class="acts">
            <button class="btn alt sm" data-e="${item.id}">
              Edit
            </button>

            <button class="btn del sm" data-d="${item.id}">
              Delete
            </button>
          </div>

        </article>
      `).join('')
    : `
      <p class="empty">
        No facilities match your search.
        Clear the filters or add a new facility.
      </p>
    `;
}

// OPEN ADD / EDIT FORM

function openForm(facility = null) {
  editId = facility ? facility.id : null;

  $('ft').textContent = facility
    ? 'Edit facility'
    : 'Add facility';

  const elements = $('f').elements;

  const fields = [
    'name',
    'category',
    'capacity',
    'location',
    'status',
    'incharge',
    'features'
  ];

  fields.forEach(field => {
    elements[field].value = facility
      ? facility[field]
      : field === 'capacity'
        ? 0
        : field === 'status'
          ? 'Available'
          : '';
  });

  $('form').showModal();
}

// ADD BUTTON

$('add').onclick = () => openForm();

// CANCEL BUTTON

$('cancel').onclick = () => {
  $('form').close();
};

// FORM SUBMISSION

$('f').onsubmit = async event => {
  event.preventDefault();

  const data = Object.fromEntries(
    new FormData($('f'))
  );

  try {
    await api(
      editId
        ? '/api/facilities/' + editId
        : '/api/facilities',
      editId ? 'PUT' : 'POST',
      data
    );

    $('form').close();

    toast(
      editId
        ? 'Facility updated'
        : 'Facility added'
    );

    await load();

  } catch (error) {
    toast(error.message);
  }
};

// EDIT AND DELETE BUTTONS

$('grid').onclick = event => {
  const button = event.target.closest('button');

  if (!button) return;

  if (button.dataset.e) {
    const facility = all.find(
      item => item.id == button.dataset.e
    );

    if (facility) openForm(facility);
  }

  if (button.dataset.d) {
    delId = Number(button.dataset.d);

    const facility = all.find(
      item => item.id === delId
    );

    if (!facility) return;

    $('dmsg').textContent =
      `Delete "${facility.name}"? This cannot be undone.`;

    $('del').showModal();
  }
};

// CANCEL DELETE

$('dno').onclick = () => {
  $('del').close();
};

// CONFIRM DELETE

$('dyes').onclick = async () => {
  try {
    await api(
      '/api/facilities/' + delId,
      'DELETE'
    );

    toast('Facility deleted');

    await load();

  } catch (error) {
    toast(error.message);
  }

  $('del').close();
};

// SEARCH AND FILTERS

['q', 'cat', 'st'].forEach(id => {
  $(id).addEventListener('input', render);
});

// INITIALIZE APPLICATION

load();
