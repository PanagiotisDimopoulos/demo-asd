/* app.js – Αίθουσες Μελέτης Βιβλιοθήκης
   Όταν ο server (server.py) απαντά, οι αίθουσες και οι κρατήσεις περνούν από το API.
   Όταν δεν απαντά (π.χ. στο GitHub Pages), η σελίδα δουλεύει σε λειτουργία
   επίδειξης, με ψεύτικα δεδομένα μέσα σε αυτό το αρχείο. */

'use strict';

/* ---------- Βοηθητικές συναρτήσεις ημερομηνίας ---------- */
function pad(n) {
  return String(n).padStart(2, '0');
}

function toDateString(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function dateFromString(s) {
  const p = s.split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2]);
}

function addDays(d, n) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

function formatDate(s) {
  return dateFromString(s).toLocaleDateString('el-GR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

const TODAY = toDateString(new Date());

/* Ωράριο: Δευτέρα–Παρασκευή 08:00–22:00, Σάββατο 09:00–17:00, Κυριακή κλειστά */
function getOpeningHours(dateStr) {
  const day = dateFromString(dateStr).getDay();
  if (day === 0) return null;
  if (day === 6) return { open: 9, close: 17 };
  return { open: 8, close: 22 };
}

/* ---------- Ψεύτικα δεδομένα (λειτουργία επίδειξης) ---------- */
const rooms = [
  { id: 1, name: 'Αθηνά', floor: 1, capacity: 4, power: true, projector: false },
  { id: 2, name: 'Ερμής', floor: 1, capacity: 2, power: true, projector: false },
  { id: 3, name: 'Πλάτων', floor: 2, capacity: 6, power: true, projector: true },
  { id: 4, name: 'Αριστοτέλης', floor: 2, capacity: 8, power: true, projector: true },
  { id: 5, name: 'Ιπποκράτης', floor: 3, capacity: 4, power: false, projector: false },
  { id: 6, name: 'Αρχιμήδης', floor: 3, capacity: 10, power: true, projector: true }
];

/* day: 0 = σήμερα, 1 = αύριο. Κάθε κράτηση διαρκεί έως 3 ώρες. */
const bookingTemplates = [
  { roomId: 1, day: 0, start: 10, end: 13 },
  { roomId: 1, day: 0, start: 14, end: 16 },
  { roomId: 2, day: 0, start: 9, end: 11 },
  { roomId: 3, day: 0, start: 12, end: 15 },
  { roomId: 3, day: 1, start: 9, end: 12 },
  { roomId: 4, day: 0, start: 8, end: 11 },
  { roomId: 4, day: 0, start: 11, end: 14 },
  { roomId: 4, day: 0, start: 14, end: 17 },
  { roomId: 4, day: 0, start: 17, end: 20 },
  { roomId: 4, day: 0, start: 20, end: 22 },
  { roomId: 5, day: 1, start: 15, end: 18 },
  { roomId: 6, day: 0, start: 16, end: 19 },
  { roomId: 6, day: 1, start: 10, end: 13 }
];

const bookings = bookingTemplates.map(function (b) {
  return {
    roomId: b.roomId,
    date: toDateString(addDays(new Date(), b.day)),
    start: b.start,
    end: b.end
  };
});

/* ---------- Βοηθητικά για αίθουσες ---------- */
function roomLabel(room) {
  return 'Αίθουσα ' + room.name;
}

function equipmentText(room) {
  const parts = [];
  if (room.power) parts.push('πρίζες');
  if (room.projector) parts.push('προβολέας');
  if (parts.length === 0) return 'Χωρίς πρίζες και προβολέα';
  const text = parts.join(', ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/* Μόνο για τη λειτουργία επίδειξης: υπάρχει ψεύτικη κράτηση αυτή την ώρα; */
function isSlotBooked(roomId, dateStr, hour) {
  return bookings.some(function (b) {
    return b.roomId === roomId && b.date === dateStr && hour >= b.start && hour < b.end;
  });
}

/* Απλό σχέδιο SVG: τραπέζι με τόσες θέσεις όσες η χωρητικότητα */
function roomImage(room) {
  const seats = Math.min(room.capacity, 10);
  const top = Math.ceil(seats / 2);
  const bottom = seats - top;
  let chairs = '';
  for (let i = 0; i < top; i++) {
    chairs += '<circle cx="' + (40 + (160 * (i + 1)) / (top + 1)) + '" cy="26" r="9" fill="#5f6b7a"/>';
  }
  for (let i = 0; i < bottom; i++) {
    chairs += '<circle cx="' + (40 + (160 * (i + 1)) / (bottom + 1)) + '" cy="94" r="9" fill="#5f6b7a"/>';
  }
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120">' +
    '<rect width="240" height="120" fill="#dfe8f3"/>' +
    '<rect x="40" y="40" width="160" height="40" rx="6" fill="#1f3a5f"/>' +
    chairs +
    '</svg>';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

/* Τα δεδομένα από τον server μπαίνουν σε HTML, οπότε "ξεφεύγουμε" τους ειδικούς χαρακτήρες */
function escapeHtml(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(text).replace(/[&<>"']/g, function (c) {
    return map[c];
  });
}

/* Κάνει μια αίθουσα από το API να έχει πάντα τα σωστά πεδία και τύπους */
function normalizeRoom(r) {
  return {
    id: Number(r.id),
    name: String(r.name),
    floor: Number(r.floor),
    capacity: Number(r.capacity),
    power: Boolean(r.power),
    projector: Boolean(r.projector),
    free: r.free === true
  };
}

/* ---------- Επικοινωνία με τον server ---------- */
const API_ROOMS = 'api/rooms';
const API_BOOKINGS = 'api/bookings';
const API_TIMEOUT_MS = 5000;
const DEMO_MESSAGE =
  "Λειτουργία επίδειξης: ο server δεν απαντά, γι' αυτό εμφανίζονται ψεύτικα δεδομένα " +
  'και οι κρατήσεις δεν αποθηκεύονται. Ανανέωσε τη σελίδα για να ξαναδοκιμάσεις.';

/* null = δεν ξέρουμε ακόμα, true = ο server απαντά, false = λειτουργία επίδειξης */
let serverOnline = null;

/* Αλλάζει την κατάσταση και δείχνει ή κρύβει το μήνυμα επίδειξης */
function setServerOnline(online) {
  if (serverOnline === online) return;
  serverOnline = online;
  const notice = document.getElementById('demo-notice');
  if (!notice) return;
  notice.textContent = online ? '' : DEMO_MESSAGE;
  notice.hidden = online;
}

/* Στέλνει αίτημα στον server. Επιστρέφει { ok, status, data } ή null αν ο server
   δεν απαντά (σφάλμα δικτύου, timeout ή απάντηση που δεν είναι JSON, π.χ. 404 του GitHub Pages). */
async function apiRequest(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(function () {
    controller.abort();
  }, API_TIMEOUT_MS);
  try {
    const response = await fetch(url, Object.assign({}, options, { signal: controller.signal }));
    const data = await response.json();
    return { ok: response.ok, status: response.status, data: data };
  } catch (error) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/* Μικρό δοκιμαστικό αίτημα: απαντά ο server; */
async function checkServer() {
  const query = new URLSearchParams({ date: TODAY, time: '08:00' });
  const result = await apiRequest(API_ROOMS + '?' + query.toString());
  return result !== null && result.ok && Array.isArray(result.data);
}

/* Επιστρέφει τις αίθουσες με πεδίο free (true/false) για την ημερομηνία και την ώρα.
   Αν ο server δεν απαντά, χρησιμοποιεί τη λίστα και τις ψεύτικες κρατήσεις του αρχείου. */
async function loadRooms(dateStr, hour) {
  if (serverOnline !== false) {
    const query = new URLSearchParams({ date: dateStr, time: pad(hour) + ':00' });
    const result = await apiRequest(API_ROOMS + '?' + query.toString());
    if (result !== null && result.ok && Array.isArray(result.data)) {
      setServerOnline(true);
      return result.data
        .filter(function (r) {
          return r !== null && typeof r === 'object';
        })
        .map(normalizeRoom);
    }
    setServerOnline(false);
  }

  return rooms.map(function (room) {
    return Object.assign({}, room, { free: !isSlotBooked(room.id, dateStr, hour) });
  });
}

/* ---------- Σελίδα 1: λίστα αιθουσών ---------- */

/* Αν η βιβλιοθήκη είναι κλειστή, επιστρέφει τον λόγο. Αλλιώς null. */
function closedReason(dateStr, hour) {
  const hours = getOpeningHours(dateStr);
  if (!hours) return 'Κλειστή αυτή την ημέρα';
  if (hour < hours.open || hour >= hours.close) {
    return 'Κλειστή αυτή την ώρα (ωράριο ' + pad(hours.open) + ':00–' + pad(hours.close) + ':00)';
  }
  return null;
}

function buildRoomCard(room, dateStr, hour) {
  const li = document.createElement('li');
  li.className = 'room-card';

  const timeText = pad(hour) + ':00';
  const closedText = closedReason(dateStr, hour);
  const label = escapeHtml(roomLabel(room));
  let statusClass;
  let statusText;
  let action = '';

  if (closedText) {
    statusClass = 'status-closed';
    statusText = closedText;
  } else if (!room.free) {
    statusClass = 'status-full';
    statusText = 'Κατειλημμένη στις ' + timeText;
  } else {
    statusClass = 'status-available';
    statusText = 'Διαθέσιμη στις ' + timeText;
    action =
      '<a class="button" href="kratisi.html?aithousa=' + room.id + '&amp;hmerominia=' + dateStr +
      '&amp;ora=' + hour + '">' +
      'Κράτηση<span class="visually-hidden"> – ' + label + '</span></a>';
  }

  li.innerHTML =
    '<img src="' + roomImage(room) + '" width="240" height="120" ' +
    'alt="Σχέδιο της αίθουσας ' + escapeHtml(room.name) + ': τραπέζι με ' + room.capacity + ' θέσεις">' +
    '<div class="room-body">' +
    '<h3>' + label + '</h3>' +
    '<ul class="room-details">' +
    '<li>Όροφος: ' + room.floor + 'ος</li>' +
    '<li>Χωρητικότητα: ' + room.capacity + ' άτομα</li>' +
    '<li>Εξοπλισμός: ' + equipmentText(room).toLowerCase() + '</li>' +
    '</ul>' +
    '<p class="status ' + statusClass + '">' + statusText + '</p>' +
    action +
    '</div>';

  return li;
}

function initRoomList() {
  const list = document.getElementById('room-list');
  const count = document.getElementById('results-count');
  const form = document.getElementById('filters-form');
  const dateInput = document.getElementById('f-date');
  const timeInput = document.getElementById('f-time');
  const capacityInput = document.getElementById('f-capacity');
  const powerInput = document.getElementById('f-power');
  const projectorInput = document.getElementById('f-projector');

  dateInput.min = TODAY;
  dateInput.defaultValue = TODAY;
  dateInput.value = TODAY;

  /* Ώρες 08:00–21:00. Προεπιλογή η επόμενη ώρα (το "Καθαρισμός φίλτρων" επαναφέρει αυτή την τιμή). */
  const defaultHour = Math.min(21, Math.max(8, new Date().getHours() + 1));
  for (let h = 8; h <= 21; h++) {
    timeInput.appendChild(new Option(pad(h) + ':00', String(h), h === defaultHour, h === defaultHour));
  }

  /* Μετρητής αιτημάτων: αν ο χρήστης αλλάξει φίλτρο όσο περιμένουμε τον server,
     αγνοούμε την παλιά απάντηση. */
  let lastRequest = 0;

  async function render() {
    const requestId = ++lastRequest;
    const dateStr = dateInput.value || TODAY;
    const hour = Number(timeInput.value);
    list.textContent = '';

    if (dateStr < TODAY) {
      count.textContent = 'Η ημερομηνία έχει περάσει. Επίλεξε σημερινή ή μελλοντική ημερομηνία.';
      return;
    }
    if (dateStr === TODAY && hour <= new Date().getHours()) {
      count.textContent = 'Η ώρα αυτή έχει ήδη περάσει. Επίλεξε μεταγενέστερη ώρα.';
      return;
    }

    if (serverOnline !== false) count.textContent = 'Φόρτωση αιθουσών…';
    const allRooms = await loadRooms(dateStr, hour);
    if (requestId !== lastRequest) return;

    const minCapacity = Number(capacityInput.value);
    const matches = allRooms.filter(function (r) {
      return r.capacity >= minCapacity &&
        (!powerInput.checked || r.power) &&
        (!projectorInput.checked || r.projector);
    });

    matches.forEach(function (room) {
      list.appendChild(buildRoomCard(room, dateStr, hour));
    });

    if (matches.length === 0) {
      count.textContent = 'Δεν βρέθηκε καμία αίθουσα με αυτά τα φίλτρα. Δοκίμασε να αλλάξεις ή να καθαρίσεις τα φίλτρα.';
    } else {
      const closed = closedReason(dateStr, hour) !== null;
      const freeCount = matches.filter(function (r) {
        return r.free;
      }).length;
      count.textContent =
        (matches.length === 1 ? 'Βρέθηκε 1 αίθουσα' : 'Βρέθηκαν ' + matches.length + ' αίθουσες') +
        ' για ' + formatDate(dateStr) + ' στις ' + pad(hour) + ':00. ' +
        (closed ? 'Η βιβλιοθήκη είναι κλειστή.' : 'Ελεύθερες: ' + freeCount + '.');
    }
  }

  /* Αρκεί το "change": ανανεώνει μία φορά ανά αλλαγή και δεν στέλνει περιττά αιτήματα. */
  form.addEventListener('change', render);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
  });
  form.addEventListener('reset', function () {
    setTimeout(render, 0);
  });

  render();
}

/* ---------- Σελίδα 2: φόρμα κράτησης ---------- */
function initBookingForm() {
  const FIELD_IDS = ['room', 'date', 'start', 'duration', 'people', 'purpose', 'fullname', 'email'];
  const FIELD_LABELS = {
    room: 'Αίθουσα',
    date: 'Ημερομηνία',
    start: 'Ώρα έναρξης',
    duration: 'Διάρκεια',
    people: 'Αριθμός ατόμων',
    purpose: 'Σκοπός',
    fullname: 'Ονοματεπώνυμο',
    email: 'Email πανεπιστημίου'
  };

  const form = document.getElementById('booking-form');
  const area = document.getElementById('booking-area');
  const summaryBox = document.getElementById('error-summary');
  const errorList = document.getElementById('error-list');
  const summaryDetails = document.getElementById('summary-details');
  const confirmation = document.getElementById('confirmation');
  const confirmationNote = document.getElementById('confirmation-note');
  const confirmationDetails = document.getElementById('confirmation-details');
  const roomHint = document.getElementById('hint-room');
  const serverError = document.getElementById('server-error');
  const serverErrorText = document.getElementById('server-error-text');
  const submitButton = form.querySelector('button[type="submit"]');

  const el = {};
  FIELD_IDS.forEach(function (id) {
    el[id] = document.getElementById(id);
  });

  let submitting = false;

  /* Επιλογές που γεμίζουν από τα δεδομένα */
  el.room.appendChild(new Option('Επίλεξε αίθουσα', ''));
  rooms.forEach(function (r) {
    el.room.appendChild(new Option(roomLabel(r), String(r.id)));
  });
  el.start.appendChild(new Option('Επίλεξε ώρα', ''));
  for (let h = 8; h <= 21; h++) {
    el.start.appendChild(new Option(pad(h) + ':00', String(h)));
  }
  el.date.min = TODAY;

  /* Προεπιλογές από τη διεύθυνση (π.χ. kratisi.html?aithousa=3&hmerominia=2026-12-01&ora=10) */
  const params = new URLSearchParams(window.location.search);
  const roomParam = params.get('aithousa');
  if (roomParam && rooms.some(function (r) { return String(r.id) === roomParam; })) {
    el.room.value = roomParam;
  }
  const dateParam = params.get('hmerominia');
  if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) && dateParam >= TODAY) {
    el.date.value = dateParam;
  }
  const hourParam = params.get('ora');
  if (hourParam && /^\d{1,2}$/.test(hourParam) && Number(hourParam) >= 8 && Number(hourParam) <= 21) {
    el.start.value = String(Number(hourParam));
  }

  function getValues() {
    const roomId = el.room.value === '' ? null : Number(el.room.value);
    const peopleRaw = el.people.value.trim();
    return {
      room: rooms.find(function (r) { return r.id === roomId; }) || null,
      date: el.date.value,
      start: el.start.value === '' ? null : Number(el.start.value),
      duration: el.duration.value === '' ? null : Number(el.duration.value),
      people: peopleRaw === '' ? null : Number(peopleRaw),
      purpose: el.purpose.value === '' ? '' : el.purpose.options[el.purpose.selectedIndex].text,
      name: el.fullname.value.trim(),
      email: el.email.value.trim()
    };
  }

  function toRows(v) {
    let time = '';
    if (v.start !== null && v.duration !== null) {
      time = pad(v.start) + ':00 – ' + pad(v.start + v.duration) + ':00';
    } else if (v.start !== null) {
      time = 'Από τις ' + pad(v.start) + ':00';
    }
    return [
      ['Αίθουσα', v.room ? roomLabel(v.room) : ''],
      ['Ημερομηνία', v.date ? formatDate(v.date) : ''],
      ['Ώρα', time],
      ['Διάρκεια', v.duration !== null ? v.duration + (v.duration === 1 ? ' ώρα' : ' ώρες') : ''],
      ['Άτομα', v.people !== null && !Number.isNaN(v.people) ? String(v.people) : ''],
      ['Σκοπός', v.purpose],
      ['Ονοματεπώνυμο', v.name],
      ['Email', v.email]
    ];
  }

  function renderDetails(dl, rows) {
    dl.textContent = '';
    rows.forEach(function (row) {
      const dt = document.createElement('dt');
      dt.textContent = row[0];
      const dd = document.createElement('dd');
      dd.textContent = row[1] || 'Δεν έχει συμπληρωθεί';
      dl.appendChild(dt);
      dl.appendChild(dd);
    });
  }

  function updateSummary() {
    renderDetails(summaryDetails, toRows(getValues()));
  }

  function updateRoomHint() {
    const room = rooms.find(function (r) { return String(r.id) === el.room.value; });
    roomHint.textContent = room
      ? 'Χωρητικότητα: ' + room.capacity + ' άτομα. Όροφος: ' + room.floor + 'ος. Εξοπλισμός: ' +
        equipmentText(room).toLowerCase() + '.'
      : '';
  }

  /* Η πρώτη ώρα έναρξης μετά την επιλεγμένη όπου χωράει όλη η διάρκεια (μόνο στην επίδειξη) */
  function findNextStart(room, dateStr, duration, fromStart, hours) {
    for (let s = fromStart + 1; s + duration <= hours.close; s++) {
      let free = true;
      for (let h = s; h < s + duration; h++) {
        if (isSlotBooked(room.id, dateStr, h)) {
          free = false;
          break;
        }
      }
      if (free) return s;
    }
    return null;
  }

  /* demo = true όταν ο server δεν απαντά. Τότε ελέγχουμε τις διπλοκρατήσεις εδώ,
     αλλιώς τις ελέγχει ο server (απάντηση 409). */
  function validate(v, demo) {
    const errors = [];

    if (!v.room) errors.push(['room', 'Επίλεξε αίθουσα.']);

    let hours = null;
    if (!v.date) {
      errors.push(['date', 'Επίλεξε ημερομηνία.']);
    } else if (v.date < TODAY) {
      errors.push(['date', 'Η ημερομηνία έχει περάσει. Επίλεξε σημερινή ή μελλοντική ημερομηνία.']);
    } else {
      hours = getOpeningHours(v.date);
      if (!hours) {
        errors.push(['date', 'Η βιβλιοθήκη είναι κλειστή τις Κυριακές. Επίλεξε άλλη ημερομηνία.']);
      }
    }

    if (v.start === null) errors.push(['start', 'Επίλεξε ώρα έναρξης.']);
    if (v.duration === null) errors.push(['duration', 'Επίλεξε διάρκεια.']);

    if (v.start !== null && v.duration !== null && hours) {
      if (v.start < hours.open || v.start + v.duration > hours.close) {
        errors.push(['start', 'Η κράτηση πρέπει να είναι μέσα στο ωράριο της ημέρας (' +
          pad(hours.open) + ':00–' + pad(hours.close) + ':00). Δοκίμασε άλλη ώρα ή μικρότερη διάρκεια.']);
      } else if (v.date === TODAY && v.start <= new Date().getHours()) {
        errors.push(['start', 'Η ώρα αυτή έχει ήδη περάσει. Επίλεξε μεταγενέστερη ώρα.']);
      } else if (demo && v.room) {
        let conflict = false;
        for (let h = v.start; h < v.start + v.duration; h++) {
          if (isSlotBooked(v.room.id, v.date, h)) conflict = true;
        }
        if (conflict) {
          const next = findNextStart(v.room, v.date, v.duration, v.start, hours);
          errors.push(['start', 'Η αίθουσα είναι ήδη κρατημένη αυτή την ώρα. ' +
            (next !== null
              ? 'Η επόμενη ελεύθερη ώρα έναρξης είναι ' + pad(next) + ':00.'
              : 'Δεν υπάρχει άλλη ελεύθερη ώρα αυτή την ημέρα για την ίδια διάρκεια.')]);
        }
      }
    }

    if (v.people === null || !Number.isInteger(v.people) || v.people < 1) {
      errors.push(['people', 'Γράψε πόσα άτομα θα έρθουν (τουλάχιστον 1).']);
    } else if (v.room && v.people > v.room.capacity) {
      errors.push(['people', 'Η αίθουσα ' + v.room.name + ' χωράει έως ' + v.room.capacity + ' άτομα.']);
    }

    if (v.purpose === '') {
      errors.push(['purpose', 'Επίλεξε τον σκοπό της κράτησης.']);
    }

    if (v.name.length < 2) {
      errors.push(['fullname', 'Γράψε το ονοματεπώνυμό σου.']);
    }

    if (v.email === '') {
      errors.push(['email', 'Γράψε το email σου.']);
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) {
      errors.push(['email', 'Το email δεν φαίνεται σωστό. Παράδειγμα: onoma@univ.gr.']);
    } else if (!v.email.toLowerCase().endsWith('@univ.gr')) {
      errors.push(['email', 'Χρησιμοποίησε το email του πανεπιστημίου (να τελειώνει σε @univ.gr).']);
    }

    return errors;
  }

  /* Καθαρίζει το λάθος ενός πεδίου (μόνο στο ίδιο το πεδίο) */
  function resetFieldError(id) {
    document.getElementById('err-' + id).textContent = '';
    el[id].removeAttribute('aria-invalid');
  }

  /* Καθαρίζει το λάθος και από τη συγκεντρωτική λίστα */
  function clearFieldError(id) {
    resetFieldError(id);
    const item = errorList.querySelector('li[data-field="' + id + '"]');
    if (item) item.remove();
    if (errorList.children.length === 0) summaryBox.hidden = true;
  }

  function showErrors(errors) {
    FIELD_IDS.forEach(resetFieldError);
    errorList.textContent = '';

    errors.forEach(function (err) {
      const id = err[0];
      const message = err[1];
      document.getElementById('err-' + id).textContent = 'Σφάλμα: ' + message;
      el[id].setAttribute('aria-invalid', 'true');

      const li = document.createElement('li');
      li.setAttribute('data-field', id);
      const a = document.createElement('a');
      a.href = '#' + id;
      a.textContent = FIELD_LABELS[id] + ': ' + message;
      a.addEventListener('click', function (e) {
        e.preventDefault();
        el[id].focus();
      });
      li.appendChild(a);
      errorList.appendChild(li);
    });

    summaryBox.hidden = errors.length === 0;
    if (errors.length > 0) summaryBox.focus();
  }

  /* Μήνυμα του server (π.χ. 400 ή 409) στο κάτω μέρος της φόρμας */
  function showServerError(message) {
    serverErrorText.textContent = message;
    serverError.hidden = false;
    serverError.focus();
  }

  function hideServerError() {
    serverError.hidden = true;
    serverErrorText.textContent = '';
  }

  /* Όσο περιμένουμε τον server, αποτρέπουμε διπλή υποβολή (χωρίς να χάνεται το focus του κουμπιού) */
  function setSubmitting(on) {
    submitting = on;
    submitButton.textContent = on ? 'Γίνεται αποστολή…' : 'Ολοκλήρωση κράτησης';
    if (on) {
      submitButton.setAttribute('aria-disabled', 'true');
    } else {
      submitButton.removeAttribute('aria-disabled');
    }
  }

  function showConfirmation(code, values, demo) {
    confirmationNote.textContent = demo
      ? 'Λειτουργία επίδειξης: ο server δεν απαντά, γι\' αυτό η κράτηση δεν αποθηκεύτηκε πουθενά.'
      : 'Η κράτησή σου αποθηκεύτηκε. Κράτησε τον κωδικό της.';
    renderDetails(confirmationDetails, [['Κωδικός κράτησης', code]].concat(toRows(values)));
    area.hidden = true;
    confirmation.hidden = false;
    confirmation.focus();
  }

  FIELD_IDS.forEach(function (id) {
    const clear = function () {
      clearFieldError(id);
      hideServerError();
    };
    el[id].addEventListener('input', clear);
    el[id].addEventListener('change', clear);
  });

  form.addEventListener('input', updateSummary);
  form.addEventListener('change', function () {
    updateRoomHint();
    updateSummary();
  });

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (submitting) return;
    hideServerError();
    setSubmitting(true);

    try {
      /* Αν είμαστε σε επίδειξη (ή δεν ξέρουμε ακόμα), ξαναδοκιμάζουμε τον server πριν συνεχίσουμε. */
      if (serverOnline !== true) setServerOnline(await checkServer());
      const demo = serverOnline !== true;

      const values = getValues();
      const errors = validate(values, demo);
      showErrors(errors);
      if (errors.length > 0) return;

      if (demo) {
        const demoCode = 'ΒΙΒ-' + Math.floor(1000 + Math.random() * 9000);
        showConfirmation(demoCode, values, true);
        return;
      }

      const result = await apiRequest(API_BOOKINGS, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room: values.room.id,
          date: values.date,
          time: pad(values.start) + ':00',
          name: values.name,
          email: values.email,
          duration: values.duration,
          people: values.people,
          purpose: el.purpose.value
        })
      });

      if (result === null) {
        showServerError('Ο server δεν απαντά αυτή τη στιγμή. Δοκίμασε ξανά σε λίγο.');
      } else if (result.status === 201 && result.data && result.data.code) {
        showConfirmation(result.data.code, values, false);
      } else {
        showServerError(
          result.data && result.data.error
            ? result.data.error
            : 'Η κράτηση δεν ολοκληρώθηκε (κωδικός σφάλματος ' + result.status + ').'
        );
      }
    } finally {
      setSubmitting(false);
    }
  });

  updateRoomHint();
  updateSummary();

  /* Ελέγχουμε από την αρχή αν απαντά ο server, ώστε να φανεί το μήνυμα επίδειξης αν χρειάζεται. */
  checkServer().then(setServerOnline);
}

/* ---------- Εκκίνηση ---------- */
if (document.getElementById('room-list')) initRoomList();
if (document.getElementById('booking-form')) initBookingForm();