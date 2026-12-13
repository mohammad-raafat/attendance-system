/* settings.js: profile and settings pages */
'use strict';

function renderProfile(page) {
  const p = Auth.profile();
  const rows = [['ID', p.id], ['Email', p.email], ['Department', p.department], ['Role', t(Auth.user.role === 'doctor' ? 'Doctor' : 'Student')], ['Phone', p.phone || '—']];
  if (Auth.user.role === 'student') rows.push(['Level', p.level], ['Group', p.group]);
  page.innerHTML = `${pageHead(t('Profile'), '', `<button type="button" class="btn" data-edit>${t('Edit Profile')}</button>`)}
    <div class="card"><div class="profile-head">${avatar(p, true)}<div><h2>${esc(p.name)}</h2><span class="badge">${t(Auth.user.role === 'doctor' ? 'Doctor' : 'Student')}</span></div></div>
      <div class="details">${rows.map(([label, value]) => `<div><small>${t(label)}</small><span>${esc(value)}</span></div>`).join('')}</div></div>`;
  $('[data-edit]', page).onclick = editProfile;
}

/* Shrinks the chosen photo so it fits comfortably in localStorage */
function resizePhoto(file, done) {
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const size = 160, side = Math.min(img.width, img.height);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      done(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => toast(t('Choose an image file under 5 MB.'), 'error');
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function editProfile() {
  const p = Auth.profile();
  let photo = p.photo || '';
  const modal = openModal({
    title: t('Edit Profile'),
    body: `<div style="display:grid;gap:12px">
      ${field('Name', `<input type="text" name="name" value="${esc(p.name)}" maxlength="60">`, 'name')}
      ${field('Email', `<input type="email" name="email" value="${esc(p.email)}" maxlength="80">`, 'email')}
      ${field('Department', `<input type="text" name="department" value="${esc(p.department)}" maxlength="60">`, 'department')}
      ${field('Phone', `<input type="tel" name="phone" value="${esc(p.phone)}" maxlength="20">`, 'phone')}
      ${field('Change photo', '<input type="file" name="photo" accept="image/*">', 'photo')}
      <button type="button" class="link-btn" data-remove>${t('Remove photo')}</button>
    </div>`,
    actions: [{ label: 'Cancel', cls: 'secondary' }, { label: 'Save', onClick: (m) => {
      const value = (n) => $(`[name=${n}]`, m).value.trim();
      const email = value('email').toLowerCase();
      const errors = {
        name: value('name') ? '' : 'This field is required.',
        department: value('department') ? '' : 'This field is required.',
        email: !email ? 'This field is required.' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Enter a valid email address.'
          : [...Data.db.doctors, ...Data.db.students].some((o) => o !== p && o.email.toLowerCase() === email) ? 'This email is already in use.' : ''
      };
      Object.entries(errors).forEach(([k, v]) => setError(m, k, v));
      const first = Object.values(errors).find(Boolean);
      if (first) { toast(t(first), 'error'); return false; }
      Object.assign(p, { name: value('name'), email, department: value('department'), phone: value('phone'), photo });
      warnStorage(Data.save());
      App.render();
      toast(t('Profile updated.'));
    } }]
  });
  $('[name=photo]', modal).onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) { e.target.value = ''; return toast(t('Choose an image file under 5 MB.'), 'error'); }
    resizePhoto(file, (url) => { photo = url; });
  };
  $('[data-remove]', modal).onclick = () => { photo = ''; $('[name=photo]', modal).value = ''; toast(t('Remove photo') + ' ✓', 'warning'); };
}

function renderSettings(page) {
  const row = (title, text, control) => `<div class="setting"><div><b>${t(title)}</b><p class="muted small">${t(text)}</p></div>${control}</div>`;
  const toggle = (name, checked, label) => `<label class="switch"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''} aria-label="${t(label)}"><span></span></label>`;
  page.innerHTML = `${pageHead(t('Settings'))}<div class="card">
    ${row('Dark mode', 'Use a darker colour theme.', toggle('dark', document.documentElement.dataset.theme === 'dark', 'Dark mode'))}
    ${row('Notifications', 'Show alerts in the top bar.', toggle('notifications', App.notificationsOn(), 'Notifications'))}
    ${row('Language', 'Choose the interface language.', `<select name="language" aria-label="${t('Language')}">${options([['en', 'English'], ['ar', 'العربية']], LANG)}</select>`)}
    ${row('Profile settings', 'Update your name, email and photo.', `<button type="button" class="btn secondary" data-profile>${t('Edit Profile')}</button>`)}
    ${row('Reset demo data', 'Restore the original mock data.', `<button type="button" class="btn danger" data-reset>${t('Reset')}</button>`)}
  </div>`;

  page.addEventListener('change', (e) => {
    const { name, checked, value } = e.target;
    if (name === 'dark') App.setTheme(checked ? 'dark' : 'light');
    if (name === 'notifications') { Store.set('uniattend.notifications', checked); App.updateNotifications(); }
    if (name === 'language') App.setLanguage(value);
    toast(t('Settings saved.'));
  });
  page.addEventListener('click', (e) => {
    if (e.target.closest('[data-profile]')) editProfile();
    if (e.target.closest('[data-reset]')) {
      confirmModal('Reset demo data', 'This deletes every change you made. Continue?', 'Reset', () => {
        Data.reset();
        Auth.restore();
        App.render();
        toast(t('Demo data restored.'));
      });
    }
  });
}
