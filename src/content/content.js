function scrapeAndExport() {
    let studentsData = [];
    let allCourseCodes = new Set();

    document.querySelectorAll('.courseDetails').forEach(c => {
        let codeMatch = c.innerText.match(/[A-Z]{4}\s\d{4}/);
        if (codeMatch) allCourseCodes.add(codeMatch[0]);
    });
    let sortedCourseCodes = Array.from(allCourseCodes).sort();

    document.querySelectorAll('.studentSeparator').forEach(student => {
        let nameId = student.querySelector('.studentNameId')?.innerText || "";
        let name = nameId.split('[')[0].trim();
        let id = nameId.match(/\[(.*?)\]/)?.[1] || "";
        
        let outcomeDiv = student.querySelector('.outcomeClassifEndorseProfbody');
        let outcome = outcomeDiv?.querySelector('div:nth-child(1)')?.innerText.trim() || "";
        let classification = outcomeDiv?.querySelector('div:nth-child(2)')?.innerText.trim() || "";
        
        if (classification === outcome) classification = "";

        let asgMatch = student.innerText.match(/(?:ASG|HDC)\s*([\d.]+)/);
        let asgValue = asgMatch ? asgMatch[1] : "";

        let studentEntry = { name, id, outcome, classification, asgValue, grades: {} };

        student.querySelectorAll('.courseDetails').forEach(course => {
            let txt = course.innerText;
            let codeMatch = txt.match(/[A-Z]{4}\s\d{4}/);
            
            if (codeMatch) {
                let code = codeMatch[0];
                if (!studentEntry.grades[code]) {
                    let grade = "";
                    let allDivs = Array.from(course.querySelectorAll('.courseGridDiv'));
                    
                    for (let d of allDivs) {
                        let val = d.innerText.trim();
                        if (/^\d{1,3}$/.test(val) && parseInt(val) <= 100) {
                            grade = val;
                            break;
                        }
                    }
                    studentEntry.grades[code] = grade;
                }
            }
        });
        studentsData.push(studentEntry);
    });

    if (studentsData.length === 0) {
        alert('Không tìm thấy dữ liệu sinh viên');
        return;
    }

    const headers = ['Họ và Tên', 'Mã SV', 'Outcome', 'Classification', 'ASG/HDC', ...sortedCourseCodes];
    const rows = studentsData.map(st => {
        return [
            st.name,
            st.id,
            st.outcome,
            st.classification,
            st.asgValue,
            ...sortedCourseCodes.map(code => st.grades[code] || '')
        ];
    });

    const aoa = [headers, ...rows];
    
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Students');
    
    const date = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `students_${date}.xlsx`);
}

scrapeAndExport();
