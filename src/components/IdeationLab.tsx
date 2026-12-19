import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ChevronRight,
  Copy,
  Dices,
  Info,
  Layers,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Undo2,
  Wand2,
  X,
} from 'lucide-react';
import { CODEX_RECIPES, getLabArtwork, ROOT_TEMPLATES, TEMPLATE_MAP } from '../data/codex';
import { HomeBar, Ingredient, LabState, RootTemplateId, CodexRecipe } from '../types';
import { analyzeLabDrink, formatAmount, generateCodexRiff } from '../utils/codexEngine';
import {
  CHIP_MICRO_HINTS,
  describeDrinkAnatomy,
  describeSwapChange,
  suggestCodexTwists,
  SwapDelta,
} from '../utils/codexSwaps';
import { BottleDossierModal } from './BottleDossierModal';
import { BottlePickerDialog, getBottleAccent } from './BottlePickerDialog';
import { FlavorRadar } from './FlavorRadar';
import { MakeModeModal } from './MakeModeModal';

interface IdeationLabProps {
  activeBar: HomeBar;
  allIngredients: Ingredient[];
  ingredientsMap: Record<string, Ingredient>;
  lab: LabState;
  setLab: React.Dispatch<React.SetStateAction<LabState>>;
  onSaveCreation: (lab: LabState, rating: number) => void;
  onLoadRecipe?: (recipe: CodexRecipe) => void;
  onNotify?: (msg: string) => void;
}

type PickerTarget = 'core' | 'split' | 'modifier' | 'secondModifier' | null;
type InspectorTab = 'why' | 'radar' | 'notes';

function formatOz(val: number): string {
  if (val <= 0) return 'None';
  if (Math.abs(val - 0.17) < 0.03) return '1 tsp';
  if (Math.abs(val - 0.25) < 0.02) return '¼ oz';
  if (Math.abs(val - 0.5) < 0.02) return '½ oz';
  if (Math.abs(val - 0.75) < 0.02) return '¾ oz';
  if (Math.abs(val - 1.25) < 0.02) return '1¼ oz';
  if (Math.abs(val - 1.5) < 0.02) return '1½ oz';
  if (Math.abs(val - 1.75) < 0.02) return '1¾ oz';
  return `${val} oz`;
}

const OZ_STEPS_SPIRIT = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25];
const OZ_STEPS_MOD = [0, 0.17, 0.25, 0.5, 0.75, 1, 1.25];
const OZ_STEPS_TOPPER = [0, 2, 2.5, 3, 3.5, 4];

function stepValue(steps: number[], current: number, dir: -1 | 1): number {
  let idx = steps.findIndex((s) => Math.abs(s - current) < 0.03);
  if (idx === -1) {
    idx = steps.reduce((best, s, i) => (Math.abs(s - current) < Math.abs(steps[best] - current) ? i : best), 0);
  }
  const next = Math.max(0, Math.min(steps.length - 1, idx + dir));
  return steps[next];
}

const OzStepper: React.FC<{
  value: number;
  steps: number[];
  onChange: (val: number) => void;
  accent?: boolean;
}> = ({ value, steps, onChange, accent }) => {
  const min = steps[0];
  const max = steps[steps.length - 1];
  return (
    <div
      className={`inline-flex items-center justify-between w-full rounded-full border bg-[#191511] overflow-hidden ${
        accent ? 'border-[#D4A253]/50' : 'border-[#312921]'
      }`}
    >
      <button
        type="button"
        onClick={() => onChange(stepValue(steps, value, -1))}
        disabled={value <= min}
        className="px-2.5 py-2 text-[#A89A88] hover:text-[#F4ECE0] hover:bg-[#272019] disabled:opacity-25 transition cursor-pointer"
        aria-label="Decrease measure"
      >
        <Minus className="w-3.5 h-3.5" />
      </button>
      <span className="font-mono-spec text-xs font-medium text-[#DFBA76] px-1 select-none">
        {formatOz(value)}
      </span>
      <button
        type="button"
        onClick={() => onChange(stepValue(steps, value, 1))}
        disabled={value >= max}
        className="px-2.5 py-2 text-[#A89A88] hover:text-[#F4ECE0] hover:bg-[#272019] disabled:opacity-25 transition cursor-pointer"
        aria-label="Increase measure"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

const BottleSlotCard: React.FC<{
  label: string;
  ingredient?: Ingredient;
  placeholder: string;
  isWishlist?: boolean;
  accentBorder?: boolean;
  onOpenPicker: () => void;
  onInspect?: () => void;
  onClear?: () => void;
}> = ({ label, ingredient, placeholder, isWishlist, accentBorder, onOpenPicker, onInspect, onClear }) => {
  const accent = getBottleAccent(ingredient);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className={`text-[11px] font-medium ${accentBorder ? 'text-[#D4A253]' : 'text-[#8E806F]'}`}>
          {label}
        </span>
        <div className="flex items-center gap-2">
          {ingredient && onInspect && (
            <button
              type="button"
              onClick={onInspect}
              className="inline-flex items-center gap-0.5 text-[10px] text-[#9E8F7D] hover:text-[#DFBA76] transition cursor-pointer"
              title={`Open ${ingredient.shortName} monograph`}
            >
              <Info className="w-3 h-3" /> Dossier
            </button>
          )}
          {ingredient && onClear && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-0.5 text-[10px] text-[#7E7060] hover:text-[#E07A5F] transition cursor-pointer"
            >
              <X className="w-3 h-3" /> Clear
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenPicker}
        className={`group w-full text-left px-3.5 py-2.5 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
          ingredient
            ? `${accent.bg} ${accentBorder ? 'border-[#D4A253]/55' : accent.border} hover:border-[#D4A253]`
            : 'bg-[#17130F] border-dashed border-[#342C24] hover:border-[#D4A253]/60 hover:bg-[#1E1914]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: ingredient ? accent.dot : '#4B4035' }}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className={`text-sm font-medium truncate ${ingredient ? 'text-[#F6EFE4]' : 'text-[#8E806F]'}`}>
                {ingredient ? ingredient.shortName : placeholder}
              </span>
              {isWishlist && (
                <span className="text-[9px] font-mono-spec uppercase px-1.5 py-0.5 rounded-full bg-[#E07A5F]/15 text-[#E07A5F]">
                  Wishlist
                </span>
              )}
            </div>
            {ingredient && (
              <div className="text-[10.5px] text-[#9E8F7D] truncate">
                {ingredient.subCategory}
                {ingredient.abv > 0 ? ` · ${ingredient.abv}%` : ''}
              </div>
            )}
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#DFBA76] shrink-0 opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 transition" />
      </button>
    </div>
  );
};

export const IdeationLab: React.FC<IdeationLabProps> = ({
  activeBar,
  allIngredients,
  ingredientsMap,
  lab,
  setLab,
  onSaveCreation,
  onLoadRecipe,
  onNotify,
}) => {
  const [showWishlistPeek, setShowWishlistPeek] = useState(false);
  const [showTemplateGuide, setShowTemplateGuide] = useState(false);
  const [showSecondaryMod, setShowSecondaryMod] = useState(false);
  const [showSparklingSlot, setShowSparklingSlot] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('why');
  const [dossierIngredient, setDossierIngredient] = useState<Ingredient | null>(null);

  const [savedToast, setSavedToast] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);
  const [servings, setServings] = useState<number>(1);
  const [unit, setUnit] = useState<'oz' | 'ml'>('oz');
  const [makeModeOpen, setMakeModeOpen] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<PickerTarget>(null);
  const [lastSwap, setLastSwap] = useState<SwapDelta | null>(null);
  const [previousLab, setPreviousLab] = useState<LabState | null>(null);

  const applyLabChange = (updater: (prev: LabState) => LabState) => {
    const next = updater(lab);
    const delta = describeSwapChange(lab, next, ingredientsMap);
    if (delta) {
      setPreviousLab(lab);
      setLastSwap(delta);
    }
    setLab(next);
  };

  const handleUndoSwap = () => {
    if (!previousLab) return;
    setLab(previousLab);
    setPreviousLab(null);
    setLastSwap(null);
    onNotify?.('Reverted last swap');
  };

  const template = TEMPLATE_MAP[lab.templateId];
  const barSet = useMemo(() => new Set(activeBar.ingredientIds), [activeBar.ingredientIds]);

  const pool = useMemo(
    () => allIngredients.filter((ing) => (showWishlistPeek ? true : barSet.has(ing.id))),
    [allIngredients, barSet, showWishlistPeek]
  );

  const spirits = useMemo(() => pool.filter((i) => i.role === 'core-spirit'), [pool]);
  const modifiers = useMemo(
    () => pool.filter((i) => i.role === 'liqueur' || i.role === 'vermouth-aperitif' || i.role === 'core-spirit'),
    [pool]
  );
  const citruses = useMemo(() => pool.filter((i) => i.role === 'citrus'), [pool]);
  const sweeteners = useMemo(
    () => pool.filter((i) => i.role === 'sweetener' && i.id !== 'luxardo-cherries'),
    [pool]
  );
  const toppers = useMemo(() => pool.filter((i) => i.role === 'sparkling'), [pool]);
  const accents = useMemo(() => pool.filter((i) => i.role === 'bitters-accent'), [pool]);

  const telemetry = useMemo(() => analyzeLabDrink(lab, ingredientsMap), [lab, ingredientsMap]);
  const anatomy = useMemo(() => describeDrinkAnatomy(lab, ingredientsMap), [lab, ingredientsMap]);
  const guidedTwists = useMemo(
    () => suggestCodexTwists(lab, activeBar.ingredientIds, ingredientsMap),
    [lab, activeBar.ingredientIds, ingredientsMap]
  );
  const liveHeroPhoto = useMemo(() => {
    const matched = CODEX_RECIPES.find((r) => r.name.toLowerCase() === lab.customName.toLowerCase());
    return matched?.imageUrl || getLabArtwork(lab, matched?.id);
  }, [lab]);

  const secondModVisible = showSecondaryMod || Boolean(lab.secondModifierId);
  const sparklingVisible = showSparklingSlot || template.usesTopper || Boolean(lab.topperId && lab.topperOz > 0);

  const handleSelectTemplate = (tid: RootTemplateId) => {
    const t = TEMPLATE_MAP[tid];
    setLastSwap(null);
    setPreviousLab(null);
    setLab((prev) => ({
      ...prev,
      templateId: tid,
      coreOz: prev.useSplitBase ? Math.max(0.5, t.defaultSlots.coreOz / 2) : t.defaultSlots.coreOz,
      splitOz: prev.useSplitBase ? Math.max(0.5, t.defaultSlots.coreOz / 2) : 0,
      modifierOz: t.usesModifier ? t.defaultSlots.modifierOz : 0,
      modifierId: t.usesModifier
        ? tid === 'martini'
          ? prev.modifierId && ingredientsMap[prev.modifierId]?.role === 'vermouth-aperitif'
            ? prev.modifierId
            : barSet.has('carpano-antica')
            ? 'carpano-antica'
            : 'cocchi-torino'
          : tid === 'sidecar'
          ? 'pf-dry-curacao'
          : prev.modifierId
        : '',
      secondModifierId: '',
      secondModifierOz: 0,
      citrusId: t.usesCitrus ? prev.citrusId || (tid === 'daiquiri' ? 'fresh-lime' : 'fresh-lemon') : '',
      citrusOz: t.usesCitrus ? t.defaultSlots.citrusOz : 0,
      sweetenerId: t.usesSweetener
        ? prev.sweetenerId || (tid === 'old-fashioned' || tid === 'flip' ? 'demerara-syrup' : 'simple-syrup')
        : '',
      sweetenerOz: t.usesSweetener ? t.defaultSlots.sweetenerOz : 0,
      topperId: t.usesTopper
        ? prev.topperId || (barSet.has('brut-champagne') ? 'brut-champagne' : 'kirkland-prosecco')
        : '',
      topperOz: t.usesTopper ? t.defaultSlots.topperOz : 0,
      accentId: t.defaultSlots.accentDashes > 0 ? prev.accentId || 'angostura-bitters' : prev.accentId,
      accentAmount: t.defaultSlots.accentDashes > 0 ? `${t.defaultSlots.accentDashes} dashes` : prev.accentAmount,
      customName: `Untitled ${t.name} Study`,
    }));
  };

  const handleSpinCodex = (lockTemplate?: boolean) => {
    const riff = generateCodexRiff(
      activeBar.ingredientIds,
      lockTemplate ? lab.templateId : undefined,
      ingredientsMap
    );
    setLastSwap(null);
    setPreviousLab(null);
    setLab(riff);
    onNotify?.(`Spun "${riff.customName}" from ${activeBar.name}`);
  };

  const handleSave = () => {
    onSaveCreation(lab, 5);
    setSavedToast(true);
    onNotify?.(`Saved "${lab.customName || 'Untitled Study'}" to ${activeBar.name} House Menu`);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const toggleSeasoningChip = (ing: Ingredient) => {
    const defaultAmt =
      ing.id === 'lucid-absinthe'
        ? 'Glass rinse'
        : ing.id === 'cortas-rose-water'
        ? '3 drops'
        : ing.id === 'saline-solution'
        ? '1 pinch sea salt'
        : '2 dashes';

    applyLabChange((p) => {
      if (p.accentId === ing.id) {
        return { ...p, accentId: p.secondAccentId, accentAmount: p.secondAccentAmount, secondAccentId: '', secondAccentAmount: '' };
      }
      if (p.secondAccentId === ing.id) {
        return { ...p, secondAccentId: '', secondAccentAmount: '' };
      }
      if (!p.accentId) {
        return { ...p, accentId: ing.id, accentAmount: defaultAmt };
      }
      return { ...p, secondAccentId: ing.id, secondAccentAmount: defaultAmt };
    });
  };

  const specLines = useMemo(() => {
    const lines: { id?: string; label: string; amount: string; missing?: boolean }[] = [];
    const add = (id: string, amount: string) => {
      if (!id || !amount) return;
      const ing = ingredientsMap[id];
      if (!ing) return;
      lines.push({ id, label: ing.shortName, amount, missing: !barSet.has(id) });
    };
    if (lab.coreOz > 0) add(lab.coreSpiritId, formatAmount(lab.coreOz, servings, unit));
    if (lab.useSplitBase && lab.splitOz > 0) add(lab.splitSpiritId, formatAmount(lab.splitOz, servings, unit));
    if (lab.modifierOz > 0) add(lab.modifierId, formatAmount(lab.modifierOz, servings, unit));
    if (lab.secondModifierOz > 0) add(lab.secondModifierId, formatAmount(lab.secondModifierOz, servings, unit));
    if (lab.citrusOz > 0) add(lab.citrusId, formatAmount(lab.citrusOz, servings, unit));
    if (lab.sweetenerOz > 0) add(lab.sweetenerId, formatAmount(lab.sweetenerOz, servings, unit));
    if (template.usesTexture) lines.push({ label: 'Whole Egg', amount: `${servings} whole` });
    if (lab.topperOz > 0) add(lab.topperId, formatAmount(lab.topperOz, servings, unit));
    if (lab.accentId && lab.accentAmount) {
      add(lab.accentId, servings > 1 ? `${lab.accentAmount} ×${servings}` : lab.accentAmount);
    }
    if (lab.secondAccentId && lab.secondAccentAmount) {
      add(lab.secondAccentId, servings > 1 ? `${lab.secondAccentAmount} ×${servings}` : lab.secondAccentAmount);
    }
    return lines;
  }, [lab, servings, unit, ingredientsMap, barSet, template.usesTexture]);

  const handleCopySpec = async () => {
    const text = [
      `${lab.customName} (${template.name} · ${servings}×)`,
      `${template.method} · ${template.glassware}`,
      '',
      ...specLines.map((l) => `• ${l.amount} ${l.label}`),
      `• Garnish: ${lab.garnish}`,
      '',
      `Est. ABV: ${telemetry.estimatedAbv}% · ${telemetry.balanceLabel}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedToast(true);
      onNotify?.(`Copied "${lab.customName}" spec`);
      setTimeout(() => setCopiedToast(false), 1800);
    } catch {
      // ignore
    }
  };

  const pickerConfig = useMemo(() => {
    if (pickerTarget === 'core') {
      return {
        title: 'Choose Primary Spirit',
        subtitle: `${activeBar.name}${showWishlistPeek ? ' + Wishlist' : ''}`,
        options: spirits,
        selectedId: lab.coreSpiritId,
        allowNone: false,
        onSelect: (id: string) => applyLabChange((p) => ({ ...p, coreSpiritId: id })),
      };
    }
    if (pickerTarget === 'split') {
      return {
        title: 'Choose Split-Base Partner',
        subtitle: 'Pair a second spirit for layered mid-palate depth',
        options: spirits,
        selectedId: lab.splitSpiritId,
        allowNone: true,
        onSelect: (id: string) =>
          applyLabChange((p) => ({
            ...p,
            splitSpiritId: id,
            useSplitBase: Boolean(id),
            splitOz: id ? Math.max(0.5, p.splitOz || 0.5) : 0,
          })),
      };
    }
    if (pickerTarget === 'modifier') {
      return {
        title: 'Choose Primary Modifier',
        subtitle: 'Liqueurs, Vermouths, Aperitifs, or Accent Spirits',
        options: modifiers,
        selectedId: lab.modifierId,
        allowNone: true,
        onSelect: (id: string) =>
          applyLabChange((p) => ({
            ...p,
            modifierId: id,
            modifierOz: id ? (p.modifierOz > 0 ? p.modifierOz : 0.75) : 0,
          })),
      };
    }
    if (pickerTarget === 'secondModifier') {
      return {
        title: 'Choose Secondary Modifier',
        subtitle: 'Optional ¼–½ oz accent liqueur',
        options: modifiers,
        selectedId: lab.secondModifierId,
        allowNone: true,
        onSelect: (id: string) =>
          applyLabChange((p) => ({
            ...p,
            secondModifierId: id,
            secondModifierOz: id ? (p.secondModifierOz > 0 ? p.secondModifierOz : 0.25) : 0,
          })),
      };
    }
    return null;
  }, [pickerTarget, activeBar.name, showWishlistPeek, spirits, modifiers, lab]);

  return (
    <div className="space-y-5">
      {/* Compact M3 Root Template Bar with Artistic Hover Previews */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {ROOT_TEMPLATES.map((t) => {
            const active = t.id === lab.templateId;
            return (
              <div key={t.id} className="relative group/tpl">
                <button
                  onClick={() => handleSelectTemplate(t.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap border transition cursor-pointer ${
                    active
                      ? 'bg-[#221C15] border-[#D4A253] text-[#F6EFE4] shadow-sm shadow-[#D4A253]/15'
                      : 'bg-[#14110E] border-[#28211A] text-[#9E8F7D] hover:border-[#44382C] hover:text-[#EFE5D7]'
                  }`}
                >
                  <span className="font-serif-display text-sm font-semibold" style={{ color: active ? t.accentColor : '#7E7060' }}>
                    {t.codexNumber}
                  </span>
                  <span>{t.name}</span>
                </button>
                {/* Hover Popover Preview */}
                <div className="hidden group-hover/tpl:block animate-popover pointer-events-none absolute left-0 top-full mt-2 z-40 w-72 p-4 rounded-2xl bg-[#18130F] border border-[#D4A253]/40 shadow-[0_18px_50px_rgba(0,0,0,0.8)]">
                  <div className="flex items-center justify-between">
                    <span className="font-serif-display text-xl font-semibold text-[#F7F0E4]">
                      {t.codexNumber} · {t.name}
                    </span>
                    <span className="text-[9.5px] font-mono-spec uppercase tracking-wider text-[#DFBA76]">
                      {t.method}
                    </span>
                  </div>
                  <p className="font-mono-spec text-[10.5px] text-[#DFBA76] mt-1.5">{t.formula}</p>
                  <p className="text-[11px] text-[#B9AA96] mt-1.5 leading-relaxed">{t.description}</p>
                </div>
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => setShowTemplateGuide((v) => !v)}
            className={`p-2 rounded-full border transition cursor-pointer ${
              showTemplateGuide
                ? 'bg-[#D4A253]/20 border-[#D4A253] text-[#F4D9A0]'
                : 'bg-[#14110E] border-[#28211A] text-[#8E806F] hover:text-[#DFBA76]'
            }`}
            title="Pin template guide"
          >
            <Info className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleSpinCodex(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#191511] hover:bg-[#25201A] border border-[#322921] text-[#DFBA76] text-xs font-medium transition cursor-pointer"
          >
            <Dices className="w-3.5 h-3.5" />
            Riff
          </button>
          <button
            onClick={() => handleSpinCodex(false)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D4A253] hover:bg-[#E0B164] text-[#120F0B] text-xs font-semibold transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Spin Codex
          </button>
        </div>
      </div>

      {/* Progressive Disclosure: Template Guide */}
      {showTemplateGuide && (
        <div className="p-4 rounded-2xl bg-[#16120E] border border-[#D4A253]/35 flex items-start justify-between gap-4">
          <div className="text-xs leading-relaxed text-[#C7B9A7]">
            <span className="text-[#F5EDE2] font-semibold">{template.name} Formula:</span>{' '}
            <span className="font-mono-spec text-[#DFBA76]">{template.formula}</span>
            <p className="mt-1 text-[#9E8F7D]">{template.codexPrinciple}</p>
          </div>
          <button
            onClick={() => setShowTemplateGuide(false)}
            className="text-[#8E806F] hover:text-[#F4ECE0] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main 2-Column Clean Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Streamlined 3-Block Builder */}
        <div className="lg:col-span-7 space-y-4">
          {/* BLOCK 1: SPIRITS & MODIFIERS */}
          <div className="p-5 rounded-3xl bg-[#14110E] border border-[#29221B] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif-display text-lg text-[#F4E6CF] font-semibold">
                The Spirit & Modifier
              </h3>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#8E806F] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showWishlistPeek}
                    onChange={(e) => setShowWishlistPeek(e.target.checked)}
                    className="accent-[#D4A253]"
                  />
                  Wishlist
                </label>
                <button
                  type="button"
                  onClick={() =>
                    applyLabChange((prev) => ({
                      ...prev,
                      useSplitBase: !prev.useSplitBase,
                      splitSpiritId:
                        !prev.useSplitBase && !prev.splitSpiritId
                          ? spirits.find((s) => s.id !== prev.coreSpiritId)?.id ?? ''
                          : prev.splitSpiritId,
                      coreOz: !prev.useSplitBase ? Math.max(0.75, prev.coreOz / 2) : prev.coreOz + prev.splitOz,
                      splitOz: !prev.useSplitBase ? Math.max(0.75, prev.coreOz / 2) : 0,
                    }))
                  }
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                    lab.useSplitBase
                      ? 'bg-[#D4A253]/20 border-[#D4A253] text-[#F1D296]'
                      : 'bg-[#1C1713] border-[#302820] text-[#9E8F7D] hover:text-[#F4ECE0]'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  {lab.useSplitBase ? 'Split-Base On' : '+ Split-Base'}
                </button>
              </div>
            </div>

            {/* Primary Spirit */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-8">
                <BottleSlotCard
                  label="Core Spirit"
                  ingredient={ingredientsMap[lab.coreSpiritId]}
                  placeholder="Choose core spirit…"
                  isWishlist={Boolean(lab.coreSpiritId && !barSet.has(lab.coreSpiritId))}
                  onOpenPicker={() => setPickerTarget('core')}
                  onInspect={() => ingredientsMap[lab.coreSpiritId] && setDossierIngredient(ingredientsMap[lab.coreSpiritId])}
                />
              </div>
              <div className="sm:col-span-4">
                <OzStepper
                  value={lab.coreOz}
                  steps={OZ_STEPS_SPIRIT}
                  onChange={(val) => setLab((p) => ({ ...p, coreOz: val }))}
                />
              </div>
            </div>

            {/* Optional Split-Base */}
            {lab.useSplitBase && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-8">
                  <BottleSlotCard
                    label="Split-Base Partner"
                    ingredient={ingredientsMap[lab.splitSpiritId]}
                    placeholder="Choose second spirit…"
                    isWishlist={Boolean(lab.splitSpiritId && !barSet.has(lab.splitSpiritId))}
                    accentBorder
                    onOpenPicker={() => setPickerTarget('split')}
                    onInspect={() => ingredientsMap[lab.splitSpiritId] && setDossierIngredient(ingredientsMap[lab.splitSpiritId])}
                    onClear={() => setLab((p) => ({ ...p, useSplitBase: false, splitSpiritId: '', splitOz: 0 }))}
                  />
                </div>
                <div className="sm:col-span-4">
                  <OzStepper
                    value={lab.splitOz}
                    steps={OZ_STEPS_SPIRIT}
                    onChange={(val) => setLab((p) => ({ ...p, splitOz: val }))}
                    accent
                  />
                </div>
              </div>
            )}

            {/* Primary Modifier */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-3 border-t border-[#221C16]">
              <div className="sm:col-span-8">
                <BottleSlotCard
                  label="Primary Modifier"
                  ingredient={ingredientsMap[lab.modifierId]}
                  placeholder="Add liqueur or vermouth…"
                  isWishlist={Boolean(lab.modifierId && !barSet.has(lab.modifierId))}
                  onOpenPicker={() => setPickerTarget('modifier')}
                  onInspect={() => ingredientsMap[lab.modifierId] && setDossierIngredient(ingredientsMap[lab.modifierId])}
                  onClear={() => applyLabChange((p) => ({ ...p, modifierId: '', modifierOz: 0 }))}
                />
              </div>
              <div className="sm:col-span-4">
                <OzStepper
                  value={lab.modifierOz}
                  steps={OZ_STEPS_MOD}
                  onChange={(val) => setLab((p) => ({ ...p, modifierOz: val }))}
                />
              </div>
            </div>

            {/* Progressive Disclosure: Secondary Modifier */}
            {secondModVisible ? (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-8">
                  <BottleSlotCard
                    label="Secondary Modifier"
                    ingredient={ingredientsMap[lab.secondModifierId]}
                    placeholder="Optional ¼ oz accent…"
                    isWishlist={Boolean(lab.secondModifierId && !barSet.has(lab.secondModifierId))}
                    onOpenPicker={() => setPickerTarget('secondModifier')}
                    onInspect={() => ingredientsMap[lab.secondModifierId] && setDossierIngredient(ingredientsMap[lab.secondModifierId])}
                    onClear={() => {
                      setShowSecondaryMod(false);
                      applyLabChange((p) => ({ ...p, secondModifierId: '', secondModifierOz: 0 }));
                    }}
                  />
                </div>
                <div className="sm:col-span-4">
                  <OzStepper
                    value={lab.secondModifierOz}
                    steps={OZ_STEPS_MOD}
                    onChange={(val) => setLab((p) => ({ ...p, secondModifierOz: val }))}
                  />
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setShowSecondaryMod(true);
                  setPickerTarget('secondModifier');
                }}
                className="text-[11px] font-medium text-[#9E8F7D] hover:text-[#DFBA76] transition cursor-pointer"
              >
                + Add secondary modifier
              </button>
            )}
          </div>

          {/* BLOCK 2: BALANCE & SEASONING (CRISP SINGLE-LINE M3 CHIPS) */}
          <div className="p-5 rounded-3xl bg-[#14110E] border border-[#29221B] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-lg text-[#F4E6CF] font-semibold">
                Citrus, Sweet & Finish
              </h3>
              {!sparklingVisible && (
                <button
                  type="button"
                  onClick={() => setShowSparklingSlot(true)}
                  className="text-[11px] font-medium text-[#9E8F7D] hover:text-[#DFBA76] transition cursor-pointer"
                >
                  + Add sparkling top
                </button>
              )}
            </div>

            {/* Citrus */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-8 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[#7F7263] w-14 shrink-0">Citrus</span>
                {citruses.map((c) => {
                  const active = lab.citrusId === c.id && lab.citrusOz > 0;
                  return (
                    <div key={c.id} className="relative group/chip">
                      <button
                        type="button"
                        onClick={() =>
                          applyLabChange((p) =>
                            p.citrusId === c.id && p.citrusOz > 0
                              ? { ...p, citrusId: '', citrusOz: 0 }
                              : { ...p, citrusId: c.id, citrusOz: p.citrusOz > 0 ? p.citrusOz : 0.75 }
                          )
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                          active
                            ? 'bg-[#E6B84C]/20 border-[#E6B84C] text-[#F9E09E]'
                            : 'bg-[#1B1713] border-[#2E261E] text-[#A89A88] hover:border-[#4A3D30] hover:text-[#F4ECE0]'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        {c.shortName}
                      </button>
                      <div className="hidden group-hover/chip:block animate-popover pointer-events-none absolute left-0 bottom-full mb-2 z-40 w-60 p-3 rounded-2xl bg-[#18130F] border border-[#E6B84C]/40 shadow-2xl">
                        <div className="text-[11px] font-semibold text-[#F9E09E]">{c.name}</div>
                        <p className="text-[11px] text-[#C7B9A7] mt-1 leading-relaxed">{c.notes}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="sm:col-span-4">
                <OzStepper
                  value={lab.citrusOz}
                  steps={OZ_STEPS_MOD}
                  onChange={(val) =>
                    applyLabChange((p) => ({
                      ...p,
                      citrusOz: val,
                      citrusId: val > 0 ? p.citrusId || citruses[0]?.id || '' : '',
                    }))
                  }
                />
              </div>
            </div>

            {/* Syrup */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center pt-3 border-t border-[#221C16]">
              <div className="sm:col-span-8 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[#7F7263] w-14 shrink-0">Syrup</span>
                {sweeteners.map((s) => {
                  const active = lab.sweetenerId === s.id && lab.sweetenerOz > 0;
                  return (
                    <div key={s.id} className="relative group/chip">
                      <button
                        type="button"
                        onClick={() =>
                          applyLabChange((p) =>
                            p.sweetenerId === s.id && p.sweetenerOz > 0
                              ? { ...p, sweetenerId: '', sweetenerOz: 0 }
                              : { ...p, sweetenerId: s.id, sweetenerOz: p.sweetenerOz > 0 ? p.sweetenerOz : 0.25 }
                          )
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                          active
                            ? 'bg-[#D4A253]/20 border-[#D4A253] text-[#F4D9A0]'
                            : 'bg-[#1B1713] border-[#2E261E] text-[#A89A88] hover:border-[#4A3D30] hover:text-[#F4ECE0]'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        {s.shortName.replace(' Syrup', '')}
                      </button>
                      <div className="hidden group-hover/chip:block animate-popover pointer-events-none absolute left-0 bottom-full mb-2 z-40 w-60 p-3 rounded-2xl bg-[#18130F] border border-[#D4A253]/40 shadow-2xl">
                        <div className="text-[11px] font-semibold text-[#F4D9A0]">{s.name}</div>
                        <p className="text-[11px] text-[#C7B9A7] mt-1 leading-relaxed">{s.notes}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="sm:col-span-4">
                <OzStepper
                  value={lab.sweetenerOz}
                  steps={OZ_STEPS_MOD}
                  onChange={(val) =>
                    applyLabChange((p) => ({
                      ...p,
                      sweetenerOz: val,
                      sweetenerId: val > 0 ? p.sweetenerId || sweeteners[0]?.id || '' : '',
                    }))
                  }
                />
              </div>
            </div>

            {/* Sparkling (Progressive Disclosure) */}
            {sparklingVisible && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center pt-3 border-t border-[#221C16]">
                <div className="sm:col-span-8 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[#7F7263] w-14 shrink-0">Top</span>
                  {toppers.map((t) => {
                    const active = lab.topperId === t.id && lab.topperOz > 0;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        title={CHIP_MICRO_HINTS[t.id]}
                        onClick={() =>
                          applyLabChange((p) =>
                            p.topperId === t.id && p.topperOz > 0
                              ? { ...p, topperId: '', topperOz: 0 }
                              : { ...p, topperId: t.id, topperOz: p.topperOz > 0 ? p.topperOz : 2 }
                          )
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                          active
                            ? 'bg-[#6EA8B8]/20 border-[#6EA8B8] text-[#C6E8F2]'
                            : 'bg-[#1B1713] border-[#2E261E] text-[#A89A88] hover:border-[#4A3D30] hover:text-[#F4ECE0]'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        {t.shortName}
                      </button>
                    );
                  })}
                </div>
                <div className="sm:col-span-4">
                  <OzStepper
                    value={lab.topperOz}
                    steps={OZ_STEPS_TOPPER}
                    onChange={(val) =>
                      applyLabChange((p) => ({
                        ...p,
                        topperOz: val,
                        topperId: val > 0 ? p.topperId || toppers[0]?.id || '' : '',
                      }))
                    }
                  />
                </div>
              </div>
            )}

            {/* Seasoning Chips */}
            <div className="pt-3 border-t border-[#221C16] flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#7F7263] w-14 shrink-0">Accent</span>
              {accents.map((acc) => {
                const isActive = lab.accentId === acc.id || lab.secondAccentId === acc.id;
                return (
                  <div key={acc.id} className="relative group/chip">
                    <button
                      type="button"
                      onClick={() => toggleSeasoningChip(acc)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                        isActive
                          ? 'bg-[#D4A253]/20 border-[#D4A253] text-[#F4D9A0]'
                          : 'bg-[#1B1713] border-[#2E261E] text-[#A89A88] hover:border-[#4A3D30] hover:text-[#F4ECE0]'
                      }`}
                    >
                      {isActive && <Check className="w-3 h-3" />}
                      {acc.shortName.replace(' Bitters', '')}
                    </button>
                    <div className="hidden group-hover/chip:block animate-popover pointer-events-none absolute left-0 bottom-full mb-2 z-40 w-60 p-3 rounded-2xl bg-[#18130F] border border-[#D4A253]/40 shadow-2xl">
                      <div className="text-[11px] font-semibold text-[#F4D9A0]">{acc.name}</div>
                      <p className="text-[11px] text-[#C7B9A7] mt-1 leading-relaxed">{acc.notes}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* COMPACT GUIDED TWIST PILL BAR WITH HOVER PREVIEWS */}
          {guidedTwists.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 px-1">
              <span className="text-[10.5px] uppercase tracking-[0.18em] text-[#8E806F]">
                Try a twist:
              </span>
              {guidedTwists.map((twist) => (
                <div key={twist.id} className="relative group/tw">
                  <button
                    type="button"
                    onClick={() => applyLabChange(twist.apply)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#18140F] hover:bg-[#241E16] border border-[#D4A253]/35 hover:border-[#D4A253] text-[11.5px] font-medium text-[#EED9B3] transition cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-[#D4A253]" />
                    {twist.label}
                  </button>
                  <div className="hidden group-hover/tw:block animate-popover pointer-events-none absolute left-0 bottom-full mb-2 z-40 w-64 p-3 rounded-2xl bg-[#18130F] border border-[#D4A253]/45 shadow-2xl">
                    <div className="text-[10px] font-mono-spec uppercase tracking-wider text-[#D4A253]">
                      Twist Preview
                    </div>
                    <p className="text-[11.5px] text-[#E6D9C7] mt-1 leading-relaxed">{twist.preview}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT: PHOTO-FIRST CANDLELIT POUR CARD */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#1B1612] to-[#110E0B] border border-[#3A3025] shadow-2xl">
            {/* Lush Live-Matched Cocktail Photo Banner */}
            <div className="relative h-56 w-full overflow-hidden">
              <img
                src={liveHeroPhoto}
                alt={lab.customName}
                className="w-full h-full object-cover object-center transition-all duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#16120F] via-[#16120F]/45 to-transparent" />
              <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-full bg-[#120E0B]/80 backdrop-blur-md border border-[#D4A253]/40 text-[10px] font-mono-spec uppercase tracking-[0.18em] text-[#F1D296]">
                  {template.codexNumber} · {template.name}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#120E0B]/80 backdrop-blur-md border border-white/10 text-[10.5px] font-mono-spec text-[#EFE5D7]">
                  {telemetry.estimatedAbv}% ABV
                </span>
              </div>
              <div className="absolute bottom-3.5 left-5 right-5">
                <input
                  type="text"
                  value={lab.customName}
                  onChange={(e) => setLab((p) => ({ ...p, customName: e.target.value }))}
                  className="w-full bg-transparent font-serif-display text-3xl font-semibold text-[#FBF5EC] focus:outline-none border-b border-transparent focus:border-[#D4A253]/60 leading-tight drop-shadow"
                />
                <p className="text-[11.5px] text-[#D8C9B5] mt-0.5">
                  {template.method} · {template.glassware} · <span className="text-[#DFBA76]">{telemetry.balanceLabel}</span>
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6 pt-4 space-y-4">

            {/* Inline Live Swap Insight (Appears ONLY on swap, cleanly dismissible) */}
            {lastSwap && (
              <div className="rounded-2xl bg-[#221B13] border border-[#D4A253]/50 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F6E3BE]">{lastSwap.headline}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {previousLab && (
                      <button
                        type="button"
                        onClick={handleUndoSwap}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#14110E] hover:bg-[#2C241B] text-[10px] text-[#DFBA76] cursor-pointer"
                      >
                        <Undo2 className="w-2.5 h-2.5" /> Undo
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setLastSwap(null)}
                      className="text-[#8E806F] hover:text-[#F4ECE0] cursor-pointer"
                      aria-label="Dismiss insight"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-[11.5px] leading-relaxed text-[#D6C8B4]">{lastSwap.explanation}</p>
                <div className="flex flex-wrap gap-1">
                  {lastSwap.shifts.map((s, i) => (
                    <span
                      key={i}
                      className={`text-[10px] font-mono-spec px-2 py-0.5 rounded-full ${
                        s.tone === 'up'
                          ? 'bg-[#7E9A68]/20 text-[#B9D8A4]'
                          : s.tone === 'down'
                          ? 'bg-[#C57B57]/20 text-[#EAB195]'
                          : 'bg-[#D4A253]/20 text-[#F1D296]'
                      }`}
                    >
                      {s.label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Build Specification + Batch/Unit Pills */}
            <div className="pb-4 border-b border-[#27211A]">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#8E806F]">Spec</span>
                <div className="flex items-center gap-1.5">
                  <div className="inline-flex rounded-full bg-[#110E0B] border border-[#2B231C] p-0.5">
                    {[1, 2, 4, 8].map((n) => (
                      <button
                        key={n}
                        onClick={() => setServings(n)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono-spec transition cursor-pointer ${
                          servings === n ? 'bg-[#D4A253] text-[#120F0B] font-semibold' : 'text-[#8E806F] hover:text-[#F4ECE0]'
                        }`}
                      >
                        {n}×
                      </button>
                    ))}
                  </div>
                  <div className="inline-flex rounded-full bg-[#110E0B] border border-[#2B231C] p-0.5">
                    {(['oz', 'ml'] as const).map((u) => (
                      <button
                        key={u}
                        onClick={() => setUnit(u)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono-spec uppercase transition cursor-pointer ${
                          unit === u ? 'bg-[#2B231B] text-[#DFBA76] font-semibold' : 'text-[#8E806F] hover:text-[#F4ECE0]'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <ul className="space-y-1.5">
                {specLines.map((line, idx) => (
                  <li key={idx} className="flex items-baseline justify-between gap-3 text-sm">
                    {line.id && ingredientsMap[line.id] ? (
                      <button
                        type="button"
                        onClick={() => setDossierIngredient(ingredientsMap[line.id!])}
                        className={`text-left hover:text-[#F4D9A0] underline decoration-dotted decoration-[#D4A253]/35 underline-offset-4 transition cursor-pointer ${
                          line.missing ? 'text-[#E07A5F]' : 'text-[#EAE0D2]'
                        }`}
                        title="Click to open bottle dossier"
                      >
                        {line.label}
                        {line.missing && (
                          <span className="ml-1.5 text-[9.5px] font-mono-spec uppercase px-1.5 py-0.5 rounded-full bg-[#E07A5F]/15 text-[#E07A5F] no-underline inline-block">
                            Wishlist
                          </span>
                        )}
                      </button>
                    ) : (
                      <span className={line.missing ? 'text-[#E07A5F]' : 'text-[#EAE0D2]'}>{line.label}</span>
                    )}
                    <span className="font-mono-spec text-xs text-[#DFBA76] shrink-0">{line.amount}</span>
                  </li>
                ))}
              </ul>

              {servings >= 4 && (
                <p className="mt-2.5 text-[11px] text-[#A7C4A0] bg-[#161D15] border border-[#2C3A29] rounded-xl px-3 py-1.5">
                  Batch water ({servings}×): add{' '}
                  <strong className="font-mono-spec">
                    {formatAmount(telemetry.totalPourOz * (template.dilutionPct / 100), servings, unit)}
                  </strong>{' '}
                  chilled water for ready-to-pour dilution.
                </p>
              )}
            </div>

            {/* M3 Progressive Disclosure Inspector Tabs */}
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[#110E0B] border border-[#272019]">
                {[
                  { id: 'why', label: 'Why It Works' },
                  { id: 'radar', label: 'Flavor Radar' },
                  { id: 'notes', label: 'Notes & Garnish' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setInspectorTab(tab.id as InspectorTab)}
                    className={`py-1.5 rounded-full text-[11px] font-medium transition cursor-pointer ${
                      inspectorTab === tab.id
                        ? 'bg-[#262019] text-[#F4D9A0]'
                        : 'text-[#8E806F] hover:text-[#DFBA76]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {inspectorTab === 'why' && (
                <div className="space-y-2">
                  {anatomy.map((row) => (
                    <div key={row.role} className="text-xs leading-relaxed text-[#C7B9A7] flex gap-2">
                      <span className="font-mono-spec text-[9.5px] uppercase tracking-wider text-[#D4A253] w-16 shrink-0 pt-0.5">
                        {row.role}
                      </span>
                      <span>{row.detail}</span>
                    </div>
                  ))}
                  {telemetry.codexTips[0] && (
                    <div className="pt-2 mt-2 border-t border-[#241E18] flex items-start justify-between gap-2">
                      <p className="text-[11px] text-[#DFBA76]/90 leading-relaxed">
                        {telemetry.codexTips[0]}
                      </p>
                      {lab.modifierId === 'pf-dry-curacao' && lab.citrusOz >= 0.5 && lab.sweetenerOz === 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            applyLabChange((p) => ({ ...p, sweetenerId: 'simple-syrup', sweetenerOz: 0.17 }));
                            onNotify?.('Added 1 tsp Simple Syrup');
                          }}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[#D4A253] text-[#120F0B] shrink-0 cursor-pointer"
                        >
                          <Wand2 className="w-3 h-3" /> +1 tsp
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {inspectorTab === 'radar' && (
                <div className="flex flex-col items-center py-1">
                  <FlavorRadar balance={telemetry.balance} accentColor={template.accentColor} />
                  <p className="text-[11px] font-mono-spec text-[#8E806F]">
                    Pour {telemetry.totalPourOz} oz → {telemetry.finalVolumeOz} oz w/ dilution
                  </p>
                </div>
              )}

              {inspectorTab === 'notes' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#8E806F]">Garnish</span>
                    <input
                      type="text"
                      value={lab.garnish}
                      onChange={(e) => setLab((p) => ({ ...p, garnish: e.target.value }))}
                      className="text-right bg-[#110E0B] border border-[#2B231C] rounded-lg px-2.5 py-1 text-[#EFE5D7] focus:outline-none focus:border-[#D4A253] w-52"
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={lab.tastingNotes}
                    onChange={(e) => setLab((p) => ({ ...p, tastingNotes: e.target.value }))}
                    placeholder="Add tasting notes or tweaks..."
                    className="w-full bg-[#110E0B] border border-[#2B231C] rounded-xl px-3 py-2 text-xs text-[#E8DDD0] placeholder:text-[#6E6254] focus:outline-none focus:border-[#D4A253]"
                  />
                </div>
              )}
            </div>

            {/* Clean Action Bar */}
            <div className="pt-2 flex items-center gap-2">
              <button
                onClick={() => setMakeModeOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#241E18] hover:bg-[#322920] border border-[#D4A253]/45 text-[#F1D296] text-xs font-semibold transition cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Make
              </button>
              <button
                onClick={handleSave}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#D4A253] hover:bg-[#E1B266] text-[#120F0B] text-xs font-semibold transition cursor-pointer"
              >
                {savedToast ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                {savedToast ? 'Saved' : 'Save to Menu'}
              </button>
              <button
                onClick={handleCopySpec}
                className="p-2.5 rounded-full bg-[#1C1713] hover:bg-[#29221B] border border-[#302820] text-[#B9AA96] hover:text-[#DFBA76] transition cursor-pointer"
                title="Copy spec"
              >
                {copiedToast ? <Check className="w-4 h-4 text-[#8BB174]" /> : <Copy className="w-4 h-4" />}
              </button>
                <button
                  onClick={() => handleSelectTemplate(lab.templateId)}
                  className="p-2.5 rounded-full bg-[#1C1713] hover:bg-[#29221B] border border-[#302820] text-[#B9AA96] transition cursor-pointer"
                  title="Reset template"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* M3 Bottle Picker Dialog */}
      {pickerConfig && (
        <BottlePickerDialog
          open={Boolean(pickerTarget)}
          title={pickerConfig.title}
          subtitle={pickerConfig.subtitle}
          options={pickerConfig.options}
          selectedId={pickerConfig.selectedId}
          allowNone={pickerConfig.allowNone}
          barSet={barSet}
          onSelect={pickerConfig.onSelect}
          onClose={() => setPickerTarget(null)}
        />
      )}

      {/* Prep / Make Mode Modal */}
      <MakeModeModal
        open={makeModeOpen}
        onClose={() => setMakeModeOpen(false)}
        lab={lab}
        servings={servings}
        unit={unit}
        ingredientsMap={ingredientsMap}
      />

      {/* Click-to-Explore Bottle Dossier Monograph */}
      <BottleDossierModal
        ingredient={dossierIngredient}
        activeBarIds={activeBar.ingredientIds}
        ingredientsMap={ingredientsMap}
        onClose={() => setDossierIngredient(null)}
        onLoadRecipe={onLoadRecipe}
      />
    </div>
  );
};
