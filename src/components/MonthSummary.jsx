import { useEffect, useState } from "react";
import { monthRange, statistics } from "../api/planner";

export default function MonthSummary() {
  const [counts, setCounts] = useState(null);
  useEffect(() => {
    let active = true;
    let seq = 0;
    async function load() {
      const request = ++seq;
      try {
        const result = await statistics(monthRange());
        if (active && seq === request) setCounts(result.overall);
      } catch { if (active && seq === request) setCounts(null); }
    }
    load();
    window.addEventListener("mytask:tasks-changed", load);
    return () => { active = false; window.removeEventListener("mytask:tasks-changed", load); };
  }, []);
  return <div className="rounded-xl bg-white/5 px-4 py-4">
    <p className="text-xs text-slate-400">Tugas selesai bulan ini</p>
    <p className="mt-1 text-2xl font-bold text-white">{counts?.completed ?? "—"}<span className="text-sm font-medium text-slate-400">/{counts?.total ?? "—"}</span></p>
  </div>;
}
