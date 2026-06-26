import Link from "next/link";
import AuthButton from "@/components/AuthButton";

const features = [
  {
    icon: "✍️",
    title: "AI Text-Based Editing",
    description: "Stop fighting with timelines. Claude reads your transcript so you can slice footage simply by deleting text or typing commands.",
  },
  {
    icon: "🤖",
    title: "AI Auto-Edit",
    description: "Upload raw footage and let AI find your best talking points, jokes, or key moments to assemble an instant highlight reel.",
  },
  {
    icon: "💬",
    title: "Dynamic Auto Captions",
    description: "99% accurate Whisper transcription styled automatically with viral, high-retention caption animations.",
  },
  {
    icon: "🎯",
    title: "Smart Focus Reframe",
    description: "Convert widescreen files into perfect 9:16 vertical frames. AI face tracking keeps speakers perfectly centred automatically.",
  },
  {
    icon: "🪄",
    title: "Background Removal",
    description: "Remove or replace video backgrounds with one click — swap workspaces or rooms without a green screen.",
  },
  {
    icon: "🔥",
    title: "Hook & Lifecycle Generator",
    description: "AI optimises your opening 3 seconds to beat the algorithm, then generates a viral title, description, and hashtags.",
  },
];

export default function Home() {
  return (
    <main className="flex flex-col min-h-screen">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-5 border-b border-[#2A2A2A]">
        <span className="text-2xl font-bold klyps-gradient-text">Klyps</span>
        <div className="flex items-center gap-4">
          <Link href="#features" className="text-sm text-[#6B7280] hover:text-white transition-colors hidden sm:block">
            Features
          </Link>
          <Link href="/pricing" className="text-sm text-[#6B7280] hover:text-white transition-colors hidden sm:block">
            Pricing
          </Link>
          <AuthButton />
        </div>
      </nav>

      {/* Hero */}
      <section className="flex flex-col items-center justify-center text-center px-6 py-28 gap-6">
        <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/30">
          AI-Powered Video Agent
        </span>
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight max-w-4xl leading-tight">
          Go viral,{" "}
          <span className="klyps-gradient-text">not manual.</span>
        </h1>
        <p className="text-lg text-[#6B7280] max-w-xl">
          Upload any video. Claude reads the transcript, cuts the dead air, styles captions, and formats for every platform in seconds.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 mt-2">
          <Link
            href="/editor"
            className="px-8 py-3 rounded-full font-semibold klyps-gradient text-white hover:opacity-90 transition-opacity text-base"
          >
            Start for free
          </Link>
          <a
            href="#features"
            className="px-8 py-3 rounded-full font-semibold border border-[#2A2A2A] text-[#F9FAFB] hover:border-[#7C3AED] transition-colors text-base"
          >
            See how it works
          </a>
        </div>
        <p className="text-xs text-[#6B7280]">No credit card required · 3 free exports/month</p>
      </section>

      {/* Features */}
      <section id="features" className="px-6 py-20 max-w-6xl mx-auto w-full">
        <h2 className="text-3xl font-bold text-center mb-12">
          Everything you need to{" "}
          <span className="klyps-gradient-text">ship great content</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => (
            <div
              key={f.title}
              className="p-6 rounded-2xl bg-[#1A1A1A] border border-[#2A2A2A] hover:border-[#7C3AED]/50 transition-colors"
            >
              <div className="text-3xl mb-3">{f.icon}</div>
              <h3 className="font-semibold text-lg mb-1">{f.title}</h3>
              <p className="text-sm text-[#6B7280] leading-relaxed">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Referral */}
      <section className="px-6 py-16 max-w-3xl mx-auto w-full">
        <div className="p-8 rounded-2xl bg-[#1A1A1A] border border-[#2A2A2A] flex flex-col sm:flex-row items-center gap-6">
          <div className="text-5xl shrink-0">🎁</div>
          <div className="flex-1 text-center sm:text-left">
            <h3 className="text-xl font-bold mb-2">Refer a friend, get 5 extra exports</h3>
            <p className="text-sm text-[#6B7280]">
              Share Klyps with a creator friend. When they sign up, you both get 5 free bonus exports — no strings attached.
            </p>
          </div>
          <Link
            href="/editor"
            className="shrink-0 px-6 py-2.5 rounded-full text-sm font-semibold klyps-gradient text-white hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            Share Klyps
          </Link>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="px-6 py-20 max-w-4xl mx-auto w-full">
        <h2 className="text-3xl font-bold text-center mb-12">Simple pricing</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Free */}
          <div className="p-8 rounded-2xl bg-[#1A1A1A] border border-[#2A2A2A] flex flex-col gap-4">
            <div>
              <p className="text-sm text-[#6B7280] font-medium mb-1">Free</p>
              <p className="text-4xl font-bold">$0</p>
            </div>
            <ul className="flex flex-col gap-2 text-sm text-[#6B7280]">
              <li>✓ 3 exports per month</li>
              <li>✓ High-fidelity 1080p export</li>
              <li>✓ Core text-based tools</li>
              <li>✓ Auto captions (3 videos)</li>
              <li className="text-amber-500 font-medium">⚠️ Includes Klyps Watermark</li>
              <li className="opacity-30">✗ AI Auto-Edit</li>
              <li className="opacity-30">✗ Background removal</li>
            </ul>
            <Link
              href="/editor"
              className="mt-auto px-6 py-3 rounded-full text-sm font-medium border border-[#2A2A2A] text-center hover:border-[#7C3AED] transition-colors"
            >
              Get started free
            </Link>
          </div>
          {/* Pro */}
          <div className="p-8 rounded-2xl bg-[#1A1A1A] border border-[#7C3AED] flex flex-col gap-4 relative">
            <span className="absolute top-4 right-4 px-2 py-0.5 rounded-full text-xs font-medium klyps-gradient text-white">
              Popular
            </span>
            <div>
              <p className="text-sm text-[#A78BFA] font-medium mb-1">Pro</p>
              <p className="text-4xl font-bold">
                $9.99<span className="text-base font-normal text-[#6B7280]">/mo</span>
              </p>
            </div>
            <ul className="flex flex-col gap-2 text-sm text-[#F9FAFB]">
              <li>✓ Unlimited exports</li>
              <li>✓ Premium 1080p / 4K export</li>
              <li>✓ Complete AI feature set</li>
              <li>✓ Unlimited auto captions</li>
              <li>✓ AI Auto-Edit & context clipping</li>
              <li>✓ Background removal</li>
              <li>✓ 100% Watermark-free</li>
            </ul>
            <Link
              href="/editor"
              className="mt-auto px-6 py-3 rounded-full text-sm font-semibold klyps-gradient text-white text-center hover:opacity-90 transition-opacity"
            >
              Start Pro free trial
            </Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-20 text-center">
        <div className="max-w-2xl mx-auto p-12 rounded-3xl klyps-gradient">
          <h2 className="text-4xl font-bold text-white mb-4">Ready to go viral?</h2>
          <p className="text-white/80 mb-8">Join thousands of creators shipping content faster with Klyps.</p>
          <Link
            href="/editor"
            className="px-8 py-3 rounded-full font-semibold bg-white text-[#7C3AED] hover:bg-white/90 transition-colors inline-block"
          >
            Start editing for free
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-8 border-t border-[#2A2A2A] text-center text-sm text-[#6B7280]">
        <span className="font-bold klyps-gradient-text">Klyps</span> · Go viral, not manual. · © {new Date().getFullYear()}
      </footer>
    </main>
  );
}
