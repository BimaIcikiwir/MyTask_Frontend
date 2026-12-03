import api from "./api";

const payload = (request) => request.then((response) => response.data.data);

export const statistics = (range, signal) => payload(api.get("/planner/statistics", { params: range, signal }));
export const history = (range, page, signal) => payload(api.get("/planner/history", { params: { ...range, page }, signal }));
export const interpret = (range) => payload(api.post("/planner/analysis", range, { timeout: 55000 }));
export const generate = (kind, body) => payload(api.post("/planner/" + kind, body, { timeout: 55000 }));
export const getPreview = (id) => payload(api.get("/planner/previews/" + id));
export const editPreview = (id, body) => payload(api.patch("/planner/previews/" + id, body));
export const decide = (id, action, revision) => payload(api.post("/planner/previews/" + id + "/" + action, { revision }));
export const progress = (id) => payload(api.get("/tasks/" + id + "/progress"));

export function errorMessage(error) {
  const data = error.response?.data;
  return Object.values(data?.errors || {}).flat().join(" ") || data?.message ||
    (error.code === "ECONNABORTED" ? "Waktu tunggu habis. Coba lagi untuk memeriksa permintaan yang sama." : "Koneksi ke MyTask terputus. Coba lagi.");
}

export function dateInput(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

export function monthRange() {
  const now = new Date();
  return { from: dateInput(new Date(now.getFullYear(), now.getMonth(), 1)), to: dateInput(new Date(now.getFullYear(), now.getMonth() + 1, 0)) };
}

export function tasksChanged() {
  window.dispatchEvent(new Event("mytask:tasks-changed"));
}
