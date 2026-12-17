// src/features/admin/DashboardPage.tsx
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import StatCard from "./components/StatCard";
import api from "@/config/api";
import { toast } from "@/utils/toast";

// ─── Types ────────────────────────────────────────────────────────────────────
interface DashboardStats {
  totalTeams: number;
  totalVoters: number;
  totalAssessors: number;
  totalScores: number;
  avgScoreAll: number;
}
interface BarEntry {
  name: string;
  score: number;
  votes: number;
}
interface DemoStatus {
  demoMode: boolean;
  demoTeamCount?: number;
  demoAssessmentCount?: number;
  demoUserCount?: number;
}
interface DemoSeedResult {
  message?: string;
  team?: { teamName?: string; boothNumber?: string };
  lecturer?: { id?: string; name?: string };
  teams?: Array<{ teamName?: string; boothNumber?: string }>;
  lecturers?: Array<{ id?: string; name?: string }>;
}
interface DemoResetResult {
  message?: string;
  deletedTeams?: number;
  deletedAssessments?: number;
  deletedUsers?: number;
}

// ─── Fetchers ─────────────────────────────────────────────────────────────────
const fetchStats = () =>
  api
    .get<DashboardStats>("/admin/stats")
    .then((r) => r.data);

const fetchScores = () =>
  api
    .get<BarEntry[]>("/admin/scores/bar")
    .then((r) => r.data);

// ─── Pie data - selaras dengan tema zetech.id ────────────────────────────────
const PIE_COLORS = ["#2563eb", "#38bdf8"];

export default function DashboardPage() {
  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: fetchStats,
    refetchInterval: 30_000,
  });

  const { data: barData, isLoading: loadingBar } = useQuery({
    queryKey: ["dashboard-scores"],
    queryFn: fetchScores,
    refetchInterval: 30_000,
  });

  // Pie chart dari data aktual
  // Bandingkan jumlah aksi yang setara: baris vote vs baris penilaian dosen.
  const pieData = stats
    ? [
        { name: "Vote Mahasiswa", value: stats.totalVoters },
        { name: "Penilaian Dosen", value: stats.totalScores },
      ].filter((d) => d.value > 0)
    : [];

  const queryClient = useQueryClient();

  const { data: kioskStatus } = useQuery({
    queryKey: ["kiosk-status"],
    queryFn: () =>
      api.get<{ isOpen: boolean }>("/kiosk/status").then((r) => r.data),
  });

  const toggleKiosk = useMutation({
    mutationFn: (isOpen: boolean) =>
      api.patch("/admin/kiosk-status", { isOpen }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["kiosk-status"] }),
  });

  // ─── Demo mode (untuk testing dosen tanpa mengganggu data real) ───────────
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState("");

  const { data: demoStatus, isError: demoStatusError } = useQuery({
    queryKey: ["demo-status"],
    queryFn: () =>
      api.get<DemoStatus>("/admin/demo/status").then((r) => r.data),
    retry: false,
    refetchOnWindowFocus: true,
  });

  const toggleDemoMode = useMutation({
    mutationFn: (demoMode: boolean) =>
      api.patch("/admin/demo/status", { demoMode }),
    onSuccess: (_data, demoMode) => {
      queryClient.invalidateQueries({ queryKey: ["demo-status"] });
      queryClient.invalidateQueries({ queryKey: ["admin-teams"] });
      toast({
        message: demoMode
          ? "Mode demo AKTIF. Kiosk hanya menampilkan tim demo."
          : "Mode demo NONAKTIF. Kiosk kembali menampilkan tim real.",
        type: "success",
      });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      toast({
        message: `Gagal mengubah mode demo: ${msg ?? "Pastikan endpoint /admin/demo/status tersedia di backend."}`,
        type: "error",
      });
    },
  });

  const seedDemo = useMutation({
    mutationFn: () => api.post<DemoSeedResult>("/admin/demo/seed"),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["demo-status"] });
      queryClient.invalidateQueries({ queryKey: ["admin-teams"] });
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-submissions"] });
      const teams = res.data?.teams;
      const lecturers = res.data?.lecturers;
      const teamInfo =
        Array.isArray(teams) && teams.length > 0
          ? `${teams.length} tim demo`
          : (res.data?.team?.teamName ?? "Tim demo");
      let lecturerInfo = "";
      if (Array.isArray(lecturers) && lecturers.length > 0) {
        const first = lecturers[0]?.id ?? "";
        const last = lecturers[lecturers.length - 1]?.id ?? "";
        lecturerInfo = ` ${lecturers.length} dosen demo (NIDN ${first}-${last}).`;
      } else if (res.data?.lecturer?.id) {
        lecturerInfo = ` Dosen demo: ${res.data.lecturer.name ?? ""} (${res.data.lecturer.id}).`;
      }
      toast({
        message: `Data demo siap. ${teamInfo} aktif.${lecturerInfo}`,
        type: "success",
      });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      toast({
        message: `Gagal membuat data demo: ${msg ?? "Pastikan endpoint /admin/demo/seed tersedia di backend."}`,
        type: "error",
      });
    },
  });

  const resetDemo = useMutation({
    mutationFn: () => api.post<DemoResetResult>("/admin/demo/reset"),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["demo-status"] });
      queryClient.invalidateQueries({ queryKey: ["admin-teams"] });
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-submissions"] });
      queryClient.invalidateQueries({ queryKey: ["admin-recap"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-scores"] });
      setResetConfirmOpen(false);
      setResetConfirmText("");
      const d = res.data ?? {};
      toast({
        message:
          d.message ??
          `Data demo dihapus (tim: ${d.deletedTeams ?? 0}, penilaian: ${d.deletedAssessments ?? 0}, user demo: ${d.deletedUsers ?? 0}).`,
        type: "success",
      });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      toast({
        message: `Gagal reset data demo: ${msg ?? "Pastikan endpoint /admin/demo/reset tersedia di backend."}`,
        type: "error",
      });
    },
  });

  return (
    <div className="space-y-6">
      {/* Kiosk Open/Close Control */}
      <div className="bg-white border border-[#d6d6d0] rounded-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#666660]">
            Kontrol Hari-H
          </p>
          <p className="text-sm font-medium text-[#111111]">
            Status Kiosk Penilaian:{" "}
            <span
              className={
                kioskStatus?.isOpen
                  ? "text-emerald-700 font-semibold"
                  : "text-red-700 font-semibold"
              }
            >
              {kioskStatus?.isOpen ? "DIBUKA" : "DITUTUP"}
            </span>
          </p>
        </div>
        <button
          onClick={() => toggleKiosk.mutate(!kioskStatus?.isOpen)}
          disabled={toggleKiosk.isPending}
          className={`px-4 py-2 text-xs font-medium rounded-sm border transition-colors ${
            kioskStatus?.isOpen
              ? "bg-white border-[#111111] text-[#111111] hover:bg-[#efefec]"
              : "bg-[#111111] border-[#111111] text-white hover:bg-[#222220]"
          }`}
        >
          {toggleKiosk.isPending
            ? "Menyimpan..."
            : kioskStatus?.isOpen
              ? "Tutup Kiosk Penilaian"
              : "Buka Kiosk Penilaian"}
        </button>
      </div>

      {/* Demo Mode Control */}
      <div className="bg-white border border-amber-300 rounded-sm p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-amber-700">
              Mode Demo / Testing Dosen
            </p>
            <p className="text-sm font-medium text-[#111111]">
              Status Mode Demo:{" "}
              <span
                className={
                  demoStatus?.demoMode
                    ? "text-amber-700 font-semibold"
                    : "text-slate-600 font-semibold"
                }
              >
                {demoStatus?.demoMode ? "AKTIF" : "NONAKTIF"}
              </span>
            </p>
            <p className="text-xs text-[#555550] mt-1">
              Saat aktif, kiosk hanya menampilkan tim demo (tim real tersembunyi).
              Reset hanya menghapus data bertag demo.
            </p>
            {demoStatus && (
              <p className="text-[11px] font-mono text-slate-500 mt-1">
                Tim demo: {demoStatus.demoTeamCount ?? 0} · Penilaian demo:{" "}
                {demoStatus.demoAssessmentCount ?? 0} · User demo:{" "}
                {demoStatus.demoUserCount ?? 0}
              </p>
            )}
            {demoStatusError && (
              <p className="text-[11px] text-red-700 mt-1">
                Status demo belum tersedia. Pastikan backend mendukung endpoint{" "}
                <span className="font-mono">/admin/demo/*</span>.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => toggleDemoMode.mutate(!demoStatus?.demoMode)}
              disabled={toggleDemoMode.isPending}
              className={`px-3 py-2 text-xs font-medium rounded-sm border transition-colors disabled:opacity-50 ${
                demoStatus?.demoMode
                  ? "bg-amber-50 border-amber-400 text-amber-800 hover:bg-amber-100"
                  : "bg-white border-[#111111] text-[#111111] hover:bg-[#efefec]"
              }`}
            >
              {toggleDemoMode.isPending
                ? "Menyimpan..."
                : demoStatus?.demoMode
                  ? "Matikan Mode Demo"
                  : "Aktifkan Mode Demo"}
            </button>
            <button
              onClick={() => seedDemo.mutate()}
              disabled={seedDemo.isPending}
              className="px-3 py-2 text-xs font-medium rounded-sm border border-blue-600 bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {seedDemo.isPending ? "Membuat..." : "Buat Data Demo"}
            </button>
            <button
              onClick={() => {
                setResetConfirmText("");
                setResetConfirmOpen(true);
              }}
              disabled={resetDemo.isPending}
              className="px-3 py-2 text-xs font-medium rounded-sm border border-red-300 bg-white text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              Reset Data Demo
            </button>
          </div>
        </div>

        {resetConfirmOpen && (
          <div className="border border-red-200 bg-red-50/60 rounded-sm p-3 space-y-2">
            <p className="text-xs text-red-800">
              Ini akan menghapus <strong>hanya data demo</strong> (tim demo,
              penilaian/vote demo, user demo). Data tim real tidak akan disentuh.
              Ketik <span className="font-mono font-semibold">RESET DEMO</span>{" "}
              untuk konfirmasi.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={resetConfirmText}
                onChange={(e) => setResetConfirmText(e.target.value)}
                placeholder="Ketik: RESET DEMO"
                className="border border-red-200 bg-white px-3 py-2 text-sm rounded-sm focus:outline-none focus:border-red-500 w-full sm:w-64"
              />
              <button
                onClick={() => resetDemo.mutate()}
                disabled={
                  resetDemo.isPending || resetConfirmText !== "RESET DEMO"
                }
                className="px-3 py-2 text-xs font-medium rounded-sm border border-red-600 bg-red-600 text-white hover:bg-red-700 disabled:opacity-40"
              >
                {resetDemo.isPending ? "Menghapus..." : "Konfirmasi Reset Demo"}
              </button>
              <button
                onClick={() => {
                  setResetConfirmOpen(false);
                  setResetConfirmText("");
                }}
                disabled={resetDemo.isPending}
                className="px-3 py-2 text-xs font-medium rounded-sm border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Tim"
          value={loadingStats ? "-" : (stats?.totalTeams ?? 0)}
          sub="Tim terdaftar"
          color="#1B3FA0,#4F8EF7"
          icon={
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          }
        />
        <StatCard
          label="Vote Mahasiswa"
          value={loadingStats ? "-" : (stats?.totalVoters ?? 0)}
          sub="Suara masuk"
          color="#6366f1,#a78bfa"
          icon={
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <polyline points="9 11 12 14 22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
          }
        />
        <StatCard
          label="Dosen Juri Aktif"
          value={loadingStats ? "-" : (stats?.totalAssessors ?? 0)}
          sub="Sudah menilai"
          color="#0891b2,#22d3ee"
          icon={
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          }
        />
        <StatCard
          label="Rata-rata Nilai"
          value={loadingStats ? "-" : (stats?.avgScoreAll ?? 0).toFixed(1)}
          sub="Seluruh penilaian dosen"
          color="#16a34a,#4ade80"
          icon={
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
          }
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Bar chart nilai */}
        <div className="card p-5 xl:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3
                className="font-semibold text-display"
                style={{ color: "var(--text-primary)" }}
              >
                Rata-rata Nilai per Stand
              </h3>
              <p
                className="text-xs mt-0.5"
                style={{ color: "var(--text-secondary)" }}
              >
                Rata-rata totalScore dari penilaian dosen
              </p>
            </div>
            <span
              className="text-xs px-3 py-1 rounded-full font-medium"
              style={{
                background: "var(--zetech-light)",
                color: "var(--zetech-blue)",
              }}
            >
              Dosen
            </span>
          </div>

          {loadingBar ? (
            <div className="h-60 flex items-center justify-center">
              <svg
                className="animate-spin"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                style={{ color: "var(--zetech-accent)" }}
              >
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
            </div>
          ) : barData?.length === 0 ? (
            <div
              className="h-60 flex flex-col items-center justify-center gap-2"
              style={{ color: "var(--text-secondary)" }}
            >
              <svg
                width="36"
                height="36"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                opacity={0.4}
              >
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <line x1="3" y1="9" x2="21" y2="9" />
                <line x1="9" y1="21" x2="9" y2="9" />
              </svg>
              <p className="text-sm">Belum ada data penilaian</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={barData}
                margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--card-border)"
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: "var(--text-secondary)" }}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: "var(--text-secondary)" }}
                  domain={[0, 100]}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid var(--card-border)",
                  }}
                  labelStyle={{ fontWeight: 600, color: "var(--text-primary)" }}
                  formatter={(val) => [
                    typeof val === "number" ? `${val.toFixed(1)}` : "-",
                    "Nilai",
                  ]}
                />
                <defs>
                  <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4F8EF7" />
                    <stop offset="100%" stopColor="#1B3FA0" />
                  </linearGradient>
                </defs>
                <Bar
                  dataKey="score"
                  name="Nilai"
                  radius={[6, 6, 0, 0]}
                  fill="url(#barGrad)"
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Pie chart */}
        <div className="card p-5">
          <div className="mb-4">
            <h3
              className="font-semibold text-display"
              style={{ color: "var(--text-primary)" }}
            >
              Distribusi Partisipasi
            </h3>
            <p
              className="text-xs mt-0.5"
              style={{ color: "var(--text-secondary)" }}
            >
              Vote Mahasiswa vs Penilaian Dosen
            </p>
          </div>

          {loadingStats ? (
            <div className="h-48 flex items-center justify-center">
              <svg
                className="animate-spin"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                style={{ color: "var(--zetech-accent)" }}
              >
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
            </div>
          ) : pieData.length === 0 ? (
            <div
              className="h-48 flex flex-col items-center justify-center gap-2"
              style={{ color: "var(--text-secondary)" }}
            >
              <p className="text-sm">Belum ada data</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Legend
                  formatter={(v) => (
                    <span
                      style={{ fontSize: 11, color: "var(--text-secondary)" }}
                    >
                      {v}
                    </span>
                  )}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid var(--card-border)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}

          <p
            className="text-center text-xs mt-2"
            style={{ color: "var(--text-secondary)" }}
          >
            Total:{" "}
            <strong style={{ color: "var(--text-primary)" }}>
              {(stats?.totalVoters ?? 0) + (stats?.totalScores ?? 0)}
            </strong>{" "}
            partisipasi
          </p>
        </div>
      </div>

      {/* Vote per stand */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3
              className="font-semibold text-display"
              style={{ color: "var(--text-primary)" }}
            >
              Vote Mahasiswa per Stand
            </h3>
            <p
              className="text-xs mt-0.5"
              style={{ color: "var(--text-secondary)" }}
            >
              Jumlah suara mahasiswa yang masuk per tim
            </p>
          </div>
        </div>

        {loadingBar ? (
          <div className="h-44 flex items-center justify-center">
            <svg
              className="animate-spin"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              style={{ color: "var(--zetech-accent)" }}
            >
              <path d="M21 12a9 9 0 1 1-6.219-8.56" />
            </svg>
          </div>
        ) : barData?.length === 0 ? (
          <div
            className="h-44 flex flex-col items-center justify-center gap-2"
            style={{ color: "var(--text-secondary)" }}
          >
            <p className="text-sm">Belum ada vote masuk</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <BarChart
              data={barData}
              margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--card-border)"
              />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 12, fill: "var(--text-secondary)" }}
              />
              <YAxis
                tick={{ fontSize: 12, fill: "var(--text-secondary)" }}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid var(--card-border)",
                }}
                formatter={(val) => [
                  typeof val === "number" ? val : "-",
                  "Vote",
                ]}
              />
              <Bar
                dataKey="votes"
                name="Vote"
                radius={[6, 6, 0, 0]}
                fill="#a78bfa"
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}