import * as XLSX from 'xlsx';

/**
 * Export timetable data to Excel
 */
export const exportToExcel = (data, fileName = 'timetable_archive') => {
    // data is expected to be: { Monday: { p1: {...}, p2: {...} }, Tuesday: ... }
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const periodIds = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'];

    // Header Row
    const rows = [['Period', ...days]];

    periodIds.forEach((pId, index) => {
        const row = [`Period ${index + 1}`];
        days.forEach(day => {
            const slot = data[day]?.[pId];
            row.push(slot ? `${slot.subject} (${slot.teacher})` : '-');
        });
        rows.push(row);
    });

    const worksheet = XLSX.utils.aoa_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Timetable");

    XLSX.writeFile(workbook, `${fileName}.xlsx`);
};

/**
 * Export timetable data to CSV
 */
export const exportToCSV = (data, fileName = 'timetable_archive') => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const periodIds = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'];

    const rows = [['Period', ...days].join(',')];

    periodIds.forEach((pId, index) => {
        const row = [`Period ${index + 1}`];
        days.forEach(day => {
            const slot = data[day]?.[pId];
            // Escape commas in subject/teacher names
            const content = slot ? `"${slot.subject} (${slot.teacher})"` : '-';
            row.push(content);
        });
        rows.push(row.join(','));
    });

    const csvContent = rows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${fileName}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};
