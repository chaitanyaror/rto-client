import { redirect } from "next/navigation";
import { verifySession } from "@/lib/session";
import { Sidebar } from "./components/Sidebar";

export default async function DashboardPage() {
  const session = await verifySession();
  if (!session) redirect("/login");

  return (
    <div className="flex min-h-screen bg-[#F1F5F9]">
      <Sidebar userEmail={session.email} />

      <div className="flex-1 flex flex-col min-w-0">

        <main className="flex-1 p-6 lg:p-8 space-y-6">
        </main>

        <footer className="px-6 lg:px-8 py-4 border-t border-gray-200 bg-white">
          <p className="text-xs text-gray-400 text-center">
            &copy; {new Date().getFullYear()} RTO Admin. All rights reserved.
          </p>
        </footer>
      </div>
    </div>
  );
}
