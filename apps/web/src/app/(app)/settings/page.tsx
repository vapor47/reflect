"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function SettingsPage() {
  const router = useRouter();
  const supabase = createClient();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <h1 className="font-serif text-2xl text-sage-800 mb-8">Settings</h1>

      <section className="mb-8 p-6 rounded-xl bg-white border border-stone-200">
        <h2 className="text-sm font-medium text-stone-600 mb-4">Safety</h2>
        <p className="text-sm text-stone-500 leading-relaxed">
          Reflect monitors conversations for crisis indicators and will surface
          emergency resources when needed. You can adjust sensitivity in a
          future update.
        </p>
      </section>

      <section className="mb-8 p-6 rounded-xl bg-white border border-stone-200">
        <h2 className="text-sm font-medium text-stone-600 mb-4">Your data</h2>
        <p className="text-sm text-stone-500 mb-4">
          Export or delete your data at any time.
        </p>
        <div className="flex gap-3">
          <button className="px-4 py-2 rounded-lg border border-stone-200 text-sm text-stone-600 hover:bg-stone-50">
            Export data
          </button>
          <button className="px-4 py-2 rounded-lg border border-red-200 text-sm text-red-600 hover:bg-red-50">
            Delete account
          </button>
        </div>
      </section>

      <section className="p-6 rounded-xl bg-sage-50 border border-sage-100">
        <p className="text-xs text-stone-500 leading-relaxed mb-4">
          Reflect is an AI reflective companion. It is not a licensed therapist,
          psychiatrist, or medical professional, and is not a substitute for
          professional mental health care.
        </p>
        <button
          onClick={handleSignOut}
          className="text-sm text-stone-600 underline"
        >
          Sign out
        </button>
      </section>
    </div>
  );
}
