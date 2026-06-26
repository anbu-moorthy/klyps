import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0F0F0F] flex flex-col items-center justify-center gap-6 px-4 text-center">
      <p className="text-7xl font-bold klyps-gradient-text">404</p>
      <h1 className="text-2xl font-bold text-[#F9FAFB]">Page not found</h1>
      <p className="text-[#6B7280] max-w-sm">
        This clip seems to have been cut. Let's get you back to editing.
      </p>
      <div className="flex gap-3">
        <Link href="/" className="px-5 py-2.5 rounded-full text-sm font-medium border border-[#2A2A2A] text-[#F9FAFB] hover:border-[#7C3AED] transition-colors">
          ← Home
        </Link>
        <Link href="/editor" className="px-5 py-2.5 rounded-full text-sm font-semibold klyps-gradient text-white hover:opacity-90">
          Open Editor
        </Link>
      </div>
    </div>
  );
}
