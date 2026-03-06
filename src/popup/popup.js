let dataTable = null;
let currentCourseCodes = [];

function renderTable(students, courseCodes) {
    const $table = $('#students-table');
    
    const columns = [
        { title: 'Họ và Tên', data: 'name' },
        { title: 'Mã SV', data: 'id' },
        { title: 'Outcome', data: 'outcome' },
        { title: 'Classification', data: 'classification' },
        { title: 'ASG/HDC', data: 'asgValue' }
    ];
    
    courseCodes.forEach(code => {
        columns.push({
            title: code,
            data: `grades.${code}`,
            defaultContent: ''
        });
    });
    
    if (dataTable) {
        dataTable.destroy();
    }
    
    dataTable = $table.DataTable({
        data: students,
        columns: columns,
        paging: true,
        searching: true,
        ordering: true,
        pageLength: 10,
        lengthMenu: [10, 25, 50, 100],
        language: {
            search: 'Tìm kiếm:',
            lengthMenu: 'Hiển thị _MENU_ dòng',
            info: 'Hiển thị _START_ đến _END_ của _TOTAL_ dòng',
            paginate: {
                first: 'Đầu',
                last: 'Cuối',
                next: 'Tiếp',
                previous: 'Trước'
            }
        }
    });
}

function loadData() {
    chrome.storage.local.get(['studentsData', 'courseCodes', 'lastUpdated'], (result) => {
        const students = result.studentsData || [];
        const courseCodes = result.courseCodes || [];
        
        if (students.length === 0) {
            $('#table-container').hide();
            $('#no-data').removeClass('hidden');
            return;
        }
        
        $('#table-container').show();
        $('#no-data').addClass('hidden');
        
        currentCourseCodes = courseCodes;
        
        if (result.lastUpdated) {
            const date = new Date(result.lastUpdated);
            console.log('Last updated:', date.toLocaleString('vi-VN'));
        }
        
        renderTable(students, courseCodes);
    });
}

function exportToExcel() {
    if (!dataTable) {
        alert('Không có dữ liệu để export');
        return;
    }
    
    const $table = $('#students-table');
    const $rows = $table.find('tr');
    
    const ws = XLSX.utils.aoa_to_sheet(
        $rows.map((i, row) => {
            return Array.from($(row).find('th, td')).map(cell => $(cell).text().trim());
        }).get()
    );
    
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Students');
    
    const date = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `students_${date}.xlsx`);
}

document.addEventListener('DOMContentLoaded', () => {
    loadData();
    
    $('#btn-refresh').on('click', loadData);
    
    $('#btn-export').on('click', exportToExcel);
});
