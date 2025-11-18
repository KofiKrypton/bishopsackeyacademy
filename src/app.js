// School Fees Management System - Main Application

// Data Storage Manager
class DataManager {
  constructor() {
    this.students = this.loadData('students') || [];
    this.payments = this.loadData('payments') || [];
    this.receiptCounter = parseInt(localStorage.getItem('receiptCounter')) || 1000;
  }

  loadData(key) {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : null;
  }

  saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  addStudent(student) {
    const id = 'STU' + Date.now();
    const newStudent = {
      id,
      ...student,
      amountPaid: 0,
      balance: parseFloat(student.totalFees),
      createdAt: new Date().toISOString()
    };
    this.students.push(newStudent);
    this.saveData('students', this.students);
    return newStudent;
  }

  getStudents() {
    return this.students;
  }

  getStudent(id) {
    return this.students.find(s => s.id === id);
  }

  updateStudent(id, updates) {
    const index = this.students.findIndex(s => s.id === id);
    if (index !== -1) {
      this.students[index] = { ...this.students[index], ...updates };
      this.saveData('students', this.students);
      return this.students[index];
    }
    return null;
  }

  deleteStudent(id) {
    this.students = this.students.filter(s => s.id !== id);
    this.saveData('students', this.students);
  }

  addPayment(payment) {
    const receiptNo = 'RCP' + this.receiptCounter++;
    localStorage.setItem('receiptCounter', this.receiptCounter);
    
    const newPayment = {
      id: 'PAY' + Date.now(),
      receiptNo,
      ...payment,
      createdAt: new Date().toISOString()
    };
    
    this.payments.push(newPayment);
    this.saveData('payments', this.payments);
    
    // Update student balance
    const student = this.getStudent(payment.studentId);
    if (student) {
      const newAmountPaid = student.amountPaid + parseFloat(payment.amount);
      const newBalance = student.totalFees - newAmountPaid;
      this.updateStudent(payment.studentId, {
        amountPaid: newAmountPaid,
        balance: newBalance
      });
    }
    
    return newPayment;
  }

  getPayments() {
    return this.payments;
  }

  getPaymentsByStudent(studentId) {
    return this.payments.filter(p => p.studentId === studentId);
  }

  getPayment(receiptNo) {
    return this.payments.find(p => p.receiptNo === receiptNo);
  }

  getStats() {
    const totalStudents = this.students.length;
    const totalCollected = this.students.reduce((sum, s) => sum + s.amountPaid, 0);
    const totalPending = this.students.reduce((sum, s) => sum + s.balance, 0);
    const totalTransactions = this.payments.length;
    
    return {
      totalStudents,
      totalCollected,
      totalPending,
      totalTransactions
    };
  }
}

// UI Manager
class UIManager {
  constructor(dataManager) {
    this.dataManager = dataManager;
    this.currentSection = 'dashboard';
    this.init();
  }

  init() {
    this.setupNavigation();
    this.setupModals();
    this.setupForms();
    this.setupEventListeners();
    this.renderDashboard();
  }

  setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const section = item.dataset.section;
        this.switchSection(section);
      });
    });
  }

  switchSection(section) {
    // Update nav
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.remove('active');
    });
    document.querySelector(`[data-section="${section}"]`).classList.add('active');

    // Update content
    document.querySelectorAll('.content-section').forEach(sec => {
      sec.classList.remove('active');
    });
    document.getElementById(section).classList.add('active');

    this.currentSection = section;

    // Render section content
    switch(section) {
      case 'dashboard':
        this.renderDashboard();
        break;
      case 'students':
        this.renderStudents();
        break;
      case 'payments':
        this.renderPaymentForm();
        break;
      case 'history':
        this.renderHistory();
        break;
    }
  }

  setupModals() {
    // Student Modal
    const studentModal = document.getElementById('studentModal');
    const addStudentBtn = document.getElementById('addStudentBtn');
    const cancelStudentBtn = document.getElementById('cancelStudent');
    const closeButtons = document.querySelectorAll('.close');

    addStudentBtn.addEventListener('click', () => {
      studentModal.style.display = 'block';
    });

    cancelStudentBtn.addEventListener('click', () => {
      studentModal.style.display = 'none';
      document.getElementById('studentForm').reset();
    });

    closeButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        studentModal.style.display = 'none';
        document.getElementById('receiptModal').style.display = 'none';
      });
    });

    // Receipt Modal
    document.getElementById('closeReceiptBtn').addEventListener('click', () => {
      document.getElementById('receiptModal').style.display = 'none';
    });

    document.getElementById('printReceiptBtn').addEventListener('click', () => {
      window.print();
    });

    // Close modal on outside click
    window.addEventListener('click', (e) => {
      if (e.target.classList.contains('modal')) {
        e.target.style.display = 'none';
      }
    });
  }

  setupForms() {
    // Student Form
    document.getElementById('studentForm').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleAddStudent();
    });

    // Payment Form
    document.getElementById('paymentForm').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleAddPayment();
    });

    // Set default date to today
    document.getElementById('paymentDate').valueAsDate = new Date();
  }

  setupEventListeners() {
    // Student search
    document.getElementById('studentSearch').addEventListener('input', (e) => {
      this.filterStudents(e.target.value);
    });

    // History search
    document.getElementById('historySearch').addEventListener('input', (e) => {
      this.filterHistory(e.target.value);
    });

    // History filter
    document.getElementById('historyFilter').addEventListener('change', (e) => {
      this.filterHistoryByDate(e.target.value);
    });

    // Payment student selection
    document.getElementById('paymentStudent').addEventListener('change', (e) => {
      this.showStudentInfo(e.target.value);
    });
  }

  handleAddStudent() {
    const formData = {
      name: document.getElementById('studentName').value,
      class: document.getElementById('studentClass').value,
      contact: document.getElementById('studentContact').value,
      email: document.getElementById('studentEmail').value,
      totalFees: parseFloat(document.getElementById('studentFees').value)
    };

    this.dataManager.addStudent(formData);
    document.getElementById('studentModal').style.display = 'none';
    document.getElementById('studentForm').reset();
    this.renderStudents();
    this.renderDashboard();
    this.showNotification('Student added successfully!');
  }

  handleAddPayment() {
    const studentId = document.getElementById('paymentStudent').value;
    const amount = parseFloat(document.getElementById('paymentAmount').value);
    const student = this.dataManager.getStudent(studentId);

    if (amount > student.balance) {
      alert('Payment amount exceeds the remaining balance!');
      return;
    }

    const paymentData = {
      studentId,
      amount,
      date: document.getElementById('paymentDate').value,
      method: document.getElementById('paymentMethod').value,
      term: document.getElementById('paymentTerm').value,
      notes: document.getElementById('paymentNotes').value
    };

    const payment = this.dataManager.addPayment(paymentData);
    document.getElementById('paymentForm').reset();
    document.getElementById('studentInfo').style.display = 'none';
    document.getElementById('paymentDate').valueAsDate = new Date();
    
    this.renderDashboard();
    this.showNotification('Payment recorded successfully!');
    this.showReceipt(payment);
  }

  renderDashboard() {
    const stats = this.dataManager.getStats();
    
    document.getElementById('totalStudents').textContent = stats.totalStudents;
    document.getElementById('totalCollected').textContent = '$' + stats.totalCollected.toFixed(2);
    document.getElementById('totalPending').textContent = '$' + stats.totalPending.toFixed(2);
    document.getElementById('totalTransactions').textContent = stats.totalTransactions;

    // Recent payments
    const payments = this.dataManager.getPayments().slice(-5).reverse();
    const tbody = document.getElementById('recentPaymentsBody');
    
    if (payments.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No recent payments</td></tr>';
      return;
    }

    tbody.innerHTML = payments.map(payment => {
      const student = this.dataManager.getStudent(payment.studentId);
      return `
        <tr>
          <td>${payment.receiptNo}</td>
          <td>${student ? student.name : 'Unknown'}</td>
          <td>$${payment.amount.toFixed(2)}</td>
          <td>${this.formatDate(payment.date)}</td>
          <td>${payment.method}</td>
        </tr>
      `;
    }).join('');
  }

  renderStudents() {
    const students = this.dataManager.getStudents();
    const tbody = document.getElementById('studentsBody');
    
    if (students.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No students added yet</td></tr>';
      return;
    }

    tbody.innerHTML = students.map(student => `
      <tr>
        <td>${student.id}</td>
        <td>${student.name}</td>
        <td>${student.class}</td>
        <td>${student.contact}</td>
        <td>$${student.totalFees.toFixed(2)}</td>
        <td>$${student.amountPaid.toFixed(2)}</td>
        <td class="${student.balance > 0 ? 'balance-pending' : 'balance-paid'}">
          $${student.balance.toFixed(2)}
        </td>
        <td>
          <button class="btn-icon" onclick="ui.viewStudentDetails('${student.id}')" title="View Details">👁️</button>
          <button class="btn-icon" onclick="ui.deleteStudent('${student.id}')" title="Delete">🗑️</button>
        </td>
      </tr>
    `).join('');
  }

  renderPaymentForm() {
    const students = this.dataManager.getStudents();
    const select = document.getElementById('paymentStudent');
    
    select.innerHTML = '<option value="">-- Select Student --</option>' +
      students.map(student => `
        <option value="${student.id}">
          ${student.name} - ${student.class} (Balance: $${student.balance.toFixed(2)})
        </option>
      `).join('');
  }

  showStudentInfo(studentId) {
    const infoDiv = document.getElementById('studentInfo');
    
    if (!studentId) {
      infoDiv.style.display = 'none';
      return;
    }

    const student = this.dataManager.getStudent(studentId);
    if (student) {
      document.getElementById('infoName').textContent = student.name;
      document.getElementById('infoClass').textContent = student.class;
      document.getElementById('infoTotalFees').textContent = '$' + student.totalFees.toFixed(2);
      document.getElementById('infoAmountPaid').textContent = '$' + student.amountPaid.toFixed(2);
      document.getElementById('infoBalance').textContent = '$' + student.balance.toFixed(2);
      infoDiv.style.display = 'block';
    }
  }

  renderHistory() {
    const payments = this.dataManager.getPayments().reverse();
    const tbody = document.getElementById('historyBody');
    
    if (payments.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No payment history</td></tr>';
      return;
    }

    tbody.innerHTML = payments.map(payment => {
      const student = this.dataManager.getStudent(payment.studentId);
      return `
        <tr>
          <td>${payment.receiptNo}</td>
          <td>${this.formatDate(payment.date)}</td>
          <td>${student ? student.name : 'Unknown'}</td>
          <td>${student ? student.class : '-'}</td>
          <td>$${payment.amount.toFixed(2)}</td>
          <td>${payment.method}</td>
          <td>${payment.term}</td>
          <td>
            <button class="btn-icon" onclick="ui.viewReceipt('${payment.receiptNo}')" title="View Receipt">🧾</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  filterStudents(searchTerm) {
    const students = this.dataManager.getStudents();
    const filtered = students.filter(student => 
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.class.toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    const tbody = document.getElementById('studentsBody');
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No students found</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(student => `
      <tr>
        <td>${student.id}</td>
        <td>${student.name}</td>
        <td>${student.class}</td>
        <td>${student.contact}</td>
        <td>$${student.totalFees.toFixed(2)}</td>
        <td>$${student.amountPaid.toFixed(2)}</td>
        <td class="${student.balance > 0 ? 'balance-pending' : 'balance-paid'}">
          $${student.balance.toFixed(2)}
        </td>
        <td>
          <button class="btn-icon" onclick="ui.viewStudentDetails('${student.id}')" title="View Details">👁️</button>
          <button class="btn-icon" onclick="ui.deleteStudent('${student.id}')" title="Delete">🗑️</button>
        </td>
      </tr>
    `).join('');
  }

  filterHistory(searchTerm) {
    const payments = this.dataManager.getPayments();
    const filtered = payments.filter(payment => {
      const student = this.dataManager.getStudent(payment.studentId);
      return payment.receiptNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
             (student && student.name.toLowerCase().includes(searchTerm.toLowerCase()));
    }).reverse();
    
    this.renderFilteredHistory(filtered);
  }

  filterHistoryByDate(filter) {
    const payments = this.dataManager.getPayments();
    const now = new Date();
    
    let filtered = payments;
    
    if (filter === 'today') {
      filtered = payments.filter(p => {
        const paymentDate = new Date(p.date);
        return paymentDate.toDateString() === now.toDateString();
      });
    } else if (filter === 'week') {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      filtered = payments.filter(p => new Date(p.date) >= weekAgo);
    } else if (filter === 'month') {
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      filtered = payments.filter(p => new Date(p.date) >= monthAgo);
    }
    
    this.renderFilteredHistory(filtered.reverse());
  }

  renderFilteredHistory(payments) {
    const tbody = document.getElementById('historyBody');
    
    if (payments.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No payments found</td></tr>';
      return;
    }

    tbody.innerHTML = payments.map(payment => {
      const student = this.dataManager.getStudent(payment.studentId);
      return `
        <tr>
          <td>${payment.receiptNo}</td>
          <td>${this.formatDate(payment.date)}</td>
          <td>${student ? student.name : 'Unknown'}</td>
          <td>${student ? student.class : '-'}</td>
          <td>$${payment.amount.toFixed(2)}</td>
          <td>${payment.method}</td>
          <td>${payment.term}</td>
          <td>
            <button class="btn-icon" onclick="ui.viewReceipt('${payment.receiptNo}')" title="View Receipt">🧾</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  showReceipt(payment) {
    const student = this.dataManager.getStudent(payment.studentId);
    const receiptContent = document.getElementById('receiptContent');
    
    receiptContent.innerHTML = `
      <div class="receipt">
        <div class="receipt-header">
          <h1>SCHOOL NAME</h1>
          <p>123 Education Street, City, State 12345</p>
          <p>Phone: (555) 123-4567 | Email: info@school.edu</p>
        </div>
        
        <div class="receipt-title">
          <h2>PAYMENT RECEIPT</h2>
          <p class="receipt-number">Receipt No: ${payment.receiptNo}</p>
        </div>
        
        <div class="receipt-details">
          <div class="detail-row">
            <span class="detail-label">Date:</span>
            <span class="detail-value">${this.formatDate(payment.date)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Student Name:</span>
            <span class="detail-value">${student.name}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Student ID:</span>
            <span class="detail-value">${student.id}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Class:</span>
            <span class="detail-value">${student.class}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Term/Session:</span>
            <span class="detail-value">${payment.term}</span>
          </div>
        </div>
        
        <div class="receipt-payment">
          <table class="receipt-table">
            <thead>
              <tr>
                <th>Description</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>School Fees Payment</td>
                <td>$${payment.amount.toFixed(2)}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <th>Total Paid</th>
                <th>$${payment.amount.toFixed(2)}</th>
              </tr>
            </tfoot>
          </table>
        </div>
        
        <div class="receipt-summary">
          <div class="summary-row">
            <span>Payment Method:</span>
            <span>${payment.method}</span>
          </div>
          <div class="summary-row">
            <span>Total Fees:</span>
            <span>$${student.totalFees.toFixed(2)}</span>
          </div>
          <div class="summary-row">
            <span>Total Paid:</span>
            <span>$${student.amountPaid.toFixed(2)}</span>
          </div>
          <div class="summary-row highlight">
            <span>Remaining Balance:</span>
            <span>$${student.balance.toFixed(2)}</span>
          </div>
        </div>
        
        ${payment.notes ? `<div class="receipt-notes"><strong>Notes:</strong> ${payment.notes}</div>` : ''}
        
        <div class="receipt-footer">
          <p>Thank you for your payment!</p>
          <p class="signature-line">_______________________</p>
          <p>Authorized Signature</p>
        </div>
      </div>
    `;
    
    document.getElementById('receiptModal').style.display = 'block';
  }

  viewReceipt(receiptNo) {
    const payment = this.dataManager.getPayment(receiptNo);
    if (payment) {
      this.showReceipt(payment);
    }
  }

  viewStudentDetails(studentId) {
    const student = this.dataManager.getStudent(studentId);
    const payments = this.dataManager.getPaymentsByStudent(studentId);
    
    let details = `Student: ${student.name}\n`;
    details += `Class: ${student.class}\n`;
    details += `Contact: ${student.contact}\n`;
    details += `Total Fees: $${student.totalFees.toFixed(2)}\n`;
    details += `Amount Paid: $${student.amountPaid.toFixed(2)}\n`;
    details += `Balance: $${student.balance.toFixed(2)}\n\n`;
    details += `Payment History (${payments.length} transactions):\n`;
    
    payments.forEach(p => {
      details += `- ${p.receiptNo}: $${p.amount.toFixed(2)} on ${this.formatDate(p.date)}\n`;
    });
    
    alert(details);
  }

  deleteStudent(studentId) {
    if (confirm('Are you sure you want to delete this student? This action cannot be undone.')) {
      this.dataManager.deleteStudent(studentId);
      this.renderStudents();
      this.renderDashboard();
      this.showNotification('Student deleted successfully');
    }
  }

  formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  }

  showNotification(message) {
    // Simple notification - could be enhanced with a toast library
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.classList.add('show');
    }, 10);
    
    setTimeout(() => {
      notification.classList.remove('show');
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }
}

// Initialize the application
const dataManager = new DataManager();
const ui = new UIManager(dataManager);

// Make ui globally accessible for inline event handlers
window.ui = ui;
