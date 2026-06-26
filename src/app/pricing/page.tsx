import Link from "next/link";
import UpgradeButton from "@/components/UpgradeButton";

const FREE_FEATURES = [
  "3 exports per month",
  "High-fidelity 1080p export",
  "Core text-based editing tools",
  "6 filters + color grading",
  "Text overlays & stickers",
  "Background music",
  "3 auto caption generations",
  "Includes Klyps watermark",
];

const PRO_FEATURES = [
  "Unlimited exports",
  "1080p & 4K export quality",
  "No Klyps watermark",
  "All Free features",
  "Unlimited auto captions (20+ languages)",
  "AI Auto-Edit highlight reel",
  "AI Background removal",
  "AI Hook generator",
  "Priority export processing",
  "Early access to new features",
];

const FAQ = [
  {
    q: "Can I cancel anytime?",
    a: "Yes — cancel from your dashboard at any time. You keep Pro access until the end of your billing period.",
  },
  {
    q: "Does the free plan have a watermark?",
    a: "Yes. Free exports include a small Klyps watermark in the corner. Upgrade to Pro to remove it.",
  },
  {
    q: "What video formats does Klyps support?",
    a: "Upload MP4, MOV, or WebM. Export as MP4 (H.264) or WebM (VP9) at 1080p (free) or 4K (Pro).",
  },
  {
    q: "How does AI Auto-Edit work?",
    a: "Klyps transcribes your video with Whisper, then Claude reads the transcript and selects the most engaging segments to build your highlight reel.",
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#0F0F0F]">
      <nav className="flex items-center justify-between px-6 py-4 border-b border-[#2A2A2A]">
        <Link href="/" className="text-xl font-bold klyps-gradient-text">Klyps</Link>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm text-[#6B7280] hover:text-white transition-colors">Sign in</Link>
          <Link href="/editor" className="px-4 py-2 rounded-full text-sm font-medium klyps-gradient text-white hover:opacity-90">
            Start free
          </Link>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-6 py-16 flex flex-col gap-16">
        {/* Header */}
        <div className="text-center flex flex-col gap-3">
          <h1 className="text-4xl md:text-5xl font-bold text-[#F9FAFB]">
            Simple, <span className="klyps-gradient-text">honest</span> pricing
          </h1>
          <p className="text-lg text-[#6B7280]">Start free. Upgrade when you're ready to go viral.</p>
        </div>

        {/* Plans */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Free */}
          <div className="flex flex-col gap-6 p-8 rounded-2xl bg-[#1A1A1A] border border-[#2A2A2A]">
            <div>
              <p className="text-sm text-[#6B7280] font-medium mb-1">Free</p>
              <div className="flex items-end gap-1">
                <span className="text-5xl font-bold text-[#F9FAFB]">$0</span>
                <span className="text-[#6B7280] mb-1">/month</span>
              </div>
              <p className="text-sm text-[#6B7280] mt-1">No credit card required</p>
            </div>

            <ul className="flex flex-col gap-2.5">
              {FREE_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-[#6B7280]">
                  <span className="text-green-400 mt-0.5 shrink-0">✓</span>
                  {f}
                </li>
              ))}
            </ul>

            <Link
              href="/editor"
              className="mt-auto w-full py-3 rounded-full text-sm font-medium border border-[#2A2A2A] text-[#F9FAFB] text-center hover:border-[#7C3AED] transition-colors"
            >
              Start for free
            </Link>
          </div>

          {/* Pro */}
          <div className="flex flex-col gap-6 p-8 rounded-2xl bg-[#1A1A1A] border-2 border-[#7C3AED] relative">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-semibold klyps-gradient text-white">
              Most Popular
            </span>

            <div>
              <p className="text-sm text-[#A78BFA] font-medium mb-1">Pro</p>
              <div className="flex items-end gap-1">
                <span className="text-5xl font-bold text-[#F9FAFB]">$9.99</span>
                <span className="text-[#6B7280] mb-1">/month</span>
              </div>
              <p className="text-sm text-[#6B7280] mt-1">Cancel anytime</p>
            </div>

            <ul className="flex flex-col gap-2.5">
              {PRO_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-[#F9FAFB]">
                  <span className="klyps-gradient-text mt-0.5 shrink-0 font-bold">✓</span>
                  {f}
                </li>
              ))}
            </ul>

            <UpgradeButton
              label="Upgrade to Pro"
              className="mt-auto w-full py-3 rounded-full text-sm"
              variant="gradient"
            />
          </div>
        </div>

        {/* Feature comparison table */}
        <div>
          <h2 className="text-2xl font-bold text-[#F9FAFB] text-center mb-8">Everything compared</h2>
          <div className="rounded-2xl border border-[#2A2A2A] overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#2A2A2A] bg-[#1A1A1A]">
                  <th className="text-left px-6 py-4 text-[#6B7280] font-medium">Feature</th>
                  <th className="px-6 py-4 text-[#6B7280] font-medium text-center">Free</th>
                  <th className="px-6 py-4 text-[#A78BFA] font-medium text-center">Pro</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Monthly exports",          "3",            "Unlimited"],
                  ["Export quality",           "1080p",        "1080p / 4K"],
                  ["Watermark",                "⚠️ Yes",       "✓ No"],
                  ["Text-based editing",       "✓",            "✓"],
                  ["Filters & colour grade",   "✓",            "✓"],
                  ["Text overlays",            "✓",            "✓"],
                  ["Music",                    "✓",            "✓"],
                  ["Auto captions",            "3 videos",     "Unlimited"],
                  ["AI Auto-Edit",             "—",            "✓"],
                  ["AI Background removal",    "—",            "✓"],
                  ["Hook & Lifecycle Gen",     "—",            "✓"],
                  ["Smart Focus Reframe",      "✓",            "✓ + AI face tracking"],
                ].map(([feature, free, pro]) => (
                  <tr key={feature} className="border-b border-[#2A2A2A] last:border-0">
                    <td className="px-6 py-3 text-[#F9FAFB]">{feature}</td>
                    <td className="px-6 py-3 text-center text-[#6B7280]">{free}</td>
                    <td className="px-6 py-3 text-center text-[#A78BFA] font-medium">{pro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ */}
        <div>
          <h2 className="text-2xl font-bold text-[#F9FAFB] text-center mb-8">FAQ</h2>
          <div className="flex flex-col gap-4 max-w-2xl mx-auto">
            {FAQ.map(({ q, a }) => (
              <div key={q} className="p-5 rounded-xl bg-[#1A1A1A] border border-[#2A2A2A]">
                <p className="font-medium text-[#F9FAFB] mb-2">{q}</p>
                <p className="text-sm text-[#6B7280]">{a}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="text-center p-12 rounded-3xl klyps-gradient">
          <h2 className="text-3xl font-bold text-white mb-3">Ready to go viral?</h2>
          <p className="text-white/80 mb-6">Start free — upgrade when you need more.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/editor"
              className="px-6 py-3 rounded-full font-semibold bg-white text-[#7C3AED] hover:bg-white/90 transition-colors"
            >
              Start for free
            </Link>
            <UpgradeButton
              label="Get Pro — $9.99/mo"
              className="px-6 py-3 rounded-full text-sm border-2 border-white text-white"
              variant="outline"
            />
          </div>
        </div>
      </div>

      <footer className="px-6 py-8 border-t border-[#2A2A2A] text-center text-sm text-[#6B7280]">
        <span className="font-bold klyps-gradient-text">Klyps</span> · Go viral, not manual. · © {new Date().getFullYear()}
      </footer>
    </div>
  );
}
