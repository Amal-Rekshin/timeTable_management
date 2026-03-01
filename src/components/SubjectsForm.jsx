// src/components/SubjectsForm.jsx

import { useState, useMemo, useEffect } from "react";
import { useSnackbar } from "notistack";

export default function SubjectsForm({ onSave, staff = [], departments = [], subjectsList = [], initialData = {} }) {
  const { enqueueSnackbar } = useSnackbar();
  // Structure: { [deptName]: { year1: [], year2: [], year3: [], year4: [] } }
  const [allSubjects, setAllSubjects] = useState(initialData || {});
  const [activeDept, setActiveDept] = useState(departments[0]?.name || "CSE");

  // Filter subjectsList for the current department if department is set on subjects
  const filteredSubjects = useMemo(() => {
    return subjectsList.filter(s => !s.dept || s.dept === activeDept);
  }, [subjectsList, activeDept]);

  // Initialize empty structure for all departments if not present, but KEEP existing data
  useEffect(() => {
    const updated = { ...allSubjects };
    let changed = false;
    departments.forEach(dept => {
      if (!updated[dept.name]) {
        updated[dept.name] = {
          year1: [{ subject: "", code: "", type: "Theory", hours: 4, teacher: "", teacherCode: "", dept: "" }],
          year2: [{ subject: "", code: "", type: "Theory", hours: 4, teacher: "", teacherCode: "", dept: "" }],
          year3: [{ subject: "", code: "", type: "Theory", hours: 4, teacher: "", teacherCode: "", dept: "" }],
          year4: [{ subject: "", code: "", type: "Theory", hours: 4, teacher: "", teacherCode: "", dept: "" }],
        };
        changed = true;
      }
    });

    // Also sync if initialData changed externally (e.g. after Firebase load)
    if (initialData && Object.keys(initialData).length > 0) {
      Object.keys(initialData).forEach(dept => {
        if (!updated[dept]) {
          updated[dept] = initialData[dept];
          changed = true;
        }
      });
    }

    if (changed) setAllSubjects(updated);
  }, [departments, initialData]);

  const currentDeptSubjects = useMemo(() => {
    const deptData = allSubjects[activeDept] || {};
    return {
      year1: deptData.year1 || [],
      year2: deptData.year2 || [],
      year3: deptData.year3 || [],
      year4: deptData.year4 || [],
    };
  }, [allSubjects, activeDept]);

  // Calculate global-style workload per staff (across ALL departments)
  const staffWorkload = useMemo(() => {
    const counts = {};
    Object.values(allSubjects).forEach(deptData => {
      Object.values(deptData).flat().forEach(sub => {
        if (sub.teacher) {
          counts[sub.teacher] = (counts[sub.teacher] || 0) + (sub.hours || 0);
        }
      });
    });
    return counts;
  }, [allSubjects]);

  const addRow = (year) => {
    const updatedDept = {
      ...currentDeptSubjects,
      [year]: [...(currentDeptSubjects[year] || []), { subject: "", code: "", type: "Theory", hours: 4, teacher: "", teacherCode: "", dept: "" }],
    };
    setAllSubjects({ ...allSubjects, [activeDept]: updatedDept });
  };

  const updateRow = (year, index, field, value) => {
    const updatedRows = [...(currentDeptSubjects[year] || [])];

    // Auto-fill logic for subjects
    if (field === "subject") {
      const selectedSub = subjectsList.find(s => s.name === value || s.code === value);
      if (selectedSub) {
        updatedRows[index]["subject"] = selectedSub.name;
        updatedRows[index]["code"] = selectedSub.code;
        updatedRows[index]["type"] = selectedSub.type || "Theory";
      } else {
        updatedRows[index][field] = value;
      }
    } else if (field === "teacher") {
      const selectedStaff = staff.find(s => s.name === value);
      if (selectedStaff) {
        updatedRows[index]["teacherCode"] = selectedStaff.code;
        updatedRows[index]["dept"] = selectedStaff.dept;
      } else {
        updatedRows[index]["teacherCode"] = "";
        updatedRows[index]["dept"] = "";
      }
      updatedRows[index][field] = value;
    } else {
      updatedRows[index][field] = value;
    }

    const updatedDept = { ...currentDeptSubjects, [year]: updatedRows };
    setAllSubjects({ ...allSubjects, [activeDept]: updatedDept });
  };

  const removeRow = (year, index) => {
    const updatedRows = (currentDeptSubjects[year] || []).filter((_, i) => i !== index);
    const updatedDept = { ...currentDeptSubjects, [year]: updatedRows };
    setAllSubjects({ ...allSubjects, [activeDept]: updatedDept });
  };

  const submit = () => {
    const cleanedGlobal = {};
    Object.keys(allSubjects).forEach(deptName => {
      const cleanedDept = {};
      Object.keys(allSubjects[deptName]).forEach((yearKey) => {
        const validRows = allSubjects[deptName][yearKey].filter(
          (row) => row.subject.trim() !== "" && row.teacher.trim() !== ""
        );
        // Only add if there's actual data
        if (validRows.length > 0) cleanedDept[yearKey] = validRows;
      });
      if (Object.keys(cleanedDept).length > 0) cleanedGlobal[deptName] = cleanedDept;
    });

    if (Object.keys(cleanedGlobal).length === 0) {
      enqueueSnackbar("Please enter subject details for at least one department.", { variant: "warning" });
      return;
    }
    onSave(cleanedGlobal);
  };

  const renderYear = (label, key) => {
    const rows = currentDeptSubjects[key] || [];
    const totalHours = rows.reduce((acc, s) => acc + (parseInt(s.hours) || 0), 0);
    return (
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 mb-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-black text-gray-800 tracking-tight flex items-center gap-2">
              <span className="w-1.5 h-6 bg-blue-600 rounded-full"></span>
              {label}
            </h2>
            <span className="bg-gray-100 text-gray-500 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-gray-200">
              {totalHours} Total Credits
            </span>
          </div>
          <button
            onClick={() => addRow(key)}
            className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-xl font-bold hover:bg-blue-600 hover:text-white transition-all text-xs"
          >
            + Add Subject
          </button>
        </div>

        <div className="space-y-2">
          {rows.map((row, index) => {
            const currentStaff = staff.find(s => s.name === row.teacher);
            const totalAssigned = staffWorkload[row.teacher] || 0;
            const isOverloaded = currentStaff && totalAssigned > currentStaff.maxHours;

            return (
              <div key={index} className={`grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-2 p-4 md:p-3 rounded-2xl group transition-all items-center border ${isOverloaded
                ? "bg-rose-50 border-rose-200 shadow-rose-50"
                : "bg-gray-50 border-transparent hover:bg-white hover:shadow-md hover:border-blue-100"
                }`}>
                <div className="col-span-1 md:col-span-2">
                  <label className="text-[9px] font-black text-gray-400 uppercase md:hidden mb-1 block">Subject</label>
                  <input
                    value={row.subject}
                    onChange={(e) => updateRow(key, index, "subject", e.target.value)}
                    list="subjects-list"
                    className="w-full bg-white border-0 p-2 text-sm rounded-lg focus:ring-2 focus:ring-blue-500 transition-all font-bold text-gray-700 shadow-sm"
                    placeholder="Subject Name"
                  />
                </div>
                <div className="col-span-1 md:col-span-1">
                  <label className="text-[9px] font-black text-gray-400 uppercase md:hidden mb-1 block">Code</label>
                  <input
                    value={row.code}
                    onChange={(e) => updateRow(key, index, "code", e.target.value)}
                    className="w-full bg-white border-0 p-2 text-sm rounded-lg focus:ring-2 focus:ring-blue-500 transition-all font-bold text-gray-700 shadow-sm"
                    placeholder="Code"
                  />
                </div>
                <div className="col-span-1 md:col-span-2">
                  <label className="text-[9px] font-black text-gray-400 uppercase md:hidden mb-1 block">Type</label>
                  <select
                    value={row.type}
                    onChange={(e) => updateRow(key, index, "type", e.target.value)}
                    className="w-full bg-white border-0 p-2 text-sm rounded-lg focus:ring-2 focus:ring-blue-500 transition-all font-bold text-gray-700 shadow-sm"
                  >
                    <option value="Theory">Theory</option>
                    <option value="Lab">Lab</option>
                    <option value="Elective">Elective</option>
                    <option value="Theory and Lab">Theory and Lab</option>
                  </select>
                </div>
                <div className="col-span-1 md:col-span-1">
                  <label className="text-[9px] font-black text-gray-400 uppercase md:hidden mb-1 block">Credits</label>
                  <input
                    type="number"
                    value={row.hours}
                    onChange={(e) => updateRow(key, index, "hours", parseInt(e.target.value) || 0)}
                    className="w-full bg-white border-0 p-2 text-sm rounded-lg focus:ring-2 focus:ring-blue-500 transition-all font-bold text-center text-gray-700 shadow-sm"
                  />
                </div>
                <div className="col-span-1 md:col-span-3">
                  <label className="text-[9px] font-black text-gray-400 uppercase md:hidden mb-1 block">Assigned Faculty</label>
                  <select
                    value={row.teacher}
                    onChange={(e) => updateRow(key, index, "teacher", e.target.value)}
                    className={`w-full bg-white border-0 p-2 text-sm rounded-lg focus:ring-2 focus:ring-blue-500 transition-all font-bold text-gray-700 shadow-sm ${isOverloaded ? "text-rose-600 ring-1 ring-rose-200" : ""
                      }`}
                  >
                    <option value="">Assign Staff...</option>
                    {staff.map(s => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-1 md:col-span-2">
                  <label className="text-[9px] font-black text-gray-400 uppercase md:hidden mb-1 block">Status</label>
                  <div className={`px-3 py-1.5 rounded-lg border-0 text-[10px] font-black uppercase flex flex-col justify-center h-[36px] items-center ${isOverloaded ? "bg-rose-600 text-white animate-pulse" : "bg-white text-blue-600 border border-blue-50 shadow-sm"
                    }`}>
                    {isOverloaded ? (
                      <span>Overload: {totalAssigned}h</span>
                    ) : (
                      <>
                        <div className="truncate w-full text-center">{row.dept || "DEPT"}</div>
                        <div className="text-gray-400 text-[8px]">{row.teacherCode || "CODE"}</div>
                      </>
                    )}
                  </div>
                </div>
                <div className="col-span-1 md:col-span-1 flex justify-end">
                  <button
                    onClick={() => removeRow(key, index)}
                    className="w-full md:w-8 h-10 md:h-8 flex items-center justify-center bg-gray-100 text-gray-300 hover:bg-red-50 hover:text-red-500 rounded-lg transition-all"
                  >
                    <span className="md:hidden text-xs font-bold mr-2">Remove Line</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-8 pb-20 px-4 md:px-6">
      {/* Department Navigation Sidebar */}
      <aside className="w-full lg:w-48 lg:sticky lg:top-8 h-fit space-y-2 order-1">
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Select Department</p>
        <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible pb-4 lg:pb-0 scrollbar-hide">
          {departments.map(dept => (
            <button
              key={dept.id}
              onClick={() => setActiveDept(dept.name)}
              className={`whitespace-nowrap lg:whitespace-normal text-left px-5 py-4 rounded-2xl font-black transition-all ${activeDept === dept.name
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-200 scale-105'
                : 'bg-white text-gray-500 hover:bg-gray-50 shadow-sm border border-gray-100'
                }`}
            >
              {dept.name}
            </button>
          ))}
        </div>
        <div className="pt-4 lg:pt-8">
          <button
            onClick={submit}
            className="w-full px-6 py-6 bg-green-600 text-white rounded-[2rem] font-black text-xl shadow-2xl shadow-green-200 hover:bg-green-700 transition-all transform hover:scale-105 flex flex-row lg:flex-col items-center justify-center gap-2 group"
          >
            <span className="text-3xl group-hover:animate-bounce">⚡</span>
            <span className="leading-tight">GLOBAL GENERATE</span>
          </button>
          <p className="text-[9px] text-gray-400 font-bold uppercase text-center mt-3 tracking-widest leading-relaxed hidden lg:block">
            Generates all depts <br /> without conflicts
          </p>
        </div>
      </aside>

      <div className="flex-1 space-y-6 md:space-y-8 order-2">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end border-b pb-6 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-black text-gray-900 tracking-tighter">📅 Global Data Entry</h1>
            <p className="text-gray-500 font-medium tracking-tight">
              Curriculum for <span className="text-blue-600 font-black">{activeDept}</span> department.
            </p>
          </div>
        </div>

        <div className="space-y-6 md:space-y-8">
          {renderYear("First Year", "year1")}
          {renderYear("Second Year", "year2")}
          {renderYear("Third Year", "year3")}
          {renderYear("Fourth Year", "year4")}
        </div>
      </div>

      {/* Real-time Workload Monitor Sidebar */}
      <aside className="w-full xl:w-80 xl:sticky xl:top-8 h-fit order-3">
        <div className="bg-white p-6 md:p-8 rounded-[2rem] md:rounded-[2.5rem] shadow-xl border border-blue-50 space-y-6">
          <h3 className="text-xl font-black text-gray-800 flex items-center gap-2">
            <span className="text-blue-600">📊</span>
            Global Workload
          </h3>
          <div className="space-y-4 max-h-[40vh] xl:max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
            {staff.map(s => {
              const hours = staffWorkload[s.name] || 0;
              const percent = (hours / s.maxHours) * 100;
              const isOver = hours > s.maxHours;

              return (
                <div key={s.id} className="space-y-1.5 p-3 rounded-2xl bg-gray-50 border border-transparent hover:border-blue-100 transition-all">
                  <div className="flex justify-between items-end">
                    <p className="text-sm font-bold text-gray-700 truncate w-32">{s.name}</p>
                    <span className={`text-[10px] font-black ${isOver ? 'text-rose-600' : 'text-blue-600'}`}>
                      {hours} / {s.maxHours} hrs
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${isOver ? 'bg-rose-500' : 'bg-blue-600'}`}
                      style={{ width: `${Math.min(percent, 100)}%` }}
                    ></div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </aside>

      <datalist id="subjects-list">
        {filteredSubjects.map((s) => (
          <option key={s.id} value={s.name}>{s.code} - {s.dept}</option>
        ))}
      </datalist>
    </div>
  );
}
