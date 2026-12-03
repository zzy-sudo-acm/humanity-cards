import React from 'react';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import { NEWTON_UR_CRAFT } from './crafts/NewtonURCraft';

export interface CardOpticalProfile {
  /** Weight of micro-diffraction prismatic sheen outside the protected portrait mask */
  diffractionStrength: number;
  /** Weight of the narrow angle-driven mirror specular glaze */
  specularStrength: number;
  /** Weight of warm metallic rim/chassis reflection */
  metalRimStrength: number;
  /** Weight of fine diamond glint pinpoints */
  diamondSparkleStrength: number;
  /** Weight of subtle oil-varnish glaze over the portrait zone (kept clean & color-true) */
  portraitVarnishStrength: number;
  /** Whether angle-gated latent hot-foil engravings are active */
  hasLatentFoil: boolean;
  /** Physical 3D cardstock edge thickness in px (rendered as extruded side walls) */
  thicknessPx: number;
  /** Palette for physical gilded/metallic 3D side walls */
  edgePalette: {
    base: string;
    highlight: string;
    shadow: string;
  };
}

export interface CardCraftRenderContext {
  character: CharacterCardDefinition;
  idSuffix: string;
}

/**
 * Extensible craft specification interface for flagship UR collectible cards.
 * Future UR characters can register their own bespoke foil engraving, latent watermark,
 * metallic frame finish, and optical weighting here without altering CharacterCard3D core.
 */
export interface CharacterCardCraftSpec {
  id: string;
  label: string;
  chassisClassName: string;
  chassisShadow: string;
  backChassisShadow: string;
  optical: CardOpticalProfile;
  /** Renders layered bespoke front metallic engravings (etched base + specular orbit/prism + angle-gated latent manuscript) */
  renderFrontPlate: (ctx: CardCraftRenderContext) => React.ReactNode;
  /** Renders subtle debossed/foil museum seal watermark on the linen back face */
  renderBackWatermark?: (ctx: CardCraftRenderContext) => React.ReactNode;
}

const CRAFT_REGISTRY: Record<string, CharacterCardCraftSpec> = {
  [NEWTON_UR_CRAFT.id]: NEWTON_UR_CRAFT,
};

export function registerCharacterCardCraft(spec: CharacterCardCraftSpec): void {
  CRAFT_REGISTRY[spec.id] = spec;
}

export function resolveCharacterCardCraft(
  character: CharacterCardDefinition
): CharacterCardCraftSpec | null {
  if (!character.cardCraftId) return null;
  return CRAFT_REGISTRY[character.cardCraftId] ?? null;
}
