import React, { useMemo, useState } from 'react';
import { ArrowRight, Play, RefreshCw, Sparkles, Wine } from 'lucide-react';
import { CODEX_RECIPES, getLabArtwork, TEMPLATE_MAP } from '../data/codex';
import { CodexRecipe, HomeBar, Ingredient } from '../types';

interface TonightViewProps {
  activeBar: HomeBar;
  ingredientsMap: Record<string, Ingredient>;
  onRiffRecipe: (recipe: CodexRecipe) => void;
  onQuickMake: (recipe: CodexRecipe) => void;
  onExploreMenu: () => void;
}

type CravingId = 'orchard' | 'fireside' | 'bright' | 'velvet';

const CRAVINGS: {
  id: CravingId;
  title: string;
  subtitle: string;
  image: string;
  match: (r: CodexRecipe) => boolean;
}[] = [
  {
    id: 'orchard',
    title: 'Crisp & Orchard',
    subtitle: 'Calvados, pear, cinnamon & sparkling lift',
    image: './cocktails/apple-sidecar.jpg',
    match: (r) =>
      r.ingredients.some((i) =>
        ['berneroy-calvados', 'busnel-calvados', 'lairds-bib', 'st-george-pear-brandy', 'cinnamon-syrup'].includes(
          i.ingredientId
        )
      ),
  },
  {
    id: 'fireside',
    title: 'Slow & Fireside',
    subtitle: 'Stirred over a big cube — oak, spice & velvet',
    image: './cocktails/conference-of.jpg',
    match: (r) => r.templateId === 'old-fashioned' || r.templateId === 'martini',
  },
  {
    id: 'bright',
    title: 'Bright & Electric',
    subtitle: 'Shaken cold — fresh citrus, violet & alpine herbs',
    image: './cocktails/aviation.jpg',
    match: (r) => r.templateId === 'daiquiri' || r.templateId === 'sidecar' || r.templateId === 'highball',
  },
  {
    id: 'velvet',
    title: 'After-Dinner & Rich',
    subtitle: 'NOLA coffee, sherry cask, nutmeg & honeyed spice',
    image: './cocktails/solera-flip.jpg',
    match: (r) =>
      r.templateId === 'flip' ||
      r.ingredients.some((i) =>
        ['st-george-nola-coffee', 'cardenal-mendoza', 'benedictine', 'grand-marnier'].includes(i.ingredientId)
      ),
  },
];

export const TonightView: React.FC<TonightViewProps> = ({
  activeBar,
  ingredientsMap,
  onRiffRecipe,
  onQuickMake,
  onExploreMenu,
}) => {
  const barSet = useMemo(() => new Set(activeBar.ingredientIds), [activeBar.ingredientIds]);

  const makeableTonight = useMemo(() => {
    return CODEX_RECIPES.filter((r) =>
      r.ingredients.every((l) => l.optional || barSet.has(l.ingredientId))
    );
  }, [barSet]);

  const [heroIndex, setHeroIndex] = useState(0);
  const [selectedCraving, setSelectedCraving] = useState<CravingId>('orchard');

  const spotlightPool = useMemo(() => {
    // Prioritize signature & iconic drinks makeable right now
    const preferredOrder = [
      'the-poached-75',
      'codex-apple-sidecar',
      'orchard-pear-calvados-sidecar',
      'the-conference',
      'classic-aviation',
      'vieux-carre',
      'barrel-rested-martinez',
      'nola-coffee-rum-of',
      'probitas-daiquiri',
      'solera-brandy-flip',
    ];
    const sorted = [...makeableTonight].sort((a, b) => {
      const ia = preferredOrder.indexOf(a.id);
      const ib = preferredOrder.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    return sorted.length > 0 ? sorted : CODEX_RECIPES;
  }, [makeableTonight]);

  const heroRecipe = spotlightPool[heroIndex % spotlightPool.length];
  const heroImg = heroRecipe.imageUrl || getLabArtwork(heroRecipe.labPreset, heroRecipe.id);
  const heroTpl = TEMPLATE_MAP[heroRecipe.templateId];

  const activeCravingObj = CRAVINGS.find((c) => c.id === selectedCraving) ?? CRAVINGS[0];
  const cravingPicks = useMemo(() => {
    const matches = makeableTonight.filter(activeCravingObj.match);
    return (matches.length > 0 ? matches : makeableTonight).slice(0, 3);
  }, [makeableTonight, activeCravingObj]);

  return (
    <div className="space-y-12 pb-6">
      {/* FULL-BLEED CINEMATIC HERO POUR */}
      <section className="relative rounded-[32px] overflow-hidden border border-[#3A2F24] shadow-[0_30px_90px_rgba(0,0,0,0.75)] min-h-[430px] sm:min-h-[480px] flex items-end">
        <img
          src={heroImg}
          alt={heroRecipe.name}
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01] transition-all duration-700"
        />
        {/* Warm Candlelight Vignette */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D0A08] via-[#0D0A08]/65 to-[#0D0A08]/15" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0D0A08]/90 via-[#0D0A08]/45 to-transparent" />

        {/* Top Bar inside Hero */}
        <div className="absolute top-5 left-6 right-6 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#120E0B]/80 backdrop-blur-md border border-[#D4A253]/40 text-[11px] text-[#F4D9A0]">
            <Wine className="w-3.5 h-3.5 text-[#D4A253]" />
            Evening at {activeBar.name} · {makeableTonight.length} pours ready
          </span>
          <button
            type="button"
            onClick={() => setHeroIndex((i) => i + 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#120E0B]/75 hover:bg-[#231B14]/90 backdrop-blur-md border border-white/15 text-xs text-[#EDE3D5] transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#D4A253]" />
            Another Pour
          </button>
        </div>

        {/* Hero Copy & Warm Actions */}
        <div className="relative z-10 p-6 sm:p-10 max-w-2xl space-y-4">
          <div className="text-[11px] font-mono-spec uppercase tracking-[0.26em] text-[#DFBA76]">
            Tonight’s Featured Pour · {heroTpl.codexNumber} {heroTpl.name}
          </div>
          <h2 className="font-serif-display text-4xl sm:text-6xl font-semibold text-[#FBF5EC] leading-[1.03] tracking-tight">
            {heroRecipe.name}
          </h2>
          <p className="text-sm sm:text-base text-[#DFD3C3] leading-relaxed max-w-xl">
            {heroRecipe.tagline}
          </p>

          {/* Subtle Ingredient Whisper */}
          <p className="text-xs italic text-[#C5B39B]">
            {heroRecipe.ingredients
              .map((l) => ingredientsMap[l.ingredientId]?.shortName ?? l.ingredientId)
              .join(' · ')}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onQuickMake(heroRecipe)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#D4A253] hover:bg-[#E2B468] text-[#14100B] text-sm font-semibold shadow-xl shadow-[#D4A253]/25 transition cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Pour This Tonight
            </button>
            <button
              type="button"
              onClick={() => onRiffRecipe(heroRecipe)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#1A1511]/85 hover:bg-[#282019] backdrop-blur-md border border-[#D4A253]/45 text-[#F4E3C3] text-sm font-medium transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#D4A253]" />
              Riff on This
            </button>
          </div>
        </div>
      </section>

      {/* MOOD INVITATIONS — "WHAT ARE YOU IN THE MOOD FOR?" */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-[#D4A253]">
              Follow Your Craving
            </p>
            <h3 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#F7F0E4] mt-0.5">
              What sounds good right now?
            </h3>
          </div>
          <button
            type="button"
            onClick={onExploreMenu}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DFBA76] hover:text-[#F6E0B5] transition cursor-pointer"
          >
            Browse the full menu ({makeableTonight.length} ready)
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 4 Photo-Backed Mood Tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {CRAVINGS.map((craving) => {
            const active = craving.id === selectedCraving;
            return (
              <button
                key={craving.id}
                type="button"
                onClick={() => setSelectedCraving(craving.id)}
                className={`group relative h-36 rounded-3xl overflow-hidden text-left border transition-all cursor-pointer ${
                  active
                    ? 'border-[#D4A253] ring-2 ring-[#D4A253]/35 shadow-xl shadow-[#D4A253]/15'
                    : 'border-[#2D251D] hover:border-[#594A3B]'
                }`}
              >
                <img
                  src={craving.image}
                  alt={craving.title}
                  className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />
                <div
                  className={`absolute inset-0 transition-opacity ${
                    active
                      ? 'bg-gradient-to-t from-[#0E0B09] via-[#0E0B09]/55 to-[#0E0B09]/10'
                      : 'bg-gradient-to-t from-[#0E0B09] via-[#0E0B09]/70 to-[#0E0B09]/35'
                  }`}
                />
                <div className="relative z-10 h-full p-4 flex flex-col justify-end">
                  <div className="font-serif-display text-2xl font-semibold text-[#FAF4EB] leading-tight">
                    {craving.title}
                  </div>
                  <p className="text-[11px] text-[#CEBFA9] mt-0.5 line-clamp-1">{craving.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* 3 Curated Pours for Selected Mood */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
          {cravingPicks.map((recipe) => {
            const img = recipe.imageUrl || getLabArtwork(recipe.labPreset, recipe.id);
            const tpl = TEMPLATE_MAP[recipe.templateId];
            return (
              <div
                key={recipe.id}
                className="group rounded-3xl overflow-hidden bg-[#15110E] border border-[#2B231C] hover:border-[#D4A253]/55 transition-all flex flex-col justify-between shadow-lg"
              >
                <div>
                  <div className="relative h-52 overflow-hidden">
                    <img
                      src={img}
                      alt={recipe.name}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#15110E] via-transparent to-transparent opacity-90" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#120E0B]/80 backdrop-blur-md border border-white/10 text-[10px] font-mono-spec uppercase tracking-wider text-[#DFBA76]">
                      {tpl.codexNumber} · {tpl.name}
                    </span>
                  </div>
                  <div className="px-5 pt-2 pb-4">
                    <h4 className="font-serif-display text-2xl font-semibold text-[#F8F1E5] leading-snug">
                      {recipe.name}
                    </h4>
                    <p className="text-xs text-[#B9AA96] mt-1 leading-relaxed">{recipe.tagline}</p>
                    <p className="text-[11px] italic text-[#8E806F] mt-2.5">
                      {recipe.ingredients
                        .slice(0, 4)
                        .map((l) => ingredientsMap[l.ingredientId]?.shortName ?? l.ingredientId)
                        .join(' · ')}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onQuickMake(recipe)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-[#D4A253] hover:bg-[#E1B266] text-[#14100B] text-xs font-semibold transition cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Pour
                  </button>
                  <button
                    type="button"
                    onClick={() => onRiffRecipe(recipe)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-[#211B16] hover:bg-[#2E251E] border border-[#362C22] text-[#EED9B3] text-xs font-medium transition cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#D4A253]" />
                    Riff
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
