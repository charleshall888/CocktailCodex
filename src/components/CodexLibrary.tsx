import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Check, CheckCircle2, ChevronDown, ChevronUp, Copy, Filter, Home, Search, Sparkles } from 'lucide-react';
import { CODEX_RECIPES, getLabArtwork, ROOT_TEMPLATES, TEMPLATE_MAP } from '../data/codex';
import { CodexRecipe, HomeBar, Ingredient, RootTemplateId } from '../types';

type MoodFilter = 'all' | 'orchard' | 'spirit-forward' | 'bright' | 'sparkling' | 'bitter';

interface CodexLibraryProps {
  bars: HomeBar[];
  activeBar: HomeBar;
  ingredientsMap: Record<string, Ingredient>;
  onLoadRecipe: (recipe: CodexRecipe) => void;
}

const MOODS: { id: MoodFilter; label: string }[] = [
  { id: 'all', label: 'All Moods' },
  { id: 'orchard', label: 'Orchard & Spice' },
  { id: 'spirit-forward', label: 'Spirit-Forward' },
  { id: 'bright', label: 'Bright & Citrus' },
  { id: 'sparkling', label: 'Sparkling' },
  { id: 'bitter', label: 'Bitter & Herbal' },
];

function matchesMood(recipe: CodexRecipe, mood: MoodFilter): boolean {
  if (mood === 'all') return true;
  const ids = recipe.ingredients.map((i) => i.ingredientId);
  if (mood === 'orchard') {
    return ids.some((id) =>
      ['berneroy-calvados', 'busnel-calvados', 'lairds-bib', 'st-george-pear-brandy', 'cinnamon-syrup', 'roger-groult-calvados'].includes(id)
    );
  }
  if (mood === 'spirit-forward') {
    return recipe.templateId === 'old-fashioned' || recipe.templateId === 'martini';
  }
  if (mood === 'bright') {
    return recipe.templateId === 'daiquiri' || recipe.templateId === 'sidecar';
  }
  if (mood === 'sparkling') {
    return recipe.templateId === 'highball' || ids.includes('brut-champagne') || ids.includes('kirkland-prosecco');
  }
  if (mood === 'bitter') {
    return ids.some((id) => ['campari', 'green-chartreuse', 'benedictine', 'lucid-absinthe', 'carpano-antica'].includes(id));
  }
  return true;
}

export const CodexLibrary: React.FC<CodexLibraryProps> = ({
  bars,
  activeBar,
  ingredientsMap,
  onLoadRecipe,
}) => {
  const [query, setQuery] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<RootTemplateId | 'all'>('all');
  const [selectedMood, setSelectedMood] = useState<MoodFilter>('all');
  const [onlyMakeable, setOnlyMakeable] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedStepsId, setExpandedStepsId] = useState<string | null>(null);

  const barSet = useMemo(() => new Set(activeBar.ingredientIds), [activeBar.ingredientIds]);

  const enriched = useMemo(() => {
    return CODEX_RECIPES.map((recipe) => {
      const missing = recipe.ingredients
        .filter((line) => !line.optional && !barSet.has(line.ingredientId))
        .map((line) => ingredientsMap[line.ingredientId]?.shortName ?? line.ingredientId);
      const otherReadyHomes = bars
        .filter((b) => b.id !== activeBar.id)
        .filter((b) => {
          const s = new Set(b.ingredientIds);
          return recipe.ingredients.every((line) => line.optional || s.has(line.ingredientId));
        })
        .map((b) => b.name);
      return { recipe, missing, makeable: missing.length === 0, otherReadyHomes };
    });
  }, [barSet, bars, activeBar.id, ingredientsMap]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched.filter(({ recipe, makeable }) => {
      if (selectedTemplate !== 'all' && recipe.templateId !== selectedTemplate) return false;
      if (!matchesMood(recipe, selectedMood)) return false;
      if (onlyMakeable && !makeable) return false;
      if (!q) return true;
      const hay = [
        recipe.name,
        recipe.tagline,
        recipe.codexNote,
        recipe.origin,
        ...recipe.ingredients.map((i) => ingredientsMap[i.ingredientId]?.name ?? ''),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [enriched, query, selectedTemplate, selectedMood, onlyMakeable, ingredientsMap]);

  const handleCopy = async (recipe: CodexRecipe) => {
    const lines = [
      `${recipe.name} (${TEMPLATE_MAP[recipe.templateId].name})`,
      `${recipe.method} · ${recipe.glassware}`,
      '',
      ...recipe.ingredients.map((l) => `• ${l.amount} ${ingredientsMap[l.ingredientId]?.name ?? l.ingredientId}`),
      `• Garnish: ${recipe.garnish}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(lines);
      setCopiedId(recipe.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const makeableCount = enriched.filter((e) => e.makeable).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4A253] font-medium">
            Curated Codex Canon · Tailored to {activeBar.name}
          </p>
          <h2 className="font-serif-display text-3xl text-[#F5EDE2] font-semibold mt-0.5">
            {makeableCount} of {CODEX_RECIPES.length} Blueprints Makeable Tonight
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8E806F] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search spirit, flavor, recipe..."
              className="pl-9 pr-3.5 py-2 rounded-xl bg-[#15120F] border border-[#2E2720] text-sm text-[#F4ECE0] placeholder:text-[#7A6D5E] focus:outline-none focus:border-[#D4A253] w-64"
            />
          </div>
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#15120F] border border-[#2E2720] text-xs text-[#C7B9A7] cursor-pointer">
            <input
              type="checkbox"
              checked={onlyMakeable}
              onChange={(e) => setOnlyMakeable(e.target.checked)}
              className="accent-[#D4A253]"
            />
            Makeable only
          </label>
        </div>
      </div>

      {/* Template Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#8C7E6D] mr-1">
          <Filter className="w-3.5 h-3.5" /> Family:
        </span>
        <button
          onClick={() => setSelectedTemplate('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
            selectedTemplate === 'all'
              ? 'bg-[#D4A253] text-[#120F0B] border-[#D4A253]'
              : 'bg-[#15120F] text-[#B9AA96] border-[#2C251E] hover:border-[#4A3E32]'
          }`}
        >
          All Families
        </button>
        {ROOT_TEMPLATES.map((t) => (
          <button
            key={t.id}
            onClick={() => setSelectedTemplate(t.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
              selectedTemplate === t.id
                ? 'bg-[#D4A253] text-[#120F0B] border-[#D4A253]'
                : 'bg-[#15120F] text-[#B9AA96] border-[#2C251E] hover:border-[#4A3E32]'
            }`}
          >
            {t.codexNumber} · {t.name}
          </button>
        ))}
      </div>

      {/* Mood Quick Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] uppercase tracking-wider text-[#8C7E6D] mr-1">Mood:</span>
        {MOODS.map((m) => (
          <button
            key={m.id}
            onClick={() => setSelectedMood(m.id)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
              selectedMood === m.id
                ? 'bg-[#2A2219] text-[#F1D296] border-[#D4A253]/70'
                : 'bg-[#120F0C] text-[#9A8B7A] border-[#262019] hover:border-[#42372C]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Recipe Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map(({ recipe, missing, makeable, otherReadyHomes }) => {
          const tpl = TEMPLATE_MAP[recipe.templateId];
          return (
            <div
              key={recipe.id}
              className={`group flex flex-col justify-between rounded-2xl bg-[#14110E] border hover:border-[#D4A253]/60 overflow-hidden transition-all ${
                recipe.origin === 'House Signature'
                  ? 'border-[#D4A253]/50 shadow-lg shadow-[#D4A253]/10'
                  : 'border-[#2A231C]'
              }`}
            >
              <div>
                {(() => {
                  const cardImg = recipe.imageUrl || getLabArtwork(recipe.labPreset, recipe.id);
                  return (
                    <div className="relative h-44 w-full overflow-hidden border-b border-[#2A231C]">
                      <img
                        src={cardImg}
                        alt={recipe.name}
                        loading="lazy"
                        className="w-full h-full object-cover object-center group-hover:scale-[1.04] transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#14110E] via-[#14110E]/15 to-transparent opacity-85" />
                      {recipe.origin === 'House Signature' && (
                        <span className="absolute top-3 left-3 text-[10px] font-mono-spec uppercase tracking-widest px-2.5 py-1 rounded-full bg-[#120F0B]/85 border border-[#D4A253]/60 text-[#F1D296]">
                          ★ House Signature
                        </span>
                      )}
                    </div>
                  );
                })()}

                <div className="p-5 pb-0">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className="text-[10px] font-mono-spec uppercase tracking-wider px-2 py-0.5 rounded-md border"
                    style={{
                      color: tpl.accentColor,
                      borderColor: `${tpl.accentColor}44`,
                      backgroundColor: `${tpl.accentColor}12`,
                    }}
                  >
                    {tpl.codexNumber} · {tpl.name}
                  </span>
                  {makeable ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#8BB174] font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Ready at {activeBar.name}
                    </span>
                  ) : otherReadyHomes.length > 0 ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#DFBA76] font-medium">
                      <Home className="w-3 h-3" />
                      Ready at {otherReadyHomes[0]}
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#E07A5F]">
                      Missing {missing.length}
                    </span>
                  )}
                </div>

                <h3 className="font-serif-display text-2xl font-semibold text-[#F6EFE4] leading-snug">
                  {recipe.name}
                </h3>
                <p className="text-xs text-[#A89A88] mt-1">{recipe.tagline}</p>

                {/* Ingredients */}
                <ul className="mt-4 pt-3 border-t border-[#241E18] space-y-1.5">
                  {recipe.ingredients.map((line, i) => {
                    const ing = ingredientsMap[line.ingredientId];
                    const has = barSet.has(line.ingredientId);
                    return (
                      <li key={i} className="flex items-baseline justify-between gap-2 text-xs">
                        <span className={has || line.optional ? 'text-[#DDD1C1]' : 'text-[#E07A5F]'}>
                          {ing?.shortName ?? line.ingredientId}
                        </span>
                        <span className="font-mono-spec text-[11px] text-[#DFBA76] shrink-0">
                          {line.amount}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <p className="mt-3.5 text-[11.5px] leading-relaxed text-[#9A8B7A] bg-[#100D0B] border border-[#231D17] rounded-lg p-2.5">
                  <Sparkles className="w-3 h-3 inline text-[#D4A253] mr-1 -mt-0.5" />
                  {recipe.codexNote}
                </p>

                {recipe.instructions && recipe.instructions.length > 0 && (
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedStepsId((prev) => (prev === recipe.id ? null : recipe.id))
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#DFBA76] hover:text-[#F4D9A0] transition cursor-pointer"
                    >
                      {expandedStepsId === recipe.id ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" /> Hide Method
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" /> View Method ({recipe.instructions.length} steps)
                        </>
                      )}
                    </button>
                    {expandedStepsId === recipe.id && (
                      <ol className="mt-2 space-y-1 text-[11px] text-[#B9AA96] list-decimal list-inside bg-[#100D0B] border border-[#241E18] rounded-lg p-2.5">
                        {recipe.instructions.map((step, idx) => (
                          <li key={idx} className="leading-relaxed">
                            {step}
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}
                </div>
              </div>

              <div className="p-5 pt-3 mt-4 border-t border-[#241E18] flex items-center justify-between gap-2">
                <span className="text-[10.5px] uppercase tracking-wider text-[#7F7263]">
                  {recipe.origin}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleCopy(recipe)}
                    className="p-1.5 rounded-lg bg-[#1A1511] hover:bg-[#272019] border border-[#2D251D] text-[#A89A88] hover:text-[#DFBA76] transition cursor-pointer"
                    title="Copy recipe spec"
                  >
                    {copiedId === recipe.id ? (
                      <Check className="w-3.5 h-3.5 text-[#8BB174]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    onClick={() => onLoadRecipe(recipe)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1F1A15] hover:bg-[#D4A253] text-[#EBD7B4] hover:text-[#120F0B] text-xs font-medium transition cursor-pointer"
                  >
                    Riff in Lab
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
