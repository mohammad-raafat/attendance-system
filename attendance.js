/* attendance.js: calculations, Take Attendance, records and student history */
'use strict';

const AT_RISK = 60;

const Attendance = {
  /* The single place percentages are calculated. Late counts as attended. */
  stats(records) {
    const s = { present: 0, late: 0, absent: 0, total: records.length };
    records.forEach((r) => { s[r.status] += 1; });
    s.attended = s.present + s.late;
    s.percentage = s.total ? Math.round((s.attended / s.total) * 100) : null;
    return s;
  },
  filter({ studentId, courseCode, courseCodes, group, status, date, from, to } = {}) {
    return Data.db.attendanceRecords.filter((r) =>
      (!studentId || r.studentId === studentId) &&
      (!courseCode || r.courseCode === courseCode) &&
      (!courseCodes || courseCodes.includes(r.courseCode)) &&
      (!group || r.group === group) &&
      (!status || r.status === status) &&
      (!date || r.date === date) &&
      (!from || r.date >= from) &&
      (!to || r.date <= to));
  },
  /* One entry per class meeting */
  sessions(records) {
    const map = new Map();
    records.forEach((r) => {
      const key = [r.courseCode, r.group, r.date, r.classType].join('|');
      if (!map.has(key)) map.set(key, { key, courseCode: r.courseCode, group: r.group, date: r.date, time: r.time, classType: r.classType, records: [] });
      map.get(key).records.push(r);
    });
    return [...map.values()].sort((a, b) => b.date.localeCompare(a.date) || a.courseCode.localeCompare(b.courseCode) || a.group.localeCompare(b.group));
  },
  /* Number of distinct meetings (all groups of a lecture count once) */
  classCount(records) { return new Set(records.map((r) => `${r.courseCode}|${r.date}|${r.classType}`)).size; },

  /* marks: { studentId: status } */
  save({ courseCode, group, date, classType, marks }) {
    const course = Data.course(courseCode);
    const percentOf = (sid) => this.stats(this.filter({ studentId: sid, courseCode })).percentage;
    const ids = Object.keys(marks);
    const before = Object.fromEntries(ids.map((id) => [id, percentOf(id)]));
    const byId = new Map(Data.db.attendanceRecords.map((r) => [r.id, r]));
    ids.forEach((sid) => {
      const id = `${courseCode}-${date}-${classType}-${sid}`;
      if (byId.has(id)) byId.get(id).status = marks[sid];
      else Data.db.attendanceRecords.push({ id, studentId: sid, courseCode, group, date, time: course.time, classType, status: marks[sid] });
    });
    Data.notify(course.doctorId, 'Attendance has been saved successfully.', 'records');
    ids.forEach((sid) => {
      const now = percentOf(sid);
      if (now < AT_RISK && (before[sid] === null || before[sid] >= AT_RISK)) {
        Data.notify(course.doctorId, `${Data.student(sid).name} attendance is below ${AT_RISK}% (${courseCode}).`, `student/${sid}`);
        Data.notify(sid, `Your attendance is below ${AT_RISK}% (${courseCode}).`, 'my-attendance');
      }
    });
    return Data.save();
  }
};

const courseOptions = (courses) => courses.map((c) => [c.code, `${c.code} · ${c.name}`]);
const warnStorage = (ok) => { if (!ok) toast(t('Could not save to browser storage. Changes last until you close the page.'), 'warning'); };

/* ================= Doctor: Take Attendance ================= */
function renderTakeAttendance(page, courseParam) {
  const courses = Data.coursesOfDoctor(Auth.user.profileId);
  const state = {
    courseCode: courses.some((c) => c.code === courseParam) ? courseParam : '',
    group: Data.groups()[0], date: todayISO(), classType: 'Lecture',
    marks: {}, selected: new Set(), search: '', dirty: false
  };

  page.innerHTML = `${pageHead(t('Take Attendance'), t('Choose a course, group and date to load the class list.'))}
    <div class="card"><div class="filters">
      ${field('Course', `<select name="courseCode">${options(courseOptions(courses), state.courseCode, 'Select course')}</select>`, 'courseCode')}
      ${field('Group', `<select name="group">${options(Data.groups().map((g) => [g, g]), state.group)}</select>`, 'group')}
      ${field('Date', `<input type="date" name="date" value="${state.date}" max="${todayISO()}">`, 'date')}
      ${field('Class type', `<select name="classType">${options([['Lecture', t('Lecture')], ['Section', t('Section')]], state.classType)}</select>`, 'classType')}
    </div></div>
    <div data-summary class="stats"></div>
    <div class="card" data-roster></div>`;

  const roster = $('[data-roster]', page);
  const classStudents = () => {
    const course = Data.course(state.courseCode);
    return course ? Data.db.students.filter((s) => s.group === state.group && course.studentIds.includes(s.id)) : [];
  };
  const visible = () => {
    const q = state.search.toLowerCase();
    return classStudents().filter((s) => s.name.toLowerCase().includes(q) || s.id.includes(q));
  };
  const existing = () => Attendance.filter({ courseCode: state.courseCode, group: state.group, date: state.date })
    .filter((r) => r.classType === state.classType);

  const drawSummary = () => {
    const students = classStudents();
    const values = students.map((s) => state.marks[s.id]).filter(Boolean);
    const count = (v) => values.filter((m) => m === v).length;
    $('[data-summary]', page).innerHTML = students.length ? statCard('Present', count('present'), 'check', 'good') +
      statCard('Late', count('late'), 'clock', 'warn') + statCard('Absent', count('absent'), 'x', 'bad') +
      statCard('Not marked', students.length - values.length, 'users') : '';
  };

  const drawRows = () => {
    const body = $('[data-rows]', roster);
    const rows = visible();
    body.innerHTML = rows.length ? `<div class="table-wrap"><table class="responsive"><thead><tr>
        <th><label class="check"><input type="checkbox" data-all ${rows.every((s) => state.selected.has(s.id)) ? 'checked' : ''}> ${t('Select all')}</label></th>
        <th>${t('ID')}</th><th>${t('Name')}</th><th>${t('Attendance %')}</th><th>${t('Status')}</th></tr></thead><tbody>
      ${rows.map((s) => `<tr data-id="${s.id}">
        <td data-label=""><input type="checkbox" data-select aria-label="${esc(s.name)}" ${state.selected.has(s.id) ? 'checked' : ''}></td>
        <td data-label="${t('ID')}">${s.id}</td>
        <td data-label="${t('Name')}"><span class="person">${avatar(s)}<span>${esc(s.name)}</span></span></td>
        <td data-label="${t('Attendance %')}">${pctBadge(Attendance.stats(Attendance.filter({ studentId: s.id, courseCode: state.courseCode })).percentage)}</td>
        <td data-label="${t('Status')}"><span class="marks">${['present', 'late', 'absent'].map((v) => `<button type="button" class="mark ${v} ${state.marks[s.id] === v ? 'on' : ''}" data-mark="${v}" aria-pressed="${state.marks[s.id] === v}">${t(STATUS_LABEL[v])}</button>`).join('')}</span></td>
      </tr>`).join('')}</tbody></table></div>` : emptyState('No students match your search.');
  };

  const load = () => {
    state.marks = {};
    state.selected.clear();
    state.dirty = false;
    state.search = '';
    if (!state.courseCode) { roster.innerHTML = emptyState('Choose a course, group and date to load the class list.'); return drawSummary(); }
    if (!classStudents().length) { roster.innerHTML = emptyState('No students in this group for this course.'); return drawSummary(); }
    const saved = existing();
    saved.forEach((r) => { state.marks[r.studentId] = r.status; });
    roster.innerHTML = `${saved.length ? `<p class="badge warn" style="margin-bottom:12px">${t('You are editing a class that was already saved.')}</p>` : ''}
      <div class="card-head">
        <input type="search" data-search placeholder="${t('Name or ID')}" aria-label="${t('Search')}" style="max-width:260px">
        <div class="actions"><button type="button" class="btn secondary sm" data-everyone>${t('Mark all present')}</button>
          <span class="muted small">${t('Selected:')}</span>
          ${['present', 'late', 'absent'].map((v) => `<button type="button" class="btn secondary sm" data-bulk="${v}">${t(STATUS_LABEL[v])}</button>`).join('')}</div>
      </div>
      <div data-rows></div>
      <div class="savebar"><span class="muted small">${t('Late counts as attended.')}</span><button type="button" class="btn" data-save>${icon('check')}${t('Save Attendance')}</button></div>`;
    drawRows();
    drawSummary();
  };

  const changed = () => { state.dirty = true; drawRows(); drawSummary(); };

  const save = () => {
    setError(page, 'courseCode', state.courseCode ? '' : 'This field is required.');
    const dateError = !state.date ? 'Select a date.' : state.date > todayISO() ? 'The date cannot be in the future.' : '';
    setError(page, 'date', dateError);
    if (!state.courseCode) return toast(t('Please fill in all required fields.'), 'error');
    if (dateError) return toast(t(dateError), 'error');
    const students = classStudents();
    const missing = students.filter((s) => !state.marks[s.id]);
    if (missing.length) {
      state.search = '';
      $('[data-search]', roster).value = '';
      drawRows();
      missing.forEach((s) => $(`tr[data-id="${s.id}"]`, roster)?.classList.add('missing'));
      return toast(`${t('Mark every student before saving. Missing:')} ${missing.length}`, 'error');
    }
    const marks = Object.fromEntries(students.map((s) => [s.id, state.marks[s.id]]));
    const ok = Attendance.save({ courseCode: state.courseCode, group: state.group, date: state.date, classType: state.classType, marks });
    load();
    App.updateNotifications();
    toast(t('Attendance saved successfully.'));
    warnStorage(ok);
  };

  // Changing the class would discard unsaved marks, so ask first
  page.addEventListener('change', (e) => {
    const { name, value } = e.target;
    if (name in { courseCode: 1, group: 1, date: 1, classType: 1 }) {
      const apply = () => {
        state[name] = value;
        e.target.value = value;
        setError(page, name, name === 'date' && value > todayISO() ? 'The date cannot be in the future.' : '');
        load();
      };
      if (!state.dirty) return apply();
      e.target.value = state[name];
      confirmModal('Unsaved changes', 'Discard the attendance you have not saved?', 'Discard', apply);
    } else if (e.target.matches('[data-all]')) {
      visible().forEach((s) => (e.target.checked ? state.selected.add(s.id) : state.selected.delete(s.id)));
      drawRows();
    } else if (e.target.matches('[data-select]')) {
      const id = e.target.closest('tr').dataset.id;
      if (e.target.checked) state.selected.add(id); else state.selected.delete(id);
      drawRows();
    }
  });
  page.addEventListener('input', (e) => {
    if (e.target.matches('[data-search]')) { state.search = e.target.value.trim(); drawRows(); }
  });
  page.addEventListener('click', (e) => {
    const mark = e.target.closest('[data-mark]');
    const bulk = e.target.closest('[data-bulk]');
    if (mark) { state.marks[mark.closest('tr').dataset.id] = mark.dataset.mark; changed(); }
    else if (bulk) {
      if (!state.selected.size) return toast(t('No student selected.'), 'error');
      state.selected.forEach((id) => { state.marks[id] = bulk.dataset.bulk; });
      state.selected.clear();
      changed();
    } else if (e.target.closest('[data-everyone]')) { classStudents().forEach((s) => { state.marks[s.id] = 'present'; }); changed(); }
    else if (e.target.closest('[data-save]')) save();
  });

  App.leaveGuard = () => state.dirty;
  load();
}

/* ================= Shared history table ================= */
/* mode: 'doctor' (all records, editable), 'student' (read-only), 'detail' (one student) */
function historyView(container, { mode, studentId, courses }) {
  const codes = courses.map((c) => c.code);
  const isDoctorList = mode === 'doctor';
  const filters = { courseCode: '', status: '', date: '', group: '', search: '' };

  container.innerHTML = `<div class="filters" style="margin-bottom:14px">
      ${isDoctorList ? field('Search', `<input type="search" name="search" placeholder="${t('Name or ID')}">`) : ''}
      ${field('Course', `<select name="courseCode">${options(courseOptions(courses), '', 'All courses')}</select>`)}
      ${isDoctorList ? field('Group', `<select name="group">${options(Data.groups().map((g) => [g, g]), '', 'All groups')}</select>`) : ''}
      ${field('Date', '<input type="date" name="date">')}
      ${field('Status', `<select name="status">${options(Object.entries(STATUS_LABEL).map(([v, l]) => [v, t(l)]), '', 'All statuses')}</select>`)}
      <button type="button" class="btn secondary" data-clear>${t('Clear filters')}</button>
    </div><div data-table></div>`;

  const columns = [{ label: 'Date', value: (r) => `${r.date} ${r.time}`, render: (r) => `<span class="nowrap">${fmtDate(r.date)}</span>` }];
  if (isDoctorList) columns.push({ label: 'Student', value: (r) => Data.student(r.studentId).name, render: (r) => `<a href="#/student/${r.studentId}">${esc(Data.student(r.studentId).name)}</a>` });
  columns.push({ label: 'Course', value: (r) => r.courseCode, render: (r) => `<b>${r.courseCode}</b> <span class="muted">${esc(Data.course(r.courseCode).name)}</span>` });
  if (mode !== 'detail') columns.push({ label: 'Class', value: (r) => t(r.classType) });
  columns.push({ label: 'Status', value: (r) => r.status, render: (r) => statusBadge(r.status) });
  if (mode === 'detail') columns.push({ label: 'Time', value: (r) => r.time });
  if (isDoctorList) columns.push({ label: 'Actions', render: (r) => `<button type="button" class="btn secondary sm" data-edit="${r.id}">${t('Edit')}</button>` });

  const table = dataTable($('[data-table]', container), { columns, empty: 'No attendance records found.', sort: { index: 0, dir: -1 } });
  const rows = () => {
    const q = filters.search.toLowerCase();
    return Attendance.filter({ studentId, courseCodes: codes, courseCode: filters.courseCode, group: filters.group, status: filters.status, date: filters.date })
      .filter((r) => !q || r.studentId.includes(q) || Data.student(r.studentId).name.toLowerCase().includes(q));
  };

  container.addEventListener('input', (e) => {
    if (e.target.name in filters) { filters[e.target.name] = e.target.value.trim(); table.update(rows()); }
  });
  container.addEventListener('click', (e) => {
    if (e.target.closest('[data-clear]')) {
      Object.keys(filters).forEach((k) => { filters[k] = ''; });
      $$('.filters input, .filters select', container).forEach((el) => { el.value = ''; });
      table.update(rows());
    }
    const edit = e.target.closest('[data-edit]');
    if (edit) editRecord(edit.dataset.edit, () => table.refresh(rows()));
  });
  table.update(rows());
  return { rows };
}

function editRecord(id, done) {
  const record = Data.db.attendanceRecords.find((r) => r.id === id);
  openModal({
    title: t('Edit record'),
    body: `<p style="margin-bottom:14px"><b>${esc(Data.student(record.studentId).name)}</b><br><span class="muted">${record.courseCode} · ${fmtDate(record.date)} · ${record.time}</span></p>
      ${field('Status', `<select name="status">${options(Object.entries(STATUS_LABEL).map(([v, l]) => [v, t(l)]), record.status)}</select>`)}`,
    actions: [{ label: 'Cancel', cls: 'secondary' }, { label: 'Save', onClick: (m) => {
      const status = $('[name=status]', m).value;
      if (!STATUS_LABEL[status]) { toast(t('Please fill in all required fields.'), 'error'); return false; }
      record.status = status;
      warnStorage(Data.save());
      done();
      toast(t('Record updated.'));
    } }]
  });
}

function exportRecords(records) {
  if (!records.length) return toast(t('There is nothing to export.'), 'warning');
  downloadCSV(`attendance-records-${todayISO()}.csv`, [['Date', 'Time', 'Student ID', 'Student', 'Course', 'Group', 'Class', 'Status'],
    ...[...records].sort((a, b) => b.date.localeCompare(a.date)).map((r) => [r.date, r.time, r.studentId, Data.student(r.studentId).name, r.courseCode, r.group, r.classType, STATUS_LABEL[r.status]])]);
  toast(t('Report exported.'));
}

function renderRecords(page) {
  page.innerHTML = `${pageHead(t('Attendance Records'), '', `<button type="button" class="btn secondary" data-export>${t('Export CSV')}</button><a class="btn" href="#/attendance">${t('Take Attendance')}</a>`)}<div class="card" data-history></div>`;
  const view = historyView($('[data-history]', page), { mode: 'doctor', courses: Data.coursesOfDoctor(Auth.user.profileId) });
  $('[data-export]', page).onclick = () => exportRecords(view.rows());
}

function renderMyAttendance(page) {
  const id = Auth.user.profileId;
  page.innerHTML = `${pageHead(t('My Attendance'), t('Late counts as attended.'), `<button type="button" class="btn secondary" data-export>${t('Export CSV')}</button>`)}<div class="card" data-history></div>`;
  const view = historyView($('[data-history]', page), { mode: 'student', studentId: id, courses: Data.coursesOfStudent(id) });
  $('[data-export]', page).onclick = () => exportRecords(view.rows());
}
