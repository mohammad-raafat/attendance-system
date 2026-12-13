/* students.js: student list, quick profile and detail page (doctor) */
'use strict';

const studentStats = (id, codes) => Attendance.stats(Attendance.filter({ studentId: id, courseCodes: codes }));

const studentDetails = (s) => `<div class="details">${[['ID', s.id], ['Email', s.email], ['Department', s.department], ['Level', s.level], ['Group', s.group]]
  .map(([label, value]) => `<div><small>${t(label)}</small><span>${esc(value)}</span></div>`).join('')}</div>`;

const attendanceCards = (s) => `<div class="stats">${statCard('Overall Attendance', pctText(s.percentage), 'chart')}${statCard('Present', s.present, 'check', 'good')}${statCard('Absent', s.absent, 'x', 'bad')}${statCard('Late', s.late, 'clock', 'warn')}${statCard('Total Classes', s.total, 'book')}</div>`;

function showProfileModal(id, codes) {
  const s = Data.student(id);
  openModal({
    title: t('Student profile'),
    body: `<div class="profile-head">${avatar(s, true)}<div><h2>${esc(s.name)}</h2>${pctBadge(studentStats(id, codes).percentage)}</div></div>${studentDetails(s)}`,
    actions: [{ label: 'Close', cls: 'secondary' }, { label: 'View Attendance', onClick: () => { location.hash = `#/student/${id}`; } }]
  });
}

function renderStudents(page) {
  const doctorId = Auth.user.profileId;
  const courses = Data.coursesOfDoctor(doctorId);
  const allCodes = courses.map((c) => c.code);
  const filters = { search: '', courseCode: '', group: '', level: '' };

  page.innerHTML = `${pageHead(t('Students'), t('Statistics cover your courses only.'), `<button type="button" class="btn secondary" data-export>${t('Export CSV')}</button>`)}
    <div class="card">
      <div class="filters" style="margin-bottom:14px">
        ${field('Search', `<input type="search" name="search" placeholder="${t('Name or ID')}">`)}
        ${field('Course', `<select name="courseCode">${options(courseOptions(courses), '', 'All courses')}</select>`)}
        ${field('Group', `<select name="group">${options(Data.groups().map((g) => [g, g]), '', 'All groups')}</select>`)}
        ${field('Level', `<select name="level">${options([[3, 3], [4, 4]], '', 'All levels')}</select>`)}
        <button type="button" class="btn secondary" data-clear>${t('Clear filters')}</button>
      </div><div data-table></div>
    </div>`;

  const rows = () => {
    const q = filters.search.toLowerCase();
    const codes = filters.courseCode ? [filters.courseCode] : allCodes;
    return Data.studentsOfDoctor(doctorId)
      .filter((s) => (!q || s.name.toLowerCase().includes(q) || s.id.includes(q)) &&
        (!filters.group || s.group === filters.group) &&
        (!filters.level || String(s.level) === filters.level) &&
        (!filters.courseCode || Data.course(filters.courseCode).studentIds.includes(s.id)))
      .map((s) => ({ ...s, pct: studentStats(s.id, codes).percentage }));
  };

  const table = dataTable($('[data-table]', page), {
    empty: 'No students match your search.', sort: { index: 1, dir: 1 },
    columns: [
      { label: 'ID', value: (s) => s.id },
      { label: 'Name', value: (s) => s.name, render: (s) => `<span class="person">${avatar(s)}<span>${esc(s.name)}</span></span>` },
      { label: 'Group', value: (s) => s.group },
      { label: 'Level', value: (s) => s.level },
      { label: 'Attendance %', value: (s) => s.pct ?? -1, render: (s) => pctBadge(s.pct) },
      { label: 'Actions', render: (s) => `<span class="actions"><button type="button" class="btn secondary sm" data-profile="${s.id}">${t('View Profile')}</button><button type="button" class="btn sm" data-view="${s.id}">${t('View Attendance')}</button></span>` }
    ]
  });

  page.addEventListener('input', (e) => {
    if (e.target.name in filters) { filters[e.target.name] = e.target.value.trim(); table.update(rows()); }
  });
  page.addEventListener('click', (e) => {
    const profile = e.target.closest('[data-profile]');
    const view = e.target.closest('[data-view]');
    if (profile) showProfileModal(profile.dataset.profile, allCodes);
    if (view) location.hash = `#/student/${view.dataset.view}`;
    if (e.target.closest('[data-clear]')) {
      Object.keys(filters).forEach((k) => { filters[k] = ''; });
      $$('.filters input, .filters select', page).forEach((el) => { el.value = ''; });
      table.update(rows());
    }
    if (e.target.closest('[data-export]')) {
      const list = rows();
      if (!list.length) return toast(t('There is nothing to export.'), 'warning');
      downloadCSV(`students-${todayISO()}.csv`, [['ID', 'Name', 'Email', 'Group', 'Level', 'Attendance %'], ...list.map((s) => [s.id, s.name, s.email, s.group, s.level, s.pct ?? ''])]);
      toast(t('Report exported.'));
    }
  });
  table.update(rows());
}

function renderStudentDetail(page, id) {
  const doctorId = Auth.user.profileId;
  const student = Data.studentsOfDoctor(doctorId).find((s) => s.id === id);
  const back = `<a class="btn secondary" href="#/students">${t('Back')}</a>`;
  if (!student) {
    page.innerHTML = `${pageHead(t('Student profile'), '', back)}<div class="card">${emptyState('No student selected.')}</div>`;
    return;
  }
  const courses = Data.coursesOfDoctor(doctorId).filter((c) => c.studentIds.includes(id));
  page.innerHTML = `${pageHead(t('Student profile'), t('Statistics cover your courses only.'), back)}
    <div class="card"><div class="profile-head">${avatar(student, true)}<div><h2>${esc(student.name)}</h2><p class="muted">${student.id}</p></div></div>${studentDetails(student)}</div>
    <div data-cards></div>
    <div class="card"><div class="card-head"><h2>${t('Attendance by course')}</h2></div>${barChart(courses.map((c) => ({ label: c.code, title: c.name, value: studentStats(id, [c.code]).percentage })))}</div>
    <div class="card"><div class="card-head"><h2>${t('Attendance history')}</h2></div><div data-history></div></div>`;
  $('[data-cards]', page).innerHTML = attendanceCards(studentStats(id, courses.map((c) => c.code)));
  historyView($('[data-history]', page), { mode: 'detail', studentId: id, courses });
}
