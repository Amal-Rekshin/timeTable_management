import React, { useState } from 'react';
import { addData, deleteData } from '../utils/firebaseUtils';
import { useSnackbar } from 'notistack';

const SubjectManager = ({ subjectsList, setSubjectsList, departments }) => {
    const { enqueueSnackbar } = useSnackbar();
    const [newSubject, setNewSubject] = useState({
        name: "",
        code: "",
        dept: departments[0]?.name || "CSE",
        type: "Theory"
    });

    const [isAdding, setIsAdding] = useState(false);
    const [confirmingId, setConfirmingId] = useState(null);

    const subjectTypes = ["Theory", "Lab", "Elective", "Theory and Lab"];

    const handleAdd = async () => {
        if (!newSubject.name.trim()) {
            enqueueSnackbar("Please enter the subject name.", { variant: "info" });
            return;
        }

        if (!newSubject.code.trim()) {
            enqueueSnackbar("Please enter a subject code.", { variant: "info" });
            return;
        }

        const subjectData = {
            ...newSubject,
            id: Date.now().toString()
        };

        const saved = await addData("subjectsList", subjectData);

        if (saved) {
            setSubjectsList(prev => [...prev, saved]);
            enqueueSnackbar("Subject added successfully!", { variant: "success" });
        } else {
            enqueueSnackbar("Error saving to Firestore.", { variant: "error" });
        }

        setNewSubject({
            name: "",
            code: "",
            dept: departments[0]?.name || "CSE",
            type: "Theory"
        });

        setIsAdding(false);
    };

    const handleRemove = async (id) => {
        try {
            const success = await deleteData("subjectsList", id);

            if (success) {
                setSubjectsList(prev => prev.filter(s => s.id.toString() !== id.toString()));
                setConfirmingId(null);
                enqueueSnackbar("Subject deleted.", { variant: "success" });
            } else {
                enqueueSnackbar("Error deleting subject.", { variant: "error" });
            }
        } catch (error) {
            console.error("Exception during subject deletion:", error);
            enqueueSnackbar("An unexpected error occurred.", { variant: "error" });
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-6 rounded-2xl md:rounded-3xl shadow-sm border border-gray-100 gap-4">
                <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-800 tracking-tight">📚 Subject Management</h2>
                    <p className="text-sm text-gray-500">Define global subjects and their properties.</p>
                </div>

                <button
                    onClick={() => setIsAdding(!isAdding)}
                    className={`w-full sm:w-auto px-6 py-3 rounded-xl font-bold transition-all shadow-lg ${isAdding ? "bg-gray-100 text-gray-600" : "bg-blue-600 text-white hover:bg-blue-700"
                        }`}
                >
                    {isAdding ? "Cancel" : "+ Add Subject"}
                </button>
            </div>

            {/* Add Subject Panel */}
            {isAdding && (
                <div className="bg-white p-6 md:p-8 rounded-2xl md:rounded-3xl shadow-xl border border-blue-100">
                    <h3 className="text-xl font-bold mb-6 text-gray-800">New Subject Details</h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                        {/* Name */}
                        <div className="sm:col-span-2 space-y-2">
                            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Subject Name</label>
                            <input
                                type="text"
                                className="w-full bg-gray-50 p-4 rounded-xl md:rounded-2xl font-bold text-gray-700 focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm md:text-base"
                                placeholder="e.g. Operating Systems"
                                value={newSubject.name}
                                onChange={e => setNewSubject({ ...newSubject, name: e.target.value })}
                            />
                        </div>

                        {/* Code */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Subject Code</label>
                            <input
                                type="text"
                                className="w-full bg-gray-50 p-4 rounded-xl md:rounded-2xl font-bold text-gray-700 focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm md:text-base"
                                placeholder="CS301"
                                value={newSubject.code}
                                onChange={e => setNewSubject({ ...newSubject, code: e.target.value })}
                            />
                        </div>

                        {/* Department */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Department</label>
                            <select
                                className="w-full bg-gray-50 p-4 rounded-xl md:rounded-2xl font-bold text-gray-700 focus:ring-2 focus:ring-blue-500 outline-none transition-all appearance-none text-sm md:text-base"
                                value={newSubject.dept}
                                onChange={e => setNewSubject({ ...newSubject, dept: e.target.value })}
                            >
                                {departments.map(dep => (
                                    <option key={dep.name} value={dep.name}>{dep.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Type */}
                    <div className="mt-6">
                        <label className="text-xs font-bold text-gray-400 uppercase">Subject Type</label>
                        <div className="flex flex-wrap gap-2 mt-2">
                            {subjectTypes.map(t => (
                                <button
                                    key={t}
                                    onClick={() => setNewSubject({ ...newSubject, type: t })}
                                    className={`px-4 py-2 rounded-xl text-sm font-bold border transition-all ${newSubject.type === t
                                        ? "bg-blue-600 text-white border-blue-600 shadow-md"
                                        : "bg-white text-gray-500 border-gray-200 hover:border-blue-300"
                                        }`}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="mt-8 text-right">
                        <button
                            onClick={handleAdd}
                            className="w-full sm:w-auto bg-blue-600 text-white px-10 py-4 rounded-xl md:rounded-2xl font-bold shadow-lg hover:bg-blue-700 transition-all transform active:scale-95"
                        >
                            Add Subject
                        </button>
                    </div>
                </div>
            )}

            {/* Subjects Table */}
            <div className="bg-white rounded-2xl md:rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left min-w-[600px] md:min-w-0">
                        <thead className="bg-gray-50 border-b">
                            <tr className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                <th className="p-6">Subject</th>
                                <th className="p-6 text-center">Code</th>
                                <th className="p-6 text-center">Type</th>
                                <th className="p-6 text-right">Actions</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-50">
                            {subjectsList.map(sub => (
                                <tr key={sub.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="p-6">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm ${sub.type === "Lab" ? "bg-blue-100 text-blue-600" :
                                                sub.type === "Elective" ? "bg-purple-100 text-purple-600" :
                                                    "bg-green-100 text-green-600"
                                                }`}>
                                                {sub.name[0]}
                                            </div>
                                            <div>
                                                <p className="font-bold text-gray-800">{sub.name}</p>
                                                <p className="text-[10px] text-gray-400 font-mono tracking-tighter">{sub.dept}</p>
                                            </div>
                                        </div>
                                    </td>

                                    <td className="p-6 text-center">
                                        <span className="font-mono bg-gray-50 px-2 py-1 rounded border text-[10px] text-gray-500">
                                            {sub.code}
                                        </span>
                                    </td>

                                    <td className="p-6">
                                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${sub.type === "Lab" ? "bg-blue-50 text-blue-600" :
                                            sub.type === "Elective" ? "bg-purple-50 text-purple-600" :
                                                sub.type === "Theory and Lab" ? "bg-amber-50 text-amber-600" :
                                                    "bg-green-50 text-green-600"
                                            }`}>
                                            {sub.type}
                                        </span>
                                    </td>

                                    <td className="p-6 text-right">
                                        {confirmingId === sub.id ? (
                                            <div className="flex justify-end gap-2 animate-in fade-in slide-in-from-right-2 duration-300">
                                                <button
                                                    onClick={() => handleRemove(sub.id)}
                                                    className="bg-red-500 text-white px-3 py-1 rounded-lg text-xs font-bold hover:bg-red-600 transition-all shadow-sm"
                                                >
                                                    Confirm
                                                </button>
                                                <button
                                                    onClick={() => setConfirmingId(null)}
                                                    className="bg-gray-100 text-gray-600 px-3 py-1 rounded-lg text-xs font-bold hover:bg-gray-200 transition-all"
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                onClick={() => setConfirmingId(sub.id)}
                                                className="text-gray-300 hover:text-red-500 transition-colors p-2 text-xl transform hover:scale-110 active:scale-95"
                                                title="Delete Subject"
                                            >
                                                🗑
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {subjectsList.length === 0 && (
                        <div className="text-center py-20 text-gray-400 italic">
                            No subjects defined yet.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SubjectManager;
