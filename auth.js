/* auth.js: login screen and session (demo only: not real security) */
'use strict';

const SESSION_KEY = 'uniattend.session';

const Auth = {
  user: null,
  restore() {
    let session = Store.get(SESSION_KEY);
    if (!session) {
      try { session = JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch { session = null; }
    }
    this.user = session ? Data.db.users.find((u) => u.profileId === session.profileId) || null : null;
  },
  login(identifier, password, role, remember) {
    const needle = identifier.trim().toLowerCase();
    const user = Data.db.users.find((u) => u.role === role && u.password === password &&
      (u.profileId.toLowerCase() === needle || Data.profile(u).email.toLowerCase() === needle));
    if (!user) return false;
    this.user = user;
    const session = { profileId: user.profileId };
    if (remember) Store.set(SESSION_KEY, session);
    else { try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch { /* in-memory only */ } }
    return true;
  },
  logout() {
    this.user = null;
    Store.remove(SESSION_KEY);
    try { sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
    location.hash = '#/login';
    toast(t('You have been logged out.'), 'success');
  },
  profile() { return Data.profile(this.user); }
};

function renderLogin(root) {
  let role = 'doctor';
  root.innerHTML = `<div class="login">
    <section class="login-hero">
      <img src="assets/images/logo.svg" alt="">
      <h1>${t('University Attendance System')}</h1>
      <p>${t('Track attendance, spot students at risk and export reports.')}</p>
      <ul>${['Record a class in seconds', 'Live attendance statistics', 'Separate doctor and student views'].map((s) => `<li>${icon('check')}${t(s)}</li>`).join('')}</ul>
    </section>
    <section class="login-panel"><form class="login-box card" novalidate>
      <div class="row-between"><h2>${t('Sign in')}</h2>
        <select id="login-lang" aria-label="${t('Language')}" style="width:auto">${options([['en', 'English'], ['ar', 'العربية']], LANG)}</select></div>
      <div class="segmented">
        <button type="button" data-role="doctor" class="active">${t('Doctor')}</button>
        <button type="button" data-role="student">${t('Student')}</button>
      </div>
      ${field('Email or ID', '<input type="text" name="identifier" autocomplete="username">', 'identifier')}
      ${field('Password', `<div class="input-row"><input type="password" name="password" autocomplete="current-password"><button type="button" class="btn secondary" data-toggle>${t('Show')}</button></div>`, 'password')}
      <div class="row-between">
        <label class="check"><input type="checkbox" name="remember" checked> ${t('Remember me')}</label>
        <button type="button" class="link-btn" data-forgot>${t('Forgot password?')}</button>
      </div>
      <button type="submit" class="btn block">${t('Sign in')}</button>
      <div class="demo small"><span class="muted">${t('Demo accounts (click to fill)')}</span><div>
        <button type="button" class="btn secondary sm" data-demo="doctor:D001">Dr. Ahmed</button>
        <button type="button" class="btn secondary sm" data-demo="doctor:D002">Dr. Mona</button>
        <button type="button" class="btn secondary sm" data-demo="student:20230001">Omar</button>
        <button type="button" class="btn secondary sm" data-demo="student:20230003">Youssef</button>
      </div></div>
    </form></section>
  </div>`;

  const form = $('form', root);
  const setRole = (r) => { role = r; $$('[data-role]', form).forEach((b) => b.classList.toggle('active', b.dataset.role === r)); };

  $('#login-lang', form).onchange = (e) => { App.setLanguage(e.target.value); };
  form.addEventListener('click', (e) => {
    const roleBtn = e.target.closest('[data-role]');
    const demo = e.target.closest('[data-demo]');
    if (roleBtn) setRole(roleBtn.dataset.role);
    if (demo) {
      const [r, id] = demo.dataset.demo.split(':');
      setRole(r);
      form.identifier.value = id;
      form.password.value = r + '123';
      setError(form, 'identifier', '');
      setError(form, 'password', '');
    }
    if (e.target.closest('[data-toggle]')) {
      const show = form.password.type === 'password';
      form.password.type = show ? 'text' : 'password';
      e.target.closest('[data-toggle]').textContent = t(show ? 'Hide' : 'Show');
    }
    if (e.target.closest('[data-forgot]')) {
      openModal({ title: t('Password help'), body: `<p>${t('This demo has no server. Doctors use the password doctor123 and students use student123.')}</p>` });
    }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const identifier = form.identifier.value.trim();
    const password = form.password.value;
    setError(form, 'identifier', identifier ? '' : 'This field is required.');
    setError(form, 'password', password ? '' : 'This field is required.');
    if (!identifier || !password) return toast(t('Please fill in all required fields.'), 'error');
    if (!Auth.login(identifier, password, role, form.remember.checked)) return toast(t('Invalid login. Check your ID, password and role.'), 'error');
    toast(`${t('Welcome back')}, ${Auth.profile().name}`);
    location.hash = '#/dashboard';
  });
}
