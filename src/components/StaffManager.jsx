import React, { useState } from 'react';
import { addData, deleteData } from '../utils/firebaseUtils';
import { useSnackbar } from 'notistack';

const StaffManager = ({ staff, setStaff, departments }) => {
    const { enqueueSnackbar } = useSnackbar();

    const [newStaff, setNewStaff] = useState({
        name: "",
        code: "",
        dept: departments[0]?.name || "CSE",
        designation: "Assistant Professor",
        maxHours: 18,
        subjects: []
    });

    const [isAdding, setIsAdding] = useState(false);

    const designations = [
        "Professor",
        "Associate Professor",
        "Assistant Professor",
        "Guest Lecturer",
        "Lab Assistant"
    ];

    const handleAdd = async () => {
        if (!newStaff.name.trim()) {
            enqueueSnackbar("Please enter the name.", { variant: "info" });
            return;
        }

        if (!newStaff.code.trim()) {
            enqueueSnackbar("Please enter a staff code.", { variant: "info" });
            return;
        }

        const staffData = {
            ...newStaff,
            id: Date.now().toString()
        };

        const saved = await addData("staff", staffData);

        if (saved) {
            setStaff(prev => [...prev, saved]);
            enqueueSnackbar("Staff added successfully!", { variant: "success" });
        } else {
            enqueueSnackbar("Error saving to Firestore.", { variant: "error" });
        }

        setNewStaff({
            name: "",
            code: "",
            dept: departments[0]?.name || "CSE",
            designation: "Assistant Professor",
            maxHours: 18,
            subjects: []
        });

        setIsAdding(false);
    };

    const handleRemove = async (id) => {
        if (!window.confirm("Delete this staff member?")) return;

        const success = await deleteData("staff", id);

        if (success) {
            setStaff(prev => prev.filter(s => s.id !== id));
            enqueueSnackbar("Staff member removed.", { variant: "success" });
        } else {
            enqueueSnackbar("Error deleting staff.", { variant: "error" });
        }
    };


    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-6 rounded-2xl md:rounded-3xl shadow-sm border border-gray-100 gap-4">
                <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-800 tracking-tight">👥 Staff Management</h2>
                    <p className="text-sm text-gray-500">Maintain faculty profiles, subjects, and workload limits.</p>
                </div>

                <button
                    onClick={() => setIsAdding(!isAdding)}
                    className={`w-full sm:w-auto px-6 py-3 rounded-xl font-bold transition-all shadow-lg ${isAdding ? "bg-gray-100 text-gray-600" : "bg-green-600 text-white hover:bg-green-700"
                        }`}
                >
                    {isAdding ? "Cancel" : "+ Add Staff"}
                </button>
            </div>

            {/* Add Staff Panel */}
            {isAdding && (
                <div className="bg-white p-6 md:p-8 rounded-2xl md:rounded-3xl shadow-xl border border-green-100">
                    <h3 className="text-xl font-bold mb-6 text-gray-800">New Faculty Profile</h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 md:gap-6">
                        {/* Name */}
                        <div className="sm:col-span-2 space-y-2">
                            <label className="text-[10px] font-bold text-gray-400 uppercase">Full Name</label>
                            <input
                                type="text"
                                className="w-full bg-gray-50 p-4 rounded-xl md:rounded-2xl font-bold text-gray-700 text-sm md:text-base"
                                placeholder="e.g. Dr. Anand Kumar"
                                value={newStaff.name}
                                onChange={e => setNewStaff({ ...newStaff, name: e.target.value })}
                            />
                        </div>

                        {/* Staff Code */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-gray-400 uppercase">Staff Code</label>
                            <input
                                type="text"
                                className="w-full bg-gray-50 p-4 rounded-xl md:rounded-2xl font-bold text-gray-700 text-sm md:text-base"
                                placeholder="AK01"
                                value={newStaff.code}
                                onChange={e => setNewStaff({ ...newStaff, code: e.target.value })}
                            />
                        </div>

                        {/* Department */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-gray-400 uppercase">Department</label>
                            <select
                                className="w-full bg-gray-50 p-4 rounded-xl md:rounded-2xl font-bold text-gray-700 text-sm md:text-base"
                                value={newStaff.dept}
                                onChange={e => setNewStaff({ ...newStaff, dept: e.target.value })}
                            >
                                {departments.map(dep => (
                                    <option key={dep.name} value={dep.name}>{dep.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Max Hours */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-gray-400 uppercase">Max Hrs/Week</label>
                            <input
                                type="number"
                                className="w-full bg-gray-50 p-4 rounded-xl md:rounded-2xl font-bold text-gray-700 text-sm md:text-base"
                                value={newStaff.maxHours}
                                onChange={e => setNewStaff({ ...newStaff, maxHours: Number(e.target.value) })}
                            />
                        </div>
                    </div>

                    {/* Designation */}
                    <div className="mt-6">
                        <label className="text-[10px] font-bold text-gray-400 uppercase">Designation</label>
                        <div className="flex flex-wrap gap-2 mt-2">
                            {designations.map(d => (
                                <button
                                    key={d}
                                    onClick={() => setNewStaff({ ...newStaff, designation: d })}
                                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all ${newStaff.designation === d
                                        ? "bg-green-600 text-white border-green-600"
                                        : "bg-white text-gray-500 border-gray-200 hover:border-green-200"
                                        }`}
                                >
                                    {d}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="mt-8 text-right">
                        <button
                            onClick={handleAdd}
                            className="w-full sm:w-auto bg-green-600 text-white px-10 py-4 rounded-xl md:rounded-2xl font-bold shadow-lg hover:bg-green-700"
                        >
                            Add Staff
                        </button>
                    </div>
                </div>
            )}

            {/* Staff Table */}
            <div className="bg-white rounded-2xl md:rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left min-w-[600px] md:min-w-0">
                        <thead className="bg-gray-50 border-b">
                            <tr className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                <th className="p-6">Staff</th>
                                <th className="p-6">Dept</th>
                                <th className="p-6 text-center">Designation</th>
                                <th className="p-6 text-center">Max Hrs</th>
                                <th className="p-6 text-right">Actions</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-50">
                            {staff.map(member => (
                                <tr key={member.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="p-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center font-black text-green-600 text-sm">
                                                {member.name[0]}
                                            </div>
                                            <div>
                                                <p className="font-bold text-gray-800">{member.name}</p>
                                                <p className="text-[10px] text-gray-400 font-mono tracking-tighter">{member.code}</p>
                                            </div>
                                        </div>
                                    </td>

                                    <td className="p-6">
                                        <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-lg text-xs font-black">
                                            {member.dept}
                                        </span>
                                    </td>

                                    <td className="p-6 text-gray-600 text-sm text-center">{member.designation}</td>

                                    <td className="p-6 text-center">
                                        <span className="bg-orange-50 text-orange-600 px-3 py-1 rounded-full text-xs font-black">
                                            {member.maxHours} hrs
                                        </span>
                                    </td>

                                    <td className="p-6 text-right">
                                        <button
                                            onClick={() => handleRemove(member.id)}
                                            className="text-gray-300 hover:text-red-500 p-2 transition-colors"
                                        >
                                            🗑
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {staff.length === 0 && (
                    <div className="text-center py-20 text-gray-400 italic">
                        No staff added yet.
                    </div>
                )}
            </div>
        </div>
    );
};

export default StaffManager;
