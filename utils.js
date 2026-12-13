/* utils.js: DOM helpers, translations, formatting, UI components, CSV */
'use strict';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Storage (falls back to memory if localStorage is blocked) ---------- */
const memory = {};
const Store = {
  get(key) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : null; }
    catch { return memory[key] ?? null; }
  },
  set(key, value) {
    memory[key] = value;
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch { return false; }
  },
  remove(key) {
    delete memory[key];
    try { localStorage.removeItem(key); } catch { /* storage unavailable */ }
  }
};

/* ---------- Translations: English text is the key ---------- */
const AR = {
  'Dashboard': 'لوحة التحكم', 'Take Attendance': 'تسجيل الحضور', 'Attendance Records': 'سجلات الحضور', 'Students': 'الطلاب', 'Courses': 'المقررات', 'Reports': 'التقارير', 'Profile': 'الملف الشخصي', 'Settings': 'الإعدادات', 'Logout': 'تسجيل الخروج', 'My Attendance': 'حضوري',
  'University Attendance System': 'نظام حضور الجامعة', 'Track attendance, spot students at risk and export reports.': 'تابع الحضور واكتشف الطلاب المعرضين للخطر وصدّر التقارير.', 'Record a class in seconds': 'سجّل المحاضرة في ثوانٍ', 'Live attendance statistics': 'إحصائيات حضور فورية', 'Separate doctor and student views': 'واجهات منفصلة للدكتور والطالب',
  'Sign in': 'تسجيل الدخول', 'Doctor': 'دكتور', 'Student': 'طالب', 'Email or ID': 'البريد أو الرقم', 'Password': 'كلمة المرور', 'Show': 'إظهار', 'Hide': 'إخفاء', 'Remember me': 'تذكرني', 'Forgot password?': 'نسيت كلمة المرور؟', 'Demo accounts (click to fill)': 'حسابات تجريبية (اضغط للملء)',
  'Password help': 'مساعدة كلمة المرور', 'This demo has no server. Doctors use the password doctor123 and students use student123.': 'لا يوجد خادم في هذه النسخة. كلمة مرور الدكتور doctor123 والطالب student123.', 'Close': 'إغلاق', 'Cancel': 'إلغاء', 'Save': 'حفظ', 'Confirm': 'تأكيد',
  'Please fill in all required fields.': 'يرجى ملء جميع الحقول المطلوبة.', 'Invalid login. Check your ID, password and role.': 'بيانات الدخول غير صحيحة. تحقق من الرقم وكلمة المرور والدور.', 'This field is required.': 'هذا الحقل مطلوب.', 'Welcome back': 'مرحباً بعودتك', 'You have been logged out.': 'تم تسجيل الخروج.',
  'Present': 'حاضر', 'Absent': 'غائب', 'Late': 'متأخر', 'Status': 'الحالة', 'Date': 'التاريخ', 'Time': 'الوقت', 'Course': 'المقرر', 'Class': 'نوع المحاضرة', 'Lecture': 'محاضرة', 'Section': 'سكشن', 'Group': 'المجموعة', 'Level': 'المستوى', 'Name': 'الاسم', 'ID': 'الرقم', 'Email': 'البريد الإلكتروني', 'Department': 'القسم', 'Role': 'الدور', 'Phone': 'الهاتف', 'Actions': 'إجراءات',
  'All courses': 'كل المقررات', 'All groups': 'كل المجموعات', 'All levels': 'كل المستويات', 'All statuses': 'كل الحالات', 'Search': 'بحث', 'Name or ID': 'الاسم أو الرقم', 'Clear filters': 'مسح الفلاتر', 'From': 'من', 'To': 'إلى', 'Previous': 'السابق', 'Next': 'التالي', 'results': 'نتيجة',
  'No attendance records found.': 'لا توجد سجلات حضور.', 'No students match your search.': 'لا يوجد طلاب مطابقون للبحث.', 'No notifications.': 'لا توجد إشعارات.', 'No student selected.': 'لم يتم اختيار طالب.', 'No students are at risk.': 'لا يوجد طلاب معرضون للخطر.', 'No data to chart.': 'لا توجد بيانات للرسم.', 'No students in this group for this course.': 'لا يوجد طلاب في هذه المجموعة لهذا المقرر.', 'Course not found.': 'المقرر غير موجود.',
  'My Courses': 'مقرراتي', 'Total Students': 'إجمالي الطلاب', 'Total Classes': 'إجمالي المحاضرات', 'Average Attendance': 'متوسط الحضور', 'Overall Attendance': 'نسبة الحضور الكلية', 'Classes Attended': 'محاضرات حضرتها', 'Classes Missed': 'محاضرات غبت عنها', 'Late Classes': 'مرات التأخير', 'Attendance %': 'نسبة الحضور', 'Attendance by course': 'الحضور حسب المقرر', 'Students below 60%': 'طلاب أقل من 60%', 'Recent classes': 'أحدث المحاضرات', 'Recent Attendance': 'أحدث الحضور', 'View all': 'عرض الكل', 'View': 'عرض', 'Attendance over time': 'الحضور عبر الزمن', 'Present vs absent': 'الحضور مقابل الغياب', 'Late counts as attended.': 'التأخير يُحتسب حضوراً.',
  'Select course': 'اختر المقرر', 'Class type': 'نوع المحاضرة', 'Mark all present': 'تحديد الكل حاضر', 'Selected:': 'المحدد:', 'Select all': 'تحديد الكل', 'Save Attendance': 'حفظ الحضور', 'Not marked': 'غير محدد', 'Choose a course, group and date to load the class list.': 'اختر المقرر والمجموعة والتاريخ لعرض قائمة الطلاب.', 'You are editing a class that was already saved.': 'أنت تعدّل محاضرة محفوظة مسبقاً.', 'The date cannot be in the future.': 'لا يمكن اختيار تاريخ مستقبلي.', 'Select a date.': 'اختر التاريخ.', 'Mark every student before saving. Missing:': 'حدد حالة كل الطلاب قبل الحفظ. المتبقي:', 'Attendance saved successfully.': 'تم حفظ الحضور بنجاح.', 'Could not save to browser storage. Changes last until you close the page.': 'تعذر الحفظ في المتصفح. ستبقى التغييرات حتى إغلاق الصفحة.', 'Unsaved changes': 'تغييرات غير محفوظة', 'Discard the attendance you have not saved?': 'هل تريد تجاهل الحضور غير المحفوظ؟', 'Discard': 'تجاهل',
  'Edit': 'تعديل', 'Edit record': 'تعديل السجل', 'Record updated.': 'تم تحديث السجل.', 'Export CSV': 'تصدير CSV', 'Export Report': 'تصدير التقرير', 'Report exported.': 'تم تصدير التقرير.', 'There is nothing to export.': 'لا توجد بيانات للتصدير.', '"From" date must be before "To" date.': 'يجب أن يكون تاريخ البداية قبل النهاية.',
  'View Profile': 'عرض الملف', 'View Attendance': 'عرض الحضور', 'Student profile': 'ملف الطالب', 'Attendance history': 'سجل الحضور', 'Back': 'رجوع', 'Statistics cover your courses only.': 'الإحصائيات تشمل مقرراتك فقط.',
  'Course Code': 'رمز المقرر', 'Students Count': 'عدد الطلاب', 'Students enrolled': 'الطلاب المسجلون', 'Class details': 'تفاصيل المحاضرة', 'Class history': 'سجل المحاضرات',
  'Edit Profile': 'تعديل الملف', 'Change photo': 'تغيير الصورة', 'Remove photo': 'إزالة الصورة', 'Profile updated.': 'تم تحديث الملف.', 'Enter a valid email address.': 'أدخل بريداً إلكترونياً صحيحاً.', 'This email is already in use.': 'البريد مستخدم بالفعل.', 'Choose an image file under 5 MB.': 'اختر صورة أقل من 5 ميجابايت.',
  'Dark mode': 'الوضع الداكن', 'Use a darker colour theme.': 'استخدم ألواناً داكنة.', 'Notifications': 'الإشعارات', 'Show alerts in the top bar.': 'إظهار التنبيهات في الشريط العلوي.', 'Language': 'اللغة', 'Choose the interface language.': 'اختر لغة الواجهة.', 'Profile settings': 'إعدادات الملف', 'Update your name, email and photo.': 'حدّث الاسم والبريد والصورة.', 'Reset demo data': 'إعادة ضبط البيانات', 'Restore the original mock data.': 'استعادة البيانات التجريبية الأصلية.', 'Reset': 'إعادة ضبط', 'This deletes every change you made. Continue?': 'سيتم حذف كل تغييراتك. هل تريد المتابعة؟', 'Demo data restored.': 'تمت استعادة البيانات.', 'Settings saved.': 'تم حفظ الإعدادات.',
  'Mark all read': 'تحديد الكل كمقروء', 'Clear all': 'مسح الكل', 'Notifications are turned off.': 'الإشعارات متوقفة.', 'Menu': 'القائمة', 'Attendance has been saved successfully.': 'تم حفظ الحضور بنجاح.', 'New attendance report available.': 'يتوفر تقرير حضور جديد.', 'Your attendance is below 60%.': 'نسبة حضورك أقل من 60%.', 'Toggle theme': 'تبديل المظهر'
};
let LANG = 'en';
const t = (s) => (LANG === 'ar' && AR[s]) || s;

/* ---------- Dates and numbers ---------- */
const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const todayISO = () => toISO(new Date());
const fmtDate = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString(LANG === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
const pctText = (p) => (p === null ? '—' : p + '%');

/* ---------- Icons (original line icons) ---------- */
const ICONS = {
  home: 'M3 11 12 4l9 7M5 10v10h14V10',
  check: 'M4 12l5 5L20 6',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 0 1 0 7M18 15c2 1 4 3 4 6',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6',
  book: 'M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 21V5',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  out: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
  bell: 'M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',
  moon: 'M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z',
  menu: 'M4 6h16M4 12h16M4 18h16',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  x: 'M6 6l12 12M18 6 6 18',
  inbox: 'M3 13l3-8h12l3 8v6H3zM3 13h5l2 3h4l2-3h5'
};
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;

/* ---------- Small components ---------- */
const avatar = (p, large) => {
  const cls = 'avatar' + (large ? ' lg' : '');
  if (p.photo) return `<img class="${cls}" src="${esc(p.photo)}" alt="">`;
  const initials = p.name.replace(/^Dr\.\s*/, '').split(' ').slice(0, 2).map((w) => w[0]).join('');
  return `<span class="${cls}" aria-hidden="true">${esc(initials)}</span>`;
};
const STATUS_LABEL = { present: 'Present', late: 'Late', absent: 'Absent' };
const statusBadge = (s) => `<span class="badge ${s}">${t(STATUS_LABEL[s])}</span>`;
const pctBadge = (p) => `<span class="badge ${p === null ? '' : p >= 75 ? 'good' : p >= 60 ? 'warn' : 'bad'}">${pctText(p)}</span>`;
const emptyState = (message) => `<div class="empty">${icon('inbox')}<p>${t(message)}</p></div>`;
const statCard = (label, value, ico, tone = '') => `<div class="card stat"><div class="ico ${tone}">${icon(ico)}</div><div><b>${value}</b><span>${t(label)}</span></div></div>`;
const options = (list, selected, allLabel) => (allLabel ? `<option value="">${t(allLabel)}</option>` : '') +
  list.map(([value, label]) => `<option value="${esc(value)}"${String(value) === String(selected) ? ' selected' : ''}>${esc(label)}</option>`).join('');
const field = (label, control, name = '') => `<div class="field" data-field="${name}"><label>${t(label)}</label>${control}<span class="error"></span></div>`;
const pageHead = (title, subtitle = '', actions = '') => `<div class="page-head"><div><h1>${title}</h1><p class="muted">${subtitle}</p></div><div class="actions">${actions}</div></div>`;

function setError(root, name, message) {
  const box = $(`[data-field="${name}"]`, root);
  if (!box) return;
  box.classList.toggle('invalid', !!message);
  $('.error', box).textContent = message ? t(message) : '';
}

/* Sortable, paginated table. columns: {label, value(row) for sorting/CSV, render(row)} */
function dataTable(container, { columns, empty, pageSize = 10, sort = null }) {
  const state = { rows: [], page: 1, sort };
  const draw = () => {
    if (!state.rows.length) { container.innerHTML = emptyState(empty); return; }
    const rows = [...state.rows];
    if (state.sort) {
      const { index, dir } = state.sort;
      const val = columns[index].value;
      rows.sort((a, b) => dir * String(val(a) ?? '').localeCompare(String(val(b) ?? ''), undefined, { numeric: true }));
    }
    const pages = Math.ceil(rows.length / pageSize);
    state.page = Math.min(state.page, pages);
    const visible = rows.slice((state.page - 1) * pageSize, state.page * pageSize);
    container.innerHTML = `<div class="table-wrap"><table class="responsive"><thead><tr>${columns.map((c, i) => {
      const active = state.sort && state.sort.index === i;
      return `<th ${active ? `aria-sort="${state.sort.dir > 0 ? 'ascending' : 'descending'}"` : ''}>${c.value ? `<button type="button" data-sort="${i}">${t(c.label)} ${active ? (state.sort.dir > 0 ? '▲' : '▼') : '↕'}</button>` : t(c.label)}</th>`;
    }).join('')}</tr></thead><tbody>${visible.map((r) => `<tr>${columns.map((c) => `<td data-label="${t(c.label)}">${c.render ? c.render(r) : esc(c.value(r))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="pager"><span class="muted small">${rows.length} ${t('results')} · ${state.page}/${pages}</span><div>
      <button type="button" class="btn secondary sm" data-page="-1" ${state.page === 1 ? 'disabled' : ''}>${t('Previous')}</button>
      <button type="button" class="btn secondary sm" data-page="1" ${state.page === pages ? 'disabled' : ''}>${t('Next')}</button></div></div>`;
  };
  container.addEventListener('click', (e) => {
    const s = e.target.closest('[data-sort]');
    const p = e.target.closest('[data-page]');
    if (s) {
      const index = Number(s.dataset.sort);
      state.sort = { index, dir: state.sort?.index === index ? -state.sort.dir : 1 };
      draw();
    } else if (p) { state.page += Number(p.dataset.page); draw(); }
  });
  return { update(rows) { state.rows = rows; state.page = 1; draw(); }, refresh(rows) { state.rows = rows; draw(); } };
}

/* ---------- Toasts and modals ---------- */
function toast(message, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${esc(message)}</span><button type="button" aria-label="${t('Close')}">×</button>`;
  $('button', el).onclick = () => el.remove();
  $('#toast-root').append(el);
  setTimeout(() => el.remove(), 4500);
}

function closeModal() {
  $('#modal-root').innerHTML = '';
  document.removeEventListener('keydown', onEscape);
}
function onEscape(e) { if (e.key === 'Escape') closeModal(); }

/* actions: [{label, cls, onClick}]; the modal closes unless onClick returns false */
function openModal({ title, body, actions = [], wide = false }) {
  closeModal();
  const root = $('#modal-root');
  const buttons = actions.length ? actions : [{ label: 'Close', cls: 'secondary' }];
  root.innerHTML = `<div class="overlay"><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <header><h2>${esc(title)}</h2><button type="button" class="icon-btn" data-close aria-label="${t('Close')}">${icon('x')}</button></header>
    <div class="body">${body}</div>
    <footer>${buttons.map((a, i) => `<button type="button" class="btn ${a.cls || ''}" data-action="${i}">${t(a.label)}</button>`).join('')}</footer>
  </div></div>`;
  const overlay = $('.overlay', root);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.closest('[data-close]')) return closeModal();
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const current = overlay;
    const result = buttons[btn.dataset.action].onClick?.(overlay);
    if (result !== false && current.isConnected) closeModal();
  });
  document.addEventListener('keydown', onEscape);
  ($('input, select', overlay) || $('footer button', overlay)).focus();
  return overlay;
}

const confirmModal = (title, message, label, onConfirm) => openModal({
  title: t(title), body: `<p>${t(message)}</p>`,
  actions: [{ label: 'Cancel', cls: 'secondary' }, { label, cls: 'danger', onClick: onConfirm }]
});

/* ---------- CSV export ---------- */
function downloadCSV(filename, rows) {
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = "'" + s; // stop spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  const blob = new Blob(['﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------- Charts ---------- */
function barChart(items) { // [{label, value, title}]
  if (!items.some((i) => i.value !== null)) return emptyState('No data to chart.');
  return items.map((i) => `<div class="hbar" title="${esc(i.title || i.label)}: ${pctText(i.value)}"><span class="nowrap">${esc(i.label)}</span><div class="track"><div class="fill" style="width:${i.value || 0}%"></div></div><b>${pctText(i.value)}</b></div>`).join('');
}

function donutChart(s) { // s: result of Attendance.stats
  if (!s.total) return emptyState('No data to chart.');
  const parts = [['Present', s.present, 'var(--good-fill)'], ['Late', s.late, 'var(--warn-fill)'], ['Absent', s.absent, 'var(--bad-fill)']];
  let offset = 25;
  const arcs = parts.map(([label, n, color]) => {
    const share = (n / s.total) * 100;
    const arc = share ? `<circle cx="21" cy="21" r="15.915" stroke="${color}" stroke-dasharray="${Math.max(share - 0.6, 0.1)} ${100 - Math.max(share - 0.6, 0.1)}" stroke-dashoffset="${offset}"><title>${t(label)}: ${n}</title></circle>` : '';
    offset -= share;
    return arc;
  }).join('');
  return `<div class="donut-wrap"><svg class="donut" viewBox="0 0 42 42" role="img" aria-label="${t('Present vs absent')}">${arcs}<text x="21" y="23.5">${s.percentage}%</text></svg>
    <div class="legend">${parts.map(([label, n, color]) => `<span><i style="background:${color}"></i>${t(label)}: <b>${n}</b> (${Math.round((n / s.total) * 100)}%)</span>`).join('')}</div></div>`;
}

function lineChart(points) { // [{label, value}], values 0-100
  if (!points.length) return emptyState('No data to chart.');
  const W = 560, H = 220, L = 38, R = 20, T = 14, B = 28;
  const x = (i) => (points.length === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (points.length - 1));
  const y = (v) => T + ((100 - v) / 100) * (H - T - B);
  const every = Math.ceil(points.length / 7);
  return `<svg class="line-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('Attendance over time')}">
    ${[0, 25, 50, 75, 100].map((v) => `<line class="gridline" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join('')}
    <polyline class="line" points="${points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')}"/>
    ${points.map((p, i) => `<g><title>${esc(p.label)}: ${p.value}%</title><circle class="dot" cx="${x(i)}" cy="${y(p.value)}" r="5"/>${i % every === 0 ? `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(p.label)}</text>` : ''}</g>`).join('')}
  </svg>`;
}
