import React, { useMemo, useState } from 'react';
import {
  Check,
  FlaskConical,
  Home,
  MapPin,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  FunctionalRole,
  HomeBar,
  Ingredient,
  IngredientCategory,
} from '../types';
import { computeNextBottleUnlocks } from '../utils/codexEngine';

interface BarInventoryProps {
  bars: HomeBar[];
  activeBar: HomeBar;
  allIngredients: Ingredient[];
  ingredientsMap: Record<string, Ingredient>;
  onSwitchBar: (barId: string) => void;
  onAddBar: (name: string, subtitle: string, location: string, cloneFromBarId?: string) => void;
  onRenameBar: (barId: string, newName: string) => void;
  onDeleteBar: (barId: string) => void;
  onToggleIngredient: (ingredientId: string) => void;
  onAddCustomIngredient: (ing: Ingredient) => void;
  onBuildAroundBottle: (ing: Ingredient) => void;
}

const CATEGORIES: IngredientCategory[] = [
  'Base Spirits',
  'Liqueurs & Modifiers',
  'Fortified & Aromatized Wines',
  'Bitters & Botanical Waters',
  'Fresh Produce & Juices',
  'Pantry & Mixers',
];

const ROLE_FOR_CATEGORY: Record<IngredientCategory, FunctionalRole> = {
  'Base Spirits': 'core-spirit',
  'Liqueurs & Modifiers': 'liqueur',
  'Fortified & Aromatized Wines': 'vermouth-aperitif',
  'Bitters & Botanical Waters': 'bitters-accent',
  'Fresh Produce & Juices': 'citrus',
  'Pantry & Mixers': 'sweetener',
};

export const BarInventory: React.FC<BarInventoryProps> = ({
  bars,
  activeBar,
  allIngredients,
  ingredientsMap,
  onSwitchBar,
  onAddBar,
  onRenameBar,
  onDeleteBar,
  onToggleIngredient,
  onAddCustomIngredient,
  onBuildAroundBottle,
}) => {
  const [search, setSearch] = useState('');
  const [editingBarId, setEditingBarId] = useState<string | null>(null);
  const [editingBarName, setEditingBarName] = useState('');
  const [showNewHome, setShowNewHome] = useState(false);
  const [newHomeName, setNewHomeName] = useState('');
  const [newHomeSub, setNewHomeSub] = useState('');
  const [newHomeLoc, setNewHomeLoc] = useState('');
  const [cloneSource, setCloneSource] = useState('');

  const [showNewBottle, setShowNewBottle] = useState(false);
  const [bottleName, setBottleName] = useState('');
  const [bottleCategory, setBottleCategory] = useState<IngredientCategory>('Base Spirits');
  const [bottleSub, setBottleSub] = useState('');
  const [bottleAbv, setBottleAbv] = useState('40');
  const [bottleNotes, setBottleNotes] = useState('');

  const barSet = useMemo(() => new Set(activeBar.ingredientIds), [activeBar.ingredientIds]);

  const unlockImpacts = useMemo(
    () => computeNextBottleUnlocks(activeBar.ingredientIds, ingredientsMap),
    [activeBar.ingredientIds, ingredientsMap]
  );

  const wishlistItems = useMemo(
    () => allIngredients.filter((i) => i.isWishlist && !barSet.has(i.id)),
    [allIngredients, barSet]
  );

  const filteredByCategory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CATEGORIES.map((cat) => ({
      category: cat,
      items: allIngredients.filter((i) => {
        if (i.category !== cat) return false;
        if (i.isWishlist && !barSet.has(i.id)) return false;
        if (!q) return true;
        return (
          i.name.toLowerCase().includes(q) ||
          i.subCategory.toLowerCase().includes(q) ||
          i.notes.toLowerCase().includes(q)
        );
      }),
    }));
  }, [allIngredients, barSet, search]);

  const handleCreateHome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHomeName.trim()) return;
    onAddBar(
      newHomeName.trim(),
      newHomeSub.trim() || 'Secondary Residence Bar',
      newHomeLoc.trim(),
      cloneSource || undefined
    );
    setNewHomeName('');
    setNewHomeSub('');
    setNewHomeLoc('');
    setCloneSource('');
    setShowNewHome(false);
  };

  const handleCreateBottle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bottleName.trim()) return;
    const id = `custom-${Date.now()}`;
    const abvNum = Math.max(0, Math.min(80, parseFloat(bottleAbv) || 0));
    const role = ROLE_FOR_CATEGORY[bottleCategory];
    const ing: Ingredient = {
      id,
      name: bottleName.trim(),
      shortName: bottleName.trim().split('(')[0].trim().slice(0, 26),
      category: bottleCategory,
      subCategory: bottleSub.trim() || bottleCategory,
      role,
      abv: abvNum,
      notes: bottleNotes.trim() || 'Added to your private bar catalog.',
      tags: ['custom'],
      flavor: {
        strength: Math.min(10, abvNum / 5),
        sweetness: role === 'liqueur' || role === 'sweetener' ? 7 : 2,
        acidity: role === 'citrus' ? 9 : 1,
        bitterSpice: role === 'bitters-accent' ? 8 : 3,
        fruitBotanical: 6,
      },
    };
    onAddCustomIngredient(ing);
    setBottleName('');
    setBottleSub('');
    setBottleAbv('40');
    setBottleNotes('');
    setShowNewBottle(false);
  };

  return (
    <div className="space-y-8">
      {/* Multi-Home Residence Bar Switcher */}
      <div className="rounded-2xl bg-[#14110E] border border-[#2B241D] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4A253] font-medium">
              Multi-Residence Bar Portfolio
            </p>
            <h2 className="font-serif-display text-2xl sm:text-3xl text-[#F5EDE2] font-semibold">
              Your Home Bars
            </h2>
          </div>
          <button
            onClick={() => setShowNewHome((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D4A253] hover:bg-[#E1B266] text-[#120F0B] text-xs font-semibold transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Another Home Bar
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {bars.map((bar) => {
            const isActive = bar.id === activeBar.id;
            return (
              <div
                key={bar.id}
                onClick={() => onSwitchBar(bar.id)}
                className={`relative p-4 rounded-xl border transition cursor-pointer ${
                  isActive
                    ? 'bg-[#1E1913] border-[#D4A253] shadow-lg shadow-[#D4A253]/10'
                    : 'bg-[#100D0B] border-[#29221B] hover:border-[#493D30]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Home className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#D4A253]' : 'text-[#8C7E6D]'}`} />
                    {editingBarId === bar.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (editingBarName.trim()) onRenameBar(bar.id, editingBarName.trim());
                          setEditingBarId(null);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-1 flex-1"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={editingBarName}
                          onChange={(e) => setEditingBarName(e.target.value)}
                          onBlur={() => {
                            if (editingBarName.trim()) onRenameBar(bar.id, editingBarName.trim());
                            setEditingBarId(null);
                          }}
                          className="w-full bg-[#120F0C] border border-[#D4A253] rounded px-2 py-0.5 text-sm text-[#F6EFE4] focus:outline-none"
                        />
                      </form>
                    ) : (
                      <h3 className="font-serif-display text-xl font-semibold text-[#F6EFE4] truncate">
                        {bar.name}
                      </h3>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingBarId(bar.id);
                        setEditingBarName(bar.name);
                      }}
                      className="p-1 text-[#7D6F60] hover:text-[#DFBA76] transition cursor-pointer"
                      title="Rename home bar"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {bars.length > 1 && bar.id !== 'stanley-manor' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteBar(bar.id);
                        }}
                        className="p-1 text-[#7D6F60] hover:text-[#E07A5F] transition cursor-pointer"
                        title="Delete home bar"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-[#9E8F7D] mt-1">{bar.subtitle}</p>
                <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[#241E18] text-[11px]">
                  <span className="inline-flex items-center gap-1 text-[#8C7E6D]">
                    {bar.location && (
                      <>
                        <MapPin className="w-3 h-3" />
                        {bar.location}
                      </>
                    )}
                  </span>
                  <span className="font-mono-spec text-[#DFBA76]">
                    {bar.ingredientIds.length} ingredients
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Add Home Form */}
        {showNewHome && (
          <form
            onSubmit={handleCreateHome}
            className="mt-4 p-4 rounded-xl bg-[#100D0B] border border-[#D4A253]/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
          >
            <input
              type="text"
              required
              value={newHomeName}
              onChange={(e) => setNewHomeName(e.target.value)}
              placeholder="Home name (e.g., Lake House)"
              className="bg-[#1A1612] border border-[#342C24] rounded-lg px-3 py-2 text-xs text-[#F4ECE0] focus:outline-none focus:border-[#D4A253]"
            />
            <input
              type="text"
              value={newHomeSub}
              onChange={(e) => setNewHomeSub(e.target.value)}
              placeholder="Subtitle (e.g., Weekend Retreat)"
              className="bg-[#1A1612] border border-[#342C24] rounded-lg px-3 py-2 text-xs text-[#F4ECE0] focus:outline-none focus:border-[#D4A253]"
            />
            <input
              type="text"
              value={newHomeLoc}
              onChange={(e) => setNewHomeLoc(e.target.value)}
              placeholder="Location (optional)"
              className="bg-[#1A1612] border border-[#342C24] rounded-lg px-3 py-2 text-xs text-[#F4ECE0] focus:outline-none focus:border-[#D4A253]"
            />
            <div className="flex gap-2">
              <select
                value={cloneSource}
                onChange={(e) => setCloneSource(e.target.value)}
                className="flex-1 bg-[#1A1612] border border-[#342C24] rounded-lg px-2.5 py-2 text-xs text-[#C7B9A7] focus:outline-none focus:border-[#D4A253]"
              >
                <option value="">Start with pantry only</option>
                {bars.map((b) => (
                  <option key={b.id} value={b.id}>
                    Clone {b.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg bg-[#D4A253] text-[#120F0B] text-xs font-semibold cursor-pointer"
              >
                Create
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Live Next Bottle Unlock Impact Calculator */}
      {unlockImpacts.length > 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-[#1A1510] via-[#15120F] to-[#1A1412] border border-[#D4A253]/35 p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-[#D4A253]" />
            <h3 className="text-xs uppercase tracking-[0.2em] text-[#F1D296] font-semibold">
              What Should I Buy Next for {activeBar.name}? (Live Unlock Calculator)
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {unlockImpacts.slice(0, 6).map(({ ingredient, unlockedRecipes }) => (
              <div
                key={ingredient.id}
                className="p-4 rounded-xl bg-[#110E0B] border border-[#2F271F] flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-serif-display text-xl font-semibold text-[#F6EFE4] leading-tight">
                      {ingredient.shortName}
                    </span>
                    <span className="font-mono-spec text-[11px] px-2 py-0.5 rounded-full bg-[#D4A253]/20 text-[#F1D296] border border-[#D4A253]/40 shrink-0">
                      +{unlockedRecipes.length} {unlockedRecipes.length === 1 ? 'recipe' : 'recipes'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9A8B7A] mt-1">
                    Unlocks:{' '}
                    <span className="text-[#DDD1C1]">
                      {unlockedRecipes.map((r) => r.name).join(', ')}
                    </span>
                  </p>
                </div>
                <button
                  onClick={() => onToggleIngredient(ingredient.id)}
                  className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D4A253] hover:bg-[#E1B266] text-[#120F0B] text-[11px] font-semibold transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Mark Stocked at {activeBar.name}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Bar Stock Controls */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif-display text-2xl text-[#F5EDE2] font-semibold">
              {activeBar.name} Backbar ({activeBar.ingredientIds.length} stocked)
            </h3>
            <p className="text-xs text-[#9A8B7A]">
              Toggle bottles in or out of stock to immediately update your Ideation Lab & Codex Library.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8E806F] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter bottles..."
                className="pl-9 pr-3 py-2 rounded-xl bg-[#15120F] border border-[#2E2720] text-xs text-[#F4ECE0] focus:outline-none focus:border-[#D4A253] w-52"
              />
            </div>
            <button
              onClick={() => setShowNewBottle((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1E1914] hover:bg-[#2A231C] border border-[#3B3228] text-xs text-[#EED9B3] font-medium transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#D4A253]" />
              Add Custom Bottle
            </button>
          </div>
        </div>

        {/* Custom Bottle Form */}
        {showNewBottle && (
          <form
            onSubmit={handleCreateBottle}
            className="p-4 rounded-xl bg-[#15120F] border border-[#D4A253]/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
          >
            <input
              type="text"
              required
              value={bottleName}
              onChange={(e) => setBottleName(e.target.value)}
              placeholder="Bottle name (e.g., Monkey 47 Gin)"
              className="lg:col-span-2 bg-[#1D1813] border border-[#342C24] rounded-lg px-3 py-2 text-xs text-[#F4ECE0] focus:outline-none focus:border-[#D4A253]"
            />
            <select
              value={bottleCategory}
              onChange={(e) => setBottleCategory(e.target.value as IngredientCategory)}
              className="bg-[#1D1813] border border-[#342C24] rounded-lg px-2.5 py-2 text-xs text-[#F4ECE0] focus:outline-none focus:border-[#D4A253]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={bottleSub}
              onChange={(e) => setBottleSub(e.target.value)}
              placeholder="Style (e.g., Dry Gin)"
              className="bg-[#1D1813] border border-[#342C24] rounded-lg px-3 py-2 text-xs text-[#F4ECE0] focus:outline-none focus:border-[#D4A253]"
            />
            <input
              type="number"
              step="0.5"
              value={bottleAbv}
              onChange={(e) => setBottleAbv(e.target.value)}
              placeholder="ABV %"
              className="bg-[#1D1813] border border-[#342C24] rounded-lg px-3 py-2 text-xs font-mono-spec text-[#DFBA76] focus:outline-none focus:border-[#D4A253]"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-lg bg-[#D4A253] text-[#120F0B] text-xs font-semibold cursor-pointer"
            >
              Add to Bar
            </button>
          </form>
        )}

        {/* Categories */}
        {filteredByCategory.map(({ category, items }) =>
          items.length === 0 ? null : (
            <div key={category} className="space-y-2.5">
              <h4 className="text-[11px] uppercase tracking-[0.2em] text-[#D4A253] font-semibold">
                {category}
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {items.map((ing) => {
                  const stocked = barSet.has(ing.id);
                  return (
                    <div
                      key={ing.id}
                      onClick={() => onToggleIngredient(ing.id)}
                      className={`text-left p-3.5 rounded-xl border transition flex items-start gap-3 cursor-pointer ${
                        stocked
                          ? 'bg-[#16130F] border-[#382F25] hover:border-[#D4A253]/60'
                          : 'bg-[#100D0B]/60 border-[#221C17] opacity-55 hover:opacity-85'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition ${
                          stocked
                            ? 'bg-[#D4A253] border-[#D4A253] text-[#120F0B]'
                            : 'border-[#463B30] bg-transparent'
                        }`}
                      >
                        {stocked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-medium text-[#F2E9DD] leading-snug">
                            {ing.name}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {ing.abv > 0 && (
                              <span className="font-mono-spec text-[10.5px] text-[#9E8F7D]">
                                {ing.abv}%
                              </span>
                            )}
                            {stocked && (ing.role === 'core-spirit' || ing.role === 'liqueur' || ing.role === 'vermouth-aperitif') && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onBuildAroundBottle(ing);
                                }}
                                className="p-1 rounded-md bg-[#221C16] hover:bg-[#D4A253] text-[#DFBA76] hover:text-[#120F0B] transition cursor-pointer"
                                title={`Build a Codex drink around ${ing.shortName}`}
                              >
                                <FlaskConical className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-[11px] text-[#8E806F] mt-0.5 line-clamp-2">{ing.notes}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )
        )}

        {/* Wishlist / Next Bottle Unlocks */}
        {wishlistItems.length > 0 && (
          <div className="pt-4 border-t border-[#262019] space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D4A253]" />
              <h4 className="text-xs uppercase tracking-[0.2em] text-[#E6D9C7] font-semibold">
                High-Leverage Next Bottles for {activeBar.name}
              </h4>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {wishlistItems.map((ing) => (
                <div
                  key={ing.id}
                  className="p-4 rounded-xl bg-[#13100D] border border-dashed border-[#3D3328] flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-[#EFE5D7]">{ing.name}</span>
                      <span className="font-mono-spec text-[10px] text-[#D4A253]">{ing.subCategory}</span>
                    </div>
                    <p className="text-[11.5px] text-[#9A8B7A] mt-1">{ing.notes}</p>
                  </div>
                  <button
                    onClick={() => onToggleIngredient(ing.id)}
                    className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1F1A15] hover:bg-[#D4A253] text-[#DFBA76] hover:text-[#120F0B] text-[11px] font-semibold transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add to {activeBar.name}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
