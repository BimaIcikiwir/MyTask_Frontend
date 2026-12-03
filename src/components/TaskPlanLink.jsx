import { useState } from "react";
import { Link } from "react-router-dom";
import { dateInput, errorMessage, progress } from "../api/planner";

export default function TaskPlanLink({ task }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  async function showProgress() {
    setBusy(true);
    try {
      const p = await progress(task.id);
      setValue(p.leaf_completed + "/" + p.leaf_total + " langkah selesai · " + p.progress_percent + "%");
    } catch (e) { setValue(errorMessage(e)); }
    finally { setBusy(false); }
  }
  if (task.childrenCount > 0) return (
    <span className="mt-1 block text-xs font-normal text-slate-600">
      <button type="button" disabled={busy} className="underline underline-offset-2" onClick={showProgress}>{busy ? "Memuat…" : "Lihat progres langkah"}</button>
      {value && <span className="ml-2" role="status">{value}</span>}
    </span>
  );
  if (task.period === "daily" || task.done || task.dueDateRaw < dateInput(new Date())) return null;
  return <Link to={"/dashboard/planner?goal=" + task.id} className="mt-1 block w-fit text-xs font-medium text-amber-800 hover:underline">Pecah target</Link>;
}
