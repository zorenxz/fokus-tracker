import { useState } from "react";
import { useTheme } from "../hooks/useTheme.jsx";
import { daysLeft, formatDateID } from "../lib/utils.js";
import { PRIOS, STATUS_MAP } from "../lib/constants.js";

function CheckIcon({ size = 13 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function DeadlineLabel({ deadline, isDone }) {
  const d = daysLeft(deadline);
  if (d === null || isDone) return null;
  if (d < 0) return <span className="deadline-badge is-overdue">Terlewat {Math.abs(d)}h</span>;
  if (d === 0) return <span className="deadline-badge is-today">Hari ini</span>;
  if (d <= 3) return <span className="deadline-badge is-soon">{d}h lagi</span>;
  return <span>{d}h lagi</span>;
}

export function TaskRow({
  task,
  category,
  onToggleComplete,
  onToggleSubtask,
  onEdit,
  onDelete,
  animDelay = 0,
}) {
  const { isDark } = useTheme();
  const [showSubtasks, setShowSubtasks] = useState(false);

  const isDone = task.status === "selesai";
  const isInProgress = task.status === "proses";
  const prio = PRIOS[task.priority] || PRIOS.sedang;
  const prioC = isDark ? prio.dark : prio.light;
  const prosesC = isDark ? STATUS_MAP.proses.dark : STATUS_MAP.proses.light;
  const subtasks = task.subtasks || [];
  const doneSubtasks = subtasks.filter((s) => s.done).length;

  return (
    <article
      className={`task-row ${isDone ? "is-done" : ""}`}
      style={{ animationDelay: `${Math.min(animDelay, 8) * 28}ms` }}
    >
      <div className="task-row-inner">
        <button
          type="button"
          role="checkbox"
          aria-checked={isDone}
          className="task-checkbox-btn"
          onClick={() => onToggleComplete(task.id)}
          aria-label={isDone ? `Tandai "${task.title}" belum selesai` : `Tandai "${task.title}" selesai`}
        >
          <span className={`task-checkbox-box ${isDone ? "is-checked" : ""}`}>
            {isDone && <CheckIcon size={13} />}
          </span>
        </button>

        <div className="task-row-content">
          <div className="task-row-top">
            <h3 className="task-row-title">{task.title}</h3>
            {isInProgress && (
              <span className="chip" style={{ background: prosesC.bg, color: prosesC.text }}>
                {STATUS_MAP.proses.label}
              </span>
            )}
          </div>

          {task.notes && <p className="task-row-notes">{task.notes}</p>}

          <div className="task-row-meta">
            <span className="meta-inline">
              <span
                className="cat-dot"
                style={{ background: category?.color || "var(--border-strong)" }}
                aria-hidden="true"
              />
              <span>{category?.label || "Tanpa kategori"}</span>
            </span>

            {task.priority === "tinggi" && !isDone && (
              <span className="chip" style={{ background: prioC.bg, color: prioC.text }}>
                Prioritas {prio.label}
              </span>
            )}

            {task.deadline && (
              <span className="meta-inline">
                <time dateTime={task.deadline}>{formatDateID(task.deadline)}</time>
                <DeadlineLabel deadline={task.deadline} isDone={isDone} />
              </span>
            )}

            {subtasks.length > 0 && (
              <button
                type="button"
                className="subtask-toggle-btn"
                aria-expanded={showSubtasks}
                onClick={() => setShowSubtasks((v) => !v)}
              >
                <span>
                  {doneSubtasks}/{subtasks.length} subtask
                </span>
              </button>
            )}

            {task.tags?.map((tag) => (
              <span key={tag} className="tag-chip">
                #{tag}
              </span>
            ))}
          </div>
        </div>

        <div className="task-row-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onEdit(task)}
            aria-label={`Edit tugas ${task.title}`}
          >
            Edit
          </button>
          <button
            type="button"
            className="btn btn-danger-ghost btn-sm"
            onClick={() => onDelete(task.id)}
            aria-label={`Hapus tugas ${task.title}`}
          >
            Hapus
          </button>
        </div>
      </div>

      {showSubtasks && subtasks.length > 0 && (
        <div className="subtask-panel" role="group" aria-label={`Daftar subtask ${task.title}`}>
          {subtasks.map((st) => (
            <button
              key={st.id}
              type="button"
              role="checkbox"
              aria-checked={st.done}
              className={`subtask-item ${st.done ? "is-done" : ""}`}
              onClick={() => onToggleSubtask(task.id, st.id)}
            >
              <span className={`mini-check ${st.done ? "is-checked" : ""}`}>
                {st.done && <CheckIcon size={10} />}
              </span>
              <span>{st.title}</span>
            </button>
          ))}
        </div>
      )}
    </article>
  );
}
