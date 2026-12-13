/* courses.js: course cards and course details (doctor) */
'use strict';

function renderCourses(page) {
  const courses = Data.coursesOfDoctor(Auth.user.profileId);
  page.innerHTML = `${pageHead(t('Courses'))}
    <div class="filters card">${field('Search', `<input type="search" data-search placeholder="${t('Course Code')} / ${t('Name')}">`)}</div>
    <div data-list></div>`;

  const draw = (q = '') => {
    const list = courses.filter((c) => `${c.code} ${c.name}`.toLowerCase().includes(q.toLowerCase()));
    $('[data-list]', page).innerHTML = list.length ? `<div class="course-grid">${list.map((c) => {
      const records = Attendance.filter({ courseCode: c.code });
      const pct = Attendance.stats(records).percentage;
      return `<a class="card course" href="#/course/${c.code}">
        <div class="row-between"><span class="badge">${c.code}</span>${pctBadge(pct)}</div>
        <h2>${esc(c.name)}</h2>
        <dl><dt>${t('Doctor')}</dt><dd>${esc(Data.doctor(c.doctorId).name)}</dd>
          <dt>${t('Students Count')}</dt><dd>${c.studentIds.length}</dd>
          <dt>${t('Total Classes')}</dt><dd>${Attendance.classCount(records)}</dd>
          <dt>${t('Average Attendance')}</dt><dd>${pctText(pct)}</dd></dl>
      </a>`;
    }).join('')}</div>` : `<div class="card">${emptyState('Course not found.')}</div>`;
  };
  $('[data-search]', page).addEventListener('input', (e) => draw(e.target.value.trim()));
  draw();
}

function showSession(session) {
  openModal({
    title: `${t('Class details')}: ${session.courseCode} · ${session.group} · ${fmtDate(session.date)}`,
    wide: true,
    body: simpleTable(['ID', 'Name', 'Status'], session.records.map((r) => [r.studentId, esc(Data.student(r.studentId).name), statusBadge(r.status)]), 'No attendance records found.')
  });
}

function renderCourseDetail(page, code) {
  const course = Data.coursesOfDoctor(Auth.user.profileId).find((c) => c.code === code);
  const back = `<a class="btn secondary" href="#/courses">${t('Back')}</a>`;
  if (!course) { page.innerHTML = `${pageHead(t('Courses'), '', back)}<div class="card">${emptyState('Course not found.')}</div>`; return; }

  const records = Attendance.filter({ courseCode: code });
  const s = Attendance.stats(records);
  const sessions = Attendance.sessions(records);

  page.innerHTML = `${pageHead(`${course.code} · ${esc(course.name)}`, `${esc(Data.doctor(course.doctorId).name)} · ${course.time}`, `${back}<a class="btn" href="#/attendance/${code}">${t('Take Attendance')}</a>`)}
    <div class="stats">
      ${statCard('Students Count', course.studentIds.length, 'users')}
      ${statCard('Total Classes', Attendance.classCount(records), 'book')}
      ${statCard('Average Attendance', pctText(s.percentage), 'chart')}
      ${statCard('Late', s.late, 'clock', 'warn')}
    </div>
    <div class="grid-2">${card('Present vs absent', donutChart(s))}${card('Attendance over time', lineChart(weeklyTrend(records)))}</div>
    ${card('Students enrolled', '<div data-students></div>')}
    ${card('Class history', '<div data-sessions></div>')}`;

  dataTable($('[data-students]', page), {
    empty: 'No students match your search.', pageSize: 8,
    columns: [
      { label: 'ID', value: (x) => x.id },
      { label: 'Name', value: (x) => x.name, render: (x) => `<a href="#/student/${x.id}">${esc(x.name)}</a>` },
      { label: 'Group', value: (x) => x.group },
      { label: 'Attendance %', value: (x) => x.pct ?? -1, render: (x) => pctBadge(x.pct) }
    ]
  }).update(course.studentIds.map((id) => ({ ...Data.student(id), pct: Attendance.stats(records.filter((r) => r.studentId === id)).percentage })));

  dataTable($('[data-sessions]', page), {
    empty: 'No attendance records found.', pageSize: 8,
    columns: [
      { label: 'Date', value: (x) => x.date, render: (x) => fmtDate(x.date) },
      { label: 'Group', value: (x) => x.group },
      { label: 'Class', value: (x) => t(x.classType) },
      { label: 'Present', value: (x) => Attendance.stats(x.records).present },
      { label: 'Late', value: (x) => Attendance.stats(x.records).late },
      { label: 'Absent', value: (x) => Attendance.stats(x.records).absent },
      { label: 'Actions', render: (x) => `<button type="button" class="btn secondary sm" data-session="${esc(x.key)}">${t('View')}</button>` }
    ]
  }).update(sessions);

  page.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-session]');
    if (btn) showSession(sessions.find((x) => x.key === btn.dataset.session));
  });
}
