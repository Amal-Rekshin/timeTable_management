// src/components/Timetable.jsx

import { periods, weekDays } from "../utils/periods";
import PeriodRow from "./PeriodRow";
import { useEffect, useState } from "react";
import EditModal from "./EditModal";
import SectionTabs from "./SectionTabs";

export default function Timetable({
  grid = {},
  activeDept,
  activeYear,
  activeSection,
  setActiveSection
}) {

  const [currentTable, setCurrentTable] = useState({});
  const [editingCell, setEditingCell] = useState(null);

  useEffect(() => {
    if (grid?.[activeYear]?.[activeSection]) {
      setCurrentTable(grid[activeYear][activeSection]);
    } else {
      setCurrentTable({});
    }
  }, [activeYear, activeSection, grid]);


  // When switching year/section or grid update — update displayed table
  // useEffect(() => {
  //   if (grid[activeYear]?.[activeSection]) {
  //     setCurrentTable(grid[activeYear][activeSection]);
  //   } else {
  //     setCurrentTable({});
  //   }
  // }, [activeYear, activeSection, grid]);




  const updateSubject = (day, periodId, newSubj, newTeach) => {
    // In a global engine, editing locally is tricky if it affects other years/depts.
    // For now, we'll allow local visual update, but typically you'd want to update the master grid in App.jsx.
    const updated = { ...currentTable };

    if (updated[day]?.[periodId]) {
      updated[day][periodId].subject = newSubj;
      updated[day][periodId].teacher = newTeach;
      setCurrentTable(updated);
    }
  };

  return (
    <div className="bg-white p-4 md:p-6 rounded-2xl md:rounded-3xl shadow-sm border border-gray-100">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <h2 className="text-xl md:text-2xl font-bold text-gray-800 tracking-tight">
          Timetable — <span className="text-blue-600">{activeDept}</span> <span className="text-gray-300 mx-1">|</span> Year {activeYear} <span className="text-gray-300 mx-1">|</span> Section {activeSection}
        </h2>
      </div>

      <SectionTabs
        activeSection={activeSection}
        setActiveSection={setActiveSection}
      />

      {/* Timetable */}
      <div className="bg-white rounded-xl md:rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse min-w-[800px] md:min-w-0">
            <thead className="bg-gray-50 border-b">
              <tr className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                <th className="p-4 border-r border-gray-100">Day</th>
                {periods?.map((p) => (
                  <th key={p.id} className="p-4 text-center border-r border-gray-100 last:border-r-0">
                    <div className="font-black text-gray-600 mb-1">{p.name}</div>
                    <div className="text-[9px] text-gray-400 font-mono">
                      {p.start} - {p.end}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {weekDays?.map((day) => (
                <PeriodRow
                  key={day}
                  day={day}
                  data={currentTable[day] || {}}
                  onEdit={(periodId) => setEditingCell({ day, periodId })}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editingCell && (
        <EditModal
          timetable={currentTable}
          editingCell={editingCell}
          onClose={() => setEditingCell(null)}
          onSave={updateSubject}
        />
      )}

      {/* Teacher Class Counts */}
      <div className="mt-8 md:mt-12 bg-gray-50 p-4 md:p-8 rounded-2xl md:rounded-3xl border border-gray-100">
        <div className="flex items-center gap-3 mb-6">
          <span className="w-2 h-8 bg-green-500 rounded-full"></span>
          <div>
            <h3 className="text-xl md:text-2xl font-black text-gray-800 tracking-tight">📊 Section Workload Analysis</h3>
            <p className="text-gray-500 text-xs md:text-sm">Distribution of teaching hours across faculty for Year {activeYear} Sect {activeSection}.</p>
          </div>
        </div>

        <div className="overflow-x-auto bg-white rounded-2xl shadow-sm border">
          <table className="min-w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b">
                <th className="py-4 px-6 text-left">Teacher Name</th>
                <th className="py-4 px-6 text-center">Staff Code</th>
                <th className="py-4 px-6 text-center">Total Hours/Wk</th>
                <th className="py-4 px-6 text-right">Utilization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {Object.entries(
                Object.values(currentTable || {}).reduce((acc, dayData) => {
                  Object.values(dayData).forEach((period) => {
                    if (period.type === "class" && period.teacher && period.teacher !== "Free") {
                      if (!acc[period.teacher]) {
                        acc[period.teacher] = {
                          code: period.teacherCode || "-",
                          count: 0,
                        };
                      }
                      acc[period.teacher].count += 1;
                    }
                  });
                  return acc;
                }, {})
              ).sort((a, b) => b[1].count - a[1].count).map(([teacher, { code, count }]) => (
                <tr key={teacher} className="hover:bg-blue-50/30 transition-colors group">
                  <td className="py-4 px-6 font-bold text-gray-800 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-blue-400 group-hover:scale-150 transition-transform"></div>
                    {teacher}
                  </td>
                  <td className="py-4 px-6 text-center">
                    <span className="font-mono bg-gray-100 px-2 py-1 rounded text-gray-500 text-xs">{code}</span>
                  </td>
                  <td className="py-4 px-6 text-center font-black text-blue-600 text-lg">
                    {count} hrs
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-3 text-sm font-medium text-gray-400">
                      <div className="w-24 bg-gray-100 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-blue-500 h-full"
                          style={{ width: `${Math.min(count * 5, 100)}%` }}
                        ></div>
                      </div>
                      <span>{Math.round(count * 2.8)}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
