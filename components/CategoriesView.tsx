"use client";

import { useState, useTransition } from "react";
import { Archive, ArchiveRestore, Loader2, Pencil, Plus } from "lucide-react";
import {
  saveCategoryAction,
  toggleArchiveCategoryAction,
} from "@/app/actions";
import type { Category, EntryType } from "@/lib/types";
import {
  CATEGORY_COLORS,
  CategoryIcon,
  ICON_NAMES,
} from "./CategoryIcon";

interface CategoriesViewProps {
  categories: Category[];
}

export function CategoriesView({ categories }: CategoriesViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<EntryType>("expense");
  const [icon, setIcon] = useState<string>("Utensils");
  const [color, setColor] = useState<string>(CATEGORY_COLORS[0]);
  const [showArchived, setShowArchived] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const startEdit = (cat: Category) => {
    setEditingId(cat.id);
    setName(cat.name);
    setType(cat.type);
    setIcon(cat.icon);
    setColor(cat.color);
    setError(null);
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setType("expense");
    setIcon("Utensils");
    setColor(CATEGORY_COLORS[0]);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await saveCategoryAction({
        id: editingId ?? undefined,
        name,
        type,
        icon,
        color,
      });

      if (!res.ok) {
        setError(res.error ?? "Failed to save category");
        return;
      }
      resetForm();
    });
  };

  const activeCategories = categories.filter((c) => !c.is_archived);
  const archivedCategories = categories.filter((c) => c.is_archived);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-white">Custom Categories</h2>
        <p className="text-xs text-slate-400">
          Personalize your expense and income buckets with custom icons and
          colors
        </p>
      </div>

      {/* Create / Edit Category Card */}
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">
            {editingId ? "Edit Category" : "New Category"}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-400 hover:text-white"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Category Name
            </label>
            <input
              type="text"
              maxLength={40}
              placeholder="e.g., Chai & Snacks, Fuel, Mutual Funds"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white outline-hidden focus:border-emerald-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Category Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as EntryType)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-sm text-white outline-hidden focus:border-emerald-500"
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>
        </div>

        {/* Color Swatches */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-2">
            Pick Color
          </label>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setColor(hex)}
                className={`w-7 h-7 rounded-full transition transform ${
                  color === hex
                    ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-slate-900"
                    : "opacity-80 hover:opacity-100"
                }`}
                style={{ backgroundColor: hex }}
                aria-label={`Color ${hex}`}
              />
            ))}
          </div>
        </div>

        {/* Icon Grid */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-2">
            Pick Icon
          </label>
          <div className="flex flex-wrap gap-2">
            {ICON_NAMES.map((iconName) => {
              const selected = icon === iconName;
              return (
                <button
                  key={iconName}
                  type="button"
                  onClick={() => setIcon(iconName)}
                  className={`rounded-xl p-1.5 border transition ${
                    selected
                      ? "border-emerald-500 bg-emerald-500/10"
                      : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                  }`}
                  title={iconName}
                >
                  <CategoryIcon name={iconName} color={color} size={16} />
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 px-5 py-2.5 text-sm font-bold text-slate-950 transition cursor-pointer"
        >
          {isPending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Plus size={16} />
          )}
          <span>{editingId ? "Update Category" : "Create Category"}</span>
        </button>
      </form>

      {/* Active Categories */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {activeCategories.map((cat) => (
          <div
            key={cat.id}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-3 min-w-0">
              <CategoryIcon name={cat.icon} color={cat.color} size={17} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {cat.name}
                </p>
                <span
                  className={`text-[10px] uppercase font-semibold ${
                    cat.type === "income"
                      ? "text-emerald-400"
                      : "text-slate-400"
                  }`}
                >
                  {cat.type}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => startEdit(cat)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
                title="Edit"
              >
                <Pencil size={14} />
              </button>
              <button
                type="button"
                onClick={() =>
                  startTransition(async () => {
                    await toggleArchiveCategoryAction(cat.id, true);
                  })
                }
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-amber-300 transition"
                title="Archive category (keeps past transactions intact)"
              >
                <Archive size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Archived Categories Toggle */}
      {archivedCategories.length > 0 && (
        <div className="space-y-3 pt-2">
          <button
            type="button"
            onClick={() => setShowArchived(!showArchived)}
            className="text-xs font-medium text-slate-400 hover:text-white"
          >
            {showArchived ? "Hide" : "Show"} Archived Categories (
            {archivedCategories.length})
          </button>

          {showArchived && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {archivedCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="rounded-2xl border border-slate-800/60 bg-slate-950/60 p-3.5 flex items-center justify-between opacity-70"
                >
                  <div className="flex items-center gap-3">
                    <CategoryIcon name={cat.icon} color={cat.color} size={16} />
                    <span className="text-sm text-slate-300">{cat.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      startTransition(async () => {
                        await toggleArchiveCategoryAction(cat.id, false);
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-emerald-300 hover:bg-slate-800"
                  >
                    <ArchiveRestore size={14} />
                    <span>Restore</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
