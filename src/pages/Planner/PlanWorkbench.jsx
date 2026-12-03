import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getTasks, getToken } from "../../api/api";
import { dateInput, decide, editPreview, errorMessage, generate, getPreview, tasksChanged } from "../../api/planner";
import Preview from "./Preview";

const savedKey = () => "mytask.plan." + (/^(\d+)\|/.exec(getToken() || "")?.[1] || "session");
const requestKey = () => savedKey() + ".request";

function requestFor(mode, body) {
  const signature = JSON.stringify([mode, body]);
  let previous;
  try { previous = JSON.parse(sessionStorage.getItem(requestKey())); } catch { /* Fresh request. */ }
  if (previous?.signature === signature) return previous.id;
  const id = crypto.randomUUID();
  sessionStorage.setItem(requestKey(), JSON.stringify({ signature, id }));
  return id;
}

export default function PlanWorkbench({ mode, goal, onSwitch }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [version, setVersion] = useState(0);
  const [selected, setSelected] = useState(goal);
  const [minutes, setMinutes] = useState("45");
  const [days, setDays] = useState("7");
  const [difficulty, setDifficulty] = useState("medium");
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState("");
  const [working, setWorking] = useState("");
  const [conflict, setConflict] = useState(false);
  const [edit, setEdit] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const res = await getTasks();
        if (active) setTasks(Object.values(res.data.data).flat());
        const id = sessionStorage.getItem(savedKey());
        if (id && active) {
          try {
            const p = await getPreview(id);
            if (active) setPlan(p);
          } catch (e) {
            if (e.response?.status !== 404) throw e;
            sessionStorage.removeItem(savedKey());
          }
        }
      } catch (e) { if (active) setLoadError(errorMessage(e)); }
      finally { if (active) setLoading(false); }
    }
    load();
    return () => { active = false; };
  }, [version]);

  const eligible = tasks.filter(t => ["weekly", "monthly"].includes(t.period?.name) &&
    !Number(t.is_completed) && !Number(t.children_count) && t.due_date >= dateInput(new Date()) &&
    !tasks.some(parent => parent.id === t.parent_task_id && Number(parent.is_completed)));
  const goalId = eligible.find(t => String(t.id) === selected)?.id || eligible[0]?.id;
  const breakdown = mode === "breakdown";

  async function run(label, operation) {
    if (busy.current) return;
    busy.current = true;
    setWorking(label); setError(""); setConflict(false);
    try { await operation(); }
    catch (e) { setError(errorMessage(e)); setConflict(e.response?.status === 409); }
    finally { busy.current = false; setWorking(""); }
  }

  function create(e) {
    e.preventDefault();
    const body = { minutes_per_day: Number(minutes), ...(breakdown ? { goal_id: goalId, difficulty } : { horizon_days: Number(days) }) };
    run("Menyusun preview…", async () => {
      const p = await generate(mode, { ...body, request_id: requestFor(mode, body) });
      sessionStorage.setItem(savedKey(), p.id);
      sessionStorage.removeItem(requestKey());
      setPlan(p); setEdit(false);
    });
  }

  function save(actions) {
    run("Menyimpan edit…", async () => {
      setPlan(await editPreview(plan.id, { revision: plan.revision, actions }));
      setEdit(false);
    });
  }

  function review(action) {
    run(action === "approve" ? "Menerapkan rencana…" : "Menolak preview…", async () => {
      const p = await decide(plan.id, action, plan.revision);
      setPlan(p); setEdit(false);
      if (action === "approve") { tasksChanged(); setVersion(v => v + 1); }
    });
  }

  function reset() {
    sessionStorage.removeItem(savedKey()); sessionStorage.removeItem(requestKey());
    setPlan(null); setEdit(false); setError(""); setConflict(false);
  }

  const other = plan && plan.kind !== mode;
  if (mode === "analysis") return null;
  return <div className="planner-work">
    {loading && <p role="status" className="plan-note">Memuat tugas dan preview…</p>}
    {loadError && <div role="alert" className="plan-error">{loadError} <button onClick={() => setVersion(v => v + 1)}>Muat ulang</button></div>}
    {error && <div role="alert" className="plan-error">{error}
      {conflict && plan && <button onClick={() => run("Memuat…", async () => { setPlan(await getPreview(plan.id)); setEdit(false); })}>Muat versi terbaru</button>}
    </div>}
    {working && <p role="status" aria-live="polite" className="plan-note">{working}</p>}
    {!loading && !loadError && (other && plan.status === "pending" ? <div className="plan-box">
      <h3>Ada preview yang menunggu keputusan</h3><p>Selesaikan preview sebelumnya untuk memulai rencana lain.</p>
      <button className="plan-primary" onClick={() => onSwitch(plan.kind)}>Buka preview</button>
    </div> : plan && !other ? <Preview plan={plan} editing={edit} busy={Boolean(working)} onEdit={setEdit} onSave={save} onReview={review} onReset={reset} /> :
    <form onSubmit={create} className="plan-box">
      <h3>{breakdown ? "Pilih target yang ingin dipecah" : "Atur kapasitas waktumu"}</h3>
      {breakdown && !eligible.length ? <>
        <p>Target mingguan atau bulanan yang masih terbuka dan belum punya subtugas akan muncul di sini.</p>
        <Link className="plan-link" to="/dashboard/taskBulanan">Buka tugas bulanan →</Link>
      </> : <>
        {breakdown && <label>Target<select value={goalId || ""} onChange={e => setSelected(e.target.value)} required>
          {eligible.map(t => <option key={t.id} value={t.id}>{t.name} · {t.due_date}</option>)}
        </select></label>}
        <div className="plan-fields">
          <label>Waktu per hari (menit)<input type="number" min="1" max="1440" required value={minutes} onChange={e => setMinutes(e.target.value)} /></label>
          {breakdown ? <label>Kesulitan target<select value={difficulty} onChange={e => setDifficulty(e.target.value)}>
            <option value="easy">Mudah</option><option value="medium">Sedang</option><option value="hard">Sulit</option>
          </select></label> : <label>Rentang rencana (hari)<input type="number" min="1" max="31" required value={days} onChange={e => setDays(e.target.value)} /></label>}
        </div>
        <p>{breakdown ? "Periksa langkah yang diusulkan sebelum menambahkannya ke daftar tugas." : "Planner memeriksa tenggat, prioritas, dan estimasi tugas terbuka dalam rentang ini."}</p>
        <button disabled={Boolean(working)} className="plan-primary">Buat preview</button>
      </>}
    </form>)}
  </div>;
}
