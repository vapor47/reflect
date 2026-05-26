"use client";

import { CRISIS_RESOURCES } from "@reflect/shared";

export function CrisisResourcesPanel({ onDismiss }: { onDismiss?: () => void }) {
  return (
    <div className="mx-6 mb-4 p-4 rounded-xl bg-amber-50 border border-amber-200">
      <h3 className="font-medium text-amber-900 mb-2">You deserve real support</h3>
      <p className="text-sm text-amber-800 mb-3">
        If you&apos;re in crisis, please reach out to someone who can help right now.
      </p>
      <ul className="text-sm space-y-2 text-amber-900">
        <li>
          <strong>{CRISIS_RESOURCES.us.label}</strong> — call or text{" "}
          <a href="tel:988" className="underline">
            {CRISIS_RESOURCES.us.phone}
          </a>
        </li>
        <li>
          <strong>{CRISIS_RESOURCES.crisisText.label}</strong> —{" "}
          {CRISIS_RESOURCES.crisisText.instruction}
        </li>
      </ul>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="mt-3 text-xs text-amber-700 underline"
        >
          I understand
        </button>
      )}
    </div>
  );
}
