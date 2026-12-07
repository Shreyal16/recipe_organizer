import React from 'react';
import { Link } from 'react-router-dom';
import { useDraggable } from '@dnd-kit/core';
import { GripVertical, Trash2, AlertCircle, Minus, Plus, Lock } from 'lucide-react';
import { DEFAULT_RECIPE_IMAGE } from '../../utils/constants';

export default function DraggableMealCard({
  meal,
  dayDate,
  mealType,
  onRemoveMeal,
  onUpdateServings,
  disabled = false,
  readOnly = false,
  onRequireAdmin,
}) {
  const mealId = (meal._id || meal.id || '').toString();

  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: mealId,
    data: {
      meal,
      dayDate,
      mealType,
    },
    disabled: disabled || readOnly,
  });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  const recipe = meal.recipeId;
  const isUnavailable = !recipe || typeof recipe !== 'object';

  if (isUnavailable) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl p-2.5 text-xs flex items-center justify-between text-amber-900 dark:text-amber-200 transition-colors"
      >
        <div className="flex items-center gap-2">
          <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="font-medium text-[11px]">Recipe Deleted</span>
        </div>
        <button
          type="button"
          onClick={() => (readOnly ? onRequireAdmin?.() : onRemoveMeal(meal))}
          aria-disabled={readOnly ? 'true' : undefined}
          className={`p-1 rounded-md transition-colors ${
            readOnly
              ? 'text-surface-muted/50 cursor-not-allowed'
              : 'text-surface-muted hover:text-red-600 dark:hover:text-red-400'
          }`}
          title={readOnly ? 'Sign in as Admin to remove stale reference' : 'Remove stale reference'}
        >
          {readOnly ? <Lock className="w-3.5 h-3.5" /> : <Trash2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`
        bg-surface-card rounded-xl p-2 border border-surface-border shadow-2xs transition-all duration-150 flex items-center justify-between gap-1.5
        ${isDragging ? 'opacity-30 border-dashed border-brand-500 shadow-none' : 'hover:border-brand-500/40 hover:shadow-xs'}
      `}
    >
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        {/* Visible Drag Handle */}
        <button
          type="button"
          {...(!readOnly ? attributes : {})}
          {...(!readOnly ? listeners : {})}
          disabled={disabled}
          aria-disabled={readOnly ? 'true' : undefined}
          onClick={readOnly ? () => onRequireAdmin?.() : undefined}
          className={`p-1 -ml-0.5 rounded-md transition-colors shrink-0 ${
            readOnly
              ? 'text-surface-muted/40 cursor-not-allowed'
              : 'text-surface-muted hover:text-brand-600 dark:hover:text-brand-400 hover:bg-surface-subtle focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 cursor-grab active:cursor-grabbing'
          }`}
          title={readOnly ? 'Sign in as Admin to reschedule meals' : 'Drag meal to reschedule'}
          aria-label={`Drag ${recipe.title} to another meal slot`}
        >
          {readOnly ? <Lock className="w-3.5 h-3.5" /> : <GripVertical className="w-4 h-4" />}
        </button>

        {/* Thumbnail Image */}
        <img
          src={recipe.imageUrl || DEFAULT_RECIPE_IMAGE}
          alt={recipe.title}
          onError={(e) => {
            e.target.src = DEFAULT_RECIPE_IMAGE;
          }}
          className="w-9 h-9 rounded-lg object-cover bg-surface-subtle shrink-0"
        />

        {/* Title & Servings Controls */}
        <div className="min-w-0 flex-1">
          <Link
            to={`/recipes/${recipe._id}`}
            className="text-xs font-bold text-surface-text hover:text-brand-600 dark:hover:text-brand-400 block truncate transition-colors"
          >
            {recipe.title}
          </Link>

          <div className="flex items-center gap-1.5 text-[11px] text-surface-muted mt-0.5">
            <span className="font-semibold text-surface-text">{meal.servings || 1} serv</span>
            <div className="inline-flex items-center gap-0.5 ml-1">
              <button
                type="button"
                disabled={disabled || (!readOnly && (meal.servings || 1) <= 1)}
                aria-disabled={readOnly ? 'true' : undefined}
                onClick={() =>
                  readOnly
                    ? onRequireAdmin?.()
                    : onUpdateServings(meal, (meal.servings || 1) - 1)
                }
                className={`w-4 h-4 rounded bg-surface-subtle flex items-center justify-center text-surface-text transition-colors ${
                  readOnly
                    ? 'opacity-40 cursor-not-allowed'
                    : 'hover:bg-surface-border disabled:opacity-30'
                }`}
                title={readOnly ? 'Sign in as Admin to adjust servings' : 'Decrease servings'}
              >
                <Minus className="w-2.5 h-2.5" />
              </button>
              <button
                type="button"
                disabled={disabled}
                aria-disabled={readOnly ? 'true' : undefined}
                onClick={() =>
                  readOnly
                    ? onRequireAdmin?.()
                    : onUpdateServings(meal, (meal.servings || 1) + 1)
                }
                className={`w-4 h-4 rounded bg-surface-subtle flex items-center justify-center text-surface-text transition-colors ${
                  readOnly ? 'opacity-40 cursor-not-allowed' : 'hover:bg-surface-border'
                }`}
                title={readOnly ? 'Sign in as Admin to adjust servings' : 'Increase servings'}
              >
                <Plus className="w-2.5 h-2.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete / Remove Action Button */}
      <button
        type="button"
        disabled={disabled}
        aria-disabled={readOnly ? 'true' : undefined}
        onClick={() => (readOnly ? onRequireAdmin?.() : onRemoveMeal(meal))}
        className={`p-1.5 rounded-lg transition-colors shrink-0 disabled:opacity-40 ${
          readOnly
            ? 'text-surface-muted/40 cursor-not-allowed'
            : 'text-surface-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30'
        }`}
        title={readOnly ? 'Sign in as Admin to remove meal' : 'Remove meal from schedule'}
        aria-label={`Remove ${recipe.title}`}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
