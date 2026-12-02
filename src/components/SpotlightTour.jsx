import { useState, useEffect, useLayoutEffect, useCallback, useRef } from "react";

const TOUR_STEPS = [
  {
    selector: '[data-tour="add-task"]',
    title: "Tambah tugas lewat pop-up fokus",
    desc: "Klik tombol ini kapan saja untuk mencatat tugas baru, pilih tanggal cepat (Hari ini/Besok), dan pecah pekerjaan jadi subtask.",
  },
  {
    selector: '[data-tour="view-switcher"]',
    title: "Pindah antara Daftar & Mingguan",
    desc: "Gunakan Daftar untuk fokus harian, atau pindah ke Mingguan untuk melihat jadwal Senin sampai Minggu beserta tugas tanpa tanggal.",
  },
  {
    selector: '[data-tour="focus-area"]',
    title: "Tab fokus & centang 1 klik",
    desc: "Pantau tugas Hari Ini, Semua Aktif, atau Selesai di sini. Untuk menyelesaikan tugas, cukup klik kotak centang di kiri judulnya.",
  },
  {
    selector: '[data-tour="categories"]',
    title: "Atur kategori sesuai kebutuhanmu",
    desc: "Kelompokkan tugas Kuliah, Klien, Organisasi, atau buat kategori warna sendiri lewat tombol Atur. Mode terang/gelap ada di kanan atas.",
  },
];

function findVisibleTarget(selector) {
  const nodes = document.querySelectorAll(selector);
  for (const el of nodes) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

export function SpotlightTour({ isOpen, onComplete, onEnsureListMode }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState(null);
  const [cardHeight, setCardHeight] = useState(250);
  const primaryBtnRef = useRef(null);
  const cardRef = useRef(null);

  const measure = useCallback(() => {
    const step = TOUR_STEPS[stepIndex];
    if (!step) return;
    const el = findVisibleTarget(step.selector);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const pad = 6;
    setRect({
      top: Math.max(4, r.top - pad),
      left: Math.max(4, r.left - pad),
      width: Math.min(window.innerWidth - 8, r.width + pad * 2),
      height: Math.min(window.innerHeight - 8, r.height + pad * 2),
    });
  }, [stepIndex]);

  useEffect(() => {
    if (!isOpen) return;
    setStepIndex(0);
    onEnsureListMode();
  }, [isOpen, onEnsureListMode]);

  useEffect(() => {
    if (!isOpen) return;
    const step = TOUR_STEPS[stepIndex];
    const el = step ? findVisibleTarget(step.selector) : null;
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    const raf = requestAnimationFrame(() => {
      measure();
      primaryBtnRef.current?.focus();
    });
    const timer = setTimeout(measure, 280);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
    };
  }, [isOpen, stepIndex, measure]);

  useLayoutEffect(() => {
    if (!isOpen || !cardRef.current) return;
    const h = cardRef.current.offsetHeight;
    if (h > 0 && h !== cardHeight) {
      setCardHeight(h);
    }
  }, [isOpen, stepIndex, rect, cardHeight]);

  if (!isOpen) return null;

  const step = TOUR_STEPS[stepIndex];
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
  const vh = typeof window !== "undefined" ? window.innerHeight : 768;

  const cardWidth = Math.min(340, vw - 24);
  const gap = 12;
  const margin = 12;
  let cardStyle;

  if (rect) {
    const spaceBelow = vh - (rect.top + rect.height);
    const spaceAbove = rect.top;
    const rawLeft = rect.left + rect.width / 2 - cardWidth / 2;
    const clampedLeft = Math.max(margin, Math.min(rawLeft, vw - cardWidth - margin));

    let top;
    if (spaceBelow >= cardHeight + gap + margin) {
      top = rect.top + rect.height + gap;
    } else if (spaceAbove >= cardHeight + gap + margin) {
      top = rect.top - cardHeight - gap;
    } else {
      top = Math.max(margin, Math.min(vh - cardHeight - margin, (vh - cardHeight) / 2));
    }
    cardStyle = { top, left: clampedLeft };
  } else {
    cardStyle = {
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
    };
  }

  return (
    <div role="presentation">
      {rect ? (
        <>
          <div
            className="tour-mask-pane"
            style={{ top: 0, left: 0, right: 0, height: rect.top }}
            onClick={onComplete}
          />
          <div
            className="tour-mask-pane"
            style={{ top: rect.top + rect.height, left: 0, right: 0, bottom: 0 }}
            onClick={onComplete}
          />
          <div
            className="tour-mask-pane"
            style={{ top: rect.top, left: 0, width: rect.left, height: rect.height }}
            onClick={onComplete}
          />
          <div
            className="tour-mask-pane"
            style={{
              top: rect.top,
              left: rect.left + rect.width,
              right: 0,
              height: rect.height,
            }}
            onClick={onComplete}
          />
          <div
            className="tour-hole-blocker"
            style={{
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
            }}
            aria-hidden="true"
          />
          <div
            className="tour-ring"
            style={{
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
            }}
          />
        </>
      ) : (
        <div
          className="tour-mask-pane"
          style={{ inset: 0 }}
          onClick={onComplete}
        />
      )}

      <div
        ref={cardRef}
        className="tour-card"
        style={cardStyle}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-step-title"
      >
        <div className="tour-step-meta">
          <span>
            Panduan {stepIndex + 1} dari {TOUR_STEPS.length}
          </span>
        </div>
        <h2 id="tour-step-title" className="tour-title">
          {step.title}
        </h2>
        <p className="tour-desc">{step.desc}</p>

        <div className="tour-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onComplete}
          >
            Lewati
          </button>
          <div className="tour-nav-group">
            {stepIndex > 0 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              >
                Kembali
              </button>
            )}
            <button
              ref={primaryBtnRef}
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                if (isLast) onComplete();
                else setStepIndex((i) => i + 1);
              }}
            >
              {isLast ? "Mulai" : "Lanjut"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
