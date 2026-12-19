import { TEMPLATE_MAP } from '../data/codex';
import { Ingredient, LabState } from '../types';

export interface SwapDelta {
  headline: string;
  slotLabel: string;
  explanation: string;
  shifts: { label: string; tone: 'up' | 'down' | 'neutral' }[];
  proTip?: string;
}

export interface AnatomyRow {
  role: string;
  title: string;
  detail: string;
}

export interface CodexTwist {
  id: string;
  label: string;
  preview: string;
  apply: (lab: LabState) => LabState;
}

export const CHIP_MICRO_HINTS: Record<string, string> = {
  'fresh-lemon': 'Rounder, bright floral acid',
  'fresh-lime': 'Sharper, greener, zesty tartness',
  'simple-syrup': 'Clean, neutral sweetness',
  'demerara-syrup': 'Rich molasses & amber body',
  'cinnamon-syrup': 'Warm autumn baking spice',
  'brut-champagne': 'Bone-dry, chalky fine bubbles',
  'kirkland-prosecco': 'Fruity green-apple sparkle',
  'soda-water': 'Crisp, zero-sugar lift',
  'angostura-bitters': 'Clove & dark spice backbone',
  'fee-orange-bitters': 'Bright candied-orange lift',
  'lucid-absinthe': 'Electric anise & herbal edge',
  'cortas-rose-water': 'Lush damask rose bouquet',
  'saline-solution': 'Cuts bitter, makes fruit pop',
  'peychauds-bitters': 'Floral cherry-anise spice',
};

export function describeSwapChange(
  prev: LabState,
  next: LabState,
  map: Record<string, Ingredient>
): SwapDelta | null {
  // 1. Citrus swap
  if (prev.citrusId !== next.citrusId) {
    const from = map[prev.citrusId];
    const to = map[next.citrusId];
    if (prev.citrusId === 'fresh-lemon' && next.citrusId === 'fresh-lime') {
      return {
        slotLabel: 'Citrus Acid Shift',
        headline: 'Fresh Lemon → Fresh Lime',
        explanation:
          'Swaps lemon’s rounder, mellow citric acidity for lime’s sharper, greener, more aromatic bite. Pulls the drink away from classic Sidecar/Whiskey Sour softness toward a brisk Gimlet or Margarita edge—making rum, gin, and dry curaçao snap.',
        shifts: [
          { label: '+ Tartness', tone: 'up' },
          { label: '+ Green Zest', tone: 'up' },
          { label: '− Mellow Roundness', tone: 'down' },
        ],
        proTip: 'Lime carries more bite than lemon; if the finish feels too sharp, add 1 tsp of syrup to cushion it.',
      };
    }
    if (prev.citrusId === 'fresh-lime' && next.citrusId === 'fresh-lemon') {
      return {
        slotLabel: 'Citrus Acid Shift',
        headline: 'Fresh Lime → Fresh Lemon',
        explanation:
          'Softens the acid profile into brighter, fuller, slightly floral citric brightness. Lemon is gentler on aged brown spirits (Cognac, Calvados, Rye, Bourbon) and lets subtle orchard or oak aromatics shine through.',
        shifts: [
          { label: '+ Roundness', tone: 'up' },
          { label: '+ Spirit Clarity', tone: 'up' },
          { label: '− Sharp Bite', tone: 'down' },
        ],
      };
    }
    if (!from && to) {
      return {
        slotLabel: 'Acid Added',
        headline: `Added ${to.shortName}`,
        explanation:
          to.id === 'fresh-lime'
            ? 'Introduces sharp, zesty tartness that transforms a spirit-forward build into a bright, shaken sour.'
            : 'Introduces structured, sunny citric acidity that cuts sweetness and lifts orchard and botanical aromatics.',
        shifts: [
          { label: '+ Brightness', tone: 'up' },
          { label: '+ Refreshment', tone: 'up' },
          { label: '− Heavy Weight', tone: 'down' },
        ],
      };
    }
    if (from && !to) {
      return {
        slotLabel: 'Acid Removed',
        headline: `Removed ${from.shortName}`,
        explanation:
          'Pulling citrus shifts this out of the Sour/Daisy world toward a silkier, stirred, spirit-forward drink where texture and oak take center stage.',
        shifts: [
          { label: '+ Silky Body', tone: 'up' },
          { label: '+ Spirit-Forward', tone: 'up' },
          { label: '− Acidity', tone: 'down' },
        ],
      };
    }
  }

  // 2. Sweetener swap
  if (prev.sweetenerId !== next.sweetenerId) {
    const from = map[prev.sweetenerId];
    const to = map[next.sweetenerId];
    if (to?.id === 'demerara-syrup') {
      return {
        slotLabel: 'Sweetener Character',
        headline: `${from ? from.shortName : 'None'} → Demerara Syrup (2:1)`,
        explanation:
          'Replaces clean neutral sugar with rich molasses-kissed raw cane syrup. Adds darker caramel depth, velvety mouthfeel, and a fuller mid-palate that anchors aged spirits (Bourbon, Rye, Cognac, Aged Rum, Apple Brandy).',
        shifts: [
          { label: '+ Molasses Depth', tone: 'up' },
          { label: '+ Silky Viscosity', tone: 'up' },
          { label: '− Crisp Neutrality', tone: 'down' },
        ],
        proTip: 'Because 2:1 Demerara is richer than 1:1 simple, you can often use ¼ oz less for the same sweetness.',
      };
    }
    if (to?.id === 'cinnamon-syrup') {
      return {
        slotLabel: 'Spiced Sweetener',
        headline: `${from ? from.shortName : 'None'} → Cinnamon Syrup`,
        explanation:
          'Transforms the sweetening slot into a warm cassia-bark flavor engine. Turns orchard spirits (Calvados, Laird’s BiB, Pear Brandy) and aged rums into spiced autumn-poached territory.',
        shifts: [
          { label: '+ Baking Spice', tone: 'up' },
          { label: '+ Autumn Warmth', tone: 'up' },
          { label: '− Delicate Fruit Pop', tone: 'down' },
        ],
        proTip: 'Cinnamon is heavy—tap "Sea Salt / Saline" in Slot 4 to suppress bitterness and make pear or apple pop ripe.',
      };
    }
    if (to?.id === 'simple-syrup') {
      return {
        slotLabel: 'Clean Sweetener',
        headline: `${from ? from.shortName : 'None'} → Simple Syrup (1:1)`,
        explanation:
          'Dialed back to crystal-clear, flavor-neutral sweetness. Lets delicate floral notes (St-Germain, Plymouth Gin, Pear Brandy, Rose Water) stay crisp and unclouded.',
        shifts: [
          { label: '+ Clean Finish', tone: 'up' },
          { label: '+ Botanical Clarity', tone: 'up' },
          { label: '− Spice/Molasses', tone: 'down' },
        ],
      };
    }
    if (from && !to) {
      return {
        slotLabel: 'Dryer Balance',
        headline: `Removed ${from.shortName}`,
        explanation:
          'Cutting added syrup dries out the finish and leans entirely on your liqueur or vermouth for balance—sharper, leaner, and more bracing.',
        shifts: [
          { label: '+ Dry Finish', tone: 'up' },
          { label: '− Sweetness', tone: 'down' },
        ],
      };
    }
  }

  // 3. Primary Modifier swap
  if (prev.modifierId !== next.modifierId) {
    const from = map[prev.modifierId];
    const to = map[next.modifierId];
    if (to) {
      const pairNotes: Record<string, { text: string; shifts: SwapDelta['shifts']; tip?: string }> = {
        'pf-dry-curacao': {
          text: 'Cognac-based bitter orange peel with toasted baking spice—drier, darker, and more structured than Cointreau. Bridges brown spirits (Calvados, Cognac, Rye) seamlessly.',
          shifts: [
            { label: '+ Toasted Orange', tone: 'up' },
            { label: '+ Dry Structure', tone: 'up' },
            { label: '− Syrupy Sweetness', tone: 'down' },
          ],
          tip: 'In sours with lemon/lime, PF Dry Curaçao loves 1 tsp Simple Syrup to round the dry edge.',
        },
        cointreau: {
          text: 'Crystal-clear, zesty, high-proof triple sec. Brighter and cleaner than Dry Curaçao—lifts citrus and gin/rum aromatics without adding dark oak weight.',
          shifts: [
            { label: '+ Bright Zest', tone: 'up' },
            { label: '+ Crisp Lift', tone: 'up' },
            { label: '− Oak/Spice', tone: 'down' },
          ],
        },
        'grand-marnier': {
          text: 'Lush, caramelized Cognac-orange liqueur. Richer and rounder than Cointreau or Dry Curaçao—gives Sidecars a velvety, dessert-leaning finish.',
          shifts: [
            { label: '+ Lush Richness', tone: 'up' },
            { label: '+ Caramel Orange', tone: 'up' },
          ],
          tip: 'With Grand Marnier, you rarely need extra simple syrup—let fresh lemon balance its richness.',
        },
        benedictine: {
          text: 'Adds 27 Alpine herbs, saffron, and wildflower honey. Deepens stirred drinks (Monte Carlo, Vieux Carré) and brings warming monastic complexity to sours.',
          shifts: [
            { label: '+ Honeyed Spice', tone: 'up' },
            { label: '+ Herbal Complexity', tone: 'up' },
          ],
        },
        'st-germain': {
          text: 'Infuses lush elderflower blossom, lychee, and white pear sweetness. Instantly turns dry spirits floral and approachable—keep to ¼–½ oz so it doesn’t steal the show.',
          shifts: [
            { label: '+ Floral Lift', tone: 'up' },
            { label: '+ Pear/Lychee', tone: 'up' },
          ],
        },
        'luxardo-maraschino': {
          text: 'Dry, nutty, funky marasca cherry-pit liqueur. Adds unmistakable classic-cocktail complexity to Daiquiris, Aviations, and Martinezes.',
          shifts: [
            { label: '+ Nutty Cherry-Pit', tone: 'up' },
            { label: '+ Dry Funk', tone: 'up' },
          ],
        },
        'creme-de-violette': {
          text: 'Paints the glass twilight-violet with intoxicating alpine violet aroma. Keep to ¼ oz or a barspoon so it stays ethereal rather than soapy.',
          shifts: [
            { label: '+ Violet Perfume', tone: 'up' },
            { label: '+ Twilight Hue', tone: 'neutral' },
          ],
        },
        'st-george-nola-coffee': {
          text: 'Dark-roast Ethiopian coffee and French chicory root. Transforms aged rum, cognac, or whiskey into a dry, roasted after-dinner showstopper.',
          shifts: [
            { label: '+ Roasted Coffee', tone: 'up' },
            { label: '+ Chicory Bitter', tone: 'up' },
          ],
        },
        'carpano-antica': {
          text: 'Bold, lush Turin sweet vermouth packed with Madagascar vanilla, dried fig, and wormwood. Commands the room—best paired with high-proof Rye, Bourbon, Appleton 12, or Old Tom Gin.',
          shifts: [
            { label: '+ Vanilla & Fig', tone: 'up' },
            { label: '+ Rich Body', tone: 'up' },
          ],
        },
        'cocchi-torino': {
          text: 'Balanced Piedmontese sweet vermouth with dark cocoa, rhubarb, and baking spice. Slightly less vanilla-heavy than Carpano—the ultimate Manhattan/Vieux Carré team player.',
          shifts: [
            { label: '+ Dark Cocoa', tone: 'up' },
            { label: '+ Spiced Balance', tone: 'up' },
          ],
        },
        'dolin-dry': {
          text: 'Crisp, bone-dry Alpine vermouth with white peach and lemon verbena. Pivots a stirred drink from plush Manhattan richness into razor-clean Martini elegance.',
          shifts: [
            { label: '+ Bone-Dry Crispness', tone: 'up' },
            { label: '− Sweetness', tone: 'down' },
          ],
        },
        'lillet-blanc': {
          text: 'Soft, honeyed Bordeaux aperitif wine with candied orange and gentle quinine. Sweeter and rounder than Dolin Dry—shines in Vespers, Corpse Revivers, and El Presidentes.',
          shifts: [
            { label: '+ Honeyed Citrus', tone: 'up' },
            { label: '+ Soft Roundness', tone: 'up' },
          ],
        },
        campari: {
          text: 'Adds bold, ruby-red Italian bitterness and bitter-orange snap. Transforms sweet vermouth or citrus into a bittersweet aperitivo classic (Negroni, Boulevardier, Jasmine).',
          shifts: [
            { label: '+ Bittersweet Snap', tone: 'up' },
            { label: '+ Ruby Color', tone: 'neutral' },
          ],
        },
      };

      const custom = pairNotes[to.id];
      return {
        slotLabel: 'Modifier Shift',
        headline: `${from ? from.shortName : 'None'} → ${to.shortName}`,
        explanation:
          custom?.text ??
          `Introduces ${to.subCategory.toLowerCase()} character: ${to.notes}`,
        shifts: custom?.shifts ?? [
          { label: `+ ${to.subCategory}`, tone: 'up' },
          { label: '+ Mid-Palate Depth', tone: 'up' },
        ],
        proTip: custom?.tip,
      };
    }
  }

  // 4. Sparkling Topper swap
  if (prev.topperId !== next.topperId) {
    const from = map[prev.topperId];
    const to = map[next.topperId];
    if (to?.id === 'brut-champagne') {
      return {
        slotLabel: 'Effervescence Shift',
        headline: `${from ? from.shortName : 'None'} → Brut Champagne`,
        explanation:
          'Adds bone-dry chalky minerality, brioche depth, and ultra-fine bubbles that lift delicate fruit aromatics without adding extra sugar.',
        shifts: [
          { label: '+ Dry Minerality', tone: 'up' },
          { label: '+ Aromatic Lift', tone: 'up' },
        ],
        proTip: 'Cap at 2 oz (as in The Poached 75) so bubbles lift the cocktail instead of diluting it into a mimosa.',
      };
    }
    if (to?.id === 'kirkland-prosecco') {
      return {
        slotLabel: 'Effervescence Shift',
        headline: `${from ? from.shortName : 'None'} → Asolo Prosecco`,
        explanation:
          'Brings bright green-apple and white-pear fruitiness with softer acidity than Champagne—ideal for spritzes, Calvados, and St-Germain.',
        shifts: [
          { label: '+ Orchard Fruit', tone: 'up' },
          { label: '+ Soft Bubbles', tone: 'up' },
        ],
      };
    }
    if (to?.id === 'soda-water') {
      return {
        slotLabel: 'Effervescence Shift',
        headline: `${from ? from.shortName : 'None'} → Soda Water`,
        explanation:
          'Lengthens the drink with pure, crisp carbonation and zero added sugar or wine flavor—letting your core spirit stay front and center.',
        shifts: [
          { label: '+ Refreshing Length', tone: 'up' },
          { label: '− ABV / Weight', tone: 'down' },
        ],
      };
    }
  }

  // 5. Seasoning / Bitters toggle
  if (prev.accentId !== next.accentId || prev.secondAccentId !== next.secondAccentId) {
    const addedId =
      next.accentId !== prev.accentId && next.accentId && next.accentId !== prev.secondAccentId
        ? next.accentId
        : next.secondAccentId !== prev.secondAccentId && next.secondAccentId
        ? next.secondAccentId
        : '';
    const added = map[addedId];
    if (added) {
      const seasoningExplain: Record<string, { text: string; shifts: SwapDelta['shifts'] }> = {
        'saline-solution': {
          text: 'A tiny pinch of sea salt (or 2 drops saline) suppresses harsh bitterness and makes subtle orchard fruit—especially pear and apple—taste riper and fuller.',
          shifts: [
            { label: '+ Fruit Ripeness', tone: 'up' },
            { label: '− Harsh Bitterness', tone: 'down' },
          ],
        },
        'angostura-bitters': {
          text: 'Acts as the salt-and-pepper spice rack of the cocktail—clove, gentian, and cinnamon bind spirit and sugar together and lengthen the finish.',
          shifts: [
            { label: '+ Clove & Spice', tone: 'up' },
            { label: '+ Finish Length', tone: 'up' },
          ],
        },
        'fee-orange-bitters': {
          text: 'Adds bright, zesty candied-orange top notes that lift Martinis, Old-Fashioneds, and aged spirits without darkening the palate.',
          shifts: [
            { label: '+ Citrus Aromatics', tone: 'up' },
            { label: '+ Bright Nose', tone: 'up' },
          ],
        },
        'lucid-absinthe': {
          text: 'A chilled glass rinse coats the rim with electric anise and wormwood perfume—creating haunting New Orleans depth without overpowering the mid-palate.',
          shifts: [
            { label: '+ Anise Perfume', tone: 'up' },
            { label: '+ Herbal Edge', tone: 'up' },
          ],
        },
        'cortas-rose-water': {
          text: '2–3 drops float an intoxicating damask rose aroma right above the glass—stunning with Raisin Aragh, Gin, or Probitas Rum.',
          shifts: [
            { label: '+ Floral Bouquet', tone: 'up' },
            { label: '+ Levantine Lift', tone: 'up' },
          ],
        },
      };
      const info = seasoningExplain[added.id];
      return {
        slotLabel: 'Seasoning Added',
        headline: `+ ${added.shortName}`,
        explanation: info?.text ?? added.notes,
        shifts: info?.shifts ?? [{ label: '+ Aromatic Finish', tone: 'up' }],
      };
    }
  }

  // 6. Split Base toggled on
  if (!prev.useSplitBase && next.useSplitBase) {
    const core = map[next.coreSpiritId];
    const split = map[next.splitSpiritId];
    return {
      slotLabel: 'Codex Split-Base Technique',
      headline: `Split Base: ${core?.shortName ?? 'Spirit'} + ${split?.shortName ?? 'Partner'}`,
      explanation:
        'A signature Death & Co move: instead of relying on one spirit to do everything, you pair a primary flavor spirit with a second spirit that adds proof, oak spine, or contrasting fruit/botanical resonance.',
      shifts: [
        { label: '+ Layered Complexity', tone: 'up' },
        { label: '+ Mid-Palate Spine', tone: 'up' },
      ],
      proTip: 'Try a 2:1 ratio (1 oz / ½ oz) when you want one spirit to lead while the second quietly holds up the structure.',
    };
  }

  // 7. Primary Spirit swap
  if (prev.coreSpiritId !== next.coreSpiritId) {
    const from = map[prev.coreSpiritId];
    const to = map[next.coreSpiritId];
    if (to) {
      return {
        slotLabel: 'Core Spirit Pivot',
        headline: `${from ? from.shortName : 'Spirit'} → ${to.shortName}`,
        explanation: `Re-centers the entire ${TEMPLATE_MAP[next.templateId].name} template around ${to.subCategory} (${to.abv}% ABV): ${to.notes}`,
        shifts: [
          { label: `${to.abv}% ABV`, tone: to.abv >= 47 ? 'up' : 'neutral' },
          ...(to.tags.slice(0, 2).map((t) => ({ label: `+ ${t}`, tone: 'up' as const }))),
        ],
      };
    }
  }

  return null;
}

export function describeDrinkAnatomy(
  lab: LabState,
  map: Record<string, Ingredient>
): AnatomyRow[] {
  const rows: AnatomyRow[] = [];
  const core = map[lab.coreSpiritId];
  const split = lab.useSplitBase ? map[lab.splitSpiritId] : undefined;
  const mod = map[lab.modifierId];
  const mod2 = map[lab.secondModifierId];
  const citrus = lab.citrusOz > 0 ? map[lab.citrusId] : undefined;
  const sweet = lab.sweetenerOz > 0 ? map[lab.sweetenerId] : undefined;
  const topper = lab.topperOz > 0 ? map[lab.topperId] : undefined;
  const acc1 = map[lab.accentId];
  const acc2 = map[lab.secondAccentId];

  if (core) {
    rows.push({
      role: 'Spine',
      title: split ? `${core.shortName} + ${split.shortName}` : core.shortName,
      detail: split
        ? `${core.shortName} leads the aroma while ${split.shortName} (${split.subCategory}) reinforces body and mid-palate depth.`
        : `Carries the drink’s core identity (${core.subCategory}, ${core.abv}% ABV): ${core.tags.slice(0, 3).join(', ')}.`,
    });
  }

  if (mod || mod2) {
    const names = [mod?.shortName, mod2?.shortName].filter(Boolean).join(' + ');
    rows.push({
      role: 'Modifier',
      title: names,
      detail: mod2
        ? `${mod?.shortName} shapes the primary flavor bridge while ${mod2.shortName} layers a subtle secondary accent.`
        : `${mod?.shortName} (${mod?.subCategory}) bridges the spirit and shapes the finish.`,
    });
  }

  if (citrus || sweet || topper) {
    const gears = [citrus?.shortName, sweet?.shortName, topper?.shortName].filter(Boolean).join(' · ');
    const parts: string[] = [];
    if (citrus) parts.push(CHIP_MICRO_HINTS[citrus.id] || 'fresh acidity');
    if (sweet) parts.push(CHIP_MICRO_HINTS[sweet.id] || 'sweet balance');
    if (topper) parts.push(CHIP_MICRO_HINTS[topper.id] || 'sparkling lift');
    rows.push({
      role: 'Balance',
      title: gears,
      detail: parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('; ') + '.',
    });
  }

  if (acc1 || acc2) {
    const names = [acc1?.shortName, acc2?.shortName].filter(Boolean).join(' + ');
    const parts = [acc1, acc2]
      .filter(Boolean)
      .map((a) => CHIP_MICRO_HINTS[a!.id] || a!.subCategory);
    rows.push({
      role: 'Seasoning',
      title: names,
      detail: parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('; ') + '.',
    });
  }

  return rows;
}

export function suggestCodexTwists(
  lab: LabState,
  availableIds: string[],
  map: Record<string, Ingredient>
): CodexTwist[] {
  const has = (id: string) => availableIds.includes(id);
  const twists: CodexTwist[] = [];

  // 1. Citrus swap twist
  if (lab.citrusId === 'fresh-lemon' && has('fresh-lime')) {
    twists.push({
      id: 'twist-lime',
      label: 'Swap Lemon → Lime',
      preview: 'Sharper, greener tartness — pulls toward Gimlet / Margarita energy',
      apply: (l) => ({ ...l, citrusId: 'fresh-lime', citrusOz: l.citrusOz || 0.75 }),
    });
  } else if (lab.citrusId === 'fresh-lime' && has('fresh-lemon')) {
    twists.push({
      id: 'twist-lemon',
      label: 'Swap Lime → Lemon',
      preview: 'Rounder, floral acidity — gentler on aged brandy & whiskey',
      apply: (l) => ({ ...l, citrusId: 'fresh-lemon', citrusOz: l.citrusOz || 0.75 }),
    });
  }

  // 2. Sweetener twist
  if (lab.sweetenerId !== 'cinnamon-syrup' && has('cinnamon-syrup') && (lab.citrusOz > 0 || lab.templateId === 'old-fashioned')) {
    twists.push({
      id: 'twist-cinnamon',
      label: 'Use Cinnamon Syrup',
      preview: 'Adds warm autumn cassia spice — iconic with apple, pear, or rum',
      apply: (l) => ({ ...l, sweetenerId: 'cinnamon-syrup', sweetenerOz: l.sweetenerOz || 0.5 }),
    });
  } else if (lab.sweetenerId !== 'demerara-syrup' && has('demerara-syrup')) {
    twists.push({
      id: 'twist-demerara',
      label: 'Use 2:1 Demerara Syrup',
      preview: 'Adds molasses depth & silkier body for aged spirits',
      apply: (l) => ({ ...l, sweetenerId: 'demerara-syrup', sweetenerOz: l.sweetenerOz || 0.25 }),
    });
  }

  // 3. Orange Liqueur comparison twist
  if (lab.modifierId === 'pf-dry-curacao' && has('cointreau')) {
    twists.push({
      id: 'twist-cointreau',
      label: 'Swap Curaçao → Cointreau',
      preview: 'Cleaner, brighter, sweeter triple-sec snap vs. toasted cognac spice',
      apply: (l) => ({ ...l, modifierId: 'cointreau' }),
    });
  } else if (lab.modifierId === 'cointreau' && has('pf-dry-curacao')) {
    twists.push({
      id: 'twist-curacao',
      label: 'Swap Cointreau → PF Dry Curaçao',
      preview: 'Drier, richer cognac-backed bitter orange with baking spice',
      apply: (l) => ({ ...l, modifierId: 'pf-dry-curacao' }),
    });
  } else if (lab.modifierId === 'pf-dry-curacao' && has('grand-marnier')) {
    twists.push({
      id: 'twist-gm',
      label: 'Swap Curaçao → Grand Marnier',
      preview: 'Lush, caramelized Cognac-orange richness — rounder finish',
      apply: (l) => ({ ...l, modifierId: 'grand-marnier', sweetenerId: '', sweetenerOz: 0 }),
    });
  }

  // 4. Sea salt / Absinthe / Rose water finishing twist
  if (lab.accentId !== 'saline-solution' && lab.secondAccentId !== 'saline-solution' && has('saline-solution') && lab.citrusOz > 0) {
    twists.push({
      id: 'twist-salt',
      label: '+ Pinch of Sea Salt',
      preview: 'Suppresses bitterness & makes pear, apple, or citrus taste riper',
      apply: (l) =>
        !l.accentId
          ? { ...l, accentId: 'saline-solution', accentAmount: '1 pinch sea salt' }
          : { ...l, secondAccentId: 'saline-solution', secondAccentAmount: '1 pinch sea salt' },
    });
  } else if (lab.accentId !== 'lucid-absinthe' && lab.secondAccentId !== 'lucid-absinthe' && has('lucid-absinthe')) {
    twists.push({
      id: 'twist-absinthe',
      label: '+ Lucid Absinthe Rinse',
      preview: 'Coats the chilled glass with haunting anise & herbal lift',
      apply: (l) =>
        !l.accentId
          ? { ...l, accentId: 'lucid-absinthe', accentAmount: 'Glass rinse' }
          : { ...l, secondAccentId: 'lucid-absinthe', secondAccentAmount: 'Glass rinse' },
    });
  }

  // 5. Split-base twist if not already split
  if (!lab.useSplitBase && has('lairds-bib') && lab.coreSpiritId !== 'lairds-bib') {
    twists.push({
      id: 'twist-split-lairds',
      label: 'Split Base w/ Laird’s 100-Proof',
      preview: 'Adds 100-proof spiced apple oak spine without losing your lead spirit',
      apply: (l) => ({
        ...l,
        useSplitBase: true,
        splitSpiritId: 'lairds-bib',
        coreOz: Math.max(0.75, Math.round((l.coreOz * 0.65) * 4) / 4),
        splitOz: 0.5,
      }),
    });
  }

  // Filter out any twist referencing missing ingredient just in case
  return twists.slice(0, 3).filter((t) => Boolean(t && map));
}
