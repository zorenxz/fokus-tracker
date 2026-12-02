export function ProgressBar({ tasks, categories }) {
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === "selesai").length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  const categoriesWithTasks = categories.filter((cat) =>
    tasks.some((t) => t.category === cat.id)
  );

  return (
    <section className="rail-section" aria-labelledby="progress-heading">
      <div className="progress-inline-head">
        <div>
          <h2 id="progress-heading" className="rail-label">
            Progres
          </h2>
          <p className="progress-ratio">
            {done} dari {total} selesai
          </p>
        </div>
        <span className="progress-pct" aria-label={`${pct} persen selesai`}>
          {pct}%
        </span>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progres penyelesaian tugas"
      >
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>

      {categoriesWithTasks.length > 0 && (
        <div className="cat-progress-list">
          {categoriesWithTasks.map((cat) => {
            const catTasks = tasks.filter((t) => t.category === cat.id);
            const catDone = catTasks.filter((t) => t.status === "selesai").length;
            const catPct = Math.round((catDone / catTasks.length) * 100);
            return (
              <div key={cat.id} className="cat-progress-item">
                <div className="cat-progress-meta">
                  <span className="cat-progress-name">
                    <span
                      className="cat-dot"
                      style={{ background: cat.color }}
                      aria-hidden="true"
                    />
                    <span>{cat.label}</span>
                  </span>
                  <span className="cat-progress-count">
                    {catDone}/{catTasks.length}
                  </span>
                </div>
                <div className="progress-track" style={{ height: 4 }}>
                  <div
                    className="progress-fill"
                    style={{ width: `${catPct}%`, background: cat.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
