import { useState } from "react";
import { Link } from "react-router-dom";

const kinds = { weekly: "Milestone mingguan", daily: "Langkah harian", reschedule: "Pindah tenggat" };

function Workload({ workload, truncated }) {
  const days = Object.entries(workload.days).filter(([, day]) => day.excess_minutes || day.unknown_tasks);
  return <details className="plan-details"><summary>Kapasitas · {workload.minutes_per_day} menit/hari</summary>
    <p>{workload.overdue_leaf_tasks} tugas terbuka sudah lewat tenggat. Beban dihitung pada tanggal tenggat tugas.</p>
    {days.length ? <ul>{days.map(([date, d]) => <li key={date}>{date} · {d.known_minutes} menit terisi{d.excess_minutes > 0 && " · lebih " + d.excess_minutes + " menit"}{d.unknown_tasks > 0 && " · " + d.unknown_tasks + " tanpa estimasi"}</li>)}</ul> :
      <p>Semua tanggal dengan estimasi berada dalam kapasitas yang tersedia.</p>}
    {truncated && <p>Rencana memakai 25 kandidat pertama berdasarkan tenggat dan urgensi.</p>}
  </details>;
}

function ActionEditor({ original, busy, onSave, cancel }) {
  const [actions, setActions] = useState(original);
  function setField(key, field, value) {
    setActions(items => items.map(a => a.key === key ? { ...a, [field]: value } : a));
  }
  function remove(key) {
    setActions(items => items.filter(a => a.key !== key && a.parent_key !== key));
  }
  return <form onSubmit={e => { e.preventDefault(); onSave(actions); }}>
    {actions.map(a => <fieldset key={a.key} className="plan-action" disabled={busy}><legend>{kinds[a.kind]}</legend>
      <label>Nama langkah<input required maxLength="255" readOnly={a.kind === "reschedule"} value={a.name} onChange={e => setField(a.key, "name", e.target.value)} /></label>
      <div className="plan-fields"><label>Tenggat<input type="date" required value={a.due_date} onChange={e => setField(a.key, "due_date", e.target.value)} /></label>
        {a.kind === "daily" && <label>Estimasi menit<input type="number" min="1" max="1440" required value={a.minutes || ""} onChange={e => setField(a.key, "minutes", Number(e.target.value))} /></label>}
      </div>
      <label>Alasan<textarea rows="2" required maxLength="500" value={a.reason} onChange={e => setField(a.key, "reason", e.target.value)} /></label>
      <button className="plan-subtle" type="button" onClick={() => remove(a.key)}>{a.kind === "weekly" ? "Hapus milestone dan langkahnya" : "Hapus dari preview"}</button>
    </fieldset>)}
    <div className="plan-buttons"><button className="plan-primary" disabled={busy || !actions.length}>Simpan edit</button>
      <button type="button" className="plan-secondary" disabled={busy} onClick={cancel}>Batalkan edit</button></div>
  </form>;
}

export default function Preview({ plan, editing, busy, onEdit, onSave, onReview, onReset }) {
  const sources = new Map(plan.context.tasks.map(t => [t.id, t]));
  const names = new Map(plan.actions.map(a => [a.key, a.name]));
  const status = { pending: "Tinjau rencana", approved: "Rencana diterapkan", rejected: "Preview ditolak", empty: "Belum ada perubahan yang diusulkan" };
  return <section className="plan-box"><h3>{status[plan.status]}</h3>
    {plan.status === "pending" ? <>
      <p>{plan.actions.length} usulan · {plan.context.today} hingga {plan.context.end}</p>
      <Workload workload={plan.context.workload} truncated={plan.context.truncated} />
      {editing ? <ActionEditor key={plan.revision} original={plan.actions} busy={busy} onSave={onSave} cancel={() => onEdit(false)} /> : <>
        <ol className="plan-actions">{plan.actions.map(a => <li key={a.key} className={a.parent_key ? "nested" : ""}>
          <span className="plan-kind">{kinds[a.kind]}</span><h4>{a.name}</h4>
          <p>{a.kind === "reschedule" ? sources.get(a.source_task_id)?.due_date + " → " : ""}{a.due_date}{a.minutes > 0 && " · " + a.minutes + " menit"}</p>
          {a.kind !== "reschedule" && <small>Bagian dari {names.get(a.parent_key) || sources.get(a.source_task_id)?.name}</small>}
          <p className="plan-reason">{a.reason}</p>
        </li>)}</ol>
        <div className="plan-buttons"><button disabled={busy} className="plan-primary" onClick={() => onReview("approve")}>Setujui rencana</button>
          <button disabled={busy} className="plan-secondary" onClick={() => onEdit(true)}>Edit preview</button>
          <button disabled={busy} className="plan-subtle" onClick={() => onReview("reject")}>Tolak</button></div>
      </>}
    </> : <>
      <p>{plan.status === "approved" ? plan.result.created.length + " tugas baru · " + plan.result.rescheduled_ids.length + " tenggat diperbarui." :
        plan.status === "empty" ? "Coba sesuaikan rentang waktu atau periksa tugas yang masih terbuka." : "Daftar tugas tetap seperti sebelum preview ini."}</p>
      {plan.status === "empty" && <Workload workload={plan.context.workload} truncated={plan.context.truncated} />}
      <div className="plan-buttons"><button className="plan-secondary" onClick={onReset}>Mulai rencana baru</button>
      {plan.status === "approved" && <Link className="plan-link" to="/dashboard/taskHarian">Lihat tugas harian →</Link>}</div>
    </>}
  </section>;
}
