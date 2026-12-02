import { useState, useMemo, useEffect } from "react";
import { SearchBar } from "./SearchBar.jsx";
import {
  getWeekStartMonday,
  getWeekDays,
  formatWeekRangeID,
  getTodayISO,
  daysLeft,
} from "../lib/utils.js";

function CheckIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function WeekTaskCard({ task, category, onToggleComplete, onEditTask }) {
  const isDone = task.status === "selesai";
  const subtasks = task.subtasks || [];
  const doneSubtasks = subtasks.filter((s) => s.done).length;

  return (
    <div className={`week-task-item ${isDone ? "is-done" : ""}`}>
      <button
        type="button"
        role="checkbox"
        aria-checked={isDone}
        className="week-check-btn"
        onClick={() => onToggleComplete(task.id)}
        aria-label={isDone ? `Tandai "${task.title}" belum selesai` : `Tandai "${task.title}" selesai`}
      >
        <span className={`mini-check ${isDone ? "is-checked" : ""}`}>
          {isDone && <CheckIcon />}
        </span>
      </button>

      <button
        type="button"
        className="week-task-body"
        onClick={() => onEditTask(task)}
      >
        <span className="week-task-title">{task.title}</span>
        <span className="week-task-meta">
          <span
            className="cat-dot"
            style={{ background: category?.color || "var(--border-strong)" }}
            aria-hidden="true"
          />
          <span>{category?.label || "Tanpa kategori"}</span>
          {subtasks.length > 0 && (
            <span>
              {doneSubtasks}/{subtasks.length}
            </span>
          )}
        </span>
      </button>
    </div>
  );
}

function DayColumn({ day, tasks, categories, onAddForDate, onToggleComplete, onEditTask }) {
  return (
    <section
      className={`day-col ${day.isToday ? "is-today" : ""}`}
      aria-label={`${day.dayFull}, ${day.dayNum}/${day.monthNum}`}
    >
      <div className="day-col-head">
        <div className="day-col-title">
          <span className="day-col-name">{day.dayFull}</span>
          <span className="day-col-date">
            {day.dayNum}.{day.monthNum}
          </span>
        </div>
        <button
          type="button"
          className="day-add-btn"
          onClick={() => onAddForDate(day.iso)}
          aria-label={`Tambah tugas untuk ${day.dayFull}, ${day.dayNum}/${day.monthNum}`}
          title={`Tambah tugas (${day.dayFull})`}
        >
          <PlusIcon />
        </button>
      </div>

      <div className="day-tasks">
        {tasks.length === 0 ? (
          <p className="day-empty">Kosong</p>
        ) : (
          tasks.map((task) => (
            <WeekTaskCard
              key={task.id}
              task={task}
              category={categories.find((c) => c.id === task.category)}
              onToggleComplete={onToggleComplete}
              onEditTask={onEditTask}
            />
          ))
        )}
      </div>
    </section>
  );
}

export function WeeklyView({
  tasks,
  categories,
  catFilter,
  onCatFilter,
  search,
  onSearch,
  searchInputRef,
  onOpenCatManager,
  onAddForDate,
  onEditTask,
  onToggleComplete,
  onScheduleToday,
}) {
  const [weekStart, setWeekStart] = useState(() => getWeekStartMonday(new Date()));
  const todayISO = getTodayISO();
  const [selectedDayISO, setSelectedDayISO] = useState(todayISO);

  const weekDays = useMemo(() => getWeekDays(weekStart), [weekStart]);
  const isCurrentWeek = weekDays.some((d) => d.isToday);

  useEffect(() => {
    if (!weekDays.some((d) => d.iso === selectedDayISO)) {
      const todayEntry = weekDays.find((d) => d.isToday);
      setSelectedDayISO(todayEntry ? todayEntry.iso : weekDays[0].iso);
    }
  }, [weekDays, selectedDayISO]);

  function shiftWeek(deltaDays) {
    setWeekStart(
      (prev) => new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + deltaDays)
    );
  }

  function jumpToToday() {
    setWeekStart(getWeekStartMonday(new Date()));
    setSelectedDayISO(getTodayISO());
  }

  const filteredTasks = useMemo(() => {
    const prioRank = { tinggi: 0, sedang: 1, rendah: 2 };
    const query = search.trim().toLowerCase().replace(/^#/, "");
    return tasks
      .filter((t) => catFilter === "semua" || t.category === catFilter)
      .filter((t) => {
        if (!query) return true;
        return (
          t.title.toLowerCase().includes(query) ||
          (t.notes || "").toLowerCase().includes(query) ||
          (t.tags || []).some((tag) => tag.toLowerCase().includes(query))
        );
      })
      .sort((a, b) => {
        const doneDiff = (a.status === "selesai" ? 1 : 0) - (b.status === "selesai" ? 1 : 0);
        if (doneDiff !== 0) return doneDiff;
        return (prioRank[a.priority] ?? 1) - (prioRank[b.priority] ?? 1);
      });
  }, [tasks, catFilter, search]);

  const tasksByDate = useMemo(() => {
    const map = new Map();
    weekDays.forEach((d) => map.set(d.iso, []));
    filteredTasks.forEach((t) => {
      if (t.deadline && map.has(t.deadline)) {
        map.get(t.deadline).push(t);
      }
    });
    return map;
  }, [filteredTasks, weekDays]);

  const overdueEarlier = useMemo(() => {
    const mondayISO = weekDays[0].iso;
    return filteredTasks
      .filter(
        (t) =>
          t.status !== "selesai" &&
          t.deadline &&
          t.deadline < mondayISO &&
          t.deadline < todayISO
      )
      .sort((a, b) => a.deadline.localeCompare(b.deadline));
  }, [filteredTasks, weekDays, todayISO]);

  const unscheduledGroups = useMemo(() => {
    const undated = filteredTasks.filter((t) => t.status !== "selesai" && !t.deadline);
    const knownIds = new Set(categories.map((c) => c.id));
    const groups = categories
      .map((cat) => ({
        id: cat.id,
        label: cat.label,
        color: cat.color,
        items: undated.filter((t) => t.category === cat.id),
      }))
      .filter((g) => g.items.length > 0);

    const orphaned = undated.filter((t) => !knownIds.has(t.category));
    if (orphaned.length > 0) {
      groups.push({
        id: "__uncategorized",
        label: "Tanpa kategori",
        color: "var(--border-strong)",
        items: orphaned,
      });
    }
    return { total: undated.length, groups };
  }, [filteredTasks, categories]);

  const selectedDay = weekDays.find((d) => d.iso === selectedDayISO) || weekDays[0];
  const selectedDayTasks = tasksByDate.get(selectedDay.iso) || [];

  return (
    <main id="main-content" className="weekly-shell">
      <div className="weekly-toolbar">
        <div className="week-nav-row">
          <div className="week-nav-controls">
            <button
              type="button"
              className="btn-icon"
              onClick={() => shiftWeek(-7)}
              aria-label="Pekan sebelumnya"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <button
              type="button"
              className="btn-icon"
              onClick={() => shiftWeek(7)}
              aria-label="Pekan berikutnya"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
            <h2 className="week-range-label">{formatWeekRangeID(weekStart)}</h2>
          </div>

          {!isCurrentWeek && (
            <button type="button" className="btn btn-outline btn-sm" onClick={jumpToToday}>
              Hari Ini
            </button>
          )}
        </div>

        <div className="weekly-filter-row">
          <SearchBar value={search} onChange={onSearch} inputRef={searchInputRef} />
          <div className="cat-nav" role="group" aria-label="Filter kategori mingguan">
            <button
              type="button"
              className="cat-nav-btn"
              aria-pressed={catFilter === "semua"}
              onClick={() => onCatFilter("semua")}
            >
              <span>Semua</span>
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className="cat-nav-btn"
                aria-pressed={catFilter === cat.id}
                onClick={() => onCatFilter(cat.id)}
              >
                <span className="cat-nav-left">
                  <span className="cat-dot" style={{ background: cat.color }} aria-hidden="true" />
                  <span>{cat.label}</span>
                </span>
              </button>
            ))}
            <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenCatManager}>
              Atur
            </button>
          </div>
        </div>
      </div>

      {overdueEarlier.length > 0 && (
        <div className="overdue-strip" role="region" aria-label="Tugas terlewat dari pekan lalu">
          <span className="overdue-strip-head">
            {overdueEarlier.length} tugas terlewat sebelum pekan ini
          </span>
          <div className="overdue-items">
            {overdueEarlier.slice(0, 4).map((t) => {
              const left = daysLeft(t.deadline);
              return (
                <button
                  key={t.id}
                  type="button"
                  className="overdue-pill"
                  onClick={() => onEditTask(t)}
                >
                  <span>{t.title}</span>
                  {left !== null && left < 0 && (
                    <span className="deadline-badge is-overdue">-{Math.abs(left)}h</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mobile-week-view">
        <div className="day-strip" role="group" aria-label="Pilih hari dalam pekan">
          {weekDays.map((day) => {
            const hasTasks = (tasksByDate.get(day.iso) || []).length > 0;
            return (
              <button
                key={day.iso}
                type="button"
                className={`day-strip-btn ${day.isToday ? "is-today" : ""}`}
                aria-pressed={selectedDay.iso === day.iso}
                onClick={() => setSelectedDayISO(day.iso)}
              >
                <span className="day-strip-name">{day.dayShort}</span>
                <span className="day-strip-num">{day.dayNum}</span>
                {hasTasks && <span className="day-strip-dot" aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        <section className="mobile-day-panel" aria-label={`Tugas ${selectedDay.dayFull}`}>
          <div className="mobile-day-head">
            <h3 className="day-col-name">
              {selectedDay.dayFull}, {selectedDay.dayNum}.{selectedDay.monthNum}
            </h3>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onAddForDate(selectedDay.iso)}
            >
              + Tambah hari ini
            </button>
          </div>
          {selectedDayTasks.length === 0 ? (
            <p className="day-empty">Belum ada tugas pada tanggal ini.</p>
          ) : (
            <div className="day-tasks" style={{ padding: 0 }}>
              {selectedDayTasks.map((task) => (
                <WeekTaskCard
                  key={task.id}
                  task={task}
                  category={categories.find((c) => c.id === task.category)}
                  onToggleComplete={onToggleComplete}
                  onEditTask={onEditTask}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="weekly-grid">
        {weekDays.slice(0, 5).map((day) => (
          <DayColumn
            key={day.iso}
            day={day}
            tasks={tasksByDate.get(day.iso) || []}
            categories={categories}
            onAddForDate={onAddForDate}
            onToggleComplete={onToggleComplete}
            onEditTask={onEditTask}
          />
        ))}
        <div className="weekend-stack">
          {weekDays.slice(5, 7).map((day) => (
            <DayColumn
              key={day.iso}
              day={day}
              tasks={tasksByDate.get(day.iso) || []}
              categories={categories}
              onAddForDate={onAddForDate}
              onToggleComplete={onToggleComplete}
              onEditTask={onEditTask}
            />
          ))}
        </div>
      </div>

      <section className="backlog-section" aria-labelledby="backlog-heading">
        <div className="backlog-head">
          <h2 id="backlog-heading" className="backlog-title">
            Belum Dijadwalkan ({unscheduledGroups.total})
          </h2>
          <span className="backlog-sub">Tugas aktif tanpa tanggal deadline</span>
        </div>

        {unscheduledGroups.groups.length === 0 ? (
          <p className="backlog-sub">Semua tugas aktif sudah punya tanggal deadline.</p>
        ) : (
          <div className="backlog-grid">
            {unscheduledGroups.groups.map((group) => (
              <div key={group.id} className="backlog-col">
                <div className="backlog-col-head">
                  <span className="cat-nav-left">
                    <span className="cat-dot" style={{ background: group.color }} aria-hidden="true" />
                    <span>{group.label}</span>
                  </span>
                  <span className="cat-nav-count">{group.items.length}</span>
                </div>
                <div className="backlog-items">
                  {group.items.map((task) => (
                    <div key={task.id} className="backlog-item">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={false}
                        className="week-check-btn"
                        onClick={() => onToggleComplete(task.id)}
                        aria-label={`Tandai "${task.title}" selesai`}
                      >
                        <span className="mini-check" />
                      </button>
                      <button
                        type="button"
                        className="backlog-item-title"
                        onClick={() => onEditTask(task)}
                      >
                        {task.title}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onScheduleToday(task.id)}
                        title="Jadwalkan untuk hari ini"
                      >
                        Hari ini
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
