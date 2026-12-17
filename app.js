
const express = require('express');
const app = express();

app.use(express.json());

// Environment configuration
const PORT = process.env.PORT || 3000;
const APP_NAME = process.env.APP_NAME || "Student Management DEV";
const NODE_ENV = process.env.NODE_ENV || "development";

// Temporary student data
let students = [
    { id: 1, name: "Rahul", course: "CSE" },
    { id: 2, name: "Anjali", course: "ECE" }
];

// Home route
app.get('/', (req, res) => {
    res.send(`
        <h1>${APP_NAME}</h1>
        <h2>Multi-Environment Deployment Automation</h2>
        <p>Environment: ${NODE_ENV}</p>
        <p>Status: Application Running Successfully</p>
    `);
});

// Health check
app.get('/health', (req, res) => {
    res.json({
        status: "UP",
        environment: NODE_ENV,
        application: APP_NAME
    });
});

// Get all students
app.get('/students', (req, res) => {
    res.json(students);
});

// Add a student
app.post('/students', (req, res) => {
    const { name, course } = req.body;

    if (!name || !course) {
        return res.status(400).json({
            message: "Name and course are required"
        });
    }

    const newStudent = {
        id: students.length + 1,
        name,
        course
    };

    students.push(newStudent);

    res.status(201).json({
        message: "Student added successfully",
        student: newStudent
    });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`${APP_NAME} running on port ${PORT}`);
});
