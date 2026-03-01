import React, { useState, useEffect } from 'react';
import { fetchData, deleteData } from '../utils/firebaseUtils';
import { periods, weekDays } from '../utils/periods';
import { exportToExcel, exportToCSV } from '../utils/exportUtils';
import { exportTimetablePDF } from '../pdf/exportPDF';
import { useSnackbar } from 'notistack';

const ArchiveDashboard = ({ departments }) => {
    const [archives, setArchives] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [filters, setFilters] = useState({
        dept: "All"
    });
    const [selectedArchive, setSelectedArchive] = useState(null);
    const [previewYear, setPreviewYear] = useState(1);
    const [previewSection, setPreviewSection] = useState("A");
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const { enqueueSnackbar } = useSnackbar();

    useEffect(() => {
        const loadArchives = async () => {
            setLoading(true);
            const data = await fetchData("archived_timetables");
            // Sort by date descending
            setArchives(data.sort((a, b) => new Date(b.archivedAt) - new Date(a.archivedAt)));
            setLoading(false);
        };
        loadArchives();
    }, []);

    const handleDelete = async () => {
        if (!confirmDeleteId) return;

        const success = await deleteData("archived_timetables", confirmDeleteId);
        if (success) {
            setArchives(prev => prev.filter(a => a.id !== confirmDeleteId));
            enqueueSnackbar("Archive permanently deleted.", { variant: "success" });
            setConfirmDeleteId(null);
        }
    };

    const filteredArchives = archives.filter(item => {
        const matchesSearch = item.dept.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.version.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesDept = filters.dept === "All" || item.dept === filters.dept;

        return matchesSearch && matchesDept;
    });

    const years = [1, 2, 3, 4];
    const sections = ["A", "B", "C"];

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Header */}
            <div className="bg-white p-6 md:p-8 rounded-2xl md:rounded-3xl shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <h2 className="text-2xl md:text-3xl font-black text-gray-800 tracking-tight flex items-center gap-3">
                        <span className="bg-indigo-100 p-2 rounded-xl md:rounded-2xl text-xl md:text-2xl">📦</span>
                        Central Archive
                    </h2>
                    <p className="text-gray-500 font-medium mt-1 text-sm">Full department sessions and version history storage.</p>
                </div>

                <div className="flex gap-4 w-full md:w-auto">
                    <input
                        type="text"
                        placeholder="Search archives..."
                        className="bg-gray-50 border-0 px-6 py-3 rounded-xl md:rounded-2xl font-bold text-gray-700 w-full focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-inner text-sm md:text-base"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 md:p-6 rounded-2xl md:rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
                <div className="flex-1 space-y-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Filter by Department</label>
                    <select
                        className="w-full bg-gray-50 border-0 p-4 rounded-xl md:rounded-2xl font-bold text-gray-700 outline-none text-sm md:text-base"
                        value={filters.dept}
                        onChange={(e) => setFilters({ ...filters, dept: e.target.value })}
                    >
                        <option value="All">All Departments</option>
                        {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                    </select>
                </div>
            </div>

            {/* Archive List */}
            <div className="bg-white rounded-2xl md:rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left min-w-[800px] md:min-w-0">
                        <thead className="bg-gray-50 border-b border-gray-100">
                            <tr className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                <th className="p-6">Session ID / Version</th>
                                <th className="p-6">Department</th>
                                <th className="p-6">Archived Date</th>
                                <th className="p-6 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                <tr><td colSpan="4" className="p-20 text-center text-gray-400 font-bold animate-pulse">Accessing Encrypted Storage...</td></tr>
                            ) : filteredArchives.length === 0 ? (
                                <tr><td colSpan="4" className="p-20 text-center text-gray-500 italic">Zero archives found.</td></tr>
                            ) : filteredArchives.map((item) => (
                                <tr key={item.id} className="hover:bg-indigo-50/20 transition-colors group">
                                    <td className="p-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-indigo-600 text-white rounded-xl md:rounded-2xl flex items-center justify-center font-black shadow-lg shadow-indigo-100 text-sm md:text-base">
                                                {item.version}
                                            </div>
                                            <div>
                                                <p className="font-extrabold text-gray-800 tracking-tight text-sm md:text-base">{item.id}</p>
                                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">Full Session Component</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-6">
                                        <span className="bg-slate-100 text-slate-600 px-4 py-1.5 rounded-xl text-[10px] md:text-xs font-black ring-1 ring-slate-200">
                                            {item.dept}
                                        </span>
                                    </td>
                                    <td className="p-6 text-gray-500 font-medium text-xs md:text-sm">
                                        {new Date(item.archivedAt).toLocaleDateString(undefined, {
                                            year: 'numeric', month: 'long', day: 'numeric',
                                            hour: '2-digit', minute: '2-digit'
                                        })}
                                    </td>
                                    <td className="p-6 text-right">
                                        <div className="flex justify-end gap-3">
                                            <button
                                                onClick={() => setSelectedArchive(item)}
                                                className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl font-bold hover:bg-indigo-600 hover:text-white transition-all transform active:scale-95 text-xs md:text-sm"
                                            >
                                                View Timetables
                                            </button>
                                            <button
                                                onClick={() => setConfirmDeleteId(item.id)}
                                                className="p-3 bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-600 hover:text-white transition-all transform active:scale-95 shadow-sm"
                                                title="Admin Delete"
                                            >
                                                🗑
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Custom Delete Modal (Proper Delete Protection) */}
            {confirmDeleteId && (
                <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 animate-in fade-in duration-300">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={() => setConfirmDeleteId(null)}></div>
                    <div className="bg-white p-6 md:p-10 rounded-2xl md:rounded-[3rem] shadow-2xl border border-rose-100 max-w-md w-full relative animate-in zoom-in-95 duration-300">
                        <div className="text-center space-y-6">
                            <div className="w-16 md:w-24 h-16 md:h-24 bg-rose-50 text-rose-500 rounded-xl md:rounded-[2.5rem] flex items-center justify-center text-3xl md:text-5xl mx-auto shadow-inner">
                                🔒
                            </div>
                            <div className="space-y-2">
                                <h3 className="text-2xl md:text-3xl font-black text-gray-800 tracking-tight">Admin Protected</h3>
                                <p className="text-gray-500 font-medium text-sm">Are you sure you want to permanently delete this session? This action is tracked and irreversible.</p>
                            </div>

                            <div className="flex flex-col gap-3 pt-4">
                                <button
                                    onClick={handleDelete}
                                    className="w-full py-4 md:py-5 bg-rose-600 text-white rounded-xl md:rounded-2xl font-black shadow-xl shadow-rose-200 hover:bg-rose-700 transition-all active:scale-95 text-sm md:text-base"
                                >
                                    Confirm Permanent Deletion
                                </button>
                                <button
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="w-full py-4 md:py-5 bg-gray-50 text-gray-500 rounded-xl md:rounded-2xl font-bold hover:bg-gray-100 transition-all active:scale-95 text-sm md:text-base"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Enhanced Preview Modal (Multi-section) */}
            {selectedArchive && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 animate-in fade-in duration-300">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setSelectedArchive(null)}></div>
                    <div className="bg-slate-50 w-full max-w-7xl max-h-[95vh] overflow-y-auto rounded-[3.5rem] shadow-2xl relative animate-in slide-in-from-bottom-12 duration-500">
                        {/* Modal Header */}
                        <div className="bg-white p-6 md:p-8 border-b border-gray-100 flex flex-col md:flex-row justify-between items-center sticky top-0 bg-white/80 backdrop-blur-md z-30 gap-6">
                            <div className="flex items-center gap-4 md:gap-6">
                                <div className="w-12 md:w-16 h-12 md:h-16 bg-indigo-600 text-white rounded-xl md:rounded-3xl flex items-center justify-center text-xl md:text-2xl font-black shadow-xl shadow-indigo-200">
                                    {selectedArchive.version}
                                </div>
                                <div>
                                    <h3 className="text-xl md:text-2xl font-black text-gray-800 tracking-tight">
                                        Archive Preview
                                    </h3>
                                    <div className="flex flex-wrap items-center gap-2 mt-1">
                                        <span className="text-gray-400 font-bold uppercase text-[9px] md:text-[10px] tracking-widest">Selected View:</span>
                                        <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-lg text-[9px] md:text-[10px] font-black uppercase">
                                            Year {previewYear} • Section {previewSection}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 w-full md:w-auto justify-between">
                                <div className="flex p-1 bg-gray-100/50 rounded-xl md:rounded-2xl gap-1">
                                    <button
                                        onClick={() => exportToExcel(selectedArchive.grid[previewYear]?.[previewSection] || {}, `${selectedArchive.id}_Y${previewYear}_S${previewSection}`)}
                                        className="p-2.5 md:p-3 bg-white text-green-600 rounded-lg md:rounded-xl font-bold shadow-sm hover:bg-green-600 hover:text-white transition-all transform active:scale-95"
                                        title="Excel"
                                    >📊</button>
                                    <button
                                        onClick={() => exportToCSV(selectedArchive.grid[previewYear]?.[previewSection] || {}, `${selectedArchive.id}_Y${previewYear}_S${previewSection}`)}
                                        className="p-2.5 md:p-3 bg-white text-blue-600 rounded-lg md:rounded-xl font-bold shadow-sm hover:bg-blue-600 hover:text-white transition-all transform active:scale-95"
                                        title="CSV"
                                    >📄</button>
                                    <button
                                        onClick={() => exportTimetablePDF("archive-preview-area")}
                                        className="p-2.5 md:p-3 bg-indigo-600 text-white rounded-lg md:rounded-xl font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all transform active:scale-95"
                                        title="PDF"
                                    >📥</button>
                                </div>
                                <button
                                    onClick={() => setSelectedArchive(null)}
                                    className="w-12 md:w-14 h-12 md:h-14 flex items-center justify-center bg-gray-50 text-gray-400 rounded-xl md:rounded-2xl hover:bg-rose-50 hover:text-rose-500 transition-all border border-gray-100 font-bold"
                                >
                                    ✕
                                </button>
                            </div>
                        </div>

                        {/* Navigation Selection */}
                        <div className="p-6 md:p-8 bg-white border-b border-gray-100 flex flex-col md:flex-row gap-6 md:gap-8 items-center justify-center sticky top-[100px] md:top-[120px] z-20 shadow-sm">
                            <div className="flex items-center gap-4">
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest whitespace-nowrap">Academic Year:</p>
                                <div className="flex gap-1.5 md:gap-2">
                                    {years.map(y => (
                                        <button
                                            key={y}
                                            onClick={() => setPreviewYear(y)}
                                            className={`w-10 h-10 md:w-12 md:h-12 rounded-lg md:rounded-xl font-black transition-all text-xs md:text-sm ${previewYear === y
                                                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200"
                                                : "bg-gray-50 text-gray-400 hover:bg-gray-100"}`}
                                        >
                                            Y{y}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="w-px h-10 bg-gray-100 hidden md:block"></div>
                            <div className="flex items-center gap-4">
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest whitespace-nowrap">Section:</p>
                                <div className="flex gap-1.5 md:gap-2">
                                    {sections.map(s => (
                                        <button
                                            key={s}
                                            onClick={() => setPreviewSection(s)}
                                            className={`w-10 h-10 md:w-12 md:h-12 rounded-lg md:rounded-xl font-black transition-all text-xs md:text-sm ${previewSection === s
                                                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200"
                                                : "bg-gray-50 text-gray-400 hover:bg-gray-100"}`}
                                        >
                                            {s}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Timetable Grid Preview Area */}
                        <div className="p-4 md:p-10" id="archive-preview-area">
                            {(selectedArchive.grid[previewYear] && selectedArchive.grid[previewYear][previewSection]) ? (
                                <div className="bg-white rounded-2xl md:rounded-[2.5rem] shadow-xl border border-gray-100 overflow-hidden animate-in fade-in zoom-in-95 duration-500">
                                    <div className="overflow-x-auto">
                                        <table className="w-full border-collapse min-w-[800px] md:min-w-0">
                                            <thead>
                                                <tr className="bg-gray-50/50">
                                                    <th className="p-6 text-left font-black text-indigo-400 uppercase tracking-widest text-[9px] md:text-[10px] bg-gray-50/80 border-b border-r border-gray-50">Day</th>
                                                    {periods.map(p => (
                                                        <th key={p.id} className="p-4 text-center border-b border-gray-50 bg-gray-50/30">
                                                            <div className="font-black text-gray-400 uppercase tracking-widest text-[9px] md:text-[10px]">{p.name}</div>
                                                            <div className="text-[7px] text-gray-300 font-mono mt-0.5">{p.start} - {p.end}</div>
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {weekDays.map(day => (
                                                    <tr key={day} className="hover:bg-slate-50/50 transition-colors">
                                                        <td className="p-6 font-black text-gray-800 border-r border-gray-50 bg-gray-50/20 text-xs md:text-sm">{day}</td>
                                                        {periods.map(p => {
                                                            const slot = selectedArchive.grid[previewYear][previewSection][day]?.[p.id];

                                                            if (p.type === "break" || (slot && slot.type === "break")) {
                                                                return (
                                                                    <td key={p.id} className="p-4 bg-amber-50/30 border-b border-gray-50">
                                                                        <div className="text-[8px] md:text-[9px] font-black text-amber-400/60 uppercase tracking-widest text-center rotate-[-90deg] md:rotate-0 whitespace-nowrap">
                                                                            {p.name}
                                                                        </div>
                                                                    </td>
                                                                );
                                                            }

                                                            return (
                                                                <td key={p.id} className="p-4 md:p-6 text-center border-b border-gray-50">
                                                                    {slot ? (
                                                                        <div className="space-y-1 group">
                                                                            <p className="font-bold text-indigo-900 group-hover:scale-110 transition-transform cursor-default text-xs md:text-sm">{slot.subject}</p>
                                                                            <div className="flex flex-col items-center">
                                                                                <span className="text-[8px] md:text-[10px] font-black text-indigo-300 uppercase tracking-tighter">{slot.teacher}</span>
                                                                                {slot.teacherCode && (
                                                                                    <span className="text-[7px] md:text-[8px] bg-indigo-50 text-indigo-400 px-1 rounded font-mono">#{slot.teacherCode}</span>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    ) : (
                                                                        <div className="py-2 border-2 border-dashed border-gray-50 rounded-lg text-[8px] md:text-[10px] font-bold text-gray-200 uppercase tracking-widest">
                                                                            Free
                                                                        </div>
                                                                    )}
                                                                </td>
                                                            );
                                                        })}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            ) : (
                                <div className="py-40 flex flex-col items-center justify-center bg-white rounded-[3rem] shadow-inner border-2 border-dashed border-gray-100">
                                    <div className="text-8xl mb-6 grayscale opacity-20">🚫</div>
                                    <p className="text-2xl font-black text-gray-300 tracking-tight">No data archived for this Section / Year</p>
                                    <p className="text-gray-400 font-medium">Please select another Year or Section from the navigation above.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ArchiveDashboard;
