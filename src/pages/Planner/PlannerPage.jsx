import { useState } from "react";
import { useLocation } from "react-router-dom";
import PlanWorkbench from "./PlanWorkbench";
import Evaluation from "./Evaluation";
import "./planner.css";

const tabs = [["breakdown", "Pecah target"], ["adaptive", "Sesuaikan jadwal"], ["analysis", "Evaluasi"]];

export default function PlannerPage() {
  const { search } = useLocation();
  const goal = new URLSearchParams(search).get("goal") || "";
  const [tab, setTab] = useState("breakdown");
  return <section className="planner">
    <header className="planner-heading"><h2>AI Planner</h2><p>Susun langkah untuk targetmu, tinjau progres, dan sesuaikan jadwal.</p></header>
    <nav aria-label="Fitur planner" className="planner-tabs">{tabs.map(([id, text]) =>
      <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{text}</button>
    )}</nav>
    <div hidden={tab === "analysis"}><PlanWorkbench mode={tab} goal={goal} onSwitch={setTab} /></div>
    {tab === "analysis" && <Evaluation />}
  </section>;
}
