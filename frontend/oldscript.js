document.addEventListener('DOMContentLoaded', () => {
    // --- Sample Data (Replace with your backend API calls) ---
    let mandals = [{ srNo: 1, name: 'Adajan', area: 'Surat' }];
    let students = [
        { id: 'S-001', name: 'John Doe', address: '123 Main St', dob: '1998-05-15', mobile: '9876543210', mandal: 'Adajan' },
        { id: 'S-002', name: 'Jane Smith', address: '456 Oak Ave', dob: '1999-11-20', mobile: '9988776655', mandal: 'Adajan' }
    ];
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

    // --- Helper Functions ---
    const generateStudentId = () => `S-${(students.length + 1).toString().padStart(3, '0')}`;
    const getStudentData = (id) => students.find(s => s.id === id);

    // --- Navigation Logic ---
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
            if (targetId === 'student-management') { displayStudents(); updateMandalSelect(); }
            if (targetId === 'mandal-management') { displayMandals(); }
        });
    });

    // --- Mandal Management ---
    const displayMandals = () => {
        mandalTableBody.innerHTML = '';
        mandals.forEach(mandal => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${mandal.srNo}</td>
                <td>${mandal.name}</td>
                <td>${mandal.area}</td>
                <td class="action-buttons">
                    <button class="btn btn-secondary delete-btn" data-type="mandal" data-id="${mandal.srNo}">Delete</button>
                </td>
            `;
            mandalTableBody.appendChild(row);
        });
        attachDeleteListeners();
    };

    mandalForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const mandalName = document.getElementById('mandal-name').value;
        const areaName = document.getElementById('area-name').value;
        const newMandal = { srNo: mandals.length + 1, name: mandalName, area: areaName };
        mandals.push(newMandal);
        mandalForm.reset();
        displayMandals();
        alert('Mandal added!');
    });

    // --- Student Management ---
    const updateMandalSelect = () => {
        mandalSelect.innerHTML = '<option value="">-- Select Mandal --</option>';
        mandals.forEach(mandal => {
            const option = document.createElement('option');
            option.value = mandal.name;
            option.textContent = mandal.name;
            mandalSelect.appendChild(option);
        });
    };

    const displayStudents = () => {
        studentTableBody.innerHTML = '';
        students.forEach(student => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${student.id}</td>
                <td>${student.name}</td>
                <td>${student.mandal}</td>
                <td>${student.mobile}</td>
                <td class="action-buttons">
                    <button class="btn btn-secondary edit-btn" data-id="${student.id}">Edit</button>
                    <button class="btn btn-secondary delete-btn" data-type="student" data-id="${student.id}">Delete</button>
                    <button class="btn btn-secondary qr-btn" data-id="${student.id}">QR Code</button>
                </td>
            `;
            studentTableBody.appendChild(row);
        });
        attachStudentTableListeners();
    };

    const attachStudentTableListeners = () => {
        document.querySelectorAll('.edit-btn').forEach(btn => btn.addEventListener('click', handleStudentEdit));
        document.querySelectorAll('.qr-btn').forEach(btn => btn.addEventListener('click', handleQR));
        attachDeleteListeners();
    };

    const handleStudentEdit = (e) => {
        const studentId = e.target.dataset.id;
        const student = getStudentData(studentId);
        if (student) {
            document.getElementById('student-id').value = student.id;
            document.getElementById('student-name').value = student.name;
            document.getElementById('student-address').value = student.address;
            document.getElementById('student-dob').value = student.dob;
            document.getElementById('student-mobile').value = student.mobile;
            document.getElementById('mandal-select').value = student.mandal;
            document.getElementById('add-student-btn').textContent = 'Update Student';
            document.getElementById('cancel-student-btn').style.display = 'inline-block';
        }
    };

    studentForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const studentId = document.getElementById('student-id').value;
        const studentData = {
            id: studentId || generateStudentId(),
            name: document.getElementById('student-name').value,
            address: document.getElementById('student-address').value,
            dob: document.getElementById('student-dob').value,
            mobile: document.getElementById('student-mobile').value,
            mandal: document.getElementById('mandal-select').value,
        };

        if (studentId) {
            const index = students.findIndex(s => s.id === studentId);
            if (index > -1) {
                students[index] = studentData;
                alert(`Student ${studentData.name} updated!`);
            }
        } else {
            students.push(studentData);
            alert(`Student ${studentData.name} added!`);
        }
        
        studentForm.reset();
        document.getElementById('student-id').value = '';
        document.getElementById('add-student-btn').textContent = 'Add Student';
        document.getElementById('cancel-student-btn').style.display = 'none';
        displayStudents();
    });

    document.getElementById('cancel-student-btn').addEventListener('click', () => {
        studentForm.reset();
        document.getElementById('student-id').value = '';
        document.getElementById('add-student-btn').textContent = 'Add Student';
        document.getElementById('cancel-student-btn').style.display = 'none';
    });
    
    // Universal Delete
    const attachDeleteListeners = () => {
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const type = e.target.dataset.type;
                const id = e.target.dataset.id;
                if (confirm(`Are you sure you want to delete this ${type}?`)) {
                    if (type === 'mandal') {
                        mandals = mandals.filter(m => m.srNo !== parseInt(id));
                        displayMandals();
                    } else if (type === 'student') {
                        students = students.filter(s => s.id !== id);
                        displayStudents();
                    }
                    alert(`${type} deleted!`);
                }
            });
        });
    };

    // --- QR Code & Modal Logic ---
    const handleQR = (e) => {
        const studentId = e.target.dataset.id;
        const student = getStudentData(studentId);
        if (student) {
            qrModal.style.display = 'block';
            qrModalName.textContent = `Name: ${student.name} | ID: ${student.id}`;

            new QRious({
                element: qrCanvas,
                value: student.id,
                size: 200
            });
            downloadQrBtn.href = qrCanvas.toDataURL('image/png');
            downloadQrBtn.download = `${student.id}-qrcode.png`;
            sendQrBtn.href = `mailto:?subject=Your Student QR Code&body=Hello ${student.name},%0D%0AHere is your QR code for attendance. Your ID is: ${student.id}`;
        }
    };
    document.querySelector('.close-btn').addEventListener('click', () => qrModal.style.display = 'none');
    window.addEventListener('click', (e) => { if (e.target === qrModal) { qrModal.style.display = 'none'; } });


    // --- Attendance Logic ---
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
                                recordAttendance(code.data, 'QR Code');
                                qrStatus.textContent = `Scanned: ${code.data}`;
                                stopQrScanner();
                                setTimeout(startQrScanner, 3000);
                            }
                        }
                    }, 500);
                }).catch(err => { qrStatus.textContent = "Error: Could not access webcam."; });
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
    const recordAttendance = (identifier, method) => {
        const student = students.find(s => s.id === identifier || s.mobile === identifier);
        if (student) {
            const record = {
                studentId: student.id,
                name: student.name,
                mandal: student.mandal,
                date: new Date().toLocaleDateString(),
                time: new Date().toLocaleTimeString(),
                method: method
            };
            attendanceRecords.unshift(record);
            console.log('Attendance recorded:', record);
            alert(`Attendance recorded for ${student.name} (${student.id})`);
        } else {
            alert(`Student with ID/Mobile '${identifier}' not found.`);
        }
    };

    // --- Reports Logic ---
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

    const filterReports = (filterType) => {
        const now = new Date();
        let filteredRecords = [];
        if (filterType === 'weekly') {
            const oneWeekAgo = new Date(now.setDate(now.getDate() - 7));
            filteredRecords = attendanceRecords.filter(rec => new Date(rec.date) >= oneWeekAgo);
        } else if (filterType === 'monthly') {
            const oneMonthAgo = new Date(now.setMonth(now.getMonth() - 1));
            filteredRecords = attendanceRecords.filter(rec => new Date(rec.date) >= oneMonthAgo);
        }
        return filteredRecords;
    };

    document.getElementById('weekly-report-btn').addEventListener('click', () => {
        const weeklyRecords = filterReports('weekly');
        updateReportTable(weeklyRecords);
    });

    document.getElementById('monthly-report-btn').addEventListener('click', () => {
        const monthlyRecords = filterReports('monthly');
        updateReportTable(monthlyRecords);
    });

    const updateReportTable = (records) => {
        reportTableBody.innerHTML = '';
        records.forEach(record => {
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

    // --- Download Functions ---
    document.querySelectorAll('.btn-download').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const format = e.target.dataset.format;
            const data = attendanceRecords.map(({ studentId, name, mandal, date, time, method }) => ({ studentId, name, mandal, date, time, method }));
            if (data.length === 0) {
                alert("No data to download.");
                return;
            }
            switch (format) {
                case 'csv':
                    downloadCSV(data);
                    break;
                case 'xlsx':
                    downloadXLSX(data);
                    break;
                case 'pdf':
                    downloadPDF(data);
                    break;
            }
        });
    });

    const downloadCSV = (data) => {
        const csv = Papa.unparse(data);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'attendance_report.csv';
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const downloadXLSX = (data) => {
        const worksheet = XLSX.utils.json_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Attendance Report");
        XLSX.writeFile(workbook, 'attendance_report.xlsx');
    };

    const downloadPDF = (data) => {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        const tableData = data.map(item => [item.studentId, item.name, item.mandal, item.date, item.time, item.method]);
        doc.text("Attendance Report", 14, 15);
        doc.autoTable({
            head: [['Student ID', 'Name', 'Mandal', 'Date', 'Time', 'Method']],
            body: tableData,
            startY: 20,
            headStyles: { fillColor: [76, 175, 80] },
            didDrawPage: function (data) {
                doc.text(`Page ${doc.internal.getNumberOfPages()}`, data.settings.margin.left, doc.internal.pageSize.height - 10);
            }
        });
        doc.save('attendance_report.pdf');
    };

    // Initialize the page with default content
    displayMandals();
    displayStudents();
    updateMandalSelect();
});