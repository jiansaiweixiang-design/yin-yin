export type DeviceType = 'e' | 'r';

export type DeviceInkPack = 'standard' | 'cold_foil' | 'fluorescent' | 'glow' | 'laser';

export type StepId =
  | 'image'
  | 'ai_art'
  | 'zone'
  | 'lineart'
  | 'depth_gen'
  | 'split_assets'
  | 'effect'
  | 'raster'
  | 'generator'
  | 'preview'
  | 'lent_face'
  | 'place'
  | 'run'
  | 'film_peel'
  | 'second_print'
  | 'nacre_gloss'
  | 'verify'
  | 'after';

export type EffectKind =
  | '荧光'
  | '夜光'
  | '烫金'
  | '仿珐琅'
  | '哑光'
  | '镜面'
  | '光油堆高'
  | '仿宝石'
  | '仿螺钿';

export type RailTab =
  | 'text'
  | 'layers'
  | 'assets'
  | 'apps'
  | 'ai'
  | 'up';

export type CanvasTool = 'select' | 'text' | 'shape' | 'pen';

export type ShapeKind = 'rect' | 'circle' | 'polygon' | 'star' | 'hex';

export type EditorKind = 'cutout' | 'lineart' | 'adjust' | 'depth' | 'crop';

export type CanvasEditMode = 'cutout' | 'lineart' | 'adjust' | 'select_zone';

export type CoachTargetId =
  | 'confirm-ink'
  | 'connect-device'
  | 'goto-device-ink'
  | 'device-ink-switch'
  | 'device-ink-option'
  | 'cross-page-return'
  | 'select-material'
  | 'board-settings'
  | 'scan-bed'
  | 'canvas-empty-import'
  | 'canvas-subject-zone'
  | 'canvas-pick-zone'
  | 'mark-zone-btn'
  | 'add-selection-zone'
  | 'print-params-panel'
  | 'surface-mode-tabs'
  | 'ink-mode-select'
  | 'open-lenticular-editor'
  | 'open-depth-editor'
  | 'apps-tab'
  | 'ai-tab'
  | 'ai-generate-btn'
  | 'app-tool-target'
  | 'app-editor-upload'
  | 'app-editor-split'
  | 'layers-tab'
  | 'layers-add-zone'
  | 'step-action-btn'
  | 'step-next-btn'
  | 'preview-btn'
  | 'left-start-job'
  | 'start-job';

export type PreflightActionType =
  | 'connect_device'
  | 'switch_platform'
  | 'sync_platform'
  | 'confirm_ink'
  | 'view_ink'
  | 'goto_device_ink'
  | 'goto_step_place'
  | 'goto_step_image'
  | 'goto_step_effect'
  | 'open_material'
  | 'skip_scan_continue';

export interface InkCompatibilityResult {
  compatible: boolean;
  missingInks: string[];
  missingLabel: string | null;
  bannerText: string | null;
}

export interface PreflightItem {
  id: string;
  tier: 'blocking' | 'warning' | 'passed';
  shortName: string;
  label: string;
  actionLabel?: string;
  actionType?: PreflightActionType;
}

export interface JobPreflightResult {
  blocking: PreflightItem[];
  warnings: PreflightItem[];
  passed: PreflightItem[];
  tempIssues: PreflightItem[];
  canStart: boolean;
  inkCompatible: boolean;
  blockingSummary: string | null;
  printMinutes: number;
  cureMinutes: number;
  totalMinutes: number;
  whiteInkUsagePct: number | null;
  whiteInkRemainPct: number | null;
}

export interface ToastPayload {
  msg: string;
  undoLabel?: string;
  onUndo?: () => void;
}

export interface DeviceCompatResult {
  compatible: boolean;
  reasons: string[];
}

export type HomeSection = 'home' | 'projects' | 'assets' | 'guide';

export interface TextPreset {
  id: string;
  category: '复古' | '标语' | '优雅' | '徽章' | '国风';
  label: string;
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  fontItalic?: boolean;
  letterSpacing: number;
  fill: string;
  strokeEnabled?: boolean;
  strokeColor?: string;
  strokeWidth?: number;
  arc?: number;
  previewBg: string;
}

export type DeviceSubTab = 'overview' | 'manual' | 'maintenance' | 'health' | 'settings';

export interface CraftInkRequirement {
  title: string;
  summary: string;
  channels: string[];
  notes?: string;
}

export interface CraftParamLearnCard {
  id: 'white_base' | 'effect_area' | 'relief_dome' | 'varnish_finish' | 'mirror_flip';
  title: string;
  leftLabel: string;
  leftDesc: string;
  rightLabel: string;
  rightDesc: string;
  takeaway: string;
}

export interface CraftLayer3D {
  name: string;
  role: string;
  color: string;
  accent?: string;
  thicknessLabel?: string;
}

export interface CraftGuideChapter {
  id: string;
  stepId?: StepId;
  title: string;
  subtitle: string;
  visualKind:
    | 'layers_3d'
    | 'laminator_guide'
    | 'ink'
    | 'clean'
    | 'import'
    | 'select'
    | 'select_glow'
    | 'verify_fx'
    | 'varnish_split'
    | 'gem_dome'
    | 'nacre_peel'
    | 'nacre_realign'
    | 'lent_side'
    | 'lent_tilt'
    | 'relief_grow'
    | 'enamel_light'
    | 'param_cards'
    | 'depth'
    | 'scan'
    | 'cure'
    | 'film'
    | 'dualhead';
  goodTip: string;
  badTip?: string;
  paramCards?: CraftParamLearnCard[];
}

export interface CraftCase {
  id: string;
  name: string;
  desc: string;
  category: '平面' | '特殊效果' | '立体质感' | '纹理' | '光栅' | '激光';
  dev: DeviceType;
  defaultFx?: EffectKind;
  estMinutes: number;
  requiredInks: string[];
  requiredInkPack?: DeviceInkPack;
  extraSupplies: string[];
  pitfalls: string[];
  layerStack3D: CraftLayer3D[];
  steps: StepId[];
  stepLabels?: Partial<Record<StepId, string>>;
  plainGuidance?: string;
  image: string;
  guideSummary: string;
  guidePoints: string[];
  stepHints: Partial<Record<StepId, string>>;
  imageTips: string[];
  imageTools: Array<'import' | 'cutout' | 'lineart' | 'adjust' | 'regions' | 'depth' | 'films'>;
  executionStages?: string[];
  inkRequirement?: CraftInkRequirement;
  inkMaterialLabel?: string;
  guideChapters?: CraftGuideChapter[];
  /** Hidden from top-level library when folded as a sub-mode (e.g. relief_lent inside lent) */
  hiddenFromLibrary?: boolean;
}

export type PlatformIconKey = 'flatbed' | 'mini' | 'rotary' | 'roll' | 'dtg' | 'conveyor';

export interface PlatformSpec {
  id: string;
  name: string;
  w: number;
  h: number;
  desc: string;
  iconKey: PlatformIconKey;
  shapeKind: 'flatbed' | 'mini' | 'rotary' | 'roll' | 'dtg';
  /** Restricted margin in logical mm on all four sides (e.g. DTG garment clamp border) */
  clampMarginMm?: number;
}

export interface MaterialPrecaution {
  icon: 'primer' | 'static' | 'ventilation' | 'heat' | 'clean' | 'focus';
  title: string;
  summary: string;
  detail: string;
}

export type MaterialCategory =
  | '常用'
  | '塑料'
  | '木材'
  | '金属'
  | '陶瓷与石材'
  | '皮革与布料'
  | '纸与转印膜'
  | '玻璃与硅胶';

export interface MaterialSpec {
  id: number;
  name: string;
  sku: string;
  brand: string;
  category: Exclude<MaterialCategory, '常用'>;
  popular?: boolean;
  defaultThickness: number;
  color: string;
  textureGradient: string;
  recommendedModes: string[];
  uvInkTip: string;
  surfaceFinish: string;
  laserPower: number;
  laserSpeed: number;
  price: string;
  packSpec: string;
  inStock: boolean;
  buyUrl: string;
  precautions: MaterialPrecaution[];
}

export interface EffectParamDef {
  label: string;
  type: 'choice' | 'slider';
  options?: string[];
  defaultIdx?: number;
  min?: number;
  max?: number;
  step?: number;
  defaultVal?: number;
  unit?: string;
}

export interface EffectMeta {
  color: string;
  desc: string;
  params: EffectParamDef[];
}

export interface PaintDot {
  nx: number; // normalized 0..1 on image
  ny: number;
  r: number; // normalized radius
  erase?: boolean;
}

export interface WandSeed {
  nx: number; // normalized 0..1
  ny: number;
  tolerance: number;
  erase?: boolean;
}

export type EffectSelTool = 'wand' | 'brush' | 'rect' | 'lasso';

export interface EffectRectSelection {
  x: number;
  y: number;
  w: number;
  h: number;
  erase?: boolean;
}

export interface EffectLassoSelection {
  points: Array<{ nx: number; ny: number }>;
  erase?: boolean;
}

export type SpotInkChannel =
  | 'white'
  | 'cmyk'
  | 'varnish'
  | 'fluo_red'
  | 'fluo_orange'
  | 'glow'
  | 'foil';

export interface EffectLayer {
  id: number;
  name?: string;
  areaPct?: number;
  fx: EffectKind;
  spotInk?: SpotInkChannel;
  vis: boolean;
  seeds: WandSeed[];
  dots: PaintDot[];
  rects?: EffectRectSelection[];
  lassos?: EffectLassoSelection[];
  params: Record<string, number>;
  autoMode?: 'auto' | 'subject' | 'full' | 'edge' | 'manual';
  contiguous?: boolean;
  feather?: number;
  inverted?: boolean;
  channelMapUrl?: string | null;
  channelMapName?: string;
}

export interface ImageOps {
  src: string;
  cutoutSeeds: WandSeed[];
  cutoutDots: PaintDot[];
  cutoutInvert: boolean;
  cutoutFeather?: number; // 0..10 px feather
  smartCutout: boolean;
  adj: {
    br: number;
    ct: number;
    sat: number;
    temp?: number; // -100..100 color temperature
    gray: boolean;
    inv: boolean;
    bin: boolean;
    dith: number; // 0 none, 1 Floyd, 2 Bayer, 3 Halftone
  };
  line: {
    on: boolean;
    dt: number; // 0..100 threshold
    w: number; // 1..6 stroke weight
    detail?: number; // 0..100 edge detail
    inv: boolean;
  };
  dp: {
    gen: 0 | 1 | 2;
    src: number; // 0 none, 1 upload, 2 ai, 3 grayscale
    th: number; // mm thickness 0.1..5
    sm: number; // blur 0..60
    inv: boolean;
    lo: number; // 0..50
    hi: number; // 50..100
    brightness?: number; // -100..100
    contrast?: number; // -100..100
    highlights?: number; // -100..100
    shadows?: number; // -100..100
    hardness?: number; // 0..100
    customMapUrl?: string | null;
    customMapName?: string;
    dots: Array<{
      nx: number;
      ny: number;
      r: number;
      lower: boolean;
      mode?: 'lighten' | 'darken' | 'flatten';
      strength: number;
      hardness?: number;
    }>;
    tool: 0 | 1 | 2; // 0 lighten/raise, 1 darken/lower, 2 flatten
    br: number;
    strength: number;
  };
  crop: {
    x: number; // 0..1
    y: number;
    w: number;
    h: number;
    shape: 'rect' | 'circle';
  };
  film: {
    pat: number;
    scale: number;
    rot: number;
  };
  upscaled?: boolean;
}

export type CanvasObjectKind = 'image' | 'text' | 'shape' | 'path' | 'barcode' | 'braille';

export interface CanvasObject {
  id: string;
  name: string;
  kind: CanvasObjectKind;
  x: number; // canvas coords (400x524 logical bed frame)
  y: number;
  w: number;
  h: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
  lockAspect?: boolean;
  flipH?: boolean;
  flipV?: boolean;
  process: DeviceType;
  // Text props
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: number;
  fontItalic?: boolean;
  fill?: string;
  letterSpacing?: number;
  lineHeight?: number;
  arc?: number; // -100 to 100
  // Shape props
  shapeType?: 'rect' | 'circle' | 'polygon' | 'star' | 'hex' | 'badge';
  cornerRadius?: number;
  // Stroke & Shadow
  strokeEnabled?: boolean;
  strokeColor?: string;
  strokeWidth?: number;
  strokeDash?: 'solid' | 'dashed';
  shadowEnabled?: boolean;
  shadowBlur?: number;
  shadowOffsetY?: number;
  shadowColor?: string;
  // Custom path
  points?: Array<{ x: number; y: number }>;
  closed?: boolean;
  // Barcode / Braille
  codeValue?: string;
  codeType?: 'barcode' | 'qr';
  brailleText?: string;
  // Extra image override (for assets)
  imageUrl?: string;
  /** Fit mode for replaced/fitted images: cover (铺满裁切), contain (完整适应), fill (拉伸) */
  imageFit?: 'cover' | 'contain' | 'fill';
  /** Natural image dimensions in px for resolution checks */
  imageMeta?: { w: number; h: number };
  /** When true and a scanned workpiece contour exists, clip & cover-fill inside the detected workpiece contour */
  fillToContour?: boolean;
  /** Per-object laser operation parameters (3.7: 切割/雕刻/划线 are object properties) */
  laserMode?: 0 | 1 | 2;
  laserPower?: number;
  laserSpeed?: number;
  laserPasses?: number;
  /** Per-object matte override for fine-line varnish safety (P1-2) */
  fineLineMatte?: boolean;
}

export type WorkpieceShape = 'roundedRect' | 'circle' | 'arch';

export interface ScannedWorkpiece {
  id: string;
  label: string;
  shape: WorkpieceShape;
  x: number; // logical canvas coords (420x524)
  y: number;
  w: number;
  h: number;
  cornerRadius: number;
  widthMm: number;
  heightMm: number;
  materialName: string;
  materialGradient: string;
}

export interface LenticularFrame {
  id: string;
  url: string;
  label: string;
}

export interface LenticularState {
  scene: number; // 0 flip, 1 anim, 2 3d, 3 free
  frames: LenticularFrame[];
  dir: number | null; // 0 vertical, 1 horizontal
  card: number; // 0 official, 1 custom
  w: number;
  h: number;
  lpi: number;
  tab: 'edit' | 'prev';
  gen: 0 | 1 | 2;
  view: number;
  aiLoading: boolean;
  parallelCalibrated?: boolean; // FR-L-06: 0.5mm 平行白线标定完成
  testChartPrinted?: boolean; // FR-L-05: LPI 测试图已打印
  reliefLayers?: number; // FR-R-03: 浮雕光栅层数 (6–11)
  reliefTotalHeight?: number; // FR-R-03: 浮雕光栅总高度 (0.6–1.0 mm)
  reliefPreviewKind?: 'color' | 'depth'; // FR-R-02: 彩色图 / 深度图切换
  reliefMapReady?: boolean; // FR-R-02: 彩色图与深度图已成对生成
}

export type PrintSurfaceMode = 'flat' | 'texture' | 'relief';
export type VarnishFinish = 'matte' | 'glossy';
export type InkChannelMode =
  | 'c'
  | 'w'
  | 'v'
  | 'cv'
  | 'wc'
  | 'wv'
  | 'wcv'
  | 'cw'
  | 'cwc'
  | 'cwcv'
  | 'w_stack'
  | 'v_stack'
  | 'wc_stack'
  | 'wcv_stack';

export interface InkUsageRecord {
  id: string;
  deviceId: string;
  dateLabel: string;
  projectName: string;
  c: number;
  m: number;
  y: number;
  k: number;
  w: number;
  g: number;
}

export interface PrintParams {
  useRecommended: boolean;
  freeModeUnlocked?: boolean;
  printMode: PrintSurfaceMode; // 'flat' 平面 | 'texture' 纹理 | 'relief' 浮雕
  quality: number; // 0 快速, 1 标准, 2 高品质（打印质量）
  inkConfigMode?: 'normal' | 'spot'; // 墨水模式层级：普通 | 专色
  inkMode: InkChannelMode; // 墨水模式（层序组合）
  whitePasses: number; // 白色层数
  colorPasses: number; // CMYK 层数
  varnishPasses: number; // 光油层数
  varnishFinish: VarnishFinish; // 光油质感：matte 哑光 | glossy 镜面
  varnishScope?: 'full' | 'zones'; // 硬性光油覆盖范围：整幅面 | 选区指定
  uvPrintPower: number; // 喷印阶段 UV 灯功率 0..100%
  uvCurePower: number; // 二次纯固化 UV 灯功率 0..100%
  cureOnlyPass: boolean; // 是否启用「只开灯不出墨」纯固化作业
  varnishOrder: Array<'镜面' | '哑光'>; // 同单多光油顺序打印
  sequentialPrint?: boolean; // 顺序打印开关
  inset: number; // 白墨内缩 (mm)
  featherPct?: number; // 羽化 (%) 0 | 50 | 75 | 100
  highDropPrint?: boolean; // 高落差打印开关
  varnishExpand?: boolean; // 光油外扩开关
  reliefHeight: number; // 纹理/浮雕厚度 (mm)
  smoothness: number; // 表面平滑度 1~5
  invertRelief: boolean; // 凹凸反转
  edgeStyle: 'smooth' | 'vertical'; // 边缘过渡：斜坡 | 垂直
  mirror: boolean; // 背印镜像翻转
}

export interface LaserParams {
  mode: number; // 0 cut, 1 engrave, 2 score
  power: number;
  speed: number;
  passes: number;
  tabs: boolean;
}

export interface ProjectSnapshot {
  objects: CanvasObject[];
  im: ImageOps;
  layers: EffectLayer[];
}

export interface ProjectTab {
  id: string;
  name: string;
  recId: string | null;
  /** Single active primary craft mode (strict single-craft mutex per print job) */
  activeCraftMode: string;
  /** Currently selected preset/recipe inside 我的配方; null/undefined = unselected by default */
  selectedPresetId?: string | null;
  dev: DeviceType;
  deviceId: string;
  platIdx: Record<DeviceType, number>;
  rollLengthMm?: number;
  step: number;
  done: Record<string, boolean>;
  mat: number;
  thickness: number;
  thicknessSource?: 'manual' | 'measured';
  scanSize: 0 | 1 | 2;
  scanned: boolean;
  scanSkipped?: boolean;
  scanError?: string | null;
  materialConfirmed?: boolean;
  reconfirmSteps?: Record<string, boolean>;
  workpieceShape: WorkpieceShape;
  scannedWorkpiece: ScannedWorkpiece | null;
  measuredHeight: number | null;
  ori: number;
  objects: CanvasObject[];
  selectedId: string | null;
  selectedIds?: string[];
  layers: EffectLayer[];
  activeLayerId: number | null;
  selectedEffectLayerId?: number | null;
  im: ImageOps;
  pp: PrintParams;
  lz: LaserParams;
  rz: LenticularState;
  postChecks: Record<string, boolean>;
  inkConfirmed?: boolean;
  lentFaceConfirmed?: boolean;
  lentPreviewOk?: boolean;
  filmPeelDone?: boolean;
  jobCompletedOnce?: boolean;
  nacreStage1Done?: boolean;
  paramsCustomized?: boolean;
  autoEdgeOptimizedAt?: number;
  recipeAppliedName?: string;
  gemTier?: 'thin' | 'std' | 'thick';
  gemBrightScope?: 'gem' | 'full';
  enamelStyle?: 'cloisonne' | 'glass';
  enamelEdgeColor?: 'gold' | 'silver' | 'rosegold';
  nacreTopGloss?: boolean;
  nacreReliefBase?: boolean;
  reliefTier?: 'light' | 'std' | 'strong';
  fluoIntensity?: 'soft' | 'std' | 'vivid';
  fluoWhiteMask?: boolean;
  dualLayerMode?: 'none' | 'lightbox' | 'quicksand';
  lightboxLit?: boolean;
  lightboxLayerMode?: 'double' | 'single';
  lightboxLineartUrl?: string;
  lightboxLineartReady?: boolean;
  lightboxLineThreshold?: number;
  quicksandColor?: 'gold' | 'pink' | 'blue';
  quicksandWindow?: 'frame' | 'full';
  quicksandFgUrl?: string;
  quicksandFgReady?: boolean;
  quicksandPreviewLayer?: 'both' | 'front' | 'back';
  oilBrushStyle?: 'classic' | 'impression' | 'knife';
  oilPaintLayers?: number;
  embroideryStyle?: 'satin' | 'cross' | 'flat';
  embroideryLayers?: number;
  enamelLayers?: number;
  woodGrainStyle?: 'walnut' | 'oak' | 'brushed';
  stoneGrainStyle?: 'slate' | 'travertine' | 'marble';
  aiTextureGenerated?: boolean;
  /** Official spec craft workflow states */
  fluoColor?: '荧光红' | '荧光橙';
  foilType?: '烫金' | '烫银' | '玫瑰金';
  foilActiveZoneIdx?: number;
  nacreSplitReady?: boolean;
  nacreQualityOk?: boolean;
  gemHeightSource?: 'dome_auto' | 'ai' | 'upload';
  gemQualityOk?: boolean;
  lentReliefEnabled?: boolean;
  lightboxSizePreset?: 'A4' | 'A5' | '方形' | '自定义';
  lightboxCustomW?: number;
  lightboxCustomH?: number;
  embroideryParams?: {
    layers: number;
    angle: number;
    density: number;
    width: number;
    sheen: number;
  };
  woodParams?: {
    species: '胡桃木' | '橡木' | '柚木';
    poreDepth: number;
    ringDensity: number;
    deepRelief: boolean;
  };
  stoneParams?: {
    stoneType: '板岩' | '洞石' | '大理石';
    grainSize: number;
    poreDepth: number;
    veinContrast: number;
    deepRelief: boolean;
  };
  crystalParams?: {
    varnishThickness: number;
    edgeTransition: number;
  };
  manualConfirmed?: Record<string, boolean>;
  varnishZones?: Array<{
    id: string;
    label: string;
    scope?: 'full' | 'zone';
    finish: VarnishFinish;
  }>;
  copies?: number;
  /** Optional chained manufacturing processes in default print view (e.g. ① UV 打印 → ② 激光切割) */
  processSteps?: ProcessStepConfig[];
  /** Workpiece re-alignment mode between chained processes */
  transferAlignMode?: 'auto_vision' | 'manual_origin';
  updatedAt: string;
  history: ProjectSnapshot[];
  future: ProjectSnapshot[];
}

export interface ProcessStepConfig {
  id: string;
  dev: DeviceType;
  deviceId: string;
  label: string;
  printRegistrationMarks?: boolean;
}

export interface QueuedJob {
  id: string;
  title: string;
  craftId?: string;
  craftName: string;
  material: string;
  estMinutes: number;
}

export interface DeviceAlert {
  id: string;
  level: 'warn' | 'info';
  title: string;
  detail: string;
  actionLabel: string;
  resolved: boolean;
}

export interface DeviceInfo {
  id: string;
  type: DeviceType;
  name: string;
  model: string;
  bedLabel: string;
  ip: string;
  firmware: string;
  connected: boolean;
  /** Installed hardware ink pack / module configuration */
  inkPack: DeviceInkPack;
  /** Physical platform currently mounted on the hardware */
  installedPlatformId: string;
  job: {
    running: boolean;
    paused: boolean;
    progress: number;
    projectName: string;
    craftName: string;
    craftId?: string;
    hasAfterStep: boolean;
    nacreStage?: 1 | 2;
    stageLabel?: string;
    totalMinutes?: number;
    lowInkPaused?: boolean;
  } | null;
  queue: QueuedJob[];
  inks?: Array<{ name: string; color: string; pct: number }>;
  jog: { x: number; y: number; z: number; step: number };
  temps: { head: number; bed: number; humidity: number };
  alerts: DeviceAlert[];
  settings: {
    autoSleep: boolean;
    safetyLid: boolean;
    airAssist: boolean;
    autoWhiteCirc: boolean;
  };
  maintenanceLog: Record<string, string>;
}

export interface SavedRecipe {
  id: string;
  name: string;
  craftId: string;
  dev: DeviceType;
  materialIdx: number;
  thickness: number;
  summary: string;
  pp?: PrintParams;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  desc: string;
  time: string;
  read: boolean;
  severity: 'warn' | 'ok' | 'info';
  targetPage?: 'dev' | 'work';
  targetDevId?: string;
}

export interface TextureRecommendation {
  effectKind: EffectKind;
  title: string;
  reason: string;
  coveragePreset: 'subject' | 'border' | 'accent' | 'full';
  coverageLabel: string;
  choiceIndex: number;
  secondaryChoiceIndex: number;
  heightMm: number;
  processTip: string;
}
