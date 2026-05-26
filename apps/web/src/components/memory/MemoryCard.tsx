"use client";

interface MemoryCardProps {
  id: string;
  content: string;
  type: string;
  pinned?: boolean;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
}

export function MemoryCard({
  id,
  content,
  type,
  pinned,
  onEdit,
  onDelete,
}: MemoryCardProps) {
  return (
    <div className="p-4 rounded-xl bg-white border border-stone-200">
      <div className="flex items-start justify-between gap-2 mb-2">
        <span className="text-xs uppercase tracking-wide text-sage-600 bg-sage-50 px-2 py-0.5 rounded">
          {type}
        </span>
        {pinned && (
          <span className="text-xs text-stone-400">Pinned</span>
        )}
      </div>
      <p className="text-sm text-stone-700 leading-relaxed">{content}</p>
      <div className="flex gap-2 mt-3">
        {onEdit && (
          <button
            onClick={() => onEdit(id)}
            className="text-xs text-sage-600 hover:underline"
          >
            Edit
          </button>
        )}
        {onDelete && (
          <button
            onClick={() => onDelete(id)}
            className="text-xs text-stone-400 hover:text-red-500"
          >
            Forget
          </button>
        )}
      </div>
    </div>
  );
}
