document.addEventListener('DOMContentLoaded', () => {
    // --- Backend API Base ---
    const API_BASE = "http://localhost:8080/api";

    // --- Local state ---
    let mandals = [];
    let students = [];
    let attendanceRecords = [];

    // --- DOM Elements ---
    const navLinks = document.querySelectorAll('.sidebar nav a');
    const contentSections = document.querySelectorAll('.content-section');
    const mandalForm = document.getElementById('mandal-form');
    const mandalTableBody = document.querySelector('#mandal-table tbody');
    const studentForm = document.getElementById('student-form');
    const studentTableBody = document.querySelector('#student-table tbody');
    const mandalSelect = document.getElementById('mandal-select');
    const attendanceTabs = document.querySelectorAll('.attendance-options .tab-btn');
    const attendanceContents = document.querySelectorAll('.tab-content');
    const webcamPreview = document.getElementById('webcam-preview');
    const qrStatus = document.getElementById('qr-status');
    const manualForm = document.getElementById('manual-form');
    const reportTableBody = document.querySelector('#report-table tbody');
    const qrModal = document.getElementById('qr-modal');
    const qrModalName = document.getElementById('qr-modal-name');
    const qrCanvas = document.getElementById('qr-canvas');
    const downloadQrBtn = document.getElementById('download-qr-btn');
    const sendQrBtn = document.getElementById('send-qr-btn');

    let qrReaderInterval;

    // --- Helper: API fetch wrapper ---
    async function api(url, options = {}) {
        const res = await fetch(`${API_BASE}${url}`, {
            headers: { "Content-Type": "application/json" },
            ...options,
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.error || `API error: ${res.status}`);
        }
        return res.json();
    }

    // --- Navigation ---
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = e.target.getAttribute('href').substring(1);

            navLinks.forEach(l => l.classList.remove('active'));
            contentSections.forEach(s => s.classList.remove('active'));

            e.target.classList.add('active');
            document.getElementById(targetId).classList.add('active');

            if (targetId === 'attendance') { startQrScanner(); } else { stopQrScanner(); }
            if (targetId === 'reports') { displayReports(); }
            if (targetId === 'student-management') { loadStudents(); updateMandalSelect(); }
            if (targetId === 'mandal-management') { loadMandals(); }
        });
    });

    // --- Mandal Management ---
    async function loadMandals() {
        mandals = await api("/mandals").catch(() => []);
        displayMandals();
        updateMandalSelect();
    }

    // --- Universal Delete ---
    function attachDeleteListeners() {
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const type = e.target.dataset.type;
                const id = e.target.dataset.id;
                if (confirm(`Are you sure you want to delete this ${type}?`)) {
                    try {
                        await api(`/${type}s/${id}`, { method: "DELETE" });
                        if (type === "mandal") await loadMandals();
                        if (type === "student") await loadStudents();
                        // alert(`${type} deleted!`);
                        Toastify({ text: `${type} deleted!`, backgroundColor: "green", duration: 3000 }).showToast();
                    } catch (err) {
                        // alert("Delete failed: " + err.message);
                        Toastify({ text: `API failed: ${err.message}`, backgroundColor: "red", duration: 3000 }).showToast();

                    }
                }
            });
        });
    }

    function updateMandalSelect() {
    mandalSelect.innerHTML = '<option value="">-- Select Mandal --</option>';
    mandals.forEach(m => {
        const option = document.createElement("option");
        option.value = m.name;
        option.textContent = m.name;
        mandalSelect.appendChild(option);
    });
}


    mandalForm.addEventListener("submit", async (e) => {
         e.preventDefault();
    const mandalName = document.getElementById("mandal-name").value;
    const areaName = document.getElementById("area-name").value;

    try {
        await api("/mandals", {
            method: "POST",
            body: JSON.stringify({ name: mandalName, area: areaName }),
        });
        mandalForm.reset();
        await loadMandals();
        Toastify({ text: "Mandal added!", backgroundColor: "green", duration: 3000 }).showToast();
    } catch (err) {
        Toastify({ text: `Mandal creation failed: ${err.message}`, backgroundColor: "red", duration: 3000 }).showToast();
    }
    });

    const displayMandals = () => {
        mandalTableBody.innerHTML = "";
        mandals.forEach((mandal, index) => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td>${index + 1}</td>
                <td>${mandal.name}</td>
                <td>${mandal.area}</td>
                <td class="action-buttons">
                    <button class="btn btn-secondary delete-btn" data-type="mandal" data-id="${mandal.id}">Delete</button>
                </td>
            `;
            mandalTableBody.appendChild(row);
        });
        attachDeleteListeners();
    };

    // --- Student Management ---
    async function loadStudents() {
        students = await api("/students").catch(() => []);
        displayStudents();
    }

    studentForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const studentId = document.getElementById("student-id").value;

        //  Use selectedMandal properly
        const selectedMandal = mandals.find(m => m.name === document.getElementById("mandal-select").value);

        if (!selectedMandal) {
            Toastify({ text: "Please select a valid Mandal", backgroundColor: "red", duration: 3000 }).showToast();
            return;
        }


        const studentData = {
        studentCode: studentId || `S-${Math.floor(Math.random() * 10000)}`,
        name: document.getElementById("student-name").value,
        mandalId: selectedMandal.id
        };

        try {
            await api("/students", {
                method: "POST",
                body: JSON.stringify(studentData),
            });

            studentForm.reset();
            document.getElementById("student-id").value = "";
            await loadStudents();
            Toastify({ text: `Student ${studentData.name} saved!`, backgroundColor: "green", duration: 3000 }).showToast();
        } catch (err) {
            Toastify({ text: `STUDENT_CREATE_FAILED: ${err.message}`, backgroundColor: "red", duration: 3000 }).showToast();
        }
    });

    const userForm = document.getElementById('user-form');
    userForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    try {
        await api("/users", {
            method: "POST",
            body: JSON.stringify({ username, password }),
        });
        userForm.reset();
        Toastify({ text: `User ${username} created successfully!`, backgroundColor: "green", duration: 3000 }).showToast();
    } catch (err) {
        Toastify({ text: `User creation failed: ${err.message}`, backgroundColor: "red", duration: 3000 }).showToast();
    }
    });


    const displayStudents = () => {
        studentTableBody.innerHTML = "";
        students.forEach((student) => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td>${student.studentCode}</td>
                <td>${student.name}</td>
                <td>${student.mandal}</td>
                <td>${student.mobile}</td>
                <td class="action-buttons">
                    <button class="btn btn-secondary qr-btn" data-id="${student.studentCode}">QR Code</button>
                </td>
            `;
            studentTableBody.appendChild(row);
        });
        attachStudentTableListeners();
    };

    const attachStudentTableListeners = () => {
        document.querySelectorAll('.qr-btn').forEach(btn => btn.addEventListener('click', handleQR));
    };

    // --- QR Modal ---
    const handleQR = (e) => {
        const studentCode = e.target.dataset.id;
        const student = students.find(s => s.studentCode === studentCode);
        if (student) {
            qrModal.style.display = 'block';
            qrModalName.textContent = `Name: ${student.name} | ID: ${student.studentCode}`;

            new QRious({
                element: qrCanvas,
                value: student.studentCode,
                size: 200
            });
            downloadQrBtn.href = qrCanvas.toDataURL('image/png');
            downloadQrBtn.download = `${student.studentCode}-qrcode.png`;
            sendQrBtn.href = `mailto:?subject=Your Student QR Code&body=Hello ${student.name},%0D%0AHere is your QR code for attendance. Your ID is: ${student.studentCode}`;
        }
    };
    document.querySelector('.close-btn').addEventListener('click', () => qrModal.style.display = 'none');
    window.addEventListener('click', (e) => { if (e.target === qrModal) { qrModal.style.display = 'none'; } });

    // --- Attendance ---
    attendanceTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetTab = tab.dataset.tab;
            attendanceTabs.forEach(t => t.classList.remove('active'));
            attendanceContents.forEach(c => c.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById(targetTab).classList.add('active');
            if (targetTab === 'qr-scan') { startQrScanner(); } else { stopQrScanner(); }
        });
    });

    const startQrScanner = () => {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
            navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
                .then(stream => {
                    webcamPreview.srcObject = stream;
                    webcamPreview.play();
                    qrReaderInterval = setInterval(() => {
                        if (webcamPreview.readyState === webcamPreview.HAVE_ENOUGH_DATA) {
                            const canvas = document.createElement('canvas');
                            const context = canvas.getContext('2d');
                            canvas.width = webcamPreview.videoWidth;
                            canvas.height = webcamPreview.videoHeight;
                            context.drawImage(webcamPreview, 0, 0, canvas.width, canvas.height);
                            const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
                            const code = jsQR(imageData.data, imageData.width, imageData.height);
                            if (code) {
                                recordAttendance(code.data, 'QR');
                                qrStatus.textContent = `Scanned: ${code.data}`;
                                stopQrScanner();
                                setTimeout(startQrScanner, 3000);
                            }
                        }
                    }, 500);
                }).catch(() => { qrStatus.textContent = "Error: Could not access webcam."; });
        }
    };

    const stopQrScanner = () => {
        clearInterval(qrReaderInterval);
        if (webcamPreview.srcObject) { webcamPreview.srcObject.getTracks().forEach(track => track.stop()); }
    };

    manualForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const identifier = document.getElementById('student-identifier').value;
        recordAttendance(identifier, 'Manual');
        manualForm.reset();
    });

    async function recordAttendance(identifier, method) {
        try {
            const eventId = 1; // Replace with real event selection later
            const record = await api("/attendance", {
                method: "POST",
                body: JSON.stringify({ studentCode: identifier, eventId, method }),
            });
            attendanceRecords.unshift({
                studentId: identifier,
                name: students.find((s) => s.studentCode === identifier)?.name || "",
                mandal: students.find((s) => s.studentCode === identifier)?.mandal || "",
                date: new Date(record.markedAt).toLocaleDateString(),
                time: new Date(record.markedAt).toLocaleTimeString(),
                method: record.method,
            });
            displayReports();
            // alert(`Attendance recorded for ${identifier}`);
            Toastify({ text: `Attendance recorded for ${identifier}`, backgroundColor: "green", duration: 3000 }).showToast();
        } catch (err) {
            // alert(err.message);
            Toastify({ text: `API failed: ${err.message}`, backgroundColor: "red", duration: 3000 }).showToast();
        }
    }

    // --- Reports ---
    const displayReports = () => {
        reportTableBody.innerHTML = '';
        attendanceRecords.forEach(record => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${record.studentId}</td>
                <td>${record.name}</td>
                <td>${record.mandal}</td>
                <td>${record.date}</td>
                <td>${record.time}</td>
                <td>${record.method}</td>
            `;
            reportTableBody.appendChild(row);
        });
    };

    // --- Initial Load ---
    loadMandals();
    loadStudents();
});
