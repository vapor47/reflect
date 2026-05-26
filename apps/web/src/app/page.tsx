import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-gradient-to-b from-sage-50 to-stone-50">
      <div className="max-w-lg text-center">
        <h1 className="font-serif text-5xl text-sage-800 mb-4">Reflect</h1>
        <p className="text-lg text-stone-600 mb-8 leading-relaxed">
          A calm, emotionally intelligent companion for reflection and growth.
          Remember what matters. Explore what&apos;s underneath.
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/auth/signup"
            className="px-6 py-3 rounded-xl bg-sage-600 text-white font-medium hover:bg-sage-700 transition-colors"
          >
            Get started
          </Link>
          <Link
            href="/auth/login"
            className="px-6 py-3 rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-100 transition-colors"
          >
            Sign in
          </Link>
        </div>
        <p className="text-xs text-stone-400 mt-12">
          Reflect is not a licensed therapist or substitute for professional
          mental health care.
        </p>
      </div>
    </div>
  );
}
