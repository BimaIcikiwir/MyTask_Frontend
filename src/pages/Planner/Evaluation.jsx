import { useEffect, useState } from "react";
import { errorMessage, history, interpret, monthRange, statistics } from "../../api/planner";

const periods = { daily: "Harian", weekly: "Mingguan", monthly: "Bulanan" };

function History({ range, asOf }) {
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    history(range, page, abort.signal).then(setRows).catch(e => { if (!abort.signal.aborted) setError(errorMessage(e)); });
    return () => abort.abort();
  }, [range, page, retry]);
  function change(n) { setRows(null); setError(""); setPage(n); }
  if (error) return <div role="alert" className="plan-error">{error} <button onClick={() => { setError(""); setRetry(n => n + 1); }}>Coba lagi</button></div>;
  if (!rows) return <p role="status">Memuat riwayat…</p>;
  return <div><ul className="plan-history">{rows.data.map(t => {
    const status = Number(t.is_completed) ? (t.completed_on ? "Selesai " + t.completed_on : "Selesai · tanggal belum diketahui") : (t.due_date < asOf ? "Lewat tenggat" : "Belum selesai");
    return <li key={t.id}><strong>{t.name}</strong><small>{periods[t.period?.name]} · Tenggat {t.due_date} · {status}</small></li>;
  })}</ul>{rows.last_page > 1 && <div className="plan-buttons">
    <button className="plan-secondary" disabled={page <= 1} onClick={() => change(page - 1)}>Sebelumnya</button>
    <span>{page} / {rows.last_page}</span>
    <button className="plan-secondary" disabled={page >= rows.last_page} onClick={() => change(page + 1)}>Berikutnya</button>
  </div>}</div>;
}

function Report({ range }) {
  const [stats, setStats] = useState(null);
  const [insights, setInsights] = useState(null);
  const [error, setError] = useState("");
  const [loadingAI, setLoadingAI] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    statistics(range, abort.signal).then(setStats).catch(e => { if (!abort.signal.aborted) setError(errorMessage(e)); });
    return () => abort.abort();
  }, [range, retry]);
  async function analyze() {
    setLoadingAI(true); setError("");
    try { const result = await interpret(range); setStats(result.statistics); setInsights(result.insights); }
    catch (e) { setError(errorMessage(e)); }
    finally { setLoadingAI(false); }
  }
  return <>
    {error && <div role="alert" className="plan-error">{error} {!stats && <button onClick={() => { setError(""); setRetry(n => n + 1); }}>Coba lagi</button>}</div>}
    {!stats && !error && <p role="status" className="plan-note">Menghitung statistik…</p>}
    {stats && <section className="plan-box"><h3>Penyelesaian tugas</h3>
      <p>Tugas dengan tenggat {stats.from} hingga {stats.to}.</p>
      {stats.overall.total === 0 ? <p className="plan-note">Belum ada tugas dengan tenggat dalam rentang ini.</p> : <>
        <div className="plan-metrics">{[[stats.overall.completion_percent + "%", "Selesai"], [stats.overall.pending, "Belum selesai"], [stats.overall.overdue, "Lewat tenggat"]].map(([v, k]) => <div key={k}><strong>{v}</strong><span>{k}</span></div>)}</div>
        <div className="plan-bars">{Object.entries(periods).map(([k, label]) => {
          const x = stats.by_period[k];
          return <div key={k}><span>{label}</span><progress aria-label={label} max="100" value={x.completion_percent ?? 0} /><small>{x.completed}/{x.total}</small></div>;
        })}</div>
        <p>{stats.overall.completed_on_time} selesai tepat waktu · {stats.overall.completed_late} selesai terlambat{stats.overall.completion_time_unknown > 0 && " · " + stats.overall.completion_time_unknown + " waktu selesai belum diketahui"}.</p>
        {insights ? <div className="plan-insights"><h4>Rekomendasi AI</h4>{insights.map(i => <div key={i.code}><strong>{i.observation}</strong><p>{i.recommendation}</p></div>)}</div> :
          <button className="plan-primary" disabled={loadingAI} onClick={analyze}>{loadingAI ? "Menganalisis…" : "Minta rekomendasi AI"}</button>}
        <div className="plan-history-control"><button className="plan-link" aria-expanded={showHistory} onClick={() => setShowHistory(v => !v)}>{showHistory ? "Tutup riwayat" : "Lihat riwayat tugas"}</button></div>
        {showHistory && <History range={range} asOf={stats.as_of} />}
      </>}
    </section>}
  </>;
}

export default function Evaluation() {
  const [range, setRange] = useState(monthRange);
  const [draft, setDraft] = useState(range);
  return <div className="planner-work"><form className="plan-period" onSubmit={e => { e.preventDefault(); setRange({ ...draft }); }}>
    <label>Dari<input type="date" required value={draft.from} max={draft.to} onChange={e => setDraft({ ...draft, from: e.target.value })} /></label>
    <label>Sampai<input type="date" required value={draft.to} min={draft.from} onChange={e => setDraft({ ...draft, to: e.target.value })} /></label>
    <button className="plan-secondary">Tampilkan</button>
  </form><Report key={range.from + range.to} range={range} /></div>;
}
