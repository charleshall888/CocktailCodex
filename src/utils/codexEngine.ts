import { INGREDIENT_MAP } from '../data/ingredients';
import { CODEX_RECIPES, TEMPLATE_MAP } from '../data/codex';
import { CodexRecipe, FlavorProfile, Ingredient, LabState, RootTemplateId } from '../types';

export interface DrinkTelemetry {
  totalPourOz: number;
  finalVolumeOz: number;
  estimatedAbv: number;
  balance: FlavorProfile;
  codexTips: string[];
  balanceLabel: string;
}

export function analyzeLabDrink(lab: LabState, allIngredientsMap: Record<string, Ingredient> = INGREDIENT_MAP): DrinkTelemetry {
  const template = TEMPLATE_MAP[lab.templateId];
  const entries: { ing: Ingredient; oz: number }[] = [];

  const pushIf = (id: string, oz: number) => {
    if (!id || oz <= 0) return;
    const ing = allIngredientsMap[id];
    if (ing) entries.push({ ing, oz });
  };

  pushIf(lab.coreSpiritId, lab.coreOz);
  if (lab.useSplitBase) pushIf(lab.splitSpiritId, lab.splitOz);
  pushIf(lab.modifierId, lab.modifierOz);
  pushIf(lab.secondModifierId, lab.secondModifierOz);
  pushIf(lab.citrusId, lab.citrusOz);
  pushIf(lab.sweetenerId, lab.sweetenerOz);
  pushIf(lab.topperId, lab.topperOz);

  if (template.usesTexture) {
    const egg = allIngredientsMap['whole-egg'];
    if (egg) entries.push({ ing: egg, oz: 1.25 });
  }

  const totalPourOz = entries.reduce((sum, e) => sum + e.oz, 0);
  const pureAlcoholOz = entries.reduce((sum, e) => sum + e.oz * (e.ing.abv / 100), 0);
  const dilutionOz = totalPourOz * (template.dilutionPct / 100);
  const finalVolumeOz = Math.max(0.5, totalPourOz + dilutionOz);
  const estimatedAbv = totalPourOz > 0 ? (pureAlcoholOz / finalVolumeOz) * 100 : 0;

  // Weighted flavor calculation
  const weighted: FlavorProfile = {
    strength: 0,
    sweetness: 0,
    acidity: 0,
    bitterSpice: 0,
    fruitBotanical: 0,
  };

  if (totalPourOz > 0) {
    for (const { ing, oz } of entries) {
      const weight = oz / totalPourOz;
      weighted.strength += ing.flavor.strength * weight;
      weighted.sweetness += ing.flavor.sweetness * weight;
      weighted.acidity += ing.flavor.acidity * weight;
      weighted.bitterSpice += ing.flavor.bitterSpice * weight;
      weighted.fruitBotanical += ing.flavor.fruitBotanical * weight;
    }
  }

  // Boost bitterSpice / fruitBotanical for bitters & rinses
  const accentIds = [lab.accentId, lab.secondAccentId].filter(Boolean);
  for (const aid of accentIds) {
    if (aid === 'angostura-bitters') weighted.bitterSpice = Math.min(10, weighted.bitterSpice + 1.4);
    if (aid === 'fee-orange-bitters') {
      weighted.bitterSpice = Math.min(10, weighted.bitterSpice + 0.8);
      weighted.fruitBotanical = Math.min(10, weighted.fruitBotanical + 0.8);
    }
    if (aid === 'lucid-absinthe') {
      weighted.bitterSpice = Math.min(10, weighted.bitterSpice + 1.5);
      weighted.fruitBotanical = Math.min(10, weighted.fruitBotanical + 1.4);
    }
    if (aid === 'cortas-rose-water') {
      weighted.fruitBotanical = Math.min(10, weighted.fruitBotanical + 2.2);
    }
  }

  // Normalize scales nicely for visual radar
  const balance: FlavorProfile = {
    strength: Math.min(10, Math.round((estimatedAbv / 3.4) * 10) / 10),
    sweetness: Math.min(10, Math.round(weighted.sweetness * 1.45 * 10) / 10),
    acidity: Math.min(10, Math.round(weighted.acidity * 2.1 * 10) / 10),
    bitterSpice: Math.min(10, Math.round(weighted.bitterSpice * 1.25 * 10) / 10),
    fruitBotanical: Math.min(10, Math.round(weighted.fruitBotanical * 1.15 * 10) / 10),
  };

  // Smart Codex Balancing Notes
  const codexTips: string[] = [];
  const core = allIngredientsMap[lab.coreSpiritId];
  const split = lab.useSplitBase ? allIngredientsMap[lab.splitSpiritId] : undefined;
  const mod = allIngredientsMap[lab.modifierId];

  if (core && core.abv >= 50 && template.method === 'Stirred') {
    codexTips.push(
      `${core.shortName} is 100 proof (BiB)—stir an extra 5–7 seconds over large ice so dilution softens the alcohol heat.`
    );
  }

  if (lab.useSplitBase && core && split) {
    codexTips.push(
      `Split-Base Synergy: ${core.shortName} (${lab.coreOz} oz) + ${split.shortName} (${lab.splitOz} oz) creates layered mid-palate complexity in true Death & Co fashion.`
    );
  }

  if (lab.modifierId === 'pf-dry-curacao' && lab.citrusOz >= 0.5 && lab.sweetenerOz === 0) {
    codexTips.push(
      `Pierre Ferrand Dry Curaçao is drier than Cointreau—consider adding 1 tsp (0.17 oz) of Simple Syrup to cushion the fresh citrus.`
    );
  }

  if (accentIds.includes('cortas-rose-water')) {
    codexTips.push(
      `Cortas Rose Water is intensely aromatic—stick to 2–4 drops (or an atomizer mist) so it lifts the bouquet without turning soapy.`
    );
  }

  if (accentIds.includes('lucid-absinthe')) {
    codexTips.push(
      `Lucid Absinthe works best as a chilled glass rinse (swirl ¼ oz and discard) or 3–4 drops so anise frames rather than dominates.`
    );
  }

  if (lab.coreSpiritId === 'berneroy-calvados' && lab.templateId === 'sidecar' && !lab.useSplitBase) {
    codexTips.push(
      `Pro Tip: Try enabling Split Base with ½ oz Laird’s Apple BiB (100 proof) alongside Berneroy VSOP for a punchier, more structured Apple Sidecar.`
    );
  }

  if (lab.coreSpiritId === 'cardenal-mendoza' && lab.sweetenerOz >= 0.5) {
    codexTips.push(
      `Cardenal Mendoza carries natural PX sherry sweetness—keep added syrup light (¼ oz or 1 tsp) to preserve balance.`
    );
  }

  if (template.usesCitrus && lab.citrusOz > 0 && balance.acidity > balance.sweetness + 2.5) {
    codexTips.push(
      `Acid-leaning build: this will drink tart and bracing. Add 1 tsp–¼ oz syrup or liqueur if you prefer a rounder finish.`
    );
  }

  if (codexTips.length === 0) {
    codexTips.push(
      `Classic ${template.name} architecture (${template.method.toLowerCase()}). Express fresh citrus oils over the surface to lock in the aromatics.`
    );
  }

  let balanceLabel = 'Harmonious & Structured';
  if (estimatedAbv >= 28) balanceLabel = 'Spirit-Forward & Contemplative';
  else if (balance.acidity >= 6 && balance.sweetness >= 4.5) balanceLabel = 'Crisp, Bright & Zesty';
  else if (balance.acidity >= 6 && balance.sweetness < 4.5) balanceLabel = 'Tart & Bracing';
  else if (template.id === 'highball') balanceLabel = 'Effervescent & Refreshing';
  else if (template.id === 'flip') balanceLabel = 'Velvety & Decadent';
  else if (balance.bitterSpice >= 6.5) balanceLabel = 'Aromatic & Spice-Driven';

  return {
    totalPourOz: Math.round(totalPourOz * 100) / 100,
    finalVolumeOz: Math.round(finalVolumeOz * 100) / 100,
    estimatedAbv: Math.round(estimatedAbv * 10) / 10,
    balance,
    codexTips,
    balanceLabel,
  };
}

const RIFF_ADJECTIVES = [
  'Velvet',
  'Gilded',
  'Orchard',
  'Midnight',
  'Solera',
  'Atelier',
  'Amber',
  'Chambéry',
  'Manor',
  'Botanical',
  'Autumnal',
  'Crimson',
];

const RIFF_NOUNS: Record<RootTemplateId, string[]> = {
  'old-fashioned': ['Study', 'Nocturne', 'Cask', 'Vespera', 'Reserve'],
  martini: ['Diplomat', 'Salon', 'Cadence', 'Noir', 'Parlor'],
  daiquiri: ['Gimlet', 'Solstice', 'Breeze', 'Prism', 'Sour'],
  sidecar: ['Carriage', 'Chariot', 'Daisy', 'Crusta', 'Orchard'],
  highball: ['Spritz', 'Royale', 'Fizz', 'Atelier', 'Loom'],
  flip: ['Velvet', 'Hearth', 'Custard', 'Fireside', 'Tonic'],
};

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateCodexRiff(
  availableIds: string[],
  templateId?: RootTemplateId,
  allIngredientsMap: Record<string, Ingredient> = INGREDIENT_MAP
): LabState {
  const available = availableIds.map((id) => allIngredientsMap[id]).filter(Boolean);
  const spirits = available.filter((i) => i.role === 'core-spirit');
  const liqueurs = available.filter((i) => i.role === 'liqueur');
  const vermouths = available.filter((i) => i.role === 'vermouth-aperitif');
  const sparklings = available.filter((i) => i.role === 'sparkling');
  const citruses = available.filter((i) => i.role === 'citrus');
  const sweeteners = available.filter((i) => i.role === 'sweetener');
  const accents = available.filter((i) => i.role === 'bitters-accent');

  const chosenTemplate: RootTemplateId =
    templateId ??
    pick<RootTemplateId>(['old-fashioned', 'martini', 'daiquiri', 'sidecar', 'highball', 'flip']);

  const core = spirits.length > 0 ? pick(spirits) : allIngredientsMap['rittenhouse-rye'];
  const otherSpirits = spirits.filter((s) => s.id !== core.id);
  const useSplitBase = otherSpirits.length > 0 && Math.random() > 0.45;
  const split = useSplitBase ? pick(otherSpirits) : undefined;

  const adj = pick(RIFF_ADJECTIVES);
  const noun = pick(RIFF_NOUNS[chosenTemplate]);
  const customName = `${adj} ${noun}`;

  const baseState: LabState = {
    templateId: chosenTemplate,
    coreSpiritId: core.id,
    coreOz: useSplitBase ? 1 : 2,
    useSplitBase,
    splitSpiritId: split?.id ?? '',
    splitOz: useSplitBase ? 1 : 0,
    modifierId: '',
    modifierOz: 0,
    secondModifierId: '',
    secondModifierOz: 0,
    citrusId: '',
    citrusOz: 0,
    sweetenerId: '',
    sweetenerOz: 0,
    topperId: '',
    topperOz: 0,
    accentId: '',
    accentAmount: '',
    secondAccentId: '',
    secondAccentAmount: '',
    garnish: 'Expressed citrus twist',
    customName,
    tastingNotes: `Codex-generated ${chosenTemplate} riff highlighting ${core.shortName}${split ? ` & ${split.shortName}` : ''}.`,
  };

  if (chosenTemplate === 'old-fashioned') {
    const useLiqueur = liqueurs.length > 0 && Math.random() > 0.4;
    if (useLiqueur) {
      baseState.modifierId = pick(liqueurs).id;
      baseState.modifierOz = 0.25;
      baseState.sweetenerId = sweeteners[0]?.id ?? '';
      baseState.sweetenerOz = 0.17;
    } else {
      baseState.sweetenerId = (sweeteners.find((s) => s.id === 'demerara-syrup') ?? sweeteners[0])?.id ?? '';
      baseState.sweetenerOz = 0.25;
    }
    const bit = accents.find((a) => a.id === 'angostura-bitters') ?? accents[0];
    if (bit) {
      baseState.accentId = bit.id;
      baseState.accentAmount = bit.id === 'lucid-absinthe' ? 'Glass rinse' : '2 dashes';
    }
    baseState.garnish = 'Expressed orange peel';
  } else if (chosenTemplate === 'martini') {
    if (vermouths.length > 0) {
      baseState.modifierId = pick(vermouths).id;
      baseState.modifierOz = 0.75;
    }
    if (liqueurs.length > 0 && Math.random() > 0.45) {
      baseState.secondModifierId = pick(liqueurs).id;
      baseState.secondModifierOz = 0.25;
    }
    if (accents.length > 0) {
      const bit = pick(accents.filter((a) => a.id !== 'cortas-rose-water'));
      if (bit) {
        baseState.accentId = bit.id;
        baseState.accentAmount = bit.id === 'lucid-absinthe' ? 'Glass rinse' : '2 dashes';
      }
    }
    baseState.garnish = 'Expressed lemon twist';
  } else if (chosenTemplate === 'daiquiri') {
    baseState.coreOz = useSplitBase ? 1 : 2;
    baseState.splitOz = useSplitBase ? 1 : 0;
    if (citruses.length > 0) {
      baseState.citrusId = pick(citruses).id;
      baseState.citrusOz = 0.75;
    }
    if (sweeteners.length > 0) {
      baseState.sweetenerId = pick(sweeteners).id;
      baseState.sweetenerOz = 0.75;
    }
    if (liqueurs.length > 0 && Math.random() > 0.5) {
      baseState.modifierId = pick(liqueurs).id;
      baseState.modifierOz = 0.25;
      baseState.sweetenerOz = 0.5;
    }
    if (accents.length > 0 && Math.random() > 0.5) {
      const acc = pick(accents);
      baseState.accentId = acc.id;
      baseState.accentAmount = acc.id === 'cortas-rose-water' ? '3 drops' : acc.id === 'lucid-absinthe' ? 'Glass rinse' : '2 dashes';
    }
    baseState.garnish = baseState.citrusId === 'fresh-lime' ? 'Fresh lime wheel' : 'Expressed lemon twist';
  } else if (chosenTemplate === 'sidecar') {
    baseState.coreOz = useSplitBase ? 1 : 1.5;
    baseState.splitOz = useSplitBase ? 0.5 : 0;
    if (liqueurs.length > 0) {
      const liq = pick(liqueurs);
      baseState.modifierId = liq.id;
      baseState.modifierOz = 1;
      if (liq.id === 'pf-dry-curacao' && sweeteners.length > 0) {
        baseState.sweetenerId = sweeteners[0].id;
        baseState.sweetenerOz = 0.17;
      }
    }
    if (citruses.length > 0) {
      baseState.citrusId = pick(citruses).id;
      baseState.citrusOz = 0.75;
    }
    if (accents.length > 0 && Math.random() > 0.6) {
      const acc = pick(accents);
      baseState.accentId = acc.id;
      baseState.accentAmount = acc.id === 'cortas-rose-water' ? '3 drops' : acc.id === 'lucid-absinthe' ? 'Glass rinse' : '1 dash';
    }
    baseState.garnish = 'Expressed orange twist';
  } else if (chosenTemplate === 'highball') {
    baseState.coreOz = useSplitBase ? 0.75 : 1.5;
    baseState.splitOz = useSplitBase ? 0.75 : 0;
    if (liqueurs.length > 0) {
      baseState.modifierId = pick(liqueurs).id;
      baseState.modifierOz = 0.5;
    }
    if (citruses.length > 0) {
      baseState.citrusId = pick(citruses).id;
      baseState.citrusOz = 0.5;
    }
    if (sparklings.length > 0) {
      baseState.topperId = pick(sparklings).id;
      baseState.topperOz = 3;
    }
    baseState.garnish = 'Long citrus ribbon';
  } else if (chosenTemplate === 'flip') {
    baseState.coreOz = useSplitBase ? 1 : 1.75;
    baseState.splitOz = useSplitBase ? 0.75 : 0;
    if (liqueurs.length > 0) {
      baseState.modifierId = pick(liqueurs).id;
      baseState.modifierOz = 0.25;
    }
    if (sweeteners.length > 0) {
      baseState.sweetenerId = (sweeteners.find((s) => s.id === 'demerara-syrup') ?? sweeteners[0]).id;
      baseState.sweetenerOz = 0.5;
    }
    baseState.accentId = 'angostura-bitters';
    baseState.accentAmount = '2 dashes';
    baseState.garnish = 'Freshly grated nutmeg';
  }

  return baseState;
}

export interface BottleUnlockImpact {
  ingredient: Ingredient;
  unlockedRecipes: CodexRecipe[];
}

export function computeNextBottleUnlocks(
  activeBarIds: string[],
  allIngredientsMap: Record<string, Ingredient> = INGREDIENT_MAP
): BottleUnlockImpact[] {
  const barSet = new Set(activeBarIds);
  const unlockMap = new Map<string, CodexRecipe[]>();

  for (const recipe of CODEX_RECIPES) {
    const missing = recipe.ingredients
      .filter((l) => !l.optional && !barSet.has(l.ingredientId))
      .map((l) => l.ingredientId);

    if (missing.length === 1) {
      const id = missing[0];
      const list = unlockMap.get(id) ?? [];
      list.push(recipe);
      unlockMap.set(id, list);
    }
  }

  return Array.from(unlockMap.entries())
    .map(([id, unlockedRecipes]) => ({
      ingredient: allIngredientsMap[id],
      unlockedRecipes,
    }))
    .filter((entry) => Boolean(entry.ingredient))
    .sort((a, b) => b.unlockedRecipes.length - a.unlockedRecipes.length);
}

export interface PrepPlan {
  timerSeconds: number;
  timerLabel: string;
  steps: string[];
}

export function buildPrepPlan(
  lab: LabState,
  allIngredientsMap: Record<string, Ingredient> = INGREDIENT_MAP
): PrepPlan {
  const template = TEMPLATE_MAP[lab.templateId];
  const hasSparkling = Boolean(lab.topperId && lab.topperOz > 0);
  const hasAbsinthe = lab.accentId === 'lucid-absinthe' || lab.secondAccentId === 'lucid-absinthe';
  const hasCitrus = Boolean(lab.citrusId && lab.citrusOz > 0);
  const isHighProof =
    (allIngredientsMap[lab.coreSpiritId]?.abv ?? 0) >= 50 ||
    (lab.useSplitBase && (allIngredientsMap[lab.splitSpiritId]?.abv ?? 0) >= 50);

  const steps: string[] = [];

  if (hasSparkling || template.glassware.toLowerCase().includes('coupe') || template.glassware.toLowerCase().includes('nick')) {
    steps.push(
      `Chill your ${template.glassware} in the freezer for 5+ minutes (or fill with ice water while building).`
    );
  }

  if (hasAbsinthe) {
    steps.push('Add ¼ oz Lucid Absinthe to the chilled glass, swirl to coat the interior, and discard excess.');
  }

  if (template.id === 'flip') {
    steps.push('Combine all ingredients (including 1 whole egg) in a shaker WITHOUT ice and dry-shake hard for 12 seconds to emulsify.');
    steps.push('Add plenty of fresh ice and wet-shake vigorously for 15 seconds until frothy and ice-cold.');
    steps.push(`Double-strain through a fine mesh sieve into your ${template.glassware}.`);
    steps.push(`Finish with ${lab.garnish || 'freshly grated nutmeg'} over the velvety foam.`);
    return { timerSeconds: 15, timerLabel: 'Wet Shake', steps };
  }

  if (template.method === 'Stirred') {
    const stirSecs = isHighProof ? 30 : 25;
    steps.push('Combine all spirits, modifiers, and bitters in a mixing glass filled two-thirds with large, dense ice cubes.');
    steps.push(`Stir smoothly for ${stirSecs} seconds until silky, well-chilled, and properly diluted.`);
    steps.push(`Strain via a Julep strainer into your ${template.glassware}${template.ice === 'Single Large Cube' ? ' over a single clear block cube' : ''}.`);
    steps.push(`Garnish with ${lab.garnish || 'expressed citrus peel'}.`);
    return { timerSeconds: stirSecs, timerLabel: 'Stir over Ice', steps };
  }

  if (hasSparkling && hasCitrus) {
    const topperName = allIngredientsMap[lab.topperId]?.shortName ?? 'sparkling wine';
    steps.push(`Combine all non-sparkling ingredients in a shaker tin with cold ice (hold the ${topperName}!).`);
    steps.push('Shake vigorously for 12 seconds to chill and aerate the sour base.');
    steps.push(`Fine-strain through a mesh sieve into your chilled ${template.glassware}.`);
    steps.push(`Slowly pour ${lab.topperOz} oz cold ${topperName} over the top to preserve fine bubbles.`);
    steps.push(`Finish with ${lab.garnish || 'expressed citrus peel'}.`);
    return { timerSeconds: 12, timerLabel: 'Vigorous Shake', steps };
  }

  if (hasSparkling) {
    const topperName = allIngredientsMap[lab.topperId]?.shortName ?? 'soda';
    steps.push(`Fill a chilled ${template.glassware} with clear ice spears or large cubes.`);
    steps.push('Pour spirit and modifiers over ice, give 2 gentle turns to chill.');
    steps.push(`Top slowly with ${lab.topperOz} oz ice-cold ${topperName} and lift once with a barspoon.`);
    steps.push(`Garnish with ${lab.garnish || 'citrus twist'}.`);
    return { timerSeconds: 10, timerLabel: 'Chill & Build', steps };
  }

  // Standard Shaken (Sidecar / Daiquiri)
  steps.push('Combine all ingredients in a shaker tin and fill generously with cold, cracked ice.');
  steps.push('Shake hard and rhythmically for 12–14 seconds until the tin frosts over.');
  steps.push(`Double-strain through a Hawthorne + fine mesh sieve into your chilled ${template.glassware}.`);
  steps.push(`Garnish with ${lab.garnish || 'expressed citrus twist'}.`);
  return { timerSeconds: 12, timerLabel: 'Vigorous Shake', steps };
}

export function formatAmount(oz: number, servings: number, unit: 'oz' | 'ml'): string {
  const scaled = oz * servings;
  if (scaled <= 0) return '';
  if (unit === 'ml') {
    const ml = Math.round(scaled * 29.5735);
    return `${ml} ml`;
  }
  if (servings === 1 && Math.abs(scaled - 0.17) < 0.03) return '1 tsp';
  const rounded = Math.round(scaled * 100) / 100;
  if (Math.abs(rounded - 0.25) < 0.02) return '¼ oz';
  if (Math.abs(rounded - 0.5) < 0.02) return '½ oz';
  if (Math.abs(rounded - 0.75) < 0.02) return '¾ oz';
  if (Math.abs(rounded - 1.25) < 0.02) return '1¼ oz';
  if (Math.abs(rounded - 1.5) < 0.02) return '1½ oz';
  if (Math.abs(rounded - 1.75) < 0.02) return '1¾ oz';
  return `${rounded} oz`;
}

