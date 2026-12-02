import { doc } from "firebase/firestore";
import { db } from "../firebase.js";

const DAY_SHORT_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const DAY_FULL_ID = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const MONTH_SHORT_ID = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

// Parse YYYY-MM-DD in local time to avoid UTC offset shifting deadlines by one day.
export function parseLocalDate(dateStr) {
  if (!dateStr) return null;
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function toISODateLocal(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayISO(now = new Date()) {
  return toISODateLocal(now);
}

export function getOffsetDateISO(offsetDays, now = new Date()) {
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  return toISODateLocal(target);
}

export function getWeekendISO(now = new Date()) {
  const day = now.getDay();
  const addDays = day === 6 ? 1 : day === 0 ? 6 : 6 - day;
  return getOffsetDateISO(addDays, now);
}

export function getWeekStartMonday(date = new Date()) {
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + diff);
}

export function getWeekDays(weekStart, now = new Date()) {
  const todayISO = getTodayISO(now);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i);
    const iso = toISODateLocal(d);
    return {
      iso,
      dayShort: DAY_SHORT_ID[i],
      dayFull: DAY_FULL_ID[i],
      dayNum: String(d.getDate()).padStart(2, "0"),
      monthNum: String(d.getMonth() + 1).padStart(2, "0"),
      isToday: iso === todayISO,
    };
  });
}

export function formatWeekRangeID(weekStart) {
  const end = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 6);
  const startDay = weekStart.getDate();
  const endDay = end.getDate();
  const startMonth = MONTH_SHORT_ID[weekStart.getMonth()];
  const endMonth = MONTH_SHORT_ID[end.getMonth()];
  const startYear = weekStart.getFullYear();
  const endYear = end.getFullYear();

  if (startYear !== endYear) {
    return `${startDay} ${startMonth} ${startYear} s.d. ${endDay} ${endMonth} ${endYear}`;
  }
  if (weekStart.getMonth() !== end.getMonth()) {
    return `${startDay} ${startMonth} s.d. ${endDay} ${endMonth} ${endYear}`;
  }
  return `${startDay} s.d. ${endDay} ${endMonth} ${endYear}`;
}

export function daysLeft(dateStr, now = new Date()) {
  const target = parseLocalDate(dateStr);
  if (!target) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86400000);
}

export function formatDateID(dateStr) {
  const target = parseLocalDate(dateStr);
  if (!target) return "";
  return target.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function normalizeTask(task) {
  return {
    ...task,
    tags: Array.isArray(task?.tags) ? task.tags : [],
    subtasks: Array.isArray(task?.subtasks) ? task.subtasks : [],
  };
}

export function docRef(uid, docName = "tasks") {
  return doc(db, "users", uid, "data", docName);
}
