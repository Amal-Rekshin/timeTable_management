import { useState, useEffect } from "react";
import Header from "./components/Header";
import SubjectsForm from "./components/SubjectsForm";
import YearTabs from "./components/YearTabs";
import Timetable from "./components/Timetable";
import ProjectOverview from "./components/ProjectOverview";
import Dashboard from "./components/Dashboard";
import DepartmentManager from "./components/DepartmentManager";
import StaffManager from "./components/StaffManager";
import ResourceManager from "./components/ResourceManager";
import StaffMapping from "./components/StaffMapping";
import SubjectManager from "./components/SubjectManager";
import ArchiveDashboard from "./components/ArchiveDashboard";
import Sidebar from "./components/Sidebar";
import { SnackbarProvider } from "notistack";
import { exportTimetablePDF } from "./pdf/exportPDF";
import { fetchData, addData, updateData, deleteData, archiveTimetable } from "./utils/firebaseUtils";
import { useSnackbar } from "notistack";
import { autoGenerateTimetable } from "./utils/autoGenerator";

export default function App() {
  // --- ADVANCED STATE SCHEMA ---
  const [departments, setDepartments] = useState([]);
  const [staff, setStaff] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [subjects, setSubjects] = useState({});
  const [subjectsList, setSubjectsList] = useState([]);
  const [timetableGrid, setTimetableGrid] = useState(null);
  const [loading, setLoading] = useState(true);
  const { enqueueSnackbar } = useSnackbar();

  const [activeYear, setActiveYear] = useState(1);
  const [activeSection, setActiveSection] = useState("A");
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedDept, setSelectedDept] = useState("CSE");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Load initial data from Firebase
  useEffect(() => {
    const loadInitialData = async () => {
      setLoading(true);
      try {
        const [fetchedDepts, fetchedStaff, fetchedRooms, fetchedTimetable, fetchedSubjectsList] = await Promise.all([
          fetchData("departments"),
          fetchData("staff"),
          fetchData("rooms"),
          fetchData("timetable"),
          fetchData("subjectsList")
        ]);

        // Load curriculum and timetable grid from Firestore
        if (fetchedTimetable && fetchedTimetable.length > 0) {
          const mainTimetable = fetchedTimetable.find(t => t.id === "main");
          const gridDoc = fetchedTimetable.find(t => t.id === "grid");

          if (mainTimetable) {
            const data = mainTimetable.data;
            const isMultiDept = Object.keys(data).some(key => !key.startsWith("year"));
            setSubjects(isMultiDept ? data : { CSE: data });
          }
          if (gridDoc) {
            setTimetableGrid(gridDoc.data);
          }
        }

        if (fetchedDepts.length > 0) {
          // Deduplicate departments by name
          const uniqueDepts = fetchedDepts.reduce((acc, current) => {
            const x = acc.find(item => item.name === current.name);
            if (!x) {
              return acc.concat([current]);
            } else {
              return acc;
            }
          }, []);
          setDepartments(uniqueDepts);
          if (uniqueDepts[0]?.name) setSelectedDept(uniqueDepts[0].name);
        } else {
          const defaults = [
            { id: "1", name: "CSE", semesters: 8, sections: 2, students: 200 },
            { id: "2", name: "ECE", semesters: 8, sections: 2, students: 110 },
            { id: "3", name: "AIDS", semesters: 8, sections: 1, students: 60 },
            { id: "4", name: "EEE", semesters: 8, sections: 1, students: 55 },
          ];
          setDepartments(defaults);
          defaults.forEach(d => addData("departments", d));
          setSelectedDept("CSE");
        }

        if (fetchedStaff.length > 0) {
          setStaff(fetchedStaff);
        } else {
          const defaults = [
            { id: "101", name: "Dr. Anand Kumar", code: "AK01", dept: "CSE", designation: "Professor", maxHours: 18 },
            { id: "102", name: "Prof. Meena S", code: "MS02", dept: "ECE", designation: "Associate Professor", maxHours: 16 }
          ];
          setStaff(defaults);
          defaults.forEach(s => addData("staff", s));
        }

        if (fetchedRooms.length > 0) {
          setRooms(fetchedRooms);
        } else {
          const defaults = [
            { id: "201", number: "L-101", type: "Theory", capacity: 60 },
            { id: "202", number: "Lab-CSE-01", type: "Lab", capacity: 30 }
          ];
          setRooms(defaults);
          defaults.forEach(r => addData("rooms", r));
        }

        if (fetchedSubjectsList.length > 0) {
          setSubjectsList(fetchedSubjectsList);
        }
      } catch (error) {
        console.error("Error loading data from Firebase:", error);
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();
  }, []);

  const handleArchive = async () => {
    if (!timetableGrid || !selectedDept) return;

    // Get the whole grid for the selected department (all years and sections)
    const deptGrid = timetableGrid[selectedDept];

    const archiveData = {
      dept: selectedDept,
      grid: deptGrid,
      staffDetails: staff.filter(s => s.dept === selectedDept),
      createdAt: new Date().toISOString()
    };

    const saved = await archiveTimetable(archiveData);
    if (saved) {
      enqueueSnackbar(`Full ${selectedDept} Timetable ${saved.version} archived!`, { variant: "success" });
    } else {
      enqueueSnackbar("Failed to archive timetable.", { variant: "error" });
    }
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: '📖' },
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'depts', label: 'Departments', icon: '🏢' },
    { id: 'staff', label: 'Staff Profile', icon: '👥' },
    { id: 'mapping', label: 'Mapping', icon: '🔗' },
    { id: 'rooms', label: 'Classrooms', icon: '🏫' },
    { id: 'subjects', label: 'Subjects', icon: '📚' },
    { id: 'manage', label: 'Timetable', icon: '🗓️' },
    { id: 'archive', label: 'Archive', icon: '📁' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-500 font-bold">Initializing Timetable Cloud System...</p>
        </div>
      </div>
    );
  }

  return (
    <SnackbarProvider maxSnack={3} anchorOrigin={{ vertical: "top", horizontal: "right" }}>
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onToggleMenu={() => setIsSidebarOpen(!isSidebarOpen)}
        />

        <div className="flex flex-1 overflow-hidden relative">
          <Sidebar
            isOpen={isSidebarOpen}
            onClose={() => setIsSidebarOpen(false)}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            navItems={navItems}
          />

          {/* Main Content Area */}
          <main className="flex-1 overflow-y-auto p-4 md:p-8">
            <div className="max-w-7xl mx-auto h-full">
              {activeTab === "overview" && <ProjectOverview />}
              {activeTab === "dashboard" && (
                <Dashboard
                  subjects={subjects}
                  departments={departments}
                  staff={staff}
                  rooms={rooms}
                />
              )}

              {activeTab === "depts" && (
                <DepartmentManager
                  departments={departments}
                  setDepartments={setDepartments}
                />
              )}

              {activeTab === "staff" && (
                <StaffManager
                  staff={staff}
                  setStaff={setStaff}
                  departments={departments}
                />
              )}

              {activeTab === "mapping" && (
                <StaffMapping
                  staff={staff}
                  subjects={subjects}
                  setStaff={setStaff}
                />
              )}

              {activeTab === "rooms" && (
                <ResourceManager
                  rooms={rooms}
                  setRooms={(newRooms) => {
                    setRooms(newRooms);
                  }}
                />
              )}

              {activeTab === "subjects" && (
                <SubjectManager
                  subjectsList={subjectsList}
                  setSubjectsList={setSubjectsList}
                  departments={departments}
                />
              )}

              {activeTab === "archive" && (
                <ArchiveDashboard
                  departments={departments}
                />
              )}

              {activeTab === "manage" && (
                !timetableGrid ? (
                  <SubjectsForm
                    onSave={async (newCurriculum) => {
                      setSubjects(newCurriculum);
                      // 1. Generate Global Grid
                      const grid = autoGenerateTimetable(newCurriculum);
                      setTimetableGrid(grid);
                      // 2. Save curriculum and grid to Firestore
                      await Promise.all([
                        addData("timetable", { id: "main", data: newCurriculum }),
                        addData("timetable", { id: "grid", data: grid })
                      ]);
                    }}
                    staff={staff}
                    subjectsList={subjectsList}
                    departments={departments}
                  />
                ) : (
                  <div className="space-y-6">
                    <div className="bg-white p-4 rounded-2xl shadow-sm border flex flex-col md:flex-row justify-between items-center gap-4">
                      <div className="flex items-center gap-4">
                        <select
                          value={selectedDept}
                          onChange={(e) => setSelectedDept(e.target.value)}
                          className="bg-gray-50 border-0 p-3 rounded-xl font-bold text-gray-700 shadow-inner"
                        >
                          {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                        </select>
                        <YearTabs activeYear={activeYear} setActiveYear={setActiveYear} />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={handleArchive}
                          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors shadow-lg shadow-blue-200"
                        >
                          ✅ Finalize & Archive
                        </button>
                        <button
                          onClick={() => exportTimetablePDF("timetable-area")}
                          className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl transition-colors shadow-lg shadow-purple-200"
                        >
                          📥 Export PDF
                        </button>
                      </div>
                    </div>

                    <div id="timetable-area">
                      <Timetable
                        grid={timetableGrid[selectedDept] || {}}
                        activeDept={selectedDept}
                        activeYear={activeYear}
                        activeSection={activeSection}
                        setActiveSection={setActiveSection}
                      />
                    </div>

                    <div className="flex justify-center">
                      <button
                        onClick={async () => {
                          setTimetableGrid(null);
                          await deleteData("timetable", "grid");
                        }}
                        className="text-gray-400 hover:text-red-500 text-sm font-medium transition-colors"
                      >
                        ← Reset Data and Re-generate
                      </button>
                    </div>
                  </div>
                )
              )}
            </div>
          </main>
        </div>
      </div>
    </SnackbarProvider>
  );
}
