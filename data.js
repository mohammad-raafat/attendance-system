/* data.js: mock data, persistence and lookups */
'use strict';

const DB_KEY = 'uniattend.db.v1';

/* Seeded random numbers, so the demo data is identical on every fresh load */
function seededRandom(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function createMockData() {
  const rand = seededRandom(2026);
  const doctors = [
    { id: 'D001', name: 'Dr. Ahmed Hassan', email: 'ahmed.hassan@uni.edu.eg', department: 'Computer Science', phone: '+20 100 000 0001' },
    { id: 'D002', name: 'Dr. Mona El-Sayed', email: 'mona.elsayed@uni.edu.eg', department: 'Information Systems', phone: '+20 100 000 0002' }
  ];

  const names = ['Omar Khaled', 'Salma Ibrahim', 'Youssef Adel', 'Nour Mostafa', 'Mariam Tarek', 'Karim Fathy', 'Habiba Ashraf', 'Mostafa Nabil', 'Farah Samir', 'Ali Mahmoud', 'Rana Hesham', 'Hassan Gamal', 'Jana Wael', 'Mahmoud Reda', 'Aya Sherif', 'Ziad Emad', 'Malak Hany', 'Seif Amr', 'Dina Magdy', 'Abdelrahman Saad', 'Laila Osama', 'Marwan Yasser', 'Shahd Essam', 'Tarek Fouad'];
  const students = names.map((name, i) => ({
    id: String(20230001 + i), name,
    email: `${name.toLowerCase().replace(/\s+/g, '.')}@std.uni.edu.eg`,
    department: i % 3 === 2 ? 'Information Systems' : 'Computer Science',
    level: i % 4 === 3 ? 4 : 3,
    group: ['G1', 'G2', 'G3'][i % 3],
    phone: ''
  }));

  // weekday: 0 = Sunday ... 4 = Thursday
  const courses = [
    { code: 'CS301', name: 'Data Structures', doctorId: 'D001', weekday: 0, time: '09:00' },
    { code: 'CS305', name: 'Database Systems', doctorId: 'D001', weekday: 1, time: '11:00' },
    { code: 'CS412', name: 'Software Engineering', doctorId: 'D001', weekday: 3, time: '13:00' },
    { code: 'IS320', name: 'Systems Analysis', doctorId: 'D002', weekday: 2, time: '10:00' },
    { code: 'IS410', name: 'Information Security', doctorId: 'D002', weekday: 4, time: '12:00' }
  ];
  courses.forEach((c, ci) => { c.studentIds = students.filter((_, i) => (i + ci) % 7 !== 0).map((s) => s.id); });

  // Each student's chance of attending; a few are deliberately low
  const weak = { 2: 0.42, 9: 0.5, 17: 0.55 };
  const chance = students.map((_, i) => weak[i] ?? 0.72 + rand() * 0.25);

  const records = [];
  const today = new Date();
  for (let back = 70; back >= 1; back--) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
    courses.filter((c) => c.weekday === day.getDay()).forEach((course) => {
      course.studentIds.forEach((sid) => {
        const i = Number(sid) - 20230001;
        const r = rand();
        const status = r < chance[i] - 0.07 ? 'present' : r < chance[i] ? 'late' : 'absent';
        records.push({ id: `${course.code}-${toISO(day)}-Lecture-${sid}`, studentId: sid, courseCode: course.code, group: students[i].group, date: toISO(day), time: course.time, classType: 'Lecture', status });
      });
    });
  }

  // Login accounts. Plain-text demo passwords: never do this in a real system.
  const users = [
    ...doctors.map((d) => ({ role: 'doctor', profileId: d.id, password: 'doctor123' })),
    ...students.map((s) => ({ role: 'student', profileId: s.id, password: 'student123' }))
  ];

  const now = Date.now();
  const note = (n, userId, text, link, hoursAgo) => ({ id: 'n' + n, userId, text, link, time: now - hoursAgo * 3600000, read: false });
  const notifications = [
    note(1, 'D001', 'Attendance has been saved successfully.', 'records', 2),
    note(2, 'D001', 'Youssef Adel attendance is below 60%.', 'student/20230003', 5),
    note(3, 'D001', 'New attendance report available.', 'reports', 26),
    note(4, 'D002', 'New attendance report available.', 'reports', 8),
    note(5, 'D002', 'Ali Mahmoud attendance is below 60%.', 'student/20230010', 30),
    note(6, '20230001', 'New attendance report available.', 'my-attendance', 4),
    note(7, '20230003', 'Your attendance is below 60%.', 'my-attendance', 3)
  ];

  return { users, doctors, students, courses, attendanceRecords: records, notifications };
}

const Data = {
  db: null,
  load() {
    const saved = Store.get(DB_KEY);
    const valid = saved && ['users', 'doctors', 'students', 'courses', 'attendanceRecords', 'notifications'].every((k) => Array.isArray(saved[k]));
    this.db = valid ? saved : createMockData();
    if (!valid) this.save();
  },
  save() { return Store.set(DB_KEY, this.db); },
  reset() { Store.remove(DB_KEY); this.db = createMockData(); this.save(); },

  student(id) { return this.db.students.find((s) => s.id === id); },
  course(code) { return this.db.courses.find((c) => c.code === code); },
  doctor(id) { return this.db.doctors.find((d) => d.id === id); },
  profile(user) { return user.role === 'doctor' ? this.doctor(user.profileId) : this.student(user.profileId); },
  coursesOfDoctor(id) { return this.db.courses.filter((c) => c.doctorId === id); },
  coursesOfStudent(id) { return this.db.courses.filter((c) => c.studentIds.includes(id)); },
  studentsOfDoctor(id) {
    const ids = new Set(this.coursesOfDoctor(id).flatMap((c) => c.studentIds));
    return this.db.students.filter((s) => ids.has(s.id));
  },
  groups() { return [...new Set(this.db.students.map((s) => s.group))].sort(); },

  notify(userId, text, link) {
    if (Store.get('uniattend.notifications') === false) return;
    this.db.notifications.unshift({ id: 'n' + Date.now() + Math.random().toString(36).slice(2, 6), userId, text, link, time: Date.now(), read: false });
    this.db.notifications = this.db.notifications.slice(0, 100);
  }
};
