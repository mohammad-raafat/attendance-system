/* reports.js: filtered statistics, charts and CSV export (doctor) */
'use strict';

function renderReports(page) {
  const courses = Data.coursesOfDoctor(Auth.user.profileId);
  const filters = { from: '', to: '', courseCode: '', group: '' };

  page.innerHTML = `${pageHead(t('Reports'), t('Late counts as attended.'), `<button type="button" class="btn" data-export>${t('Export Report')}</button>`)}
    <div class="card"><div class="filters">
      ${field('From', `<input type="date" name="from" max="${todayISO()}">`, 'from')}
      ${field('To', `<input type="date" name="to" max="${todayISO()}">`, 'to')}
      ${field('Course', `<select name="courseCode">${options(courseOptions(courses), '', 'All courses')}</select>`)}
      ${field('Group', `<select name="group">${options(Data.groups().map((g) => [g, g]), '', 'All groups')}</select>`)}
      <button type="button" class="btn secondary" data-clear>${t('Clear filters')}</button>
    </div></div>
    <div class="page" data-report></div>`;

  const invalidRange = () => filters.from && filters.to && filters.from > filters.to;
  const records = () => invalidRange() ? [] : Attendance.filter({ ...filters, courseCodes: courses.map((c) => c.code) });
  const summary = (list) => {
    const rows = new Map();
    list.forEach((r) => {
      const key = `${r.studentId}|${r.courseCode}`;
      if (!rows.has(key)) rows.set(key, []);
      rows.get(key).push(r);
    });
    return [...rows.values()].map((rs) => ({ student: Data.student(rs[0].studentId), courseCode: rs[0].courseCode, stats: Attendance.stats(rs) }));
  };

  const draw = () => {
    setError(page, 'to', invalidRange() ? '"From" date must be before "To" date.' : '');
    const list = records();
    const s = Attendance.stats(list);
    const box = $('[data-report]', page);
    box.innerHTML = `<div class="stats">
        ${statCard('Overall Attendance', pctText(s.percentage), 'chart')}
        ${statCard('Total Classes', Attendance.classCount(list), 'book')}
        ${statCard('Present', s.present, 'check', 'good')}
        ${statCard('Absent', s.absent, 'x', 'bad')}
        ${statCard('Late', s.late, 'clock', 'warn')}
      </div>
      ${list.length ? `<div class="grid-2">
        ${card('Attendance by course', barChart(courses.filter((c) => !filters.courseCode || c.code === filters.courseCode).map((c) => ({ label: c.code, title: c.name, value: Attendance.stats(list.filter((r) => r.courseCode === c.code)).percentage }))))}
        ${card('Present vs absent', donutChart(s))}
      </div>
      ${card('Attendance over time', `<div style="max-width:760px;margin:auto">${lineChart(weeklyTrend(list))}</div>`)}
      ${card('Students', '<div data-summary></div>')}` : `<div class="card">${emptyState('No attendance records found.')}</div>`}`;
    if (list.length) {
      dataTable($('[data-summary]', box), {
        empty: 'No attendance records found.', sort: { index: 5, dir: 1 },
        columns: [
          { label: 'Name', value: (x) => x.student.name, render: (x) => `<a href="#/student/${x.student.id}">${esc(x.student.name)}</a>` },
          { label: 'Course', value: (x) => x.courseCode },
          { label: 'Present', value: (x) => x.stats.present },
          { label: 'Late', value: (x) => x.stats.late },
          { label: 'Absent', value: (x) => x.stats.absent },
          { label: 'Attendance %', value: (x) => x.stats.percentage, render: (x) => pctBadge(x.stats.percentage) }
        ]
      }).update(summary(list));
    }
  };

  page.addEventListener('input', (e) => {
    if (e.target.name in filters) { filters[e.target.name] = e.target.value; draw(); }
  });
  page.addEventListener('click', (e) => {
    if (e.target.closest('[data-clear]')) {
      Object.keys(filters).forEach((k) => { filters[k] = ''; });
      $$('.filters input, .filters select', page).forEach((el) => { el.value = ''; });
      draw();
    }
    if (e.target.closest('[data-export]')) {
      if (invalidRange()) return toast(t('"From" date must be before "To" date.'), 'error');
      const list = records();
      if (!list.length) return toast(t('There is nothing to export.'), 'warning');
      const s = Attendance.stats(list);
      downloadCSV(`attendance-report-${todayISO()}.csv`, [
        ['Attendance Report', todayISO()],
        ['From', filters.from || 'All', 'To', filters.to || 'All'],
        ['Course', filters.courseCode || 'All', 'Group', filters.group || 'All'],
        ['Overall %', s.percentage, 'Total classes', Attendance.classCount(list)],
        ['Present', s.present, 'Absent', s.absent, 'Late', s.late],
        [],
        ['Student ID', 'Student', 'Group', 'Course', 'Present', 'Late', 'Absent', 'Total', 'Attendance %'],
        ...summary(list).map((x) => [x.student.id, x.student.name, x.student.group, x.courseCode, x.stats.present, x.stats.late, x.stats.absent, x.stats.total, x.stats.percentage])
      ]);
      toast(t('Report exported.'));
    }
  });
  draw();
}
