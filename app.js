/* app.js: router, layout, theme, language and notifications */
'use strict';

const ROUTES = {
  dashboard: { title: 'Dashboard', icon: 'home', roles: ['doctor', 'student'], render: renderDashboard, nav: true },
  attendance: { title: 'Take Attendance', icon: 'check', roles: ['doctor'], render: renderTakeAttendance, nav: true },
  records: { title: 'Attendance Records', icon: 'list', roles: ['doctor'], render: renderRecords, nav: true },
  students: { title: 'Students', icon: 'users', roles: ['doctor'], render: renderStudents, nav: true },
  student: { title: 'Student profile', roles: ['doctor'], render: renderStudentDetail, parent: 'students' },
  courses: { title: 'Courses', icon: 'book', roles: ['doctor'], render: renderCourses, nav: true },
  course: { title: 'Courses', roles: ['doctor'], render: renderCourseDetail, parent: 'courses' },
  reports: { title: 'Reports', icon: 'chart', roles: ['doctor'], render: renderReports, nav: true },
  'my-attendance': { title: 'My Attendance', icon: 'list', roles: ['student'], render: renderMyAttendance, nav: true },
  profile: { title: 'Profile', icon: 'user', roles: ['doctor', 'student'], render: renderProfile, nav: true },
  settings: { title: 'Settings', icon: 'gear', roles: ['doctor', 'student'], render: renderSettings, nav: true }
};

const App = {
  leaveGuard: null, // returns true when the current page has unsaved work
  hash: '',

  start() {
    Data.load();
    this.applyLanguage(Store.get('uniattend.lang') || 'en');
    this.setTheme(Store.get('uniattend.theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'), false);
    Auth.restore();

    window.addEventListener('hashchange', () => this.onHashChange());
    window.addEventListener('beforeunload', (e) => { if (this.leaveGuard?.()) e.preventDefault(); });
    // Close the notification dropdown on outside click or Escape
    document.addEventListener('click', (e) => { if (!e.target.closest('.dropdown')) this.closeNotifications(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.closeNotifications(); });
    this.render();
  },

  onHashChange() {
    if (location.hash === this.hash) return;
    if (this.leaveGuard?.()) {
      const target = location.hash;
      history.replaceState(null, '', this.hash);
      confirmModal('Unsaved changes', 'Discard the attendance you have not saved?', 'Discard', () => {
        this.leaveGuard = null;
        location.hash = target;
      });
      return;
    }
    this.render();
  },

  render() {
    this.leaveGuard = null;
    closeModal();
    const root = $('#app');
    let [name, param] = location.hash.replace(/^#\/?/, '').split('/');

    if (!Auth.user) {
      history.replaceState(null, '', '#/login');
      this.hash = location.hash;
      document.title = `UniAttend · ${t('Sign in')}`;
      return renderLogin(root);
    }
    let route = Object.hasOwn(ROUTES, name) ? ROUTES[name] : null;
    if (!route || !route.roles.includes(Auth.user.role)) {
      name = 'dashboard'; param = undefined; route = ROUTES.dashboard;
      history.replaceState(null, '', '#/dashboard');
    }
    this.hash = location.hash;
    document.title = `UniAttend · ${t(route.title)}`;
    this.renderShell(root, route.parent || name, route.title);

    const page = document.createElement('div'); // fresh element, so old listeners are discarded
    page.className = 'page';
    $('.content', root).append(page);
    route.render(page, param);
    window.scrollTo(0, 0);
  },

  renderShell(root, active, title) {
    const p = Auth.profile();
    const links = Object.entries(ROUTES).filter(([, r]) => r.nav && r.roles.includes(Auth.user.role));
    root.innerHTML = `<div class="shell">
      <aside class="sidebar">
        <div class="brand"><img src="assets/images/logo.svg" alt="">UniAttend</div>
        <nav class="nav">${links.map(([key, r]) => `<a href="#/${key}" class="${key === active ? 'active' : ''}">${icon(r.icon)}${t(r.title)}</a>`).join('')}</nav>
        <div class="nav bottom"><button type="button" data-logout>${icon('out')}${t('Logout')}</button></div>
      </aside>
      <div class="backdrop"></div>
      <div class="main">
        <header class="topbar">
          <button type="button" class="icon-btn menu-btn" data-menu aria-label="${t('Menu')}">${icon('menu')}</button>
          <span class="title">${t(title)}</span>
          <button type="button" class="icon-btn" data-theme-toggle aria-label="${t('Toggle theme')}">${icon('moon')}</button>
          <div class="dropdown" data-notifications></div>
          <a class="user-chip" href="#/profile">${avatar(p)}<span class="who"><b class="small">${esc(p.name)}</b><br><span class="muted small">${t(Auth.user.role === 'doctor' ? 'Doctor' : 'Student')}</span></span></a>
        </header>
        <main class="content"></main>
      </div></div>`;

    const shell = $('.shell', root);
    $('[data-menu]', root).onclick = () => shell.classList.toggle('open');
    $('.backdrop', root).onclick = () => shell.classList.remove('open');
    $('.sidebar', root).addEventListener('click', (e) => { if (e.target.closest('a')) shell.classList.remove('open'); });
    $('[data-logout]', root).onclick = () => {
      if (this.leaveGuard?.()) return confirmModal('Unsaved changes', 'Discard the attendance you have not saved?', 'Discard', () => { this.leaveGuard = null; Auth.logout(); });
      Auth.logout();
    };
    $('[data-theme-toggle]', root).onclick = () => {
      this.setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
      const box = $('[name=dark]'); // keep the Settings switch in step
      if (box) box.checked = document.documentElement.dataset.theme === 'dark';
    };
    $('[data-notifications]', root).addEventListener('click', (e) => this.onNotificationClick(e));
    this.updateNotifications();
  },

  /* ---------- Theme and language ---------- */
  setTheme(theme, persist = true) {
    document.documentElement.dataset.theme = theme;
    if (persist) Store.set('uniattend.theme', theme);
  },
  applyLanguage(lang) {
    LANG = lang === 'ar' ? 'ar' : 'en';
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  },
  setLanguage(lang) {
    this.applyLanguage(lang);
    Store.set('uniattend.lang', LANG);
    this.render();
  },

  /* ---------- Notifications ---------- */
  notificationsOn() { return Store.get('uniattend.notifications') !== false; },
  mine() { return Data.db.notifications.filter((n) => n.userId === Auth.user.profileId); },
  closeNotifications() {
    const panel = $('.dropdown-panel');
    if (panel) panel.hidden = true;
  },
  timeAgo(time) {
    const minutes = Math.round((time - Date.now()) / 60000);
    const f = new Intl.RelativeTimeFormat(LANG === 'ar' ? 'ar-u-nu-latn' : 'en', { numeric: 'auto' });
    if (Math.abs(minutes) < 60) return f.format(minutes, 'minute');
    if (Math.abs(minutes) < 1440) return f.format(Math.round(minutes / 60), 'hour');
    return f.format(Math.round(minutes / 1440), 'day');
  },
  updateNotifications(open) {
    const box = $('[data-notifications]');
    if (!box || !Auth.user) return;
    const wasOpen = open ?? ($('.dropdown-panel', box) ? !$('.dropdown-panel', box).hidden : false);
    const on = this.notificationsOn();
    const list = on ? this.mine() : [];
    const unread = list.filter((n) => !n.read).length;
    box.innerHTML = `<button type="button" class="icon-btn" data-bell aria-label="${t('Notifications')}">${icon('bell')}${unread ? `<span class="count">${unread}</span>` : ''}</button>
      <div class="dropdown-panel" ${wasOpen ? '' : 'hidden'}>
        <header><b>${t('Notifications')}</b>${list.length ? `<button type="button" class="link-btn small" data-read>${t('Mark all read')}</button>` : ''}</header>
        <div class="notif-list">${list.length ? list.map((n) => `<button type="button" class="notif ${n.read ? '' : 'unread'}" data-id="${n.id}">${esc(t(n.text))}<small>${this.timeAgo(n.time)}</small></button>`).join('')
          : emptyState(on ? 'No notifications.' : 'Notifications are turned off.')}</div>
        ${list.length ? `<footer><button type="button" class="link-btn small" data-clear-all>${t('Clear all')}</button></footer>` : ''}
      </div>`;
  },
  onNotificationClick(e) {
    e.stopPropagation(); // the list is redrawn, so the outside-click handler must not see this
    if (e.target.closest('[data-bell]')) {
      const panel = $('.dropdown-panel', e.currentTarget);
      panel.hidden = !panel.hidden;
      return;
    }
    if (e.target.closest('[data-read]')) this.mine().forEach((n) => { n.read = true; });
    else if (e.target.closest('[data-clear-all]')) Data.db.notifications = Data.db.notifications.filter((n) => n.userId !== Auth.user.profileId);
    else {
      const item = e.target.closest('[data-id]');
      if (!item) return;
      const n = Data.db.notifications.find((x) => x.id === item.dataset.id);
      n.read = true;
      Data.save();
      this.updateNotifications(false);
      if (location.hash === `#/${n.link}`) this.render(); else location.hash = `#/${n.link}`;
      return;
    }
    Data.save();
    this.updateNotifications(true);
  }
};

App.start();
