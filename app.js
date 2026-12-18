const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const APP_NAME = process.env.APP_NAME || 'Student Management DEV';
const NODE_ENV = process.env.NODE_ENV || 'development';
const DATA_PROFILE = process.env.DATA_PROFILE || NODE_ENV;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'students-data.json');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

function initialData() {
  return {
    students: [
      { id: 1, name: 'Rahul Sharma', usn: '4VV24CS001', department: 'CSE', semester: 4, email: 'rahul@college.edu', phone: '9876543210', totalFees: 50000, paidFees: 20000 },
      { id: 2, name: 'Anjali Rao', usn: '4VV24EC002', department: 'ECE', semester: 4, email: 'anjali@college.edu', phone: '9876543211', totalFees: 50000, paidFees: 30000 }
    ],
    attendance: [], marks: [], payments: []
  };
}

fs.mkdirSync(DATA_DIR, { recursive: true });
let db;
try {
  db = fs.existsSync(DATA_FILE) ? JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) : initialData();
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
  db.students ||= []; db.attendance ||= []; db.marks ||= []; db.payments ||= [];
  // Migrate records created by the earlier, simpler student API.
  db.students = db.students.map((student, index) => ({
    id: Number(student.id) || index + 1,
    name: student.name || 'Unnamed Student',
    usn: student.usn || `LEGACY-${Number(student.id) || index + 1}`,
    department: student.department || student.course || 'CSE',
    semester: Number(student.semester) || 1,
    email: student.email || '',
    phone: student.phone || '',
    totalFees: Number(student.totalFees) || 50000,
    paidFees: Number(student.paidFees) || 0
  }));
  db.attendance = db.attendance.map(item => ({ ...item, studentId: Number(item.studentId) }));
  db.marks = db.marks.map(item => ({ ...item, studentId: Number(item.studentId) }));
  db.payments = db.payments.map(item => ({ ...item, studentId: Number(item.studentId) }));
} catch (err) {
  console.error('Database load failed:', err.message);
  process.exit(1);
}

function save() {
  const temp = `${DATA_FILE}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(db, null, 2));
  fs.renameSync(temp, DATA_FILE);
}
function studentById(id) { return db.students.find(s => s.id === Number(id)); }
function nextId(list) { return list.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1; }

app.get('/health', (req, res) => res.json({ status: 'UP', environment: NODE_ENV, dataProfile: DATA_PROFILE, application: APP_NAME }));
app.get('/api/config', (req, res) => res.json({ application: APP_NAME, environment: NODE_ENV, dataProfile: DATA_PROFILE }));

app.get('/api/dashboard', (req, res) => {
  const present = db.attendance.filter(a => a.status === 'Present').length;
  const averageAttendance = db.attendance.length ? Math.round(present / db.attendance.length * 100) : 0;
  const pendingFees = db.students.reduce((sum, s) => sum + Math.max(0, Number(s.totalFees || 0) - Number(s.paidFees || 0)), 0);
  res.json({ totalStudents: db.students.length, averageAttendance, pendingFees, totalMarksEntries: db.marks.length, environment: NODE_ENV });
});

app.get('/api/students', (req, res) => res.json(db.students));
app.post('/api/students', (req, res) => {
  const { name, usn, department, semester, email = '', phone = '' } = req.body;
  if (!name || !usn || !department || semester === undefined) return res.status(400).json({ message: 'name, usn, department and semester are required' });
  if (db.students.some(s => s.usn.toLowerCase() === String(usn).toLowerCase())) return res.status(409).json({ message: 'USN already exists' });
  const sem = Number(semester);
  if (!Number.isInteger(sem) || sem < 1 || sem > 8) return res.status(400).json({ message: 'Semester must be between 1 and 8' });
  const student = { id: nextId(db.students), name: String(name).trim(), usn: String(usn).trim(), department: String(department).trim(), semester: sem, email: String(email), phone: String(phone), totalFees: 50000, paidFees: 0 };
  db.students.push(student); save();
  res.status(201).json({ message: 'Student created successfully', student });
});
app.get('/api/students/:id', (req, res) => {
  const student = studentById(req.params.id);
  if (!student) return res.status(404).json({ message: 'Student not found' });
  res.json(student);
});
app.put('/api/students/:id', (req, res) => {
  const student = studentById(req.params.id);
  if (!student) return res.status(404).json({ message: 'Student not found' });
  ['name', 'usn', 'department', 'semester', 'email', 'phone'].forEach(k => { if (req.body[k] !== undefined) student[k] = req.body[k]; });
  save(); res.json({ message: 'Student updated successfully', student });
});
app.delete('/api/students/:id', (req, res) => {
  const student = studentById(req.params.id);
  if (!student) return res.status(404).json({ message: 'Student not found' });
  db.students = db.students.filter(s => s.id !== student.id);
  db.attendance = db.attendance.filter(a => a.studentId !== student.id);
  db.marks = db.marks.filter(m => m.studentId !== student.id);
  db.payments = db.payments.filter(p => p.studentId !== student.id);
  save(); res.json({ message: 'Student deleted successfully', id: student.id });
});

app.get('/api/attendance', (req, res) => res.json(db.attendance));
app.post('/api/attendance', (req, res) => {
  const { studentId, subject, date, status } = req.body;
  const student = studentById(studentId);
  if (!student) return res.status(404).json({ message: 'Student not found' });
  if (!subject || !date || !['Present', 'Absent'].includes(status)) return res.status(400).json({ message: 'subject, date and valid status are required' });
  const attendance = { id: nextId(db.attendance), studentId: student.id, subject: String(subject), date: String(date), status };
  db.attendance.push(attendance); save(); res.status(201).json({ message: 'Attendance recorded', attendance });
});

app.get('/api/marks', (req, res) => res.json(db.marks));
app.post('/api/marks', (req, res) => {
  const { studentId, subject } = req.body;
  const internal = Number(req.body.internal), external = Number(req.body.external);
  if (!studentById(studentId)) return res.status(404).json({ message: 'Student not found' });
  if (!subject || !Number.isFinite(internal) || !Number.isFinite(external) || internal < 0 || internal > 40 || external < 0 || external > 60) return res.status(400).json({ message: 'Provide subject, internal (0-40) and external (0-60)' });
  const marks = { id: nextId(db.marks), studentId: Number(studentId), subject: String(subject), internal, external, total: internal + external };
  db.marks.push(marks); save(); res.status(201).json({ message: 'Marks saved successfully', marks });
});

app.get('/api/fees', (req, res) => res.json(db.students.map(s => ({ studentId: s.id, name: s.name, total: s.totalFees, paid: s.paidFees, pending: s.totalFees - s.paidFees }))));
app.post('/api/fees/payment', (req, res) => {
  const student = studentById(req.body.studentId), amount = Number(req.body.amount), method = req.body.method;
  if (!student) return res.status(404).json({ message: 'Student not found' });
  if (!Number.isFinite(amount) || amount <= 0 || !method) return res.status(400).json({ message: 'A positive amount and payment method are required' });
  if (student.paidFees + amount > student.totalFees) return res.status(400).json({ message: 'Payment exceeds pending fees' });
  student.paidFees += amount;
  const payment = { id: nextId(db.payments), studentId: student.id, amount, method: String(method), date: new Date().toISOString() };
  db.payments.push(payment); save();
  res.status(201).json({ message: 'Fee payment recorded', fee: { studentId: student.id, paid: amount, totalPaid: student.paidFees, pending: student.totalFees - student.paidFees }, payment });
});

app.get('/api/reports/performance', (req, res) => {
  res.json(db.students.map(s => {
    const marks = db.marks.filter(m => m.studentId === s.id);
    const attendance = db.attendance.filter(a => a.studentId === s.id);
    return {
      id: s.id, name: s.name, usn: s.usn, department: s.department,
      averageMarks: marks.length ? Math.round(marks.reduce((sum, m) => sum + m.total, 0) / marks.length) : 0,
      attendance: attendance.length ? Math.round(attendance.filter(a => a.status === 'Present').length / attendance.length * 100) : 0
    };
  }));
});
app.get('/api/timetable', (req, res) => res.json([
  { day: 'Monday', time: '09:00-10:00', subject: 'Data Structures', room: 'CSE-101' },
  { day: 'Tuesday', time: '10:00-11:00', subject: 'Database Management', room: 'CSE-102' },
  { day: 'Wednesday', time: '11:00-12:00', subject: 'Computer Networks', room: 'CSE-103' }
]));

app.use('/api', (req, res) => res.status(404).json({ message: 'API route not found' }));
app.use((req, res) => res.status(404).send('Page not found'));

app.listen(PORT, '0.0.0.0', () => {
  console.log(`${APP_NAME} running on port ${PORT}`);
  console.log(`Environment: ${NODE_ENV}; data profile: ${DATA_PROFILE}; data file: ${DATA_FILE}`);
});
