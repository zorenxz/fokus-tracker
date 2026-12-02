import { useState, useEffect, useRef } from "react";
import { TagInput } from "./TagInput.jsx";
import { STATUS_MAP, PRIOS } from "../lib/constants.js";
import { getTodayISO, getOffsetDateISO, getWeekendISO } from "../lib/utils.js";

function CheckIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export function TaskModal({
  initialTask,
  isEdit,
  categories,
  allTags,
  onSave,
  onClose,
}) {
  const [form, setForm] = useState(() => ({
    ...initialTask,
    category: initialTask.category || categories[0]?.id || "",
    tags: initialTask.tags || [],
    subtasks: initialTask.subtasks || [],
  }));
  const [subtaskText, setSubtaskText] = useState("");
  const [titleError, setTitleError] = useState("");
  const titleRef = useRef(null);

  const todayISO = getTodayISO();
  const tomorrowISO = getOffsetDateISO(1);
  const weekendISO = getWeekendISO();

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  function addSubtask() {
    const cleaned = subtaskText.trim();
    if (!cleaned) return;
    setForm((f) => ({
      ...f,
      subtasks: [
        ...(f.subtasks || []),
        { id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, title: cleaned, done: false },
      ],
    }));
    setSubtaskText("");
  }

  function toggleSubtask(id) {
    setForm((f) => ({
      ...f,
      subtasks: (f.subtasks || []).map((st) =>
        st.id === id ? { ...st, done: !st.done } : st
      ),
    }));
  }

  function removeSubtask(id) {
    setForm((f) => ({
      ...f,
      subtasks: (f.subtasks || []).filter((st) => st.id !== id),
    }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) {
      setTitleError("Nama tugas wajib diisi.");
      titleRef.current?.focus();
      return;
    }

    const pendingSubtask = subtaskText.trim();
    const finalSubtasks = pendingSubtask
      ? [
          ...(form.subtasks || []),
          { id: `st_${Date.now()}`, title: pendingSubtask, done: false },
        ]
      : form.subtasks || [];

    onSave({
      ...form,
      title: form.title.trim(),
      notes: (form.notes || "").trim(),
      tags: form.tags || [],
      subtasks: finalSubtasks,
    });
  }

  const quickDates = [
    { label: "Hari ini", value: todayISO },
    { label: "Besok", value: tomorrowISO },
    { label: "Akhir pekan", value: weekendISO },
    { label: "Tanpa tanggal", value: "" },
  ];

  return (
    <div className="overlay" onClick={onClose} role="presentation">
      <div
        className="modal modal-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="task-modal-title" className="modal-title">
            {isEdit ? "Edit Tugas" : "Tambah Tugas Baru"}
          </h2>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            aria-label="Tutup form tugas"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="field-group">
            <label htmlFor="task-title" className="field-label">
              Nama tugas
            </label>
            <input
              ref={titleRef}
              id="task-title"
              type="text"
              className="field-control"
              placeholder="Contoh: Revisi laporan praktikum"
              value={form.title}
              onChange={(e) => {
                setForm((f) => ({ ...f, title: e.target.value }));
                if (titleError) setTitleError("");
              }}
              aria-invalid={Boolean(titleError)}
              aria-describedby={titleError ? "task-title-error" : undefined}
              required
            />
            {titleError && (
              <p id="task-title-error" className="field-error" role="alert">
                {titleError}
              </p>
            )}
          </div>

          <div className="field-group">
            <label htmlFor="task-deadline" className="field-label">
              Deadline (opsional)
            </label>
            <div className="quick-dates" role="group" aria-label="Pilih tanggal cepat">
              {quickDates.map((qd) => (
                <button
                  key={qd.label}
                  type="button"
                  className="quick-date-btn"
                  aria-pressed={form.deadline === qd.value}
                  onClick={() => setForm((f) => ({ ...f, deadline: qd.value }))}
                >
                  {qd.label}
                </button>
              ))}
            </div>
            <input
              id="task-deadline"
              type="date"
              className="field-control"
              value={form.deadline}
              onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
            />
          </div>

          <div className="form-grid-3">
            <div className="field-group">
              <label htmlFor="task-category" className="field-label">
                Kategori
              </label>
              <select
                id="task-category"
                className="field-control"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="task-priority" className="field-label">
                Prioritas
              </label>
              <select
                id="task-priority"
                className="field-control"
                value={form.priority}
                onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
              >
                {Object.entries(PRIOS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="task-status" className="field-label">
                Status
              </label>
              <select
                id="task-status"
                className="field-control"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              >
                {Object.entries(STATUS_MAP).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="task-subtask-input" className="field-label">
              Subtask / langkah kecil (opsional)
            </label>
            <div className="subtask-editor">
              {(form.subtasks || []).map((st) => (
                <div key={st.id} className="subtask-edit-row">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={st.done}
                    className={`subtask-edit-toggle ${st.done ? "is-done" : ""}`}
                    onClick={() => toggleSubtask(st.id)}
                  >
                    <span className={`mini-check ${st.done ? "is-checked" : ""}`}>
                      {st.done && <CheckIcon />}
                    </span>
                    <span>{st.title}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => removeSubtask(st.id)}
                    aria-label={`Hapus subtask ${st.title}`}
                  >
                    ×
                  </button>
                </div>
              ))}
              <div className="subtask-add-row">
                <input
                  id="task-subtask-input"
                  type="text"
                  className="field-control"
                  value={subtaskText}
                  onChange={(e) => setSubtaskText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSubtask();
                    }
                  }}
                  placeholder="Tambah langkah lalu tekan Enter..."
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={addSubtask}
                  aria-label="Tambah subtask"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="task-tags" className="field-label">
              Tag (opsional)
            </label>
            <TagInput
              id="task-tags"
              tags={form.tags || []}
              onChange={(tags) => setForm((f) => ({ ...f, tags }))}
              allTags={allTags}
            />
          </div>

          <div className="field-group">
            <label htmlFor="task-notes" className="field-label">
              Catatan tambahan (opsional)
            </label>
            <textarea
              id="task-notes"
              rows={2}
              className="field-control field-textarea"
              value={form.notes}
              placeholder="Detail singkat atau tautan referensi..."
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary">
              {isEdit ? "Simpan Perubahan" : "Simpan Tugas"}
            </button>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Batal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
