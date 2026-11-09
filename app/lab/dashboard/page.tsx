import type { Metadata } from "next";
import { DashboardLab } from "@/components/lab/dashboard-lab";

export const metadata: Metadata = {
  title: "Dashboard Lab",
};

export default function LabDashboardPage() {
  return <DashboardLab />;
}
