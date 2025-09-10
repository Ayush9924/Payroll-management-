$(function () {
  // Initialize jsPDF
  window.jsPDF = window.jspdf.jsPDF;

  // Login Mechanism
  const loginPage = $('#login-page');
  const mainApp = $('#main-app');
  const loginForm = $('#loginForm');
  const loginAlert = $('#loginAlert');
  const loginBtn = $('#loginBtn');
  const btnText = $('.btn-text');
  const spinner = $('.spinner');

  // Demo login credentials (in real app use server auth)
  const demoUser = { username: 'admin', password: 'admin123' };

  loginForm.on('submit', function (e) {
    e.preventDefault();
    let username = $('#username').val().trim();
    let password = $('#password').val();
    
    // Show loading state
    btnText.addClass('hidden');
    spinner.removeClass('hidden');
    loginBtn.prop('disabled', true);
    
    // Simulate network delay
    setTimeout(function() {
      if (username === demoUser.username && password === demoUser.password) {
        loginAlert.addClass('hidden').find('.alert-message').text('');
        loginPage.hide();
        mainApp.removeClass('hidden').addClass('fade-in');
        $('#empName').focus();
        
        // Update UI with current date
        const now = new Date();
        $('#currentDate').text(now.toLocaleDateString('en-US', { 
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
        }));
      } else {
        loginAlert.removeClass('hidden').find('.alert-message').text('Invalid username or password.');
        $('#username').focus();
      }
      
      // Reset login button
      btnText.removeClass('hidden');
      spinner.addClass('hidden');
      loginBtn.prop('disabled', false);
    }, 800);
  });

  // Dark mode toggle & persistence
  const darkModeToggle = $('#darkModeToggle');
  if (localStorage.getItem('darkMode') === 'enabled') {
    $('body').addClass('dark-mode');
    darkModeToggle.prop('checked', true);
    darkModeToggle.attr('aria-checked', 'true');
  }
  darkModeToggle.on('change', function () {
    if (this.checked) {
      $('body').addClass('dark-mode');
      localStorage.setItem('darkMode', 'enabled');
      darkModeToggle.attr('aria-checked', 'true');
    } else {
      $('body').removeClass('dark-mode');
      localStorage.setItem('darkMode', 'disabled');
      darkModeToggle.attr('aria-checked', 'false');
    }
  });

  // Payroll data array
  let employees = JSON.parse(localStorage.getItem('payrollEmployees')) || [];
  let editingIndex = -1; // -1 means add mode, otherwise edit mode
  
  // Pagination variables
  let currentPage = 1;
  const rowsPerPage = 5;
  let filteredEmployees = [];

  // References
  const $employeeForm = $('#employeeForm');
  const $messageArea = $('#messageArea');
  const $empName = $('#empName');
  const $empId = $('#empId');
  const $empDept = $('#empDept');
  const $empDesig = $('#empDesig');
  const $basicPay = $('#basicPay');
  const $allowances = $('#allowances');
  const $deductions = $('#deductions');
  const $netSalary = $('#netSalary');
  const $employeeTableBody = $('#employeeTable tbody');
  const $searchInput = $('#searchInput');
  const $totalEmployees = $('#totalEmployees');
  const $totalPayroll = $('#totalPayroll');
  const $avgSalary = $('#avgSalary');
  const $totalDepartments = $('#totalDepartments');
  const $currentCount = $('#currentCount');
  const $totalCount = $('#totalCount');
  const $paginationInfo = $('#paginationInfo');
  const $paginationControls = $('#paginationControls');

  // Save employees to localStorage
  function saveEmployees() {
    localStorage.setItem('payrollEmployees', JSON.stringify(employees));
    updateStats();
  }

  // Update dashboard statistics
  function updateStats() {
    $totalEmployees.text(employees.length);
    
    const totalPayroll = employees.reduce((sum, emp) => sum + emp.netSalary, 0);
    $totalPayroll.text('₹' + totalPayroll.toLocaleString('en-IN', { maximumFractionDigits: 2 }));
    
    const avgSalary = employees.length ? totalPayroll / employees.length : 0;
    $avgSalary.text('₹' + avgSalary.toLocaleString('en-IN', { maximumFractionDigits: 2 }));
    
    const departments = new Set(employees.map(emp => emp.empDept));
    $totalDepartments.text(departments.size);
  }

  // Show alert messages
  function showAlert(message, type = 'success') {
    const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle';
    const alertClass = type === 'success' ? 'alert-success' : 'alert-error';
    $messageArea.html(
      `<div class="alert ${alertClass} fade-in" role="alert">
        <i class="fas ${icon}"></i>
        <span>${message}</span>
      </div>`
    );
    setTimeout(() => $messageArea.empty(), 6000);
  }

  // Calculate net salary and update field
  function calculateNetSalary() {
    let basic = parseFloat($basicPay.val()) || 0;
    let allow = parseFloat($allowances.val()) || 0;
    let deduct = parseFloat($deductions.val()) || 0;
    let net = basic + allow - deduct;
    if (net < 0) net = 0;
    $netSalary.val(net.toFixed(2));
  }

  // Automatically calculate net on relevant input changes
  $basicPay.on('input', calculateNetSalary);
  $allowances.on('input', calculateNetSalary);
  $deductions.on('input', calculateNetSalary);

  // Validate employee form inputs
  function validateForm() {
    if (!$empName.val().trim()) {
      showAlert('Name is required.', 'error');
      $empName.focus();
      return false;
    }
    if (!$empId.val().trim()) {
      showAlert('Employee ID is required.', 'error');
      $empId.focus();
      return false;
    }
    if (!$empDept.val().trim()) {
      showAlert('Department is required.', 'error');
      $empDept.focus();
      return false;
    }
    if (!$empDesig.val().trim()) {
      showAlert('Designation is required.', 'error');
      $empDesig.focus();
      return false;
    }
    if ($basicPay.val() === '' || parseFloat($basicPay.val()) < 0) {
      showAlert('Basic Pay must be a non-negative number.', 'error');
      $basicPay.focus();
      return false;
    }
    if ($allowances.val() !== '' && parseFloat($allowances.val()) < 0) {
      showAlert('Allowances must be zero or positive.', 'error');
      $allowances.focus();
      return false;
    }
    if ($deductions.val() !== '' && parseFloat($deductions.val()) < 0) {
      showAlert('Deductions must be zero or positive.', 'error');
      $deductions.focus();
      return false;
    }
    return true;
  }

  // Reset form to add mode
  function resetForm() {
    editingIndex = -1;
    $('#addEmployeeBtn').html('<i class="fas fa-plus-circle"></i><span>Add Employee</span>').attr('aria-label', 'Add Employee');
    $netSalary.val('');
    $employeeForm.trigger('reset');
    $empName.focus();
  }

  $('#resetFormBtn').on('click', function () {
    resetForm();
  });

  // Render pagination controls
  function renderPagination() {
    const totalPages = Math.ceil(filteredEmployees.length / rowsPerPage);
    
    // Update pagination info
    $paginationInfo.text(`Page ${currentPage} of ${totalPages}`);
    
    // Clear previous controls
    $paginationControls.empty();
    
    if (totalPages <= 1) return;
    
    // Previous button
    const prevBtn = $('<button>').addClass('btn btn-sm btn-outline').html('<i class="fas fa-chevron-left"></i>').prop('disabled', currentPage === 1);
    prevBtn.on('click', function() {
      if (currentPage > 1) {
        currentPage--;
        renderTable($searchInput.val());
      }
    });
    $paginationControls.append(prevBtn);
    
    // Page buttons
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
      const pageBtn = $('<button>').addClass('btn btn-sm' + (i === currentPage ? '' : ' btn-outline')).text(i);
            pageBtn.on('click', function() {
        currentPage = i;
        renderTable($searchInput.val());
      });
      $paginationControls.append(pageBtn);
    }
    
    // Next button
    const nextBtn = $('<button>').addClass('btn btn-sm btn-outline').html('<i class="fas fa-chevron-right"></i>').prop('disabled', currentPage === totalPages);
    nextBtn.on('click', function() {
      if (currentPage < totalPages) {
        currentPage++;
        renderTable($searchInput.val());
      }
    });
    $paginationControls.append(nextBtn);
  }

  // Render employee table rows
  function renderTable(filter = '') {
    filteredEmployees = employees.filter(emp => {
      const term = filter.toLowerCase();
      return (
        emp.empName.toLowerCase().includes(term) ||
        emp.empId.toLowerCase().includes(term)
      );
    });

    $employeeTableBody.empty();
    $currentCount.text(filteredEmployees.length);
    $totalCount.text(employees.length);

    if (filteredEmployees.length === 0) {
      const $row = $('<tr>');
      const $cell = $('<td>').attr('colspan', 9).addClass('text-center').text('No employees found');
      $row.append($cell);
      $employeeTableBody.append($row);
      $paginationInfo.text('');
      $paginationControls.empty();
      return;
    }

    // Apply pagination
    const startIndex = (currentPage - 1) * rowsPerPage;
    const paginatedEmployees = filteredEmployees.slice(startIndex, startIndex + rowsPerPage);

    paginatedEmployees.forEach((emp, i) => {
      const actualIndex = employees.findIndex(e => e.empId === emp.empId);
      const $row = $('<tr>').attr('data-index', actualIndex);
      
      $row.append($('<td>').text(emp.empName));
      $row.append($('<td>').text(emp.empId));
      $row.append($('<td>').text(emp.empDept));
      $row.append($('<td>').text(emp.empDesig));
      $row.append($('<td>').text(emp.basicPay.toLocaleString('en-IN', { maximumFractionDigits: 2 })));
      $row.append($('<td>').text(emp.allowances.toLocaleString('en-IN', { maximumFractionDigits: 2 })));
      $row.append($('<td>').text(emp.deductions.toLocaleString('en-IN', { maximumFractionDigits: 2 })));
      $row.append($('<td>').text(emp.netSalary.toLocaleString('en-IN', { maximumFractionDigits: 2 })));

      const $actions = $('<td>').addClass('table-actions');
      const $editBtn = $('<button>').addClass('btn btn-sm').attr({
        'aria-label': `Edit employee ${emp.empName}`,
        'title': 'Edit employee',
        'data-action': 'edit'
      }).html('<i class="fas fa-edit"></i>');
      
      const $deleteBtn = $('<button>').addClass('btn btn-sm btn-danger').attr({
        'aria-label': `Delete employee ${emp.empName}`,
        'title': 'Delete employee',
        'data-action': 'delete'
      }).html('<i class="fas fa-trash"></i>');

      $actions.append($editBtn, $deleteBtn);
      $row.append($actions);
      $employeeTableBody.append($row);
    });

    renderPagination();
  }

  // Add or Update employee on form submission
  $employeeForm.on('submit', function (e) {
    e.preventDefault();
    if (!validateForm()) return;

    let emp = {
      empName: $empName.val().trim(),
      empId: $empId.val().trim(),
      empDept: $empDept.val().trim(),
      empDesig: $empDesig.val().trim(),
      basicPay: parseFloat($basicPay.val()),
      allowances: parseFloat($allowances.val()) || 0,
      deductions: parseFloat($deductions.val()) || 0,
      netSalary: parseFloat($netSalary.val()) || 0,
    };

    if (editingIndex === -1) {
      // Check for duplicate empId
      if (employees.some(e => e.empId.toLowerCase() === emp.empId.toLowerCase())) {
        showAlert('Employee ID already exists. Use a unique Employee ID.', 'error');
        $empId.focus();
        return;
      }
      employees.push(emp);
      showAlert('Employee added successfully.', 'success');
    } else {
      // For update, check if changing empId conflicts with another emp
      if (employees.some((e, idx) => idx !== editingIndex && e.empId.toLowerCase() === emp.empId.toLowerCase())) {
        showAlert('Employee ID already exists. Use a unique Employee ID.', 'error');
        $empId.focus();
        return;
      }
      employees[editingIndex] = emp;
      showAlert('Employee updated successfully.', 'success');
      editingIndex = -1;
      $('#addEmployeeBtn').html('<i class="fas fa-plus-circle"></i><span>Add Employee</span>').attr('aria-label', 'Add Employee');
    }
    
    saveEmployees();
    currentPage = 1; // Reset to first page after adding/editing
    renderTable($searchInput.val());
    resetForm();
  });

  // Edit & Delete buttons in table with event delegation
  $employeeTableBody.on('click', 'button', function () {
    const $btn = $(this);
    const action = $btn.data('action');
    const $row = $btn.closest('tr');
    const index = parseInt($row.attr('data-index'));
    
    if (action === 'edit') {
      // Edit mode
      const emp = employees[index];
      $empName.val(emp.empName);
      $empId.val(emp.empId);
      $empDept.val(emp.empDept);
      $empDesig.val(emp.empDesig);
      $basicPay.val(emp.basicPay.toFixed(2));
      $allowances.val(emp.allowances.toFixed(2));
      $deductions.val(emp.deductions.toFixed(2));
      calculateNetSalary();
      editingIndex = index;
      $('#addEmployeeBtn').html('<i class="fas fa-save"></i><span>Update Employee</span>').attr('aria-label', 'Update Employee');
      $('html, body').animate({ scrollTop: $employeeForm.offset().top - 20 }, 300);
      $empName.focus();
    } else if (action === 'delete') {
      // Delete mode with confirmation
      if (confirm(`Are you sure you want to delete employee "${employees[index].empName}"?`)) {
        employees.splice(index, 1);
        showAlert('Employee deleted successfully.', 'success');
        saveEmployees();
        renderTable($searchInput.val());
        if (editingIndex === index) {
          resetForm();
        }
      }
    }
  });

  // Search input filter employees by name or ID
  $searchInput.on('input', function () {
    currentPage = 1; // Reset to first page when searching
    renderTable($(this).val());
  });

  // Sorting helpers
  let sortOrder = {}; // track sort order per column

  function compareValues(key, order = 'asc') {
    return function (a, b) {
      let valA = a[key];
      let valB = b[key];

      // If numeric values, compare as numbers
      if (typeof valA === 'number' && typeof valB === 'number') {
        return order === 'asc' ? valA - valB : valB - valA;
      }

      // Compare case insensitive strings
      valA = valA.toString().toLowerCase();
      valB = valB.toString().toLowerCase();

      if (valA < valB) return order === 'asc' ? -1 : 1;
      if (valA > valB) return order === 'asc' ? 1 : -1;
      return 0;
    };
  }

  // Sort table on header click
  $('#employeeTable thead th[data-sort]').on('click keypress', function (e) {
    if (e.type === 'keypress' && e.key !== 'Enter' && e.key !== ' ') return;
    const sortKey = $(this).data('sort');

    // Determine next sort order
    sortOrder[sortKey] = sortOrder[sortKey] === 'asc' ? 'desc' : 'asc';

    // Remove aria-sort and sort classes for all headers
    $('#employeeTable thead th').attr('aria-sort', 'none').removeClass('sort-asc sort-desc').find('.sort-arrow').html('');

    // Set current header
    $(this).attr('aria-sort', sortOrder[sortKey] === 'asc' ? 'ascending' : 'descending');
    $(this).addClass(sortOrder[sortKey] === 'asc' ? 'sort-asc' : 'sort-desc');
    // Add arrow icon
    $(this).find('.sort-arrow').html(sortOrder[sortKey] === 'asc' ? '&#9650;' : '&#9660;');

    // Sort employees array
    employees.sort(compareValues(sortKey, sortOrder[sortKey]));
    renderTable($searchInput.val());
  });

  // Print functionality
  $('#printBtn').on('click', function () {
    if (employees.length === 0) {
      alert('No employee data to print.');
      return;
    }
    const printWindow = window.open('', '', 'width=900,height=650');
    const styles = `
      <style>
        body { font-family: Arial, sans-serif; margin: 2rem; color: #333; }
        h1 { text-align: center; margin-bottom: 1.5rem; color: #4361ee; }
        .print-header { text-align: center; margin-bottom: 1.5rem; }
        .print-date { margin-bottom: 1rem; }
        table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
        th, td { border: 1px solid #999; padding: 0.5rem; text-align: left; }
        th { background-color: #4361ee; color: white; }
        tfoot { font-weight: bold; }
        .summary { margin-top: 1.5rem; }
      </style>
    `;
    
    const totalPayroll = employees.reduce((sum, emp) => sum + emp.netSalary, 0);
    const avgSalary = employees.length ? totalPayroll / employees.length : 0;
    
    let html = `
      <html>
      <head><title>Payroll Details Print</title>${styles}</head>
      <body>
        <div class="print-header">
          <h1>Payroll Management System Report</h1>
          <div class="print-date">Generated on: ${new Date().toLocaleDateString()}</div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Employee ID</th>
              <th>Department</th>
              <th>Designation</th>
              <th>Basic Pay (₹)</th>
              <th>Allowances (₹)</th>
              <th>Deductions (₹)</th>
              <th>Net Salary (₹)</th>
            </tr>
          </thead>
          <tbody>
    `;
    employees.forEach(emp => {
      html += `
        <tr>
          <td>${emp.empName}</td>
          <td>${emp.empId}</td>
          <td>${emp.empDept}</td>
          <td>${emp.empDesig}</td>
          <td>${emp.basicPay.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td>
          <td>${emp.allowances.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td>
          <td>${emp.deductions.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td>
          <td>${emp.netSalary.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td>
        </tr>
      `;
    });
    
    html += `
          </tbody>
          <tfoot>
            <tr>
              <td colspan="4" style="text-align: right;">Total:</td>
              <td colspan="4">₹${totalPayroll.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td>
            </tr>
          </tfoot>
        </table>
        <div class="summary">
          <p>Total Employees: ${employees.length}</p>
          <p>Average Salary: ₹${avgSalary.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
        </div>
      </body></html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 500);
  });

  // Export to Excel using SheetJS
  $('#exportExcelBtn').on('click', function () {
    if (employees.length === 0) {
      alert('No employee data to export.');
      return;
    }
    // Prepare worksheet data
    let ws_data = [
      ["Name", "Employee ID", "Department", "Designation", "Basic Pay (₹)", "Allowances (₹)", "Deductions (₹)", "Net Salary (₹)"]
    ];
    employees.forEach(emp => {
      ws_data.push([
        emp.empName,
        emp.empId,
        emp.empDept,
        emp.empDesig,
        emp.basicPay,
        emp.allowances,
        emp.deductions,
        emp.netSalary
      ]);
    });

    // Create workbook and worksheet
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(ws_data);
    XLSX.utils.book_append_sheet(wb, ws, 'Payroll');

    // Add summary sheet
    const totalPayroll = employees.reduce((sum, emp) => sum + emp.netSalary, 0);
    const avgSalary = employees.length ? totalPayroll / employees.length : 0;
    
    const summaryData = [
      ["Payroll Summary", ""],
      ["Total Employees", employees.length],
      ["Total Payroll", totalPayroll],
      ["Average Salary", avgSalary],
      ["", ""],
      ["Report Generated on", new Date().toLocaleDateString()]
    ];
    
    const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, summaryWs, 'Summary');

    // Export to file
    XLSX.writeFile(wb, 'Payroll_Details.xlsx');
    showAlert('Excel file exported successfully.', 'success');
  });

  // Export to PDF using jsPDF
  $('#exportPdfBtn').on('click', function () {
    if (employees.length === 0) {
      alert('No employee data to export.');
      return;
    }
    
    // Create new PDF document
    const doc = new jsPDF();
    
    // Add title
    doc.setFontSize(18);
    doc.setTextColor(67, 97, 238);
    doc.text('Payroll Management System Report', 14, 15);
    
    // Add date
    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 22);
    
    // Prepare table data
    const tableData = employees.map(emp => [
      emp.empName,
      emp.empId,
      emp.empDept,
      emp.empDesig,
      `₹${emp.basicPay.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
      `₹${emp.allowances.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
      `₹${emp.deductions.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
      `₹${emp.netSalary.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
    ]);
    
    // Add table
    doc.autoTable({
      head: [['Name', 'Employee ID', 'Department', 'Designation', 'Basic Pay', 'Allowances', 'Deductions', 'Net Salary']],
      body: tableData,
      startY: 30,
      theme: 'grid',
      headStyles: {
        fillColor: [67, 97, 238],
        textColor: 255,
        fontStyle: 'bold'
      },
      alternateRowStyles: {
        fillColor: [240, 240, 240]
      }
    });
    
    // Add summary
    const totalPayroll = employees.reduce((sum, emp) => sum + emp.netSalary, 0);
    const avgSalary = employees.length ? totalPayroll / employees.length : 0;
    
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(`Total Employees: ${employees.length}`, 14, doc.lastAutoTable.finalY + 15);
    doc.text(`Total Payroll: ₹${totalPayroll.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`, 14, doc.lastAutoTable.finalY + 22);
    doc.text(`Average Salary: ₹${avgSalary.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`, 14, doc.lastAutoTable.finalY + 29);
    
    // Save the PDF
    doc.save('Payroll_Details.pdf');
    showAlert('PDF file exported successfully.', 'success');
  });

  // Initialize the application
  function initApp() {
    updateStats();
    renderTable();
    
    // Set current date
    const now = new Date();
    $('#currentDate').text(now.toLocaleDateString('en-US', { 
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
    }));
  }

  // Initial render
  initApp();
});