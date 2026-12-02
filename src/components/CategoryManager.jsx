import { useState, useEffect, useRef } from "react";
import { PRESET_COLORS, MAX_CATEGORIES } from "../lib/constants.js";

export function CategoryManager({ categories, onSave, onClose }) {
  const [cats, setCats] = useState(categories);
  const [editId, setEditId] = useState(null);
  const [editLabel, setEditLabel] = useState("");
  const [editColor, setEditColor] = useState("");
  const [editError, setEditError] = useState("");
  const closeBtnRef = useRef(null);

  useEffect(() => {
    closeBtnRef.current?.focus();
  }, []);

  function startEdit(cat) {
    setEditId(cat.id);
    setEditLabel(cat.label);
    setEditColor(cat.color);
    setEditError("");
  }

  function saveEdit() {
    if (!editLabel.trim()) {
      setEditError("Nama kategori tidak boleh kosong.");
      return;
    }
    setCats((prev) =>
      prev.map((c) =>
        c.id === editId
          ? { ...c, label: editLabel.trim(), color: editColor }
          : c
      )
    );
    setEditId(null);
    setEditError("");
  }

  function addCategory() {
    if (cats.length >= MAX_CATEGORIES) return;
    const id = "cat_" + Date.now();
    const preset = PRESET_COLORS[cats.length % PRESET_COLORS.length];
    const newCat = { id, label: "Kategori Baru", color: preset.hex };
    setCats((prev) => [...prev, newCat]);
    startEdit(newCat);
  }

  function deleteCategory(id) {
    if (cats.length <= 1) return;
    setCats((prev) => prev.filter((c) => c.id !== id));
    if (editId === id) setEditId(null);
  }

  function handleSaveAll() {
    let finalCats = cats;
    if (editId && editLabel.trim()) {
      finalCats = cats.map((c) =>
        c.id === editId
          ? { ...c, label: editLabel.trim(), color: editColor }
          : c
      );
    }
    onSave(finalCats);
    onClose();
  }

  return (
    <div
      className="overlay"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cat-manager-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="cat-manager-title" className="modal-title">
            Kelola Kategori
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn-icon"
            onClick={onClose}
            aria-label="Tutup dialog kategori"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="cat-manager-list">
          {cats.map((cat) => {
            if (editId === cat.id) {
              return (
                <div key={cat.id} className="cat-edit-box">
                  <div className="field-group">
                    <label htmlFor="cat-edit-name" className="field-label">
                      Nama kategori
                    </label>
                    <input
                      id="cat-edit-name"
                      type="text"
                      className="field-control"
                      value={editLabel}
                      onChange={(e) => {
                        setEditLabel(e.target.value);
                        if (editError) setEditError("");
                      }}
                      placeholder="Nama kategori..."
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          saveEdit();
                        }
                      }}
                    />
                    {editError && (
                      <p className="field-error" role="alert">
                        {editError}
                      </p>
                    )}
                  </div>

                  <div className="field-group">
                    <span className="field-label">Warna penanda</span>
                    <div className="color-presets" role="group" aria-label="Pilih warna kategori">
                      {PRESET_COLORS.map((preset) => (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() => setEditColor(preset.hex)}
                          className={`color-preset ${editColor === preset.hex ? "active" : ""}`}
                          style={{ background: preset.hex }}
                          aria-label={`Pilih warna ${preset.name}`}
                          aria-pressed={editColor === preset.hex}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="form-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={saveEdit}
                    >
                      Terapkan
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setEditId(null);
                        setEditError("");
                      }}
                    >
                      Batal
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div key={cat.id} className="cat-row">
                <span
                  className="cat-dot"
                  style={{ background: cat.color, width: 10, height: 10 }}
                  aria-hidden="true"
                />
                <span className="cat-row-name">{cat.label}</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => startEdit(cat)}
                  aria-label={`Edit kategori ${cat.label}`}
                >
                  Edit
                </button>
                {cats.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-sm"
                    onClick={() => deleteCategory(cat.id)}
                    aria-label={`Hapus kategori ${cat.label}`}
                  >
                    Hapus
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {cats.length < MAX_CATEGORIES && (
          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: "100%", marginBottom: "1rem", borderStyle: "dashed" }}
            onClick={addCategory}
          >
            + Tambah Kategori ({cats.length}/{MAX_CATEGORIES})
          </button>
        )}

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSaveAll}
          >
            Simpan Perubahan
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
