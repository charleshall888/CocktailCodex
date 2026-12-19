import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  Flame,
  FlaskConical,
  Home,
  Sparkles,
  Wine,
} from 'lucide-react';
import { CODEX_RECIPES } from './data/codex';
import { ALL_INGREDIENTS, DEFAULT_BARS } from './data/ingredients';
import { BarInventory } from './components/BarInventory';
import { CodexLibrary } from './components/CodexLibrary';
import { HouseMenu } from './components/HouseMenu';
import { IdeationLab } from './components/IdeationLab';
import { MakeModeModal } from './components/MakeModeModal';
import { TonightView } from './components/TonightView';
import { CodexRecipe, HomeBar, Ingredient, LabState, SavedCreation } from './types';

type TabId = 'tonight' | 'library' | 'lab' | 'inventory' | 'menu';

const STORAGE_BARS = 'codex_atelier_bars_v1';
const STORAGE_CUSTOM_INGS = 'codex_atelier_custom_ings_v1';
const STORAGE_CREATIONS = 'codex_atelier_creations_v1';
const STORAGE_ACTIVE_BAR = 'codex_atelier_active_bar_v1';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('tonight');
  const [quickMakeLab, setQuickMakeLab] = useState<LabState | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const [bars, setBars] = useState<HomeBar[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_BARS);
      if (!raw) return DEFAULT_BARS;
      const parsed: HomeBar[] = JSON.parse(raw);
      const defaultMap = Object.fromEntries(DEFAULT_BARS.map((d) => [d.id, d]));
      const merged = parsed.map((b) => {
        if (b.id === 'main-home' && defaultMap['main-home']) {
          const union = Array.from(new Set([...b.ingredientIds, ...defaultMap['main-home'].ingredientIds]));
          return { ...b, ingredientIds: union };
        }
        return b;
      });
      const existingIds = new Set(merged.map((b) => b.id));
      const missingDefaults = DEFAULT_BARS.filter((d) => !existingIds.has(d.id));
      return [...missingDefaults, ...merged];
    } catch {
      return DEFAULT_BARS;
    }
  });

  const [activeBarId, setActiveBarId] = useState<string>(() => {
    return localStorage.getItem(STORAGE_ACTIVE_BAR) || 'main-home';
  });

  const [customIngredients, setCustomIngredients] = useState<Ingredient[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CUSTOM_INGS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [creations, setCreations] = useState<SavedCreation[]>(() => {
    const poached = CODEX_RECIPES.find((r) => r.id === 'the-poached-75');
    const seed: SavedCreation[] = poached
      ? [
          {
            id: 'seed-poached-75',
            name: poached.name,
            barId: 'main-home',
            barName: 'Main Home',
            createdAt: new Date().toISOString(),
            rating: 5,
            tastingNotes: poached.labPreset.tastingNotes,
            lab: { ...poached.labPreset },
          },
        ]
      : [];
    try {
      const raw = localStorage.getItem(STORAGE_CREATIONS);
      if (!raw) return seed;
      const parsed: SavedCreation[] = JSON.parse(raw);
      if (poached && !parsed.some((c) => c.id === 'seed-poached-75')) {
        return [...seed, ...parsed];
      }
      return parsed;
    } catch {
      return seed;
    }
  });

  // Start the Ideation Lab loaded with the signature Normandy Orchard Sidecar!
  const [lab, setLab] = useState<LabState>(() => {
    const orchardSidecar = CODEX_RECIPES.find((r) => r.id === 'orchard-pear-calvados-sidecar');
    return orchardSidecar ? { ...orchardSidecar.labPreset } : CODEX_RECIPES[0].labPreset;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_BARS, JSON.stringify(bars));
  }, [bars]);

  useEffect(() => {
    localStorage.setItem(STORAGE_ACTIVE_BAR, activeBarId);
  }, [activeBarId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_CUSTOM_INGS, JSON.stringify(customIngredients));
  }, [customIngredients]);

  useEffect(() => {
    localStorage.setItem(STORAGE_CREATIONS, JSON.stringify(creations));
  }, [creations]);

  const allIngredients = useMemo(
    () => [...ALL_INGREDIENTS, ...customIngredients],
    [customIngredients]
  );

  const ingredientsMap = useMemo(
    () => Object.fromEntries(allIngredients.map((i) => [i.id, i])),
    [allIngredients]
  );

  const activeBar = useMemo(
    () => bars.find((b) => b.id === activeBarId) ?? bars[0],
    [bars, activeBarId]
  );

  const handleToggleIngredient = (ingredientId: string) => {
    setBars((prev) =>
      prev.map((bar) => {
        if (bar.id !== activeBar.id) return bar;
        const exists = bar.ingredientIds.includes(ingredientId);
        return {
          ...bar,
          ingredientIds: exists
            ? bar.ingredientIds.filter((id) => id !== ingredientId)
            : [...bar.ingredientIds, ingredientId],
        };
      })
    );
  };

  const handleAddBar = (
    name: string,
    subtitle: string,
    location: string,
    cloneFromBarId?: string
  ) => {
    const pantryIds = ALL_INGREDIENTS.filter((i) => i.isPantry).map((i) => i.id);
    const source = cloneFromBarId ? bars.find((b) => b.id === cloneFromBarId) : undefined;
    const newBar: HomeBar = {
      id: `bar-${Date.now()}`,
      name,
      subtitle,
      location: location || undefined,
      ingredientIds: source ? [...source.ingredientIds] : pantryIds,
    };
    setBars((prev) => [...prev, newBar]);
    setActiveBarId(newBar.id);
  };

  const handleRenameBar = (barId: string, newName: string) => {
    setBars((prev) => prev.map((b) => (b.id === barId ? { ...b, name: newName } : b)));
  };

  const handleBuildAroundBottle = (ing: Ingredient) => {
    setLab((prev) => {
      if (ing.role === 'core-spirit') {
        return {
          ...prev,
          coreSpiritId: ing.id,
          useSplitBase: false,
          splitSpiritId: '',
          splitOz: 0,
          coreOz: prev.templateId === 'sidecar' ? 1.5 : 2,
          customName: `${ing.shortName} Study`,
          tastingNotes: `Ideation study spotlighting ${ing.name}.`,
        };
      }
      return {
        ...prev,
        modifierId: ing.id,
        modifierOz: 0.75,
        customName: `${ing.shortName} Riff`,
        tastingNotes: `Codex study featuring ${ing.name} as primary modifier.`,
      };
    });
    setActiveTab('lab');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteBar = (barId: string) => {
    setBars((prev) => {
      const next = prev.filter((b) => b.id !== barId);
      if (activeBarId === barId && next.length > 0) {
        setActiveBarId(next[0].id);
      }
      return next;
    });
  };

  const handleAddCustomIngredient = (ing: Ingredient) => {
    setCustomIngredients((prev) => [...prev, ing]);
    setBars((prev) =>
      prev.map((bar) =>
        bar.id === activeBar.id
          ? { ...bar, ingredientIds: [...bar.ingredientIds, ing.id] }
          : bar
      )
    );
  };

  const handleLoadRecipe = (recipe: CodexRecipe) => {
    setLab({ ...recipe.labPreset });
    setActiveTab('lab');
    notify(`Loaded "${recipe.name}" into Ideation Lab`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveCreation = (currentLab: LabState, rating: number) => {
    const entry: SavedCreation = {
      id: `creation-${Date.now()}`,
      name: currentLab.customName.trim() || 'Untitled Codex Study',
      barId: activeBar.id,
      barName: activeBar.name,
      createdAt: new Date().toISOString(),
      rating,
      tastingNotes: currentLab.tastingNotes,
      lab: { ...currentLab },
    };
    setCreations((prev) => [entry, ...prev]);
  };

  const handleLoadCreation = (creation: SavedCreation) => {
    setLab({ ...creation.lab });
    setActiveTab('lab');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteCreation = (id: string) => {
    setCreations((prev) => prev.filter((c) => c.id !== id));
  };

  const handleRateCreation = (id: string, rating: number) => {
    setCreations((prev) => prev.map((c) => (c.id === id ? { ...c, rating } : c)));
  };

  const navItems: { id: TabId; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'tonight', label: 'Tonight', icon: <Flame className="w-4 h-4" /> },
    { id: 'library', label: 'The Menu', icon: <Compass className="w-4 h-4" /> },
    { id: 'lab', label: 'Riff Studio', icon: <FlaskConical className="w-4 h-4" /> },
    {
      id: 'inventory',
      label: 'My Bars',
      icon: <Wine className="w-4 h-4" />,
      badge: activeBar.ingredientIds.length,
    },
    {
      id: 'menu',
      label: 'Saved',
      icon: <BookOpen className="w-4 h-4" />,
      badge: creations.length || undefined,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Sticky Bar */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-[#0D0B09]/85 border-b border-[#262019]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setActiveTab('tonight')}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#D4A253] to-[#8C5F24] flex items-center justify-center text-[#120F0B] font-serif-display font-bold text-xl shadow-md shadow-[#D4A253]/20">
              C
            </div>
            <div>
              <h1 className="font-serif-display text-xl sm:text-2xl font-semibold tracking-wide text-[#F6EFE4] leading-none">
                THE CODEX <span className="text-[#D4A253] font-normal italic">Parlor</span>
              </h1>
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#8E806F] mt-0.5 hidden sm:block">
                Private Home Bar & Tasting Lounge
              </p>
            </div>
          </button>

          {/* Center Nav (Desktop) */}
          <nav className="hidden md:flex items-center gap-1 bg-[#15120F] border border-[#29221B] p-1 rounded-xl">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-[#D4A253] text-[#120F0B] font-semibold'
                      : 'text-[#B9AA96] hover:text-[#F4ECE0] hover:bg-[#1E1914]'
                  }`}
                >
                  {item.icon}
                  {item.label}
                  {item.badge !== undefined && (
                    <span
                      className={`font-mono-spec text-[10px] px-1.5 py-0.2 rounded-full ${
                        active ? 'bg-[#120F0B]/20 text-[#120F0B]' : 'bg-[#262019] text-[#DFBA76]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Active Home Bar Quick Switcher */}
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#16130F] border border-[#352C22]">
              <Home className="w-3.5 h-3.5 text-[#D4A253]" />
              <select
                value={activeBar.id}
                onChange={(e) => setActiveBarId(e.target.value)}
                className="bg-transparent text-xs font-medium text-[#F4ECE0] focus:outline-none cursor-pointer pr-1"
                aria-label="Switch active home bar"
              >
                {bars.map((b) => (
                  <option key={b.id} value={b.id} className="bg-[#16130F] text-[#F4ECE0]">
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="md:hidden border-t border-[#221C16] px-3 py-2 flex items-center justify-around gap-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-medium transition ${
                  active ? 'bg-[#D4A253] text-[#120F0B] font-semibold' : 'text-[#A89A88]'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7">
        {activeTab === 'tonight' && (
          <TonightView
            activeBar={activeBar}
            ingredientsMap={ingredientsMap}
            onRiffRecipe={handleLoadRecipe}
            onQuickMake={(recipe) => setQuickMakeLab({ ...recipe.labPreset })}
            onExploreMenu={() => setActiveTab('library')}
          />
        )}
        {activeTab === 'lab' && (
          <IdeationLab
            activeBar={activeBar}
            allIngredients={allIngredients}
            ingredientsMap={ingredientsMap}
            lab={lab}
            setLab={setLab}
            onSaveCreation={handleSaveCreation}
            onLoadRecipe={handleLoadRecipe}
            onNotify={notify}
          />
        )}
        {activeTab === 'library' && (
          <CodexLibrary
            bars={bars}
            activeBar={activeBar}
            ingredientsMap={ingredientsMap}
            onLoadRecipe={handleLoadRecipe}
          />
        )}
        {activeTab === 'inventory' && (
          <BarInventory
            bars={bars}
            activeBar={activeBar}
            allIngredients={allIngredients}
            ingredientsMap={ingredientsMap}
            onSwitchBar={setActiveBarId}
            onAddBar={handleAddBar}
            onRenameBar={handleRenameBar}
            onDeleteBar={handleDeleteBar}
            onToggleIngredient={handleToggleIngredient}
            onAddCustomIngredient={handleAddCustomIngredient}
            onBuildAroundBottle={(ing) => {
              handleBuildAroundBottle(ing);
              notify(`Building a Codex study around ${ing.shortName}`);
            }}
          />
        )}
        {activeTab === 'menu' && (
          <HouseMenu
            activeBarName={activeBar.name}
            creations={creations}
            ingredientsMap={ingredientsMap}
            onLoadCreation={handleLoadCreation}
            onDeleteCreation={handleDeleteCreation}
            onRateCreation={handleRateCreation}
          />
        )}
      </main>

      {/* Quick Pour / Make Mode from Tonight's Lounge */}
      {quickMakeLab && (
        <MakeModeModal
          open={Boolean(quickMakeLab)}
          onClose={() => setQuickMakeLab(null)}
          lab={quickMakeLab}
          servings={1}
          unit="oz"
          ingredientsMap={ingredientsMap}
        />
      )}

      {/* Global Brass Toast */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1C1712]/95 border border-[#D4A253]/60 text-xs font-medium text-[#F5E7CC] shadow-2xl backdrop-blur-md">
          <Sparkles className="w-3.5 h-3.5 text-[#D4A253] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-[#221C16] py-5 text-center text-[11px] text-[#7D6F60]">
        CODEX // ATELIER · Rooted in the Six Templates of <em>Cocktail Codex</em> · Active Residence:{' '}
        <span className="text-[#C7B9A7]">{activeBar.name}</span>
      </footer>
    </div>
  );
}

export default App;
