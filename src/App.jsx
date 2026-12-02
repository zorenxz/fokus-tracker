import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { auth, provider } from "./firebase.js";
import { setDoc, onSnapshot } from "firebase/firestore";
import { signInWithPopup, signOut, onAuthStateChanged } from "firebase/auth";

import { useCategories } from "./hooks/useCategories.jsx";
import { EMPTY_TASK, TOUR_STORAGE_KEY } from "./lib/constants.js";
import {
  daysLeft,
  docRef,
  parseLocalDate,
  getTodayISO,
  normalizeTask,
} from "./lib/utils.js";

import { ThemeToggle } from "./components/ThemeToggle.jsx";
import { SearchBar } from "./components/SearchBar.jsx";
import { ProgressBar } from "./components/ProgressBar.jsx";
import { TaskRow } from "./components/TaskRow.jsx";
import { TaskModal } from "./components/TaskModal.jsx";
import { WeeklyView } from "./components/WeeklyView.jsx";
import { SpotlightTour } from "./components/SpotlightTour.jsx";
import { CategoryManager } from "./components/CategoryManager.jsx";

function readTourDone() {
  try {
    return localStorage.getItem(TOUR_STORAGE_KEY) === "done";
  } catch {
    return true;
  }
}

function writeTourDone() {
  try {
    localStorage.setItem(TOUR_STORAGE_KEY, "done");
  } catch {
    // Ignore storage failures in restricted browser modes.
  }
}

function ToastContainer({ toasts, onDismiss }) {
  return (
    <div className="toast-stack" role="status" aria-live="polite" aria-atomic="false">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast ${t.type === "error" ? "is-error" : t.type === "warn" ? "is-warn" : ""}`}
        >
          <span>{t.msg}</span>
          {t.actionLabel && t.onAction && (
            <button
              type="button"
              className="toast-action"
              onClick={() => {
                t.onAction();
                onDismiss(t.id);
              }}
            >
              {t.actionLabel}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

function useToast() {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismiss = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const add = useCallback(
    (msg, type = "success", options = {}) => {
      const id = Date.now() + Math.random();
      const duration = options.duration ?? (options.onAction ? 5500 : 3500);
      setToasts((prev) => [
        ...prev,
        {
          id,
          msg,
          type,
          actionLabel: options.actionLabel,
          onAction: options.onAction,
        },
      ]);
      const timer = setTimeout(() => dismiss(id), duration);
      timersRef.current.set(id, timer);
    },
    [dismiss]
  );

  return { toasts, add, dismiss };
}

function checkDeadlineNotifs(tasks, categories) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const active = tasks.filter((t) => t.status !== "selesai" && t.deadline);
  active.forEach((task) => {
    const d = daysLeft(task.deadline);
    const cat = categories.find((c) => c.id === task.category);
    const suffix = cat ? ` (${cat.label})` : "";
    if (d === 0) {
      new Notification("Deadline Hari Ini", {
        body: `${task.title}${suffix}`,
        tag: `${task.id}-0`,
      });
    } else if (d === 1) {
      new Notification("Deadline Besok", {
        body: `${task.title}${suffix}`,
        tag: `${task.id}-1`,
      });
    }
  });
}

function DeadlineSmall({ deadline }) {
  const d = daysLeft(deadline);
  if (d === null) return null;
  if (d < 0) return <span className="deadline-badge is-overdue">Terlewat {Math.abs(d)}h</span>;
  if (d === 0) return <span className="deadline-badge is-today">Hari ini</span>;
  return <span className="deadline-badge is-soon">{d}h lagi</span>;
}

function UrgentRailSection({ tasks, categories, onSelectTask }) {
  const urgent = tasks
    .filter((t) => {
      if (t.status === "selesai") return false;
      const d = daysLeft(t.deadline);
      return d !== null && d <= 2;
    })
    .sort((a, b) => daysLeft(a.deadline) - daysLeft(b.deadline));

  if (urgent.length === 0) return null;

  return (
    <section className="rail-section" aria-labelledby="urgent-heading">
      <div className="rail-head">
        <h2 id="urgent-heading" className="rail-label urgent-title-head">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <polyline points="12 7 12 12 15.5 14" />
          </svg>
          <span>Mendesak ({urgent.length})</span>
        </h2>
      </div>
      <div className="urgent-list">
        {urgent.map((t) => {
          const cat = categories.find((c) => c.id === t.category);
          return (
            <button
              key={t.id}
              type="button"
              className="urgent-row"
              onClick={() => onSelectTask(t)}
              title="Klik untuk membuka detail tugas"
            >
              <span className="urgent-row-main">
                <span
                  className="cat-dot"
                  style={{ background: cat?.color || "var(--border-strong)" }}
                  aria-hidden="true"
                />
                <span>{t.title}</span>
              </span>
              <DeadlineSmall deadline={t.deadline} />
            </button>
          );
        })}
      </div>
    </section>
  );
}

function ViewSwitcher({ viewMode, onChange }) {
  return (
    <div
      className="view-switcher"
      role="group"
      aria-label="Pilih tampilan"
      data-tour="view-switcher"
    >
      <button
        type="button"
        className="view-switch-btn"
        aria-pressed={viewMode === "list"}
        onClick={() => onChange("list")}
      >
        Daftar
      </button>
      <button
        type="button"
        className="view-switch-btn"
        aria-pressed={viewMode === "weekly"}
        onClick={() => onChange("weekly")}
      >
        Mingguan
      </button>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z" />
      <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.163 6.656 3.58 9 3.58z" />
    </svg>
  );
}

function LoginScreen({ onLogin, loading }) {
  return (
    <main className="center-shell">
      <section className="login-card" aria-labelledby="login-heading">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
          <span className="brand-mark login-brand">
            <img src="/logo.png" alt="" width={20} height={20} className="login-logo" />
            <span>Fokus Tracker</span>
          </span>
          <ThemeToggle />
        </div>

        <h1 id="login-heading" className="brand-mark login-title">
          Buat kamu yang sering lupa deadline tugas.
        </h1>
        <p className="login-desc">
          Catat tugas kuliah, project klien, dan agenda organisasi di satu papan kerja yang tersinkronisasi dengan akun Google kamu.
        </p>

        <button
          type="button"
          className="btn-google"
          onClick={onLogin}
          disabled={loading}
        >
          <GoogleIcon />
          <span>{loading ? "Menghubungkan..." : "Masuk dengan Google"}</span>
        </button>

        <p className="login-note">
          Data tersimpan di akun Google milikmu.
        </p>
      </section>
    </main>
  );
}

function UserAvatar({ user }) {
  const [imgError, setImgError] = useState(false);
  const initial = (user.displayName || user.email || "U").charAt(0).toUpperCase();

  if (user.photoURL && !imgError) {
    return (
      <img
        src={user.photoURL}
        alt={`Foto profil ${user.displayName || "pengguna"}`}
        width={34}
        height={34}
        className="user-avatar"
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <span className="avatar-fallback" aria-hidden="true">
      {initial}
    </span>
  );
}

function Tracker({ user, toast }) {
  const { categories, saveCategories } = useCategories(user.uid);
  const [tasks, setTasks] = useState([]);
  const [viewMode, setViewMode] = useState("list");
  const [focusTab, setFocusTab] = useState("active");
  const [catFilter, setCatFilter] = useState("semua");
  const [sortBy, setSortBy] = useState("prioritas");
  const [search, setSearch] = useState("");
  const [modalState, setModalState] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const [showCatManager, setShowCatManager] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [notifPermission, setNotifPermission] = useState(() =>
    "Notification" in window ? Notification.permission : "unsupported"
  );

  const notifChecked = useRef(false);
  const tourAutoChecked = useRef(false);
  const searchInputRef = useRef(null);
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;

  useEffect(() => {
    setLoaded(false);
    setLoadError("");
    const ref = docRef(user.uid, "tasks");
    const unsub = onSnapshot(
      ref,
      (snap) => {
        const raw = snap.exists() ? snap.data().items || [] : [];
        setTasks(raw.map(normalizeTask));
        setLoadError("");
        setLoaded(true);
      },
      (err) => {
        console.error("Tasks load error:", err);
        setLoadError("Gagal memuat daftar tugas. Periksa koneksi internet lalu coba lagi.");
        setLoaded(true);
      }
    );
    return unsub;
  }, [user.uid, reloadTick]);

  useEffect(() => {
    if (!loaded || notifChecked.current) return;
    notifChecked.current = true;
    checkDeadlineNotifs(tasks, categories);
  }, [loaded, tasks, categories]);

  useEffect(() => {
    if (!loaded || loadError || tourAutoChecked.current) return;
    tourAutoChecked.current = true;
    if (!readTourDone()) {
      setShowTour(true);
    }
  }, [loaded, loadError]);

  const openNewModal = useCallback(
    (prefillDate = "") => {
      const defaultCat =
        catFilter !== "semua" ? catFilter : categories[0]?.id || "";
      setModalState({
        task: { ...EMPTY_TASK, category: defaultCat, deadline: prefillDate },
        isEdit: false,
      });
    },
    [catFilter, categories]
  );

  const openEditModal = useCallback((task) => {
    setModalState({ task: normalizeTask(task), isEdit: true });
  }, []);

  const handleCompleteTour = useCallback(() => {
    writeTourDone();
    setShowTour(false);
  }, []);

  useEffect(() => {
    function handleKeydown(e) {
      if (e.key === "Escape") {
        if (e.defaultPrevented) return;
        if (showTour) {
          handleCompleteTour();
          return;
        }
        if (showCatManager) {
          setShowCatManager(false);
          return;
        }
        if (modalState) {
          setModalState(null);
          return;
        }
        return;
      }

      if (modalState || showCatManager || showTour) return;
      const tag = document.activeElement?.tagName;
      const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        openNewModal();
      }
    }

    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
  }, [modalState, showCatManager, showTour, openNewModal, handleCompleteTour]);

  const persist = useCallback(
    async (next) => {
      setTasks(next);
      setSyncing(true);
      try {
        await setDoc(docRef(user.uid, "tasks"), { items: next });
      } catch (e) {
        console.error("Tasks save error:", e);
        toast("Gagal menyimpan perubahan. Coba lagi.", "error");
      } finally {
        setSyncing(false);
      }
    },
    [user.uid, toast]
  );

  const allTags = useMemo(() => {
    const set = new Set();
    tasks.forEach((t) => (t.tags || []).forEach((tag) => set.add(tag)));
    return [...set].sort();
  }, [tasks]);

  function handleSaveTask(cleaned) {
    if (modalState?.isEdit) {
      const editId = modalState.task.id;
      persist(
        tasks.map((t) =>
          t.id === editId ? { ...cleaned, id: editId, createdAt: t.createdAt } : t
        )
      );
      toast("Tugas berhasil diperbarui");
    } else {
      persist([
        ...tasks,
        { ...cleaned, id: Date.now().toString(), createdAt: new Date().toISOString() },
      ]);
      toast("Tugas berhasil ditambahkan");
    }
    setModalState(null);
  }

  function handleToggleComplete(id) {
    const target = tasks.find((t) => t.id === id);
    if (!target) return;
    const prevStatus = target.status;
    const nextStatus = prevStatus === "selesai" ? "belum" : "selesai";

    persist(tasks.map((t) => (t.id === id ? { ...t, status: nextStatus } : t)));

    if (nextStatus === "selesai") {
      toast(`"${target.title}" selesai`, "success", {
        actionLabel: "Urungkan",
        onAction: () => {
          persist(
            tasksRef.current.map((t) =>
              t.id === id ? { ...t, status: prevStatus } : t
            )
          );
        },
      });
    } else {
      toast("Tugas dibuka kembali");
    }
  }

  function handleToggleSubtask(taskId, subtaskId) {
    persist(
      tasks.map((t) => {
        if (t.id !== taskId) return t;
        return {
          ...t,
          subtasks: (t.subtasks || []).map((st) =>
            st.id === subtaskId ? { ...st, done: !st.done } : st
          ),
        };
      })
    );
  }

  function handleScheduleToday(taskId) {
    const todayISO = getTodayISO();
    persist(
      tasks.map((t) => (t.id === taskId ? { ...t, deadline: todayISO } : t))
    );
    toast("Dijadwalkan untuk hari ini");
  }

  function handleDelete(id) {
    const removed = tasks.find((t) => t.id === id);
    if (!removed) return;
    persist(tasks.filter((t) => t.id !== id));
    toast(`"${removed.title}" dihapus`, "warn", {
      actionLabel: "Urungkan",
      onAction: () => {
        const current = tasksRef.current;
        if (current.some((t) => t.id === removed.id)) return;
        persist([...current, removed]);
        toast("Tugas dikembalikan");
      },
    });
  }

  async function handleEnableNotif() {
    if (!("Notification" in window)) return;
    const result = await Notification.requestPermission();
    setNotifPermission(result);
    if (result === "granted") {
      toast("Pengingat deadline aktif");
      checkDeadlineNotifs(tasks, categories);
    } else {
      toast("Izin notifikasi ditolak browser", "warn");
    }
  }

  const ensureListMode = useCallback(() => {
    setViewMode("list");
  }, []);

  function resetAllFilters() {
    setCatFilter("semua");
    setSearch("");
    setFocusTab("active");
  }

  const todayISO = getTodayISO();
  const counts = useMemo(() => {
    const today = tasks.filter(
      (t) => t.status !== "selesai" && t.deadline && t.deadline <= todayISO
    ).length;
    const active = tasks.filter((t) => t.status !== "selesai").length;
    const done = tasks.filter((t) => t.status === "selesai").length;
    return { today, active, done };
  }, [tasks, todayISO]);

  const hasActiveFilters = catFilter !== "semua" || Boolean(search.trim());

  const listTasks = useMemo(() => {
    const prioRank = { tinggi: 0, sedang: 1, rendah: 2 };
    const query = search.trim().toLowerCase().replace(/^#/, "");

    return tasks
      .filter((t) => {
        if (focusTab === "today") {
          return t.status !== "selesai" && Boolean(t.deadline) && t.deadline <= todayISO;
        }
        if (focusTab === "active") return t.status !== "selesai";
        return t.status === "selesai";
      })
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
        const dateA = parseLocalDate(a.deadline)?.getTime() ?? Infinity;
        const dateB = parseLocalDate(b.deadline)?.getTime() ?? Infinity;

        if (sortBy === "deadline") {
          if (dateA !== dateB) return dateA - dateB;
          return (prioRank[a.priority] ?? 1) - (prioRank[b.priority] ?? 1);
        }
        if (sortBy === "terbaru") {
          return (b.createdAt || "").localeCompare(a.createdAt || "");
        }
        if ((prioRank[a.priority] ?? 1) !== (prioRank[b.priority] ?? 1)) {
          return (prioRank[a.priority] ?? 1) - (prioRank[b.priority] ?? 1);
        }
        return dateA - dateB;
      });
  }, [tasks, focusTab, catFilter, search, sortBy, todayISO]);

  if (!loaded) {
    return (
      <main className="center-shell" role="status" aria-live="polite">
        <p style={{ color: "var(--text-secondary)", fontSize: "0.9375rem", fontWeight: 500 }}>
          Memuat daftar tugas...
        </p>
      </main>
    );
  }

  return (
    <>
      <a href="#main-content" className="skip-link">
        Langsung ke daftar tugas
      </a>

      <div className="app-frame">
        <header className="top-bar">
          <div className="top-bar-brand">
            <h1 className="brand-mark">
              Fokus Tracker<span className="brand-dot" aria-hidden="true" />
            </h1>
            <p className="top-bar-sub">
              Halo, {user.displayName?.split(" ")[0] || "Pengguna"}
            </p>
          </div>

          <div className="top-bar-center">
            <ViewSwitcher viewMode={viewMode} onChange={setViewMode} />
          </div>

          <div className="top-bar-actions">
            {syncing && (
              <span className="sync-indicator" role="status" aria-live="polite">
                Menyimpan...
              </span>
            )}
            <button
              type="button"
              className="btn btn-primary desktop-add-btn"
              data-tour="add-task"
              onClick={() => openNewModal()}
            >
              + Tambah Tugas
            </button>
            <ThemeToggle />
            <UserAvatar user={user} />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => signOut(auth)}
            >
              Keluar
            </button>
          </div>
        </header>

        <div className="mobile-switcher-bar">
          <ViewSwitcher viewMode={viewMode} onChange={setViewMode} />
        </div>

        {viewMode === "weekly" ? (
          <WeeklyView
            tasks={tasks}
            categories={categories}
            catFilter={catFilter}
            onCatFilter={setCatFilter}
            search={search}
            onSearch={setSearch}
            searchInputRef={searchInputRef}
            onOpenCatManager={() => setShowCatManager(true)}
            onAddForDate={(isoDate) => openNewModal(isoDate)}
            onEditTask={openEditModal}
            onToggleComplete={handleToggleComplete}
            onScheduleToday={handleScheduleToday}
          />
        ) : (
          <div className="canvas-layout">
            <aside className="canvas-rail" aria-label="Ringkasan dan kategori">
              <ProgressBar tasks={tasks} categories={categories} />

              <UrgentRailSection
                tasks={tasks}
                categories={categories}
                onSelectTask={openEditModal}
              />

              <section
                className="rail-section"
                aria-labelledby="cat-filter-heading"
                data-tour="categories"
              >
                <div className="rail-head">
                  <h2 id="cat-filter-heading" className="rail-label">
                    Kategori
                  </h2>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setShowCatManager(true)}
                  >
                    Atur
                  </button>
                </div>

                <nav className="cat-nav" aria-label="Filter berdasarkan kategori">
                  <button
                    type="button"
                    className="cat-nav-btn"
                    aria-pressed={catFilter === "semua"}
                    onClick={() => setCatFilter("semua")}
                  >
                    <span className="cat-nav-left">
                      <span>Semua</span>
                    </span>
                    <span className="cat-nav-count">{tasks.length}</span>
                  </button>

                  {categories.map((cat) => {
                    const count = tasks.filter((t) => t.category === cat.id).length;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        className="cat-nav-btn"
                        aria-pressed={catFilter === cat.id}
                        onClick={() => setCatFilter(cat.id)}
                      >
                        <span className="cat-nav-left">
                          <span
                            className="cat-dot"
                            style={{ background: cat.color }}
                            aria-hidden="true"
                          />
                          <span>{cat.label}</span>
                        </span>
                        <span className="cat-nav-count">{count}</span>
                      </button>
                    );
                  })}
                </nav>
              </section>
            </aside>

            <main id="main-content" className="canvas-main">
              <div className="focus-bar" data-tour="focus-area">
                <div className="focus-tabs" role="group" aria-label="Filter fokus tugas">
                  <button
                    type="button"
                    className="focus-tab"
                    aria-pressed={focusTab === "today"}
                    onClick={() => setFocusTab("today")}
                  >
                    <span>Hari Ini</span>
                    {counts.today > 0 && (
                      <span className="focus-badge is-accent">{counts.today}</span>
                    )}
                  </button>

                  <button
                    type="button"
                    className="focus-tab"
                    aria-pressed={focusTab === "active"}
                    onClick={() => setFocusTab("active")}
                  >
                    <span>Semua Aktif</span>
                    <span className="focus-badge">{counts.active}</span>
                  </button>

                  <button
                    type="button"
                    className="focus-tab"
                    aria-pressed={focusTab === "done"}
                    onClick={() => setFocusTab("done")}
                  >
                    <span>Selesai</span>
                    <span className="focus-badge">{counts.done}</span>
                  </button>
                </div>
              </div>

              <div className="utility-bar">
                <SearchBar
                  value={search}
                  onChange={setSearch}
                  inputRef={searchInputRef}
                />

                <label htmlFor="task-sort" className="sr-only">
                  Urutkan tugas
                </label>
                <select
                  id="task-sort"
                  className="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="prioritas">Urut: Prioritas</option>
                  <option value="deadline">Urut: Deadline terdekat</option>
                  <option value="terbaru">Urut: Terbaru</option>
                </select>

                {hasActiveFilters && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={resetAllFilters}
                  >
                    Reset Filter
                  </button>
                )}
              </div>

              {loadError ? (
                <div className="state-box is-error" role="alert">
                  <h2 className="state-title">Gagal memuat data</h2>
                  <p className="state-desc">{loadError}</p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setReloadTick((n) => n + 1)}
                  >
                    Coba Muat Ulang
                  </button>
                </div>
              ) : listTasks.length === 0 ? (
                <div className="state-box">
                  <h2 className="state-title">
                    {tasks.length === 0
                      ? "Belum ada tugas tersimpan"
                      : focusTab === "today"
                        ? "Tidak ada tenggat hari ini"
                        : focusTab === "done"
                          ? "Belum ada tugas selesai"
                          : "Tidak ada tugas yang cocok"}
                  </h2>
                  <p className="state-desc">
                    {tasks.length === 0
                      ? "Mulai dengan mencatat satu tugas penting beserta tanggalnya."
                      : focusTab === "today" && !hasActiveFilters
                        ? "Semua tugas yang jatuh tempo hari ini sudah beres."
                        : "Coba ubah kata kunci pencarian atau tampilkan semua tugas aktif."}
                  </p>
                  {tasks.length === 0 ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => openNewModal()}
                    >
                      + Buat Tugas Pertama
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={resetAllFilters}
                    >
                      Lihat Semua Aktif
                    </button>
                  )}
                </div>
              ) : (
                <div className="task-list-open">
                  {listTasks.map((task, i) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      category={categories.find((c) => c.id === task.category)}
                      onToggleComplete={handleToggleComplete}
                      onToggleSubtask={handleToggleSubtask}
                      onEdit={openEditModal}
                      onDelete={handleDelete}
                      animDelay={i}
                    />
                  ))}
                </div>
              )}
            </main>
          </div>
        )}

        <footer className="app-footer">
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowTour(true)}
            >
              Panduan singkat
            </button>
            {notifPermission === "default" && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleEnableNotif}
                title="Aktifkan notifikasi browser untuk deadline"
              >
                Aktifkan Pengingat
              </button>
            )}
          </div>
          <span className="shortcut-hints">
            <span>
              <kbd className="kbd">/</kbd> Cari
            </span>
            <span>
              <kbd className="kbd">N</kbd> Tugas baru
            </span>
          </span>
        </footer>
      </div>

      <div className="mobile-fab-wrap">
        <button
          type="button"
          className="btn btn-primary mobile-fab"
          data-tour="add-task"
          onClick={() => openNewModal()}
        >
          + Tambah Tugas
        </button>
      </div>

      {modalState && (
        <TaskModal
          initialTask={modalState.task}
          isEdit={modalState.isEdit}
          categories={categories}
          allTags={allTags}
          onSave={handleSaveTask}
          onClose={() => setModalState(null)}
        />
      )}

      {showCatManager && (
        <CategoryManager
          categories={categories}
          onSave={async (nextCats) => {
            const ok = await saveCategories(nextCats);
            toast(
              ok ? "Kategori berhasil disimpan" : "Gagal menyimpan kategori",
              ok ? "success" : "error"
            );
          }}
          onClose={() => setShowCatManager(false)}
        />
      )}

      <SpotlightTour
        isOpen={showTour}
        onComplete={handleCompleteTour}
        onEnsureListMode={ensureListMode}
      />
    </>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const { toasts, add: toast, dismiss } = useToast();

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });
  }, []);

  async function handleLogin() {
    setLoginLoading(true);
    try {
      await signInWithPopup(auth, provider);
    } catch (e) {
      console.error(e);
      toast("Login gagal. Coba lagi.", "error");
    } finally {
      setLoginLoading(false);
    }
  }

  if (authLoading) {
    return (
      <main className="center-shell" role="status" aria-live="polite">
        <p style={{ color: "var(--text-secondary)", fontSize: "0.9375rem" }}>
          Memuat sesi...
        </p>
      </main>
    );
  }

  return (
    <>
      {user ? (
        <Tracker user={user} toast={toast} />
      ) : (
        <LoginScreen onLogin={handleLogin} loading={loginLoading} />
      )}
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </>
  );
}
