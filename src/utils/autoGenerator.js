import { periods, weekDays } from "./periods.js";

// Simplified shuffle
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * Global Conflict Checker
 * Checks if a teacher is already busy at a specific day/period in ANY department/year/section
 */
const isStaffBusyGlobally = (grid, day, periodId, teacher) => {
  if (!teacher) return false;

  for (const dept of Object.keys(grid)) {
    for (const year of Object.keys(grid[dept])) {
      for (const sec of Object.keys(grid[dept][year])) {
        const cell = grid[dept][year][sec][day]?.[periodId];
        if (cell && cell.type === "class" && cell.teacher === teacher) {
          return true;
        }
      }
    }
  }
  return false;
};

export const autoGenerateTimetable = (allDeptsSubjects) => {
  const grid = {};
  const depts = Object.keys(allDeptsSubjects);

  // 1. Pre-initialize Global Grid
  depts.forEach(dept => {
    grid[dept] = {};
    [1, 2, 3, 4].forEach(year => {
      grid[dept][year] = { A: {}, B: {}, C: {} };
      ["A", "B", "C"].forEach(sec => {
        weekDays.forEach(day => {
          grid[dept][year][sec][day] = {};
          // Fill breaks first
          periods.forEach(p => {
            if (p.type === "break") {
              grid[dept][year][sec][day][p.id] = { type: "break", subject: p.name };
            }
          });
        });
      });
    });
  });

  const classPeriods = periods.filter(p => p.type === "class");

  // Helper to create subject record
  const createCell = (sub, subTypeOverride = null) => ({
    type: "class",
    subject: sub.subject,
    code: sub.code,
    teacher: sub.teacher,
    teacherCode: sub.teacherCode,
    subjectType: subTypeOverride || sub.type
  });

  // Calculate requirements and track hours assigned
  const requirements = [];
  depts.forEach(dept => {
    Object.keys(allDeptsSubjects[dept]).forEach(yearKey => {
      const year = yearKey.replace("year", "");
      ["A", "B", "C"].forEach(sec => {
        allDeptsSubjects[dept][yearKey].forEach(sub => {
          if (sub.type === "Theory and Lab") {
            // Split into 3h Lab and remaining Theory
            const labHours = Math.min(3, sub.hours);
            const theoryHours = sub.hours - labHours;

            if (labHours > 0) {
              requirements.push({
                ...sub,
                dept,
                year,
                section: sec,
                type: "Lab", // Treated as Lab for Pass 2
                remainingHours: labHours,
                originalType: "Theory and Lab"
              });
            }
            if (theoryHours > 0) {
              requirements.push({
                ...sub,
                dept,
                year,
                section: sec,
                type: "Theory", // Treated as Theory for Pass 1/3
                remainingHours: theoryHours,
                originalType: "Theory and Lab"
              });
            }
          } else {
            requirements.push({
              ...sub,
              dept,
              year,
              section: sec,
              remainingHours: sub.hours,
              assignedDays: new Set()
            });
          }
        });
      });
    });
  });

  // PASS 1: Daily Subject Distribution (Ensuring every subject appears at least once per day)
  weekDays.forEach(day => {
    ["A", "B", "C"].forEach(sec => {
      depts.forEach(dept => {
        [1, 2, 3, 4].forEach(year => {
          // Get theory subjects for this specific section
          const sectionReqs = requirements.filter(r => r.dept === dept && r.year === year && r.section === sec && r.type !== "Lab");

          shuffle(sectionReqs).forEach(req => {
            if (req.remainingHours > 0) {
              const freePeriod = shuffle(classPeriods).find(p =>
                (!grid[dept][year][sec][day][p.id] || !grid[dept][year][sec][day][p.id].subject) &&
                !isStaffBusyGlobally(grid, day, p.id, req.teacher)
              );

              if (freePeriod) {
                grid[dept][year][sec][day][freePeriod.id] = createCell(req, req.originalType);
                req.remainingHours--;
              }
            }
          });
        });
      });
    });
  });

  // PASS 2: Lab Assignment (Block Priority, aware of intervals)
  requirements.filter(r => r.type === "Lab").forEach(req => {
    let hoursToAssign = req.remainingHours;
    let attempts = 0;
    while (hoursToAssign > 0 && attempts < 100) {
      const day = weekDays[Math.floor(Math.random() * weekDays.length)];

      // We look for a block of class periods that might have breaks in between but NOT lunch
      // Total 3 periods needed
      for (let i = 0; i < periods.length - 2; i++) {
        const p1 = periods[i];
        if (p1.type !== "class") continue;

        // Collect 3 class periods starting from i
        const block = [];
        let j = i;
        while (block.length < 3 && j < periods.length) {
          if (periods[j].type === "class") {
            block.push(periods[j]);
          } else if (periods[j].id === "lunch") {
            // Lab cannot span lunch
            break;
          }
          j++;
        }

        if (block.length === 3) {
          const canFit = block.every(p =>
            (!grid[req.dept][req.year][req.section][day][p.id]?.subject) &&
            !isStaffBusyGlobally(grid, day, p.id, req.teacher)
          );

          if (canFit) {
            block.forEach(p => {
              grid[req.dept][req.year][req.section][day][p.id] = createCell(req, req.originalType);
            });
            hoursToAssign -= 3;
            break;
          }
        }
      }
      attempts++;
    }
  });

  // PASS 3: Remaining Theory Hours
  requirements.filter(r => r.type !== "Lab").forEach(req => {
    let hoursToAssign = req.remainingHours;
    let attempts = 0;
    while (hoursToAssign > 0 && attempts < 100) {
      const day = weekDays[Math.floor(Math.random() * weekDays.length)];
      const p = shuffle(classPeriods).find(p =>
        (!grid[req.dept][req.year][req.section][day][p.id] || !grid[req.dept][req.year][req.section][day][p.id].subject) &&
        !isStaffBusyGlobally(grid, day, p.id, req.teacher)
      );

      if (p) {
        grid[req.dept][req.year][req.section][day][p.id] = createCell(req, req.originalType);
        hoursToAssign--;
      }
      attempts++;
    }
  });

  // FINAL PASS: 100% Occupancy Backfill
  depts.forEach(dept => {
    [1, 2, 3, 4].forEach(year => {
      ["A", "B", "C"].forEach(sec => {
        const sectionCurriculum = requirements.filter(r => r.dept === dept && r.year === year && r.section === sec);
        if (sectionCurriculum.length === 0) return;

        weekDays.forEach(day => {
          classPeriods.forEach(p => {
            const cell = grid[dept][year][sec][day][p.id];
            if (!cell || !cell.subject) {
              const backfillSub = shuffle(sectionCurriculum).find(s =>
                !isStaffBusyGlobally(grid, day, p.id, s.teacher)
              );
              if (backfillSub) {
                grid[dept][year][sec][day][p.id] = createCell(backfillSub, backfillSub.originalType);
              }
            }
          });
        });
      });
    });
  });

  return grid;
};
