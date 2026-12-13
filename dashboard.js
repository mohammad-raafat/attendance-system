/* dashboard.js: doctor and student dashboards */
'use strict';

/* Weekly attendance percentage, weeks starting Sunday */
function weeklyTrend(records) {
  const weeks = {};
  records.forEach((r) => {
    const d = new Date(r.date + 'T00:00:00');
    d.setDate(d.getDate() - d.getDay());
    (weeks[toISO(d)] ||= []).push(r);
  });
  return Object.keys(weeks).sort().map((week) => ({ label: week.slice(8) + '/' + week.slice(5, 7), value: Attendance.stats(weeks[week]).percentage }));
}

const card = (title, content, action = '') => `<div class="card"><div class="card-head"><h2>${t(title)}</h2>${action}</div>${content}</div>`;
const simpleTable = (headers, rows, empty) => rows.length
  ? `<div class="table-wrap"><table class="responsive"><thead><tr>${headers.map((h) => `<th>${t(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((cells) => `<tr>${cells.map((c, i) => `<td data-label="${t(headers[i])}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  : emptyState(empty);

function renderDashboard(page) {
  if (Auth.user.role === 'student') return renderStudentDashboard(page);
  const id = Auth.user.profileId;
  const courses = Data.coursesOfDoctor(id);
  const codes = courses.map((c) => c.code);
  const records = Attendance.filter({ courseCodes: codes });
  const students = Data.studentsOfDoctor(id);
  const risk = students.map((s) => ({ ...s, pct: studentStats(s.id, codes).percentage }))
    .filter((s) => s.pct !== null && s.pct < AT_RISK).sort((a, b) => a.pct - b.pct);

  page.innerHTML = `${pageHead(`${t('Welcome back')}, ${esc(Auth.profile().name)}`, fmtDate(todayISO()),
      `<a class="btn" href="#/attendance">${icon('check')}${t('Take Attendance')}</a><a class="btn secondary" href="#/reports">${t('Reports')}</a>`)}
    <div class="stats">
      ${statCard('My Courses', courses.length, 'book')}
      ${statCard('Total Students', students.length, 'users')}
      ${statCard('Total Classes', Attendance.classCount(records), 'list')}
      ${statCard('Average Attendance', pctText(Attendance.stats(records).percentage), 'chart', 'good')}
    </div>
    <div class="grid-2">
      ${card('Attendance by course', barChart(courses.map((c) => ({ label: c.code, title: c.name, value: Attendance.stats(Attendance.filter({ courseCode: c.code })).percentage }))), `<a href="#/courses">${t('View all')}</a>`)}
      ${card('Attendance over time', lineChart(weeklyTrend(records)))}
    </div>
    <div class="grid-2">
      ${card('Students below 60%', simpleTable(['Name', 'Group', 'Attendance %'], risk.map((s) => [`<a href="#/student/${s.id}">${esc(s.name)}</a>`, s.group, pctBadge(s.pct)]), 'No students are at risk.'), `<a href="#/students">${t('View all')}</a>`)}
      ${card('Recent classes', simpleTable(['Date', 'Course', 'Group', 'Attendance %'], Attendance.sessions(records).slice(0, 6).map((s) => [`<span class="nowrap">${fmtDate(s.date)}</span>`, s.courseCode, s.group, pctBadge(Attendance.stats(s.records).percentage)]), 'No attendance records found.'), `<a href="#/records">${t('View all')}</a>`)}
    </div>`;
}

function renderStudentDashboard(page) {
  const id = Auth.user.profileId;
  const courses = Data.coursesOfStudent(id);
  const records = Attendance.filter({ studentId: id });
  const s = Attendance.stats(records);
  const byCourse = courses.map((c) => ({ course: c, stats: Attendance.stats(records.filter((r) => r.courseCode === c.code)) }));
  const recent = [...records].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

  page.innerHTML = `${pageHead(`${t('Welcome back')}, ${esc(Auth.profile().name)}`, t('Late counts as attended.'))}
    <div class="stats">
      ${statCard('Overall Attendance', pctText(s.percentage), 'chart')}
      ${statCard('Classes Attended', s.attended, 'check', 'good')}
      ${statCard('Classes Missed', s.absent, 'x', 'bad')}
      ${statCard('Late Classes', s.late, 'clock', 'warn')}
    </div>
    ${card('My Courses', simpleTable(['Course', 'Total Classes', 'Present', 'Late', 'Absent', 'Attendance %'],
      byCourse.map(({ course, stats }) => [`<b>${course.code}</b> <span class="muted">${esc(course.name)}</span>`, stats.total, stats.present, stats.late, stats.absent, pctBadge(stats.percentage)]), 'No attendance records found.'))}
    <div class="grid-2">
      ${card('Recent Attendance', simpleTable(['Date', 'Course', 'Status'], recent.map((r) => [`<span class="nowrap">${fmtDate(r.date)}</span>`, r.courseCode, statusBadge(r.status)]), 'No attendance records found.'), `<a href="#/my-attendance">${t('View all')}</a>`)}
      ${card('Present vs absent', donutChart(s))}
    </div>
    <div class="grid-2">
      ${card('Attendance by course', barChart(byCourse.map(({ course, stats }) => ({ label: course.code, title: course.name, value: stats.percentage }))))}
      ${card('Attendance over time', lineChart(weeklyTrend(records)))}
    </div>`;
}
