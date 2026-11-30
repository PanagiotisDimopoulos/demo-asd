/* app.js – Αίθουσες Μελέτης Βιβλιοθήκης
   Όλα τα δεδομένα είναι ψεύτικα. Δεν γίνεται σύνδεση σε server
   και δεν στέλνεται τίποτα πουθενά. */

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

/* ---------- Ψεύτικα δεδομένα ---------- */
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

function isSlotBooked(roomId, dateStr, hour) {
  return bookings.some(function (b) {
    return b.roomId === roomId && b.date === dateStr && hour >= b.start && hour < b.end;
  });
}

/* Πόσες ώρες είναι ελεύθερες εκείνη την ημέρα (για σήμερα, μόνο οι επόμενες ώρες) */
function freeSlots(room, dateStr) {
  const hours = getOpeningHours(dateStr);
  if (!hours) return 0;
  const currentHour = new Date().getHours();
  let count = 0;
  for (let h = hours.open; h < hours.close; h++) {
    if (dateStr === TODAY && h <= currentHour) continue;
    if (isSlotBooked(room.id, dateStr, h)) continue;
    count++;
  }
  return count;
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

/* ---------- Σελίδα 1: λίστα αιθουσών ---------- */
function buildRoomCard(room, dateStr) {
  const li = document.createElement('li');
  li.className = 'room-card';

  const hours = getOpeningHours(dateStr);
  const free = freeSlots(room, dateStr);
  let statusClass;
  let statusText;
  let action = '';

  if (!hours) {
    statusClass = 'status-closed';
    statusText = 'Κλειστή αυτή την ημέρα';
  } else if (free === 0) {
    statusClass = 'status-full';
    statusText = 'Πλήρης – δεν υπάρχει ελεύθερη ώρα';
  } else {
    statusClass = 'status-available';
    statusText = 'Διαθέσιμη – ' + free + (free === 1 ? ' ελεύθερη ώρα' : ' ελεύθερες ώρες');
    action =
      '<a class="button" href="kratisi.html?aithousa=' + room.id + '&amp;hmerominia=' + dateStr + '">' +
      'Κράτηση<span class="visually-hidden"> – ' + roomLabel(room) + '</span></a>';
  }

  li.innerHTML =
    '<img src="' + roomImage(room) + '" width="240" height="120" ' +
    'alt="Σχέδιο της αίθουσας ' + room.name + ': τραπέζι με ' + room.capacity + ' θέσεις">' +
    '<div class="room-body">' +
    '<h3>' + roomLabel(room) + '</h3>' +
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
  const capacityInput = document.getElementById('f-capacity');
  const powerInput = document.getElementById('f-power');
  const projectorInput = document.getElementById('f-projector');

  dateInput.min = TODAY;
  dateInput.defaultValue = TODAY;
  dateInput.value = TODAY;

  function render() {
    const dateStr = dateInput.value || TODAY;
    list.textContent = '';

    if (dateStr < TODAY) {
      count.textContent = 'Η ημερομηνία έχει περάσει. Επίλεξε σημερινή ή μελλοντική ημερομηνία.';
      return;
    }

    const minCapacity = Number(capacityInput.value);
    const matches = rooms.filter(function (r) {
      return r.capacity >= minCapacity &&
        (!powerInput.checked || r.power) &&
        (!projectorInput.checked || r.projector);
    });

    matches.forEach(function (room) {
      list.appendChild(buildRoomCard(room, dateStr));
    });

    if (matches.length === 0) {
      count.textContent = 'Δεν βρέθηκε καμία αίθουσα με αυτά τα φίλτρα. Δοκίμασε να αλλάξεις ή να καθαρίσεις τα φίλτρα.';
    } else if (matches.length === 1) {
      count.textContent = 'Βρέθηκε 1 αίθουσα για ' + formatDate(dateStr) + '.';
    } else {
      count.textContent = 'Βρέθηκαν ' + matches.length + ' αίθουσες για ' + formatDate(dateStr) + '.';
    }
  }

  form.addEventListener('input', render);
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
  const confirmationDetails = document.getElementById('confirmation-details');
  const roomHint = document.getElementById('hint-room');

  const el = {};
  FIELD_IDS.forEach(function (id) {
    el[id] = document.getElementById(id);
  });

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

  /* Προεπιλογές από τη διεύθυνση (π.χ. kratisi.html?aithousa=3) */
  const params = new URLSearchParams(window.location.search);
  const roomParam = params.get('aithousa');
  if (roomParam && rooms.some(function (r) { return String(r.id) === roomParam; })) {
    el.room.value = roomParam;
  }
  const dateParam = params.get('hmerominia');
  if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) && dateParam >= TODAY) {
    el.date.value = dateParam;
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

  /* Η πρώτη ώρα έναρξης μετά την επιλεγμένη όπου χωράει όλη η διάρκεια */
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

  function validate(v) {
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
      } else if (v.room) {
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

  FIELD_IDS.forEach(function (id) {
    const clear = function () {
      clearFieldError(id);
    };
    el[id].addEventListener('input', clear);
    el[id].addEventListener('change', clear);
  });

  form.addEventListener('input', updateSummary);
  form.addEventListener('change', function () {
    updateRoomHint();
    updateSummary();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const values = getValues();
    const errors = validate(values);
    showErrors(errors);
    if (errors.length > 0) return;

    const code = 'ΒΙΒ-' + Math.floor(1000 + Math.random() * 9000);
    renderDetails(confirmationDetails, [['Κωδικός κράτησης', code]].concat(toRows(values)));
    area.hidden = true;
    confirmation.hidden = false;
    confirmation.focus();
  });

  updateRoomHint();
  updateSummary();
}

/* ---------- Εκκίνηση ---------- */
if (document.getElementById('room-list')) initRoomList();
if (document.getElementById('booking-form')) initBookingForm();