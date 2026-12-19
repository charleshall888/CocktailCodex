import React, { useEffect, useMemo } from 'react';
import { ArrowUpRight, BookOpen, Sparkles, X } from 'lucide-react';
import { CODEX_RECIPES, getLabArtwork, TEMPLATE_MAP } from '../data/codex';
import { CodexRecipe, Ingredient } from '../types';
import { CHIP_MICRO_HINTS } from '../utils/codexSwaps';
import { getBottleAccent } from './BottlePickerDialog';

interface BottleDossierModalProps {
  ingredient: Ingredient | null;
  activeBarIds: string[];
  ingredientsMap: Record<string, Ingredient>;
  onClose: () => void;
  onLoadRecipe?: (recipe: CodexRecipe) => void;
}

const CODEX_ROLE_STORY: Record<string, string> = {
  'core-spirit':
    'Acts as the structural spine of a cocktail—providing proof, primary aromatics, and oak or botanical architecture.',
  liqueur:
    'Bridges spirit and acid/bitterness: carries concentrated sweetness alongside orange peel, herbs, flowers, or roasted spice.',
  'vermouth-aperitif':
    'Lengthens and softens spirits in the Martini/Manhattan family, adding wine acidity, botanicals, and velvety mid-palate weight.',
  sparkling:
    'Carbonation lifts volatile aromatics straight to the nose while lightening the body—cap at 2 oz in a 75 so the spirit still leads.',
  'bitters-accent':
    'The seasoning rack of the bar: just dashes, drops, or a chilled glass rinse bind flavors together and lengthen the finish.',
  citrus:
    'Provides bright structural acidity that cuts sweetness and awakens fruit, floral, and botanical notes in shaken sours.',
  sweetener:
    'Cushions sharp alcohol and citrus—choose neutral simple for clarity, 2:1 Demerara for molasses body, or Cinnamon for warm spice.',
  texture:
    'Emulsifies into a silky, custardy foam when dry-shaken, transforming spirit-forward builds into velvety Flips and Sours.',
};

export const BottleDossierModal: React.FC<BottleDossierModalProps> = ({
  ingredient,
  activeBarIds,
  ingredientsMap,
  onClose,
  onLoadRecipe,
}) => {
  useEffect(() => {
    if (!ingredient) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ingredient, onClose]);

  const relatedRecipes = useMemo(() => {
    if (!ingredient) return [];
    return CODEX_RECIPES.filter((r) =>
      r.ingredients.some((l) => l.ingredientId === ingredient.id)
    ).slice(0, 4);
  }, [ingredient]);

  const pairings = useMemo(() => {
    if (!ingredient) return [];
    const barSet = new Set(activeBarIds);
    const partnerIds = new Set<string>();
    for (const r of relatedRecipes) {
      for (const l of r.ingredients) {
        if (l.ingredientId !== ingredient.id && barSet.has(l.ingredientId)) {
          partnerIds.add(l.ingredientId);
        }
      }
    }
    return Array.from(partnerIds)
      .map((id) => ingredientsMap[id])
      .filter(Boolean)
      .slice(0, 6);
  }, [ingredient, activeBarIds, relatedRecipes, ingredientsMap]);

  if (!ingredient) return null;

  const accent = getBottleAccent(ingredient);
  const microHint = CHIP_MICRO_HINTS[ingredient.id];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-popover w-full max-w-xl rounded-[28px] bg-gradient-to-b from-[#1B1612] to-[#120F0C] border border-[#3C3227] shadow-[0_28px_90px_rgba(0,0,0,0.85)] overflow-hidden"
      >
        {/* Artistic Header Crest */}
        <div className="relative px-6 pt-6 pb-5 border-b border-[#29221B]">
          <div
            className="absolute -top-12 -right-12 w-44 h-44 rounded-full blur-3xl opacity-25 pointer-events-none"
            style={{ backgroundColor: accent.dot }}
          />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-[10px] font-mono-spec uppercase tracking-[0.24em] text-[#D4A253]">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: accent.dot }} />
                <span>{ingredient.category}</span>
                <span>·</span>
                <span>{ingredient.subCategory}</span>
              </div>
              <h3 className="font-serif-display text-3xl font-semibold text-[#F8F1E5] mt-1 leading-tight">
                {ingredient.name}
              </h3>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {ingredient.abv > 0 && (
                  <span className="font-mono-spec text-[11px] px-2.5 py-0.5 rounded-full bg-[#13100D] border border-[#312820] text-[#DFBA76]">
                    {ingredient.abv}% ABV · {Math.round(ingredient.abv * 2)} Proof
                  </span>
                )}
                {microHint && (
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#D4A253]/12 border border-[#D4A253]/30 text-[#F1D296]">
                    {microHint}
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full bg-[#241E18] hover:bg-[#322920] text-[#C7B9A7] transition cursor-pointer"
              aria-label="Close dossier"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* Tasting Monograph */}
          <p className="text-sm leading-relaxed text-[#E3D8C8]">{ingredient.notes}</p>

          {/* 5-Axis Flavor Profile */}
          <div className="grid grid-cols-5 gap-2.5 p-3.5 rounded-2xl bg-[#110E0B] border border-[#262019]">
            {[
              { label: 'Strength', val: ingredient.flavor.strength, color: '#D4A253' },
              { label: 'Sweet', val: ingredient.flavor.sweetness, color: '#E6B84C' },
              { label: 'Acid', val: ingredient.flavor.acidity, color: '#9CC47E' },
              { label: 'Spice', val: ingredient.flavor.bitterSpice, color: '#C57B57' },
              { label: 'Botanical', val: ingredient.flavor.fruitBotanical, color: '#78B7C9' },
            ].map((axis) => (
              <div key={axis.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-[9.5px] uppercase tracking-wider text-[#8E806F]">
                  <span>{axis.label}</span>
                  <span className="font-mono-spec text-[#DFBA76]">{axis.val}</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#231D17] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.min(100, axis.val * 10)}%`, backgroundColor: axis.color }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Cocktail Codex Role */}
          <div className="p-3.5 rounded-2xl bg-[#16120E] border border-[#2B241C] flex items-start gap-3">
            <BookOpen className="w-4 h-4 text-[#D4A253] shrink-0 mt-0.5" />
            <div>
              <div className="text-[10px] font-mono-spec uppercase tracking-[0.2em] text-[#D4A253]">
                Role in the Cocktail Codex
              </div>
              <p className="text-xs text-[#C7B9A7] mt-1 leading-relaxed">
                {CODEX_ROLE_STORY[ingredient.role]}
              </p>
            </div>
          </div>

          {/* Harmonious Pairings in Your Bar */}
          {pairings.length > 0 && (
            <div>
              <div className="text-[10px] font-mono-spec uppercase tracking-[0.2em] text-[#8E806F] mb-2">
                Natural Partners in Your Bar
              </div>
              <div className="flex flex-wrap gap-1.5">
                {pairings.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1A1511] border border-[#2F271F] text-xs text-[#E5DACB]"
                  >
                    <Sparkles className="w-3 h-3 text-[#D4A253]" />
                    {p.shortName}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Featured Blueprints */}
          {relatedRecipes.length > 0 && (
            <div>
              <div className="text-[10px] font-mono-spec uppercase tracking-[0.2em] text-[#8E806F] mb-2">
                Signature Blueprints Featuring {ingredient.shortName}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {relatedRecipes.map((r) => {
                  const tpl = TEMPLATE_MAP[r.templateId];
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        onLoadRecipe?.(r);
                        onClose();
                      }}
                      className="group text-left p-2.5 rounded-2xl bg-[#13100D] hover:bg-[#1D1813] border border-[#29221B] hover:border-[#D4A253]/60 flex items-center gap-3 transition cursor-pointer"
                    >
                      <img
                        src={r.imageUrl || getLabArtwork(r.labPreset, r.id)}
                        alt={r.name}
                        className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[#2E261E]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-serif-display text-base font-semibold text-[#F5EDE2] truncate group-hover:text-[#F4D9A0]">
                          {r.name}
                        </div>
                        <div className="text-[10px] font-mono-spec uppercase tracking-wider text-[#8E806F]">
                          {tpl.codexNumber} · {tpl.name}
                        </div>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#DFBA76] shrink-0 opacity-60 group-hover:opacity-100" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
