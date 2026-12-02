export const DEFAULT_CATEGORIES = [
  { id: "kuliah", label: "Kuliah", color: "#15805B" },
  { id: "klien", label: "Klien", color: "#2563EB" },
  { id: "organisasi", label: "Organisasi", color: "#7C3AED" },
];

export const PRIOS = {
  tinggi: {
    label: "Tinggi",
    light: { bg: "#FCEBE6", text: "#992B15" },
    dark: { bg: "#3B1B14", text: "#F8A996" },
  },
  sedang: {
    label: "Sedang",
    light: { bg: "#FBF1DB", text: "#7A4608" },
    dark: { bg: "#33250C", text: "#F3CE7A" },
  },
  rendah: {
    label: "Rendah",
    light: { bg: "#EBF5E5", text: "#275917" },
    dark: { bg: "#192E14", text: "#9DD889" },
  },
};

export const STATUS_MAP = {
  belum: {
    label: "Belum Mulai",
    light: { bg: "#ECEAE2", text: "#4D4B45" },
    dark: { bg: "#2B2A26", text: "#C2BFB6" },
  },
  proses: {
    label: "Sedang dikerjakan",
    light: { bg: "#E6F1FC", text: "#134D8A" },
    dark: { bg: "#132740", text: "#8EC0F5" },
  },
  selesai: {
    label: "Selesai",
    light: { bg: "#EBF5E5", text: "#275917" },
    dark: { bg: "#192E14", text: "#9DD889" },
  },
};

export const PRESET_COLORS = [
  { hex: "#15805B", name: "Hijau Zamrud" },
  { hex: "#2563EB", name: "Biru Kobalt" },
  { hex: "#7C3AED", name: "Ungu Indigo" },
  { hex: "#C23B13", name: "Merah Bata" },
  { hex: "#B45309", name: "Kuning Oker" },
  { hex: "#BE123C", name: "Merah Mawar" },
  { hex: "#0E7490", name: "Biru Sian" },
  { hex: "#475569", name: "Abu Batu" },
];

export const EMPTY_TASK = {
  title: "",
  category: "",
  priority: "sedang",
  deadline: "",
  status: "belum",
  notes: "",
  tags: [],
  subtasks: [],
};

export const MAX_CATEGORIES = 8;
export const MAX_TAGS_PER_TASK = 5;
export const TOUR_STORAGE_KEY = "fokus-tour-v2";
