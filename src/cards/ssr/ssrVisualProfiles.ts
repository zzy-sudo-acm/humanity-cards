import type { CharacterCardDefinition } from '../../data/charactersSchema';

export type SsrDomainTemplate = 'math' | 'science' | 'arts' | 'history';

export type SsrBgPattern =
  | 'grid-geo'
  | 'polar-orbit'
  | 'canvas-weave'
  | 'archival-map'
  | 'ink-wash'
  | 'manuscript-lines';

export type SsrMotifId =
  // Math & Computing (8)
  | 'gauss-bell'
  | 'leibniz-integral'
  | 'euler-identity'
  | 'archimedes-lever'
  | 'riemann-zeta'
  | 'vonneumann-bus'
  | 'shannon-entropy'
  | 'alkhwarizmi-algebra'
  // Natural Science (11)
  | 'galileo-telescope'
  | 'curie-radium'
  | 'bohr-quantum'
  | 'maxwell-emwave'
  | 'faraday-field'
  | 'copernicus-heliocentric'
  | 'lavoisier-balance'
  | 'pasteur-flask'
  | 'planck-blackbody'
  | 'mendel-punnett'
  | 'mendeleev-periodic'
  // Literature & Arts (8)
  | 'vangogh-starry'
  | 'mozart-allegro'
  | 'beethoven-fate'
  | 'michelangelo-sistine'
  | 'dante-spheres'
  | 'homer-lyre'
  | 'tolstoy-comet'
  | 'picasso-cubism'
  // History & Thought (8)
  | 'socrates-athens'
  | 'laozi-dao'
  | 'kant-starry-sky'
  | 'adamsmith-compass'
  | 'luther-rose'
  | 'alexander-vergina'
  | 'napoleon-laurel'
  | 'cailun-paper';

export interface SsrVisualPalette {
  /** Deepest chassis shadow & vignette hue */
  deep: string;
  /** Primary character & museum chassis signature color */
  primary: string;
  /** Secondary trim / complementary metal tone */
  secondary: string;
  /** Bright metallic / foil accent hue */
  accent: string;
  /** Light crisp engraving ink on dark recessed plate */
  inkLight: string;
  /** Subtle warm museum archival paper color for card back */
  paperTint: string;
  /** High-contrast accent ink on light card back */
  backAccent: string;
}

export interface SsrCharacterVisualProfile {
  characterId: string;
  domain: SsrDomainTemplate;
  themeTitle: string;
  archiveStamp: string;
  motifId: SsrMotifId;
  bgPattern: SsrBgPattern;
  palette: SsrVisualPalette;
  /** Three short archival/mathematical/literary lines unveiled on grazing tilt (holo & gilded) */
  latentLines: [string, string, string];
  /** Clean short engraved inscription above bottom nameplate */
  engravedCaption: string;
  reveal: {
    epigraph: string;
    symbols: string[];
    glowHex: string;
    secondaryHex: string;
  };
}

export interface SsrDomainTemplateMeta {
  domain: SsrDomainTemplate;
  label: string;
  english: string;
  chamberGradient: string;
  defaultSymbols: string[];
}

export const SSR_DOMAIN_META: Record<SsrDomainTemplate, SsrDomainTemplateMeta> = {
  math: {
    domain: 'math',
    label: '数学与计算机',
    english: 'HALL OF AXIOM & COMPUTATION',
    chamberGradient:
      'radial-gradient(ellipse 72% 62% at 50% 46%, rgba(22, 46, 82, 0.94) 0%, rgba(9, 15, 28, 0.98) 62%, #050811 100%)',
    defaultSymbols: ['∑', '∫', 'π', 'ζ', '01', '∞'],
  },
  science: {
    domain: 'science',
    label: '自然科学',
    english: 'HALL OF NATURAL PHILOSOPHY',
    chamberGradient:
      'radial-gradient(ellipse 72% 62% at 50% 46%, rgba(20, 56, 62, 0.94) 0%, rgba(8, 17, 24, 0.98) 62%, #04090e 100%)',
    defaultSymbols: ['Δ', 'λ', 'hν', '∇', 'Ω', '⊕'],
  },
  arts: {
    domain: 'arts',
    label: '文学与艺术',
    english: 'HALL OF MUSES & MASTERWORKS',
    chamberGradient:
      'radial-gradient(ellipse 72% 62% at 50% 46%, rgba(68, 28, 30, 0.94) 0%, rgba(22, 12, 13, 0.98) 62%, #0b0607 100%)',
    defaultSymbols: ['♪', '✦', '§', '♩', '❖', '❧'],
  },
  history: {
    domain: 'history',
    label: '历史与思想',
    english: 'HALL OF THOUGHT & CHRONICLE',
    chamberGradient:
      'radial-gradient(ellipse 72% 62% at 50% 46%, rgba(56, 42, 24, 0.94) 0%, rgba(19, 15, 11, 0.98) 62%, #090705 100%)',
    defaultSymbols: ['道', 'Φ', 'I', 'V', 'X', '❖'],
  },
};

/**
 * Curated individual visual, optical, motif & reveal profiles for all 35 SSR Hall-of-Fame figures.
 * Reuses the 4 domain templates while giving every single character unmistakable visual identity.
 */
export const SSR_VISUAL_PROFILES: Record<string, SsrCharacterVisualProfile> = {
  // =========================================================================
  // DOMAIN 1: MATH & COMPUTING (8 SSR)
  // =========================================================================
  'CHAR-008': {
    characterId: 'CHAR-008',
    domain: 'math',
    themeTitle: '数学王子',
    archiveStamp: 'GÖTTINGEN · PAUCA SED MATURA',
    motifId: 'gauss-bell',
    bgPattern: 'grid-geo',
    palette: {
      deep: '#101c30',
      primary: '#244573',
      secondary: '#7a8ea8',
      accent: '#e2c275',
      inkLight: '#f6e9c8',
      paperTint: '#f4f2eb',
      backAccent: '#254a7a',
    },
    latentLines: ['DISQUISITIONES ARITHMETICAE', 'a ≡ b (mod m) · 17-GON', 'κ = K₁ · K₂ · THEOREMA EGREGIUM'],
    engravedCaption: 'e^(−x²/2) · PAUCA SED MATURA',
    reveal: {
      epigraph: '少而精——自数论至曲面曲率的理性王冠',
      symbols: ['≡', '∑', 'π', '∫', '17', 'κ'],
      glowHex: '#e2c275',
      secondaryHex: '#7ebce8',
    },
  },
  'CHAR-004': {
    characterId: 'CHAR-004',
    domain: 'math',
    themeTitle: '万物皆可算',
    archiveStamp: 'HANNOVER · CALCULEMUS 1684',
    motifId: 'leibniz-integral',
    bgPattern: 'grid-geo',
    palette: {
      deep: '#191b2e',
      primary: '#3d3e6e',
      secondary: '#918060',
      accent: '#ebd08a',
      inkLight: '#f8edd0',
      paperTint: '#f5f1e6',
      backAccent: '#463f78',
    },
    latentLines: ['NOVA METHODUS · MDCLXXXIV', 'EXPLICATION DE L’ARITHMÉTIQUE', '0101 · ∫ y dx = F(x)'],
    engravedCaption: '∫ f(x) dx · 010101',
    reveal: {
      epigraph: '以积分符号与二进制，为未来三百年的演算奠基',
      symbols: ['∫', 'dx', '0', '1', '∂', '∞'],
      glowHex: '#ebd08a',
      secondaryHex: '#9aa8f0',
    },
  },
  'CHAR-010': {
    characterId: 'CHAR-010',
    domain: 'math',
    themeTitle: '上帝公式',
    archiveStamp: 'BASEL · ST. PETERSBURG · 1748',
    motifId: 'euler-identity',
    bgPattern: 'polar-orbit',
    palette: {
      deep: '#0e2436',
      primary: '#1f5373',
      secondary: '#769cb5',
      accent: '#8fe0ee',
      inkLight: '#ecf7fa',
      paperTint: '#f2f5f4',
      backAccent: '#1b5a7a',
    },
    latentLines: ['INTRODUCTIO IN ANALYSIN', 'V − E + F = 2 · KÖNIGSBERG', 'e^(iθ) = cos θ + i sin θ'],
    engravedCaption: 'e^(iπ) + 1 = 0 · V−E+F=2',
    reveal: {
      epigraph: '五个数学常数归于一式，七座古桥化作拓扑序章',
      symbols: ['e', 'i', 'π', '∑', 'f(x)', 'γ'],
      glowHex: '#8fe0ee',
      secondaryHex: '#e6ca7d',
    },
  },
  'CHAR-030': {
    characterId: 'CHAR-030',
    domain: 'math',
    themeTitle: '撬动世界的支点',
    archiveStamp: 'SYRACUSE · c. 250 BCE',
    motifId: 'archimedes-lever',
    bgPattern: 'grid-geo',
    palette: {
      deep: '#241a10',
      primary: '#6e4722',
      secondary: '#967c50',
      accent: '#ebc875',
      inkLight: '#faf0d4',
      paperTint: '#f7f1e3',
      backAccent: '#7d4e1e',
    },
    latentLines: ['ΠΕΡΙ ΣΦΑΙΡΑΣ ΚΑΙ ΚΥΛΙΝΔΡΟΥ', '223/71 < π < 22/7', 'r = a + bθ · ΕΥΡΗΚΑ'],
    engravedCaption: 'V_球 = ⅔ V_柱 · π ≈ 22/7',
    reveal: {
      epigraph: '以杠杆、螺线与穷竭法，在古典时代触碰微积分黎明',
      symbols: ['π', '△', 'r', 'θ', '⅔', 'Φ'],
      glowHex: '#ebc875',
      secondaryHex: '#c98848',
    },
  },
  'CHAR-031': {
    characterId: 'CHAR-031',
    domain: 'math',
    themeTitle: '素数的隐秘秩序',
    archiveStamp: 'GÖTTINGEN · ZETA 1859',
    motifId: 'riemann-zeta',
    bgPattern: 'grid-geo',
    palette: {
      deep: '#0e1529',
      primary: '#263869',
      secondary: '#6b7ea8',
      accent: '#9cc4ff',
      inkLight: '#ebf2ff',
      paperTint: '#f2f3f7',
      backAccent: '#2b4078',
    },
    latentLines: ['ÜBER DIE ANZAHL DER PRIMZAHLEN', 'Re(s) = 1/2 · CRITICAL LINE', 'ds² = ∑ g_ij dxⁱ dxʲ'],
    engravedCaption: 'ζ(s) = ∑ n⁻ˢ · Re(s) = ½',
    reveal: {
      epigraph: '在复平面的临界线上，倾听无穷素数的隐秘乐章',
      symbols: ['ζ(s)', '½', '∞', '∑', 'g_ij', 'ℂ'],
      glowHex: '#9cc4ff',
      secondaryHex: '#d9c0ff',
    },
  },
  'CHAR-032': {
    characterId: 'CHAR-032',
    domain: 'math',
    themeTitle: '机器的灵魂',
    archiveStamp: 'PRINCETON · EDVAC 1945',
    motifId: 'vonneumann-bus',
    bgPattern: 'grid-geo',
    palette: {
      deep: '#121a24',
      primary: '#2c4257',
      secondary: '#768c9e',
      accent: '#d9be78',
      inkLight: '#eef4f8',
      paperTint: '#f2f4f5',
      backAccent: '#2b4761',
    },
    latentLines: ['FIRST DRAFT REPORT ON EDVAC', 'STORED-PROGRAM ARCHITECTURE', 'MINIMAX · CELLULAR AUTOMATA'],
    engravedCaption: 'CPU ⇄ MEM · EDVAC 1945',
    reveal: {
      epigraph: '以存储程序架构，为硅基世界赋予可编程的灵魂',
      symbols: ['ALU', 'MEM', '01', 'BUS', 'I/O', '∑'],
      glowHex: '#d9be78',
      secondaryHex: '#7cc6e8',
    },
  },
  'CHAR-033': {
    characterId: 'CHAR-033',
    domain: 'math',
    themeTitle: '信息的熵',
    archiveStamp: 'BELL LABS · BIT 1948',
    motifId: 'shannon-entropy',
    bgPattern: 'grid-geo',
    palette: {
      deep: '#0c2224',
      primary: '#1d5457',
      secondary: '#6a9694',
      accent: '#7ce8cf',
      inkLight: '#e9faf6',
      paperTint: '#f0f5f3',
      backAccent: '#185c5e',
    },
    latentLines: ['MATHEMATICAL THEORY OF COMM.', 'C = B · log₂(1 + S/N)', '0 / 1 · BOOLEAN SWITCHING'],
    engravedCaption: 'H(X) = −∑ pᵢ log₂ pᵢ · BIT',
    reveal: {
      epigraph: '以一比特为尺，丈量噪声与秩序之间的宇宙信息熵',
      symbols: ['BIT', 'H(X)', '0', '1', 'log₂', 'S/N'],
      glowHex: '#7ce8cf',
      secondaryHex: '#e6c47a',
    },
  },
  'CHAR-034': {
    characterId: 'CHAR-034',
    domain: 'math',
    themeTitle: '算法的黎明',
    archiveStamp: 'BAGHDAD · HOUSE OF WISDOM c. 820',
    motifId: 'alkhwarizmi-algebra',
    bgPattern: 'polar-orbit',
    palette: {
      deep: '#102236',
      primary: '#1d4c73',
      secondary: '#a38446',
      accent: '#f0cc75',
      inkLight: '#faf2da',
      paperTint: '#f6f2e7',
      backAccent: '#1f547d',
    },
    latentLines: ['AL-JABR WAL-MUQABALA · c. 820', 'ALGORITMI DE NUMERO INDORUM', 'x² + 10x = 39 → x = 3'],
    engravedCaption: 'AL-JABR · x² + 10x = 39',
    reveal: {
      epigraph: '从智慧宫的还原与对消，照亮代数与算法的千年长路',
      symbols: ['x²', '0', '9', '◇', '≡', '∑'],
      glowHex: '#f0cc75',
      secondaryHex: '#5cc8d9',
    },
  },

  // =========================================================================
  // DOMAIN 2: NATURAL SCIENCE (11 SSR)
  // =========================================================================
  'CHAR-005': {
    characterId: 'CHAR-005',
    domain: 'science',
    themeTitle: '望远镜破壁',
    archiveStamp: 'PADUA · SIDEREUS NUNCIUS 1610',
    motifId: 'galileo-telescope',
    bgPattern: 'polar-orbit',
    palette: {
      deep: '#101c2e',
      primary: '#23446b',
      secondary: '#8f7b52',
      accent: '#e8cb7e',
      inkLight: '#f7efd7',
      paperTint: '#f5f2ea',
      backAccent: '#254c78',
    },
    latentLines: ['SIDEREUS NUNCIUS · MDCX', 'IO · EUROPA · GANYMEDE · CALLISTO', 'EPPUR SI MUOVE · s = ½gt²'],
    engravedCaption: 's = ½gt² · JOVIAN MOONS',
    reveal: {
      epigraph: '当黄铜镜筒望向木星四卫，旧天球的穹顶应声而裂',
      symbols: ['☽', '♃', 't²', 'g', '°', '✦'],
      glowHex: '#e8cb7e',
      secondaryHex: '#84c8f2',
    },
  },
  'CHAR-006': {
    characterId: 'CHAR-006',
    domain: 'science',
    themeTitle: '幽蓝镭光',
    archiveStamp: 'PARIS · 88Ra · 1898 / 1911',
    motifId: 'curie-radium',
    bgPattern: 'polar-orbit',
    palette: {
      deep: '#0c1f2c',
      primary: '#1b4d63',
      secondary: '#628a9c',
      accent: '#7de6f5',
      inkLight: '#e8f9fc',
      paperTint: '#f1f5f6',
      backAccent: '#17546e',
    },
    latentLines: ['POLONIUM 84 · RADIUM 88', 'NOBEL PHYSICS 1903 · CHEM 1911', 'N(t) = N₀ · e^(−λt)'],
    engravedCaption: '88Ra · 84Po · RADIOACTIVITY',
    reveal: {
      epigraph: '在暗室沥青铀矿的微茫蓝光里，开启原子核时代',
      symbols: ['Ra', 'Po', 'α', 'β', 'γ', 'λ'],
      glowHex: '#7de6f5',
      secondaryHex: '#d9c484',
    },
  },
  'CHAR-009': {
    characterId: 'CHAR-009',
    domain: 'science',
    themeTitle: '量子互补',
    archiveStamp: 'COPENHAGEN · ΔE = hν · 1913',
    motifId: 'bohr-quantum',
    bgPattern: 'polar-orbit',
    palette: {
      deep: '#131930',
      primary: '#2c3d75',
      secondary: '#7688b5',
      accent: '#a2c6ff',
      inkLight: '#eef3ff',
      paperTint: '#f3f4f8',
      backAccent: '#2e417d',
    },
    latentLines: ['ON THE CONSTITUTION OF ATOMS', 'L = nħ · ΔE = E₂ − E₁ = hν', 'CONTRARIA SUNT COMPLEMENTA'],
    engravedCaption: 'ΔE = hν · COPENHAGEN 1913',
    reveal: {
      epigraph: '定态轨道与量子跃迁之间，对立面彼此互补成真',
      symbols: ['hν', 'ħ', 'ΔE', 'n', 'ψ', '☯'],
      glowHex: '#a2c6ff',
      secondaryHex: '#e8ca80',
    },
  },
  'CHAR-035': {
    characterId: 'CHAR-035',
    domain: 'science',
    themeTitle: '光与电磁的统一',
    archiveStamp: 'CAMBRIDGE · MAXWELL EQ. 1865',
    motifId: 'maxwell-emwave',
    bgPattern: 'grid-geo',
    palette: {
      deep: '#0f1b33',
      primary: '#21427a',
      secondary: '#967b4b',
      accent: '#7fd4f7',
      inkLight: '#eef6fc',
      paperTint: '#f2f4f7',
      backAccent: '#204582',
    },
    latentLines: ['∇·E = ρ/ε₀ · ∇·B = 0', '∇×E = −∂B/∂t · ∇×B = μ₀J+μ₀ε₀∂E/∂t', 'c = 1 / √(μ₀ε₀)'],
    engravedCaption: '∇×E = −∂B/∂t · c = 1/√(μ₀ε₀)',
    reveal: {
      epigraph: '四组微分方程，将电、磁与万丈光明统归同一乐章',
      symbols: ['∇×E', '∇×B', 'c', 'λ', 'μ₀', 'ε₀'],
      glowHex: '#7fd4f7',
      secondaryHex: '#f0c975',
    },
  },
  'CHAR-036': {
    characterId: 'CHAR-036',
    domain: 'science',
    themeTitle: '无形的力场',
    archiveStamp: 'ROYAL INSTITUTION · 1831',
    motifId: 'faraday-field',
    bgPattern: 'polar-orbit',
    palette: {
      deep: '#24170e',
      primary: '#6e4020',
      secondary: '#9e7a48',
      accent: '#f0bd6e',
      inkLight: '#fcf0d9',
      paperTint: '#f7f2e8',
      backAccent: '#7a461e',
    },
    latentLines: ['EXPERIMENTAL RESEARCHES · 1831', 'ELECTROMAGNETIC INDUCTION', 'ℰ = −dΦ_B / dt · LINES OF FORCE'],
    engravedCaption: 'ℰ = −dΦ_B/dt · INDUCTION 1831',
    reveal: {
      epigraph: '铁屑勾勒出无形磁力线，铜线圈摇动起电气纪元',
      symbols: ['Φ', 'B', 'ℰ', '⊗', '⊙', 'Ω'],
      glowHex: '#f0bd6e',
      secondaryHex: '#87c4e8',
    },
  },
  'CHAR-037': {
    characterId: 'CHAR-037',
    domain: 'science',
    themeTitle: '日心之下',
    archiveStamp: 'FROMBORK · DE REVOLUTIONIBUS 1543',
    motifId: 'copernicus-heliocentric',
    bgPattern: 'polar-orbit',
    palette: {
      deep: '#261414',
      primary: '#6e2b27',
      secondary: '#9e7d45',
      accent: '#f2ca74',
      inkLight: '#fcf2d9',
      paperTint: '#f7f1e6',
      backAccent: '#7d2f28',
    },
    latentLines: ['DE REVOLUTIONIBUS ORBIUM', 'IN MEDIO OMNIUM RESIDET SOL', 'NORIMBERGAE · MDXLIII'],
    engravedCaption: 'SOL IN MEDIO · 1543',
    reveal: {
      epigraph: '移地球于行轨道，令太阳端坐群星殿堂之中枢',
      symbols: ['☉', '♁', '☿', '♀', '♂', '♃'],
      glowHex: '#f2ca74',
      secondaryHex: '#d97b54',
    },
  },
  'CHAR-038': {
    characterId: 'CHAR-038',
    domain: 'science',
    themeTitle: '物质的守恒',
    archiveStamp: 'PARIS · TRAITÉ DE CHIMIE 1789',
    motifId: 'lavoisier-balance',
    bgPattern: 'grid-geo',
    palette: {
      deep: '#142126',
      primary: '#2c4f57',
      secondary: '#998256',
      accent: '#e6ca82',
      inkLight: '#f6f0de',
      paperTint: '#f4f3ec',
      backAccent: '#28525c',
    },
    latentLines: ['TRAITÉ ÉLÉMENTAIRE DE CHIMIE', 'OXYGÈNE · HYDROGÈNE · 1789', '∑ m_前 = ∑ m_后'],
    engravedCaption: '∑ m_前 = ∑ m_后 · O₂ 1789',
    reveal: {
      epigraph: '精密天平终结燃素旧说，质量守恒立下现代化学法度',
      symbols: ['O₂', 'H₂', 'Δ', '⚖', '∑m', '≡'],
      glowHex: '#e6ca82',
      secondaryHex: '#7cc7c4',
    },
  },
  'CHAR-039': {
    characterId: 'CHAR-039',
    domain: 'science',
    themeTitle: '微观世界的战争',
    archiveStamp: 'INSTITUT PASTEUR · 1861 / 1885',
    motifId: 'pasteur-flask',
    bgPattern: 'polar-orbit',
    palette: {
      deep: '#0e241f',
      primary: '#20574a',
      secondary: '#769c8f',
      accent: '#8de3c4',
      inkLight: '#ecfaf4',
      paperTint: '#f1f5f2',
      backAccent: '#1c594b',
    },
    latentLines: ['GERM THEORY OF DISEASE', 'SWAN-NECK STERILE EXPERIMENT', 'PASTEURIZATION · VACCINES'],
    engravedCaption: 'SWAN-NECK FLASK · 1861',
    reveal: {
      epigraph: '一只鹅颈曲瓶揭破自然发生论，为人类筑起免疫长城',
      symbols: ['◎', '☤', 'L/D', 'µm', '✦', '⊕'],
      glowHex: '#8de3c4',
      secondaryHex: '#dce0a8',
    },
  },
  'CHAR-040': {
    characterId: 'CHAR-040',
    domain: 'science',
    themeTitle: '量子的黎明',
    archiveStamp: 'BERLIN · QUANTA 1900',
    motifId: 'planck-blackbody',
    bgPattern: 'grid-geo',
    palette: {
      deep: '#121824',
      primary: '#2b3b57',
      secondary: '#8f7d60',
      accent: '#f0c470',
      inkLight: '#f7f0de',
      paperTint: '#f3f2ed',
      backAccent: '#2e4163',
    },
    latentLines: ['BLACK-BODY RADIATION · 1900', 'h = 6.62607015 × 10⁻³⁴ J·s', 'E = n · hν · QUANTUM DAWN'],
    engravedCaption: 'E = hν · h = 6.626×10⁻³⁴',
    reveal: {
      epigraph: '一纸黑体辐射假说，悄然推开二十世纪量子世界的大门',
      symbols: ['h', 'ν', 'E', 'k_B', 'λ', 'n'],
      glowHex: '#f0c470',
      secondaryHex: '#8db4e8',
    },
  },
  'CHAR-041': {
    characterId: 'CHAR-041',
    domain: 'science',
    themeTitle: '生命的密码',
    archiveStamp: 'BRNO ABBEY · 3:1 · 1865',
    motifId: 'mendel-punnett',
    bgPattern: 'grid-geo',
    palette: {
      deep: '#122417',
      primary: '#2b5735',
      secondary: '#8c8356',
      accent: '#b8e08a',
      inkLight: '#f2f7e9',
      paperTint: '#f3f5ee',
      backAccent: '#2a5935',
    },
    latentLines: ['VERSUCHE ÜBER PFLANZEN-HYBRIDEN', 'LAW OF SEGREGATION · 3 : 1', 'AA · Aa · aA · aa · F₂'],
    engravedCaption: 'Aa × Aa → 3 : 1 · BRNO 1865',
    reveal: {
      epigraph: '八年两万八千株豌豆田间，破译生命世代相传的统计密码',
      symbols: ['AA', 'Aa', 'aa', '3:1', 'F₁', 'F₂'],
      glowHex: '#b8e08a',
      secondaryHex: '#e6cf84',
    },
  },
  'CHAR-042': {
    characterId: 'CHAR-042',
    domain: 'science',
    themeTitle: '元素的秩序',
    archiveStamp: 'ST. PETERSBURG · PERIODIC LAW 1869',
    motifId: 'mendeleev-periodic',
    bgPattern: 'grid-geo',
    palette: {
      deep: '#1c1824',
      primary: '#423859',
      secondary: '#967c4f',
      accent: '#ebc978',
      inkLight: '#f8f0d8',
      paperTint: '#f5f2ec',
      backAccent: '#4b3e69',
    },
    latentLines: ['PERIODIC SYSTEM OF ELEMENTS', 'EKA-ALUMINUM · EKA-SILICON [?]', '1 H · 6 C · 31 Ga · 32 Ge'],
    engravedCaption: 'PERIODIC LAW · [ ? ] 1869',
    reveal: {
      epigraph: '为尚未发现的元素留出空位，以周期律编织万物图谱',
      symbols: ['H', 'C', 'O', 'Ga', 'Ge', '[?]'],
      glowHex: '#ebc978',
      secondaryHex: '#a594d9',
    },
  },

  // =========================================================================
  // DOMAIN 3: LITERATURE & ARTS (8 SSR)
  // =========================================================================
  'CHAR-012': {
    characterId: 'CHAR-012',
    domain: 'arts',
    themeTitle: '旋转星夜',
    archiveStamp: 'SAINT-RÉMY · STARRY NIGHT 1889',
    motifId: 'vangogh-starry',
    bgPattern: 'canvas-weave',
    palette: {
      deep: '#0e1a30',
      primary: '#1f4478',
      secondary: '#b38d38',
      accent: '#f7d560',
      inkLight: '#fcf4d2',
      paperTint: '#f6f2e4',
      backAccent: '#1f4980',
    },
    latentLines: ['DE STERRENNACHT · MDCCCLXXXIX', 'ARLES · LES TOURNESOLS', 'VINCENT · 1888–1890'],
    engravedCaption: '★ THE STARRY NIGHT · 1889',
    reveal: {
      epigraph: '在普罗旺斯炽热的星旋与厚涂笔触中，点燃永不熄灭的夜空',
      symbols: ['★', '✦', '☾', '✺', '〰', '✧'],
      glowHex: '#f7d560',
      secondaryHex: '#6ab0f2',
    },
  },
  'CHAR-014': {
    characterId: 'CHAR-014',
    domain: 'arts',
    themeTitle: '纯粹旋律',
    archiveStamp: 'SALZBURG · VIENNA · KV. 626',
    motifId: 'mozart-allegro',
    bgPattern: 'manuscript-lines',
    palette: {
      deep: '#24141d',
      primary: '#632844',
      secondary: '#a3834b',
      accent: '#f2d084',
      inkLight: '#fcf3dc',
      paperTint: '#f7f2e8',
      backAccent: '#702b4b',
    },
    latentLines: ['EINE KLEINE NACHTMUSIK · KV 525', 'DIE ZAUBERFLÖTE · REQUIEM', 'ALLEGRO CON SPIRITO'],
    engravedCaption: '♪ ALLEGRO · KV. 525 / 626',
    reveal: {
      epigraph: '清澈如泉的古典旋律，在维也纳烛影间流淌不朽天光',
      symbols: ['♪', '♫', '♯', '♭', '♩', '✦'],
      glowHex: '#f2d084',
      secondaryHex: '#d98ca8',
    },
  },
  'CHAR-043': {
    characterId: 'CHAR-043',
    domain: 'arts',
    themeTitle: '命运的交响',
    archiveStamp: 'VIENNA · OP. 67 · SYMPHONY NO. 5',
    motifId: 'beethoven-fate',
    bgPattern: 'manuscript-lines',
    palette: {
      deep: '#1f1012',
      primary: '#631d22',
      secondary: '#9c783f',
      accent: '#f0c167',
      inkLight: '#faf0d7',
      paperTint: '#f6efe4',
      backAccent: '#782228',
    },
    latentLines: ['SINFONIE NR. 5 C-MOLL · OP. 67', 'G · G · G · E♭ · FATE MOTIF', 'AN DIE FREUDE · OP. 125'],
    engravedCaption: 'G-G-G-E♭ · OP. 67 C-MINOR',
    reveal: {
      epigraph: '三短一长的命运叩门声，从寂静深渊奏响欢乐颂的曙光',
      symbols: ['♪', '♫', '♩', 'ff', '♭', '♯'],
      glowHex: '#f0c167',
      secondaryHex: '#d45a4c',
    },
  },
  'CHAR-044': {
    characterId: 'CHAR-044',
    domain: 'arts',
    themeTitle: '创世纪',
    archiveStamp: 'FLORENCE · ROME · SISTINA 1508',
    motifId: 'michelangelo-sistine',
    bgPattern: 'canvas-weave',
    palette: {
      deep: '#241913',
      primary: '#6e4530',
      secondary: '#a38968',
      accent: '#ecd09b',
      inkLight: '#faf3e4',
      paperTint: '#f7f2e7',
      backAccent: '#75462c',
    },
    latentLines: ['CAPPELLA SISTINA · MDVIII–MDXII', 'DAVID · PIETÀ · CARRARA MARBLE', 'NON HA L’OTTIMO ARTISTA'],
    engravedCaption: 'CAPPELLA SISTINA · 1508',
    reveal: {
      epigraph: '以凿刀自卡拉拉大理石解放灵魂，在西斯廷穹顶绘就创世',
      symbols: ['❖', '△', '✦', 'I', 'V', 'X'],
      glowHex: '#ecd09b',
      secondaryHex: '#c97e59',
    },
  },
  'CHAR-045': {
    characterId: 'CHAR-045',
    domain: 'arts',
    themeTitle: '穿越地狱与天堂',
    archiveStamp: 'FIRENZE · DIVINA COMMEDIA c. 1320',
    motifId: 'dante-spheres',
    bgPattern: 'manuscript-lines',
    palette: {
      deep: '#260f11',
      primary: '#781d22',
      secondary: '#a8803d',
      accent: '#f5cc74',
      inkLight: '#fcf2d9',
      paperTint: '#f7f0e4',
      backAccent: '#821f24',
    },
    latentLines: ['INFERNO · PURGATORIO · PARADISO', 'TERZA RIMA · CANTI C', 'L’AMOR CHE MOVE IL SOLE'],
    engravedCaption: 'DIVINA COMMEDIA · 1320',
    reveal: {
      epigraph: '穿越幽暗密林与九重天穹，终见群星为爱而运转',
      symbols: ['IX', '✦', '☉', '§', '❦', '✧'],
      glowHex: '#f5cc74',
      secondaryHex: '#cf483c',
    },
  },
  'CHAR-046': {
    characterId: 'CHAR-046',
    domain: 'arts',
    themeTitle: '英雄的史诗',
    archiveStamp: 'IONIA · AEGEAN · VIII c. BCE',
    motifId: 'homer-lyre',
    bgPattern: 'archival-map',
    palette: {
      deep: '#1d1712',
      primary: '#5e3c24',
      secondary: '#406582',
      accent: '#e6c278',
      inkLight: '#f8eed8',
      paperTint: '#f6f1e5',
      backAccent: '#6b4223',
    },
    latentLines: ['ΜΗΝΙΝ ΑΕΙΔΕ ΘΕΑ · ΙΛΙΑΣ', 'ΑΝΔΡΑ ΜΟΙ ΕΝΝΕΠΕ · ΟΔΥΣΣΕΙΑ', 'DACTYLIC HEXAMETER'],
    engravedCaption: 'ΙΛΙΑΣ · ΟΔΥΣΣΕΙΑ · VIII c. BCE',
    reveal: {
      epigraph: '拨响爱琴海青铜七弦琴，吟唱特洛伊与归乡的英雄史诗',
      symbols: ['Ω', 'Α', 'Ψ', '≈', '✦', 'Λ'],
      glowHex: '#e6c278',
      secondaryHex: '#73a9cf',
    },
  },
  'CHAR-047': {
    characterId: 'CHAR-047',
    domain: 'arts',
    themeTitle: '战争与和平',
    archiveStamp: 'YASNAYA POLYANA · 1869',
    motifId: 'tolstoy-comet',
    bgPattern: 'manuscript-lines',
    palette: {
      deep: '#181e17',
      primary: '#3d4d3a',
      secondary: '#8c694a',
      accent: '#e8cb84',
      inkLight: '#f6efdc',
      paperTint: '#f4f2e9',
      backAccent: '#3d5239',
    },
    latentLines: ['ВОЙНА И МИР · 1869', 'АННА КАРЕНИНА · 1878', 'GREAT COMET OF 1812'],
    engravedCaption: 'ВОЙНА И МИР · 1869',
    reveal: {
      epigraph: '在辽阔俄国大地的彗星与烽烟之下，写尽人间悲欢与良知',
      symbols: ['☄', '§', '✦', 'I', 'IV', '❧'],
      glowHex: '#e8cb84',
      secondaryHex: '#94ad88',
    },
  },
  'CHAR-048': {
    characterId: 'CHAR-048',
    domain: 'arts',
    themeTitle: '破碎的现实',
    archiveStamp: 'MÁLAGA · PARIS · CUBISM 1907',
    motifId: 'picasso-cubism',
    bgPattern: 'canvas-weave',
    palette: {
      deep: '#101b2b',
      primary: '#23446b',
      secondary: '#9e5c3b',
      accent: '#e8bd74',
      inkLight: '#f5efe2',
      paperTint: '#f4f2ec',
      backAccent: '#234973',
    },
    latentLines: ['BLUE PERIOD · ROSE PERIOD', 'LES DEMOISELLES · 1907', 'GUERNICA · MULTI-PERSPECTIVE'],
    engravedCaption: 'CUBISM · MULTI-VIEW 1907',
    reveal: {
      epigraph: '打碎单一透视的画框，以立体几何重构现代视觉艺术',
      symbols: ['◇', '△', '▢', '◐', '✦', '∥'],
      glowHex: '#e8bd74',
      secondaryHex: '#6fa9de',
    },
  },

  // =========================================================================
  // DOMAIN 4: HISTORY & THOUGHT (8 SSR)
  // =========================================================================
  'CHAR-017': {
    characterId: 'CHAR-017',
    domain: 'history',
    themeTitle: '灵魂牛虻',
    archiveStamp: 'ATHENS · AGORA · 399 BCE',
    motifId: 'socrates-athens',
    bgPattern: 'archival-map',
    palette: {
      deep: '#1d1c19',
      primary: '#4f4a3f',
      secondary: '#96835c',
      accent: '#ebd296',
      inkLight: '#f8f2e2',
      paperTint: '#f6f2e8',
      backAccent: '#5c523e',
    },
    latentLines: ['ΓΝΩΘΙ ΣΕΑΥΤΟΝ · KNOW THYSELF', 'ELENCHUS · MAIEUTICS', 'APOLOGIA · 399 BCE'],
    engravedCaption: 'ΓΝΩΘΙ ΣΕΑΥΤΟΝ · ATHENS',
    reveal: {
      epigraph: '漫步雅典广场以诘问唤醒理性，以生命守护独立思辨',
      symbols: ['Φ', 'Ω', 'Σ', '?', '✦', 'Λ'],
      glowHex: '#ebd296',
      secondaryHex: '#a3b8c9',
    },
  },
  'CHAR-049': {
    characterId: 'CHAR-049',
    domain: 'history',
    themeTitle: '道法自然',
    archiveStamp: '函谷关 · 道德经五千言',
    motifId: 'laozi-dao',
    bgPattern: 'ink-wash',
    palette: {
      deep: '#141c1a',
      primary: '#2e4742',
      secondary: '#8f866a',
      accent: '#dfd2a6',
      inkLight: '#f5f2e4',
      paperTint: '#f3f2ea',
      backAccent: '#2f524a',
    },
    latentLines: ['道可道 · 非常道 · 名可名 · 非常名', '上善若水 · 水善利万物而不争', '人法地 · 地法天 · 天法道 · 道法自然'],
    engravedCaption: '道德经 · 道法自然',
    reveal: {
      epigraph: '青牛出函谷，五千玄言化作山水云气与东方哲思长河',
      symbols: ['道', '玄', '水', '无', '☯', '云'],
      glowHex: '#dfd2a6',
      secondaryHex: '#7eb5a6',
    },
  },
  'CHAR-050': {
    characterId: 'CHAR-050',
    domain: 'history',
    themeTitle: '头顶的星空',
    archiveStamp: 'KÖNIGSBERG · KRITIK 1781 / 1788',
    motifId: 'kant-starry-sky',
    bgPattern: 'polar-orbit',
    palette: {
      deep: '#0e1629',
      primary: '#223863',
      secondary: '#877d66',
      accent: '#ebd18a',
      inkLight: '#f7f1de',
      paperTint: '#f3f3ee',
      backAccent: '#243c6b',
    },
    latentLines: ['KRITIK DER REINEN VERNUNFT', 'SAPERE AUDE · AUFKLÄRUNG', 'DER BESTIRNTE HIMMEL ÜBER MIR'],
    engravedCaption: 'SAPERE AUDE · 1781 / 1788',
    reveal: {
      epigraph: '仰望头顶璀璨星空，反求内心永恒不移的道德律令',
      symbols: ['✦', '★', '⚖', 'Φ', '✧', '°'],
      glowHex: '#ebd18a',
      secondaryHex: '#88b2eb',
    },
  },
  'CHAR-051': {
    characterId: 'CHAR-051',
    domain: 'history',
    themeTitle: '看不见的手',
    archiveStamp: 'EDINBURGH · WEALTH OF NATIONS 1776',
    motifId: 'adamsmith-compass',
    bgPattern: 'archival-map',
    palette: {
      deep: '#102119',
      primary: '#244d3b',
      secondary: '#997f4c',
      accent: '#e8c674',
      inkLight: '#f7f0db',
      paperTint: '#f3f4ec',
      backAccent: '#23523d',
    },
    latentLines: ['THE WEALTH OF NATIONS · 1776', 'THEORY OF MORAL SENTIMENTS', 'DIVISION OF LABOUR · EXCHANGE'],
    engravedCaption: 'WEALTH OF NATIONS · 1776',
    reveal: {
      epigraph: '分工协作与自由贸易之网，勾勒现代政治经济学的经纬',
      symbols: ['⚖', '◎', 'N', 'E', 'W', 'S'],
      glowHex: '#e8c674',
      secondaryHex: '#6ec49c',
    },
  },
  'CHAR-052': {
    characterId: 'CHAR-052',
    domain: 'history',
    themeTitle: '信仰的裂变',
    archiveStamp: 'WITTENBERG · XCV THESES 1517',
    motifId: 'luther-rose',
    bgPattern: 'manuscript-lines',
    palette: {
      deep: '#241216',
      primary: '#5e232c',
      secondary: '#877865',
      accent: '#e6c278',
      inkLight: '#f7efe0',
      paperTint: '#f6f1e8',
      backAccent: '#69252f',
    },
    latentLines: ['DISPUTATIO PRO DECLARATIONE', 'WITTENBERG · XXXI OCT. MDXVII', 'DEUTSCHE BIBEL · 1522'],
    engravedCaption: 'XCV THESES · WITTENBERG 1517',
    reveal: {
      epigraph: '维滕贝格九十五条论纲，借活字印刷掀起近代思想巨浪',
      symbols: ['XCV', '✠', '§', '✦', 'MDXVII', '❖'],
      glowHex: '#e6c278',
      secondaryHex: '#c7646c',
    },
  },
  'CHAR-053': {
    characterId: 'CHAR-053',
    domain: 'history',
    themeTitle: '世界的边界',
    archiveStamp: 'PELLA · ALEXANDRIA · 336–323 BCE',
    motifId: 'alexander-vergina',
    bgPattern: 'archival-map',
    palette: {
      deep: '#261410',
      primary: '#6e2c1e',
      secondary: '#a38243',
      accent: '#f5cc6c',
      inkLight: '#fcf2d7',
      paperTint: '#f7f1e4',
      backAccent: '#7d3320',
    },
    latentLines: ['ΑΛΕΞΑΝΔΡΟΣ Ο ΜΕΓΑΣ · 336 BCE', 'HELLENISTIC OIKUMENE', 'PELLA → BABYLON → INDUS'],
    engravedCaption: 'HELLENISM · 336–323 BCE',
    reveal: {
      epigraph: '十六芒星照亮欧亚古道，开启东西方交融的希腊化时代',
      symbols: ['✹', 'Α', 'Ω', '✦', 'Λ', '°'],
      glowHex: '#f5cc6c',
      secondaryHex: '#d9724e',
    },
  },
  'CHAR-054': {
    characterId: 'CHAR-054',
    domain: 'history',
    themeTitle: '帝国的黄昏',
    archiveStamp: 'PARIS · CODE CIVIL 1804',
    motifId: 'napoleon-laurel',
    bgPattern: 'archival-map',
    palette: {
      deep: '#10182b',
      primary: '#1f325c',
      secondary: '#997a3d',
      accent: '#f0ca6e',
      inkLight: '#faf1d7',
      paperTint: '#f4f2eb',
      backAccent: '#223869',
    },
    latentLines: ['CODE CIVIL DES FRANÇAIS · 1804', 'AUSTERLITZ · 1805 · WATERLOO · 1815', 'MÉMORIAL DE SAINTE-HÉLÈNE'],
    engravedCaption: 'CODE CIVIL · 1804',
    reveal: {
      epigraph: '硝烟散尽于滑铁卢黄昏，唯《民法典》的法理铭刻欧陆近代史',
      symbols: ['N', '⚖', 'I', 'V', 'X', '✦'],
      glowHex: '#f0ca6e',
      secondaryHex: '#6c8fd4',
    },
  },
  'CHAR-055': {
    characterId: 'CHAR-055',
    domain: 'history',
    themeTitle: '纸上的文明',
    archiveStamp: '东汉洛阳 · 元兴元年 105 CE',
    motifId: 'cailun-paper',
    bgPattern: 'ink-wash',
    palette: {
      deep: '#241812',
      primary: '#633822',
      secondary: '#9e4332',
      accent: '#edd08c',
      inkLight: '#faf3e1',
      paperTint: '#f7f2e5',
      backAccent: '#783c20',
    },
    latentLines: ['后汉书 · 树肤麻头敝布鱼网', '元兴元年奏上 · 天下咸称蔡侯纸', '丝绸之路 · 文明载体革新'],
    engravedCaption: '蔡侯纸 · 元兴元年 (105 CE)',
    reveal: {
      epigraph: '树肤麻头化作轻盈雪笺，让人类记忆得以跨越千年流传',
      symbols: ['纸', '印', '卷', '汉', '✦', '文'],
      glowHex: '#edd08c',
      secondaryHex: '#cf684c',
    },
  },
};

export function getSsrVisualProfile(character: CharacterCardDefinition): SsrCharacterVisualProfile | null {
  return SSR_VISUAL_PROFILES[character.id] ?? null;
}

export const SSR_FINISH_LABELS: Record<
  'standard' | 'holo' | 'gilded',
  { cn: string; shortCn: string; en: string; badgeBg: string; badgeText: string; badgeBorder: string }
> = {
  standard: {
    cn: '普通典藏',
    shortCn: '典藏',
    en: 'GALLERY EDITION',
    badgeBg: 'rgba(24, 21, 18, 0.86)',
    badgeText: '#e8dec8',
    badgeBorder: 'rgba(205, 188, 152, 0.55)',
  },
  holo: {
    cn: '全息闪卡',
    shortCn: '闪卡',
    en: 'PRISMATIC HOLO',
    badgeBg: 'linear-gradient(135deg, rgba(16, 36, 56, 0.92), rgba(40, 74, 108, 0.88))',
    badgeText: '#dff7ff',
    badgeBorder: 'rgba(136, 224, 248, 0.82)',
  },
  gilded: {
    cn: '24K 镀金卡',
    shortCn: '24K镀金',
    en: '24K GILDED',
    badgeBg: 'linear-gradient(135deg, rgba(56, 36, 6, 0.94), rgba(142, 96, 20, 0.9))',
    badgeText: '#fff2c2',
    badgeBorder: 'rgba(248, 214, 118, 0.92)',
  },
};
