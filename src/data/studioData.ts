import {
  CraftCase,
  CraftParamLearnCard,
  DeviceCompatResult,
  DeviceInfo,
  DeviceInkPack,
  DeviceType,
  EffectKind,
  EffectLayer,
  EffectMeta,
  ImageOps,
  InkChannelMode,
  InkCompatibilityResult,
  JobPreflightResult,
  LenticularState,
  MaterialCategory,
  MaterialSpec,
  PlatformSpec,
  PreflightItem,
  PrintParams,
  ProjectTab,
  SavedRecipe,
  SpotInkChannel,
  StepId,
  TextPreset,
} from '../types/studio';

import imgPrint from '../assets/images/craft_spot_gloss_1795660803505.jpg';
import imgFluo from '../assets/images/craft_fluo_art_1795660788630.jpg';
import imgGlow from '../assets/images/craft_glow_art_1795660867149.jpg';
import imgFoil from '../assets/images/craft_foil_art_1795660790755.jpg';
import imgVarn from '../assets/images/craft_crystal_sticker_1795660803703.jpg';
import imgGem from '../assets/images/craft_gem_art_1795660783158.jpg';
import imgNacre from '../assets/images/craft_nacre_art_1795660792245.jpg';
import imgRelief from '../assets/images/craft_relief_art_1795660793833.jpg';
import imgLent from '../assets/images/craft_lenticular_art_1795660787170.jpg';
import imgEnamel from '../assets/images/enamel_stained_after_1795748472795.jpg';
import imgEnamelSample2 from '../assets/images/enamel_stained_sample2_1795748472571.jpg';
import imgLightbox from '../assets/images/craft_lightbox_art_1795660783988.jpg';
import imgQuicksand from '../assets/images/craft_quicksand_art_1795660785372.jpg';
import imgOilpaint from '../assets/images/craft_oilpaint_art_1795660796922.jpg';
import imgEmbroidery from '../assets/images/craft_embroidery_art_1795660798643.jpg';
import imgWoodgrain from '../assets/images/craft_woodgrain_art_1795660798675.jpg';
import imgStonegrain from '../assets/images/craft_stonegrain_art_1795660801448.jpg';
import imgCrystal from '../assets/images/craft_crystal_sticker_1795660803703.jpg';
import imgCut from '../assets/images/craft_cut_substrate_1795167858099.jpg';
import imgEngr from '../assets/images/craft_engr_substrate_1795167857160.jpg';
import imgArtwork from '../assets/images/canvas_artwork_1795072503436.jpg';

import imgBeforeGem from '../assets/images/before_gem_flat_1795748457021.jpg';
import imgBeforeLightbox from '../assets/images/before_lightbox_unlit_1795748458321.jpg';
import imgBeforeQuicksand from '../assets/images/before_quicksand_flat_1795748460241.jpg';
import imgBeforeLent from '../assets/images/before_lent_flat_1795748461933.jpg';
import imgBeforeFluo from '../assets/images/before_fluo_daylight_1795748461700.jpg';
import imgBeforeGlow from '../assets/images/before_glow_daylight_1795748464206.jpg';
import imgBeforeFoil from '../assets/images/before_foil_flat_1795748464565.jpg';
import imgBeforeNacre from '../assets/images/before_nacre_flat_1795748470338.jpg';
import imgBeforeEnamel from '../assets/images/before_enamel_flat_1795748519878.jpg';
import imgBeforeOilpaint from '../assets/images/before_oilpaint_flat_1795748467410.jpg';
import imgBeforeEmbroidery from '../assets/images/before_embroidery_flat_1795748469216.jpg';
import imgBeforeCrystal from '../assets/images/before_crystal_flat_1795748470499.jpg';

import imgFlatGem2 from '../assets/images/flat_gem_lotus_1795765520719.jpg';
import imgFlatLightbox2 from '../assets/images/flat_lightbox_lantern_1795765521682.jpg';
import imgFlatQuicksand2 from '../assets/images/flat_quicksand_bunny_1795765523242.jpg';
import imgFlatLent2 from '../assets/images/flat_lent_mecha_1795765523866.jpg';
import imgFlatFluo2 from '../assets/images/flat_fluo_wolf_1795765524669.jpg';
import imgFlatGlow2 from '../assets/images/flat_glow_owl_1795765525622.jpg';
import imgFlatFoil2 from '../assets/images/flat_foil_crest_1795765528585.jpg';
import imgFlatNacre2 from '../assets/images/flat_nacre_magnolia_1795765528955.jpg';
import imgFlatEnamel2 from '../assets/images/flat_enamel_fox_1795765531018.jpg';
import imgFlatOilpaint2 from '../assets/images/flat_oilpaint_lighthouse_1795765531108.jpg';
import imgFlatEmbroidery2 from '../assets/images/flat_embroidery_shiba_1795765531903.jpg';
import imgFlatCrystal2 from '../assets/images/flat_crystal_wreath_1795765533047.jpg';

import imgFxGem1 from '../assets/images/fx_gem_1_1795766844356.jpg';
import imgFxGem2 from '../assets/images/fx_gem_2_1795766846570.jpg';
import imgFxLightbox1 from '../assets/images/fx_lightbox_1_1795766848899.jpg';
import imgFxLightbox2 from '../assets/images/fx_lightbox_2_1795766849480.jpg';
import imgFxQuicksand1 from '../assets/images/fx_quicksand_1_1795766852285.jpg';
import imgFxQuicksand2 from '../assets/images/fx_quicksand_2_1795766852444.jpg';
import imgFxLent1 from '../assets/images/fx_lent_1_1795766854258.jpg';
import imgFxLent2 from '../assets/images/fx_lent_2_1795766853606.jpg';
import imgFxFluo1 from '../assets/images/fx_fluo_1_clean_1795766991102.jpg';
import imgFxFluo2 from '../assets/images/fx_fluo_2_1795766858340.jpg';
import imgFxGlow1 from '../assets/images/fx_glow_1_clean_1795766993134.jpg';
import imgFxGlow2 from '../assets/images/fx_glow_2_1795766860087.jpg';
import imgFxFoil1 from '../assets/images/fx_foil_1_1795766864956.jpg';
import imgFxFoil2 from '../assets/images/fx_foil_2_1795766865603.jpg';
import imgFxNacre1 from '../assets/images/fx_nacre_1_1795766869593.jpg';
import imgFxNacre2 from '../assets/images/fx_nacre_2_1795766869470.jpg';
import imgFxEnamel1 from '../assets/images/fx_enamel_1_1795766873849.jpg';
import imgFxEnamel2 from '../assets/images/fx_enamel_2_1795766984001.jpg';
import imgFxOilpaint1 from '../assets/images/fx_oilpaint_1_1795766985569.jpg';
import imgFxOilpaint2 from '../assets/images/fx_oilpaint_2_1795766986681.jpg';
import imgFxEmbroidery1 from '../assets/images/fx_embroidery_1_1795766988719.jpg';
import imgFxEmbroidery2 from '../assets/images/fx_embroidery_2_1795766990831.jpg';
import imgFxCrystal1 from '../assets/images/fx_crystal_1_1795766882241.jpg';
import imgFxCrystal2 from '../assets/images/fx_crystal_2_1795766947152.jpg';

export const GENERATED_IMAGES = {
  print: imgPrint,
  fluo: imgFluo,
  glow: imgGlow,
  foil: imgFoil,
  varn: imgVarn,
  gem: imgGem,
  nacre: imgNacre,
  relief: imgRelief,
  lent: imgLent,
  enamel: imgEnamel,
  enamel2: imgEnamelSample2,
  lightbox: imgLightbox,
  quicksand: imgQuicksand,
  oilpaint: imgOilpaint,
  embroidery: imgEmbroidery,
  woodgrain: imgWoodgrain,
  stonegrain: imgStonegrain,
  crystal: imgCrystal,
  cut: imgCut,
  engr: imgEngr,
  artwork: imgArtwork,
} as const;

export const CRAFT_BEFORE_IMAGES = {
  gem: imgBeforeGem,
  lightbox: imgBeforeLightbox,
  quicksand: imgBeforeQuicksand,
  lent: imgBeforeLent,
  fluo: imgBeforeFluo,
  glow: imgBeforeGlow,
  foil: imgBeforeFoil,
  nacre: imgBeforeNacre,
  enamel: imgBeforeEnamel,
  oilpaint: imgBeforeOilpaint,
  embroidery: imgBeforeEmbroidery,
  crystal: imgBeforeCrystal,
} as const;

export const CRAFT_FLAT_SAMPLES = {
  gem: imgFlatGem2,
  lightbox: imgFlatLightbox2,
  quicksand: imgFlatQuicksand2,
  lent: imgFlatLent2,
  fluo: imgFlatFluo2,
  glow: imgFlatGlow2,
  foil: imgFlatFoil2,
  nacre: imgFlatNacre2,
  enamel: imgFlatEnamel2,
  oilpaint: imgFlatOilpaint2,
  embroidery: imgFlatEmbroidery2,
  crystal: imgFlatCrystal2,
} as const;

export const CRAFT_EFFECT_SAMPLES = {
  gem: imgFxGem1,
  lightbox: imgFxLightbox1,
  quicksand: imgFxQuicksand1,
  lent: imgFxLent1,
  fluo: imgFxFluo1,
  glow: imgFxGlow1,
  foil: imgFxFoil1,
  nacre: imgFxNacre1,
  enamel: imgFxEnamel1,
  oilpaint: imgFxOilpaint1,
  embroidery: imgFxEmbroidery1,
  crystal: imgFxCrystal1,
} as const;

export const CRAFT_EFFECT_SAMPLES_2 = {
  gem: imgFxGem2,
  lightbox: imgFxLightbox2,
  quicksand: imgFxQuicksand2,
  lent: imgFxLent2,
  fluo: imgFxFluo2,
  glow: imgFxGlow2,
  foil: imgFxFoil2,
  nacre: imgFxNacre2,
  enamel: imgFxEnamel2,
  oilpaint: imgFxOilpaint2,
  embroidery: imgFxEmbroidery2,
  crystal: imgFxCrystal2,
} as const;

export const STEP_META: Record<StepId, [string, string]> = {
  image: ['准备原图', ''],
  ai_art: ['图像 AI 生成效果图', ''],
  zone: ['框选工艺区域', ''],
  lineart: ['线稿预览与微调', ''],
  depth_gen: ['深度图生成与确认', ''],
  split_assets: ['自动拆图与质量校验', ''],
  effect: ['设置工艺效果', ''],
  raster: ['光栅图编辑器合成', ''],
  generator: ['专用编辑器拆分', ''],
  preview: ['软打样与 3D 预览', ''],
  lent_face: ['【手工】放光栅片辨正反', ''],
  place: ['放料与扫描对位', ''],
  run: ['确认并加工', ''],
  film_peel: ['【手工】覆膜/翻面处理', ''],
  second_print: ['二次对位加工', ''],
  nacre_gloss: ['【可选】表层保护光油', ''],
  verify: ['【手工】静置与验效', ''],
  after: ['【手工】覆 B 膜与转贴', ''],
};

export const FREE_MODE_PARAM_CARDS: CraftParamLearnCard[] = [
  {
    id: 'white_base',
    title: '白墨打底（开 vs 关）',
    leftLabel: '开启白墨',
    leftDesc: '透明或深色板材默认开启，画面才鲜艳不发灰',
    rightLabel: '关闭白墨',
    rightDesc: '做透光琉璃、玻璃挂件时才关闭，让光线穿透',
    takeaway: '透明/深色板默认开才鲜艳；做透光琉璃才关。',
  },
  {
    id: 'effect_area',
    title: '效果范围（局部 vs 全幅）',
    leftLabel: '局部选区',
    leftDesc: '只给主角、徽章或文字加特效，层次更突出',
    rightLabel: '全幅覆盖',
    rightDesc: '整张画面统一做镜面或防刮保护',
    takeaway: '突出主角/文字选局部；整张防刮选全幅。',
  },
  {
    id: 'varnish_finish',
    title: '硬性光油（镜面 vs 哑光）',
    leftLabel: '镜面光油',
    leftDesc: '大块面晶莹反光，色彩更有通透感',
    rightLabel: '哑光光油',
    rightDesc: '细线条和小字锐利不反光，不易留指纹',
    takeaway: '大块面用镜面；细线条和小字用哑光（支持同一作业混搭顺序打印）。',
  },
  {
    id: 'relief_dome',
    title: '立体高度（微凸 vs 饱满）',
    leftLabel: '轻盈微凸',
    leftDesc: '细腻油画触感，出图速度更快',
    rightLabel: '饱满立体',
    rightDesc: '手感明显凸起，边缘由软件自动圆润防溢流',
    takeaway: '微凸出图快；饱满手感强，边缘软件自动圆润防溢流。',
  },
];

export const CRAFT_CASES: CraftCase[] = [
  {
    id: 'fluo',
    name: '荧光',
    desc: '局部荧光红/荧光橙，紫光灯下高能发光',
    category: '平面',
    dev: 'e',
    defaultFx: '荧光',
    estMinutes: 16,
    requiredInks: ['彩墨', '白墨', '荧光红/荧光橙墨水'],
    requiredInkPack: 'fluorescent',
    extraSupplies: ['365nm 紫光小手电（用于完工验效）'],
    pitfalls: [
      '机器目前仅支持荧光红与荧光橙两种荧光墨水，软件按已装墨水提供选项。',
      '荧光工艺只圈选需要发光的范围，不生成灰度图；深色底板紫光反差更明显。',
    ],
    layerStack3D: [
      { name: '基材', role: '推荐深色亚克力或金属铭牌', color: '#334155' },
      { name: '白墨打底', role: '托底提亮荧光发色饱和度', color: '#f8fafc', accent: '#cbd5e1' },
      { name: '彩墨层', role: '自然光下清晰呈现的常规彩图', color: '#3b82f6', accent: '#f43f5e' },
      { name: '局部荧光专色层', role: '按选区叠加荧光红或荧光橙，紫光灯下发光', color: '#fb7185', accent: '#ff6b1a' },
    ],
    steps: ['image', 'zone', 'preview', 'place', 'run', 'verify'],
    stepLabels: {
      image: '准备一张原图',
      zone: '在图层框选荧光区域并指定红/橙',
      preview: '软打样与 3D 预览',
      place: '放料与扫描对位',
      run: '开始加工',
      verify: '【手工】紫光灯验效',
    },
    plainGuidance: '准备一张原图 → 在左侧「图层」的当前图片下新建并编辑选区（支持选区 1、2、3… 并在右侧直接指定荧光红或荧光橙）→ 预览后放料扫描加工 → 紫光灯下验效。',
    image: GENERATED_IMAGES.fluo,
    guideSummary: '在图片所属图层中创建局部荧光选区并直接设定荧光红/荧光橙，软打样确认后加工，紫光灯照射验效。',
    guidePoints: [
      '荧光选区挂在左侧「图层」对应图片下方，支持新建选区 1、2、3…',
      '选中任一选区即可在右侧直接切换荧光红或荧光橙，无需重复步骤',
      '完工后使用 365nm 紫光灯照射验效',
    ],
    stepHints: {
      zone: '在左侧「图层」对应图片下创建并编辑选区，选中选区后在右侧指定荧光红/荧光橙。',
      verify: '用紫光灯照射成品，检查荧光红/荧光橙区域发光是否清晰均匀。',
    },
    imageTips: ['只需提供一张高清原图（本地上传、AI 生成或历史记录）。'],
    imageTools: ['import', 'cutout'],
    inkRequirement: {
      title: '彩墨 + 白墨 + 荧光墨',
      summary: '设备需安装荧光墨水以启用荧光专色打印。',
      channels: ['彩墨', '白墨', '荧光墨'],
    },
    guideChapters: [
      {
        id: 'fluo-3d',
        title: '为什么荧光只做选区不做灰度图',
        subtitle: '荧光属于平面专色覆盖工艺，只需圈定发光区域即可',
        visualKind: 'layers_3d',
        goodTip: '只点亮局部重点区域，紫光下更有层次；目前硬件支持荧光红、荧光橙两色。',
      },
      {
        id: 'fluo-verify',
        stepId: 'verify',
        title: '紫光灯验效示意',
        subtitle: '点击切换自然光与紫光灯照射对比',
        visualKind: 'verify_fx',
        goodTip: '自然光下呈鲜艳彩图，紫光下荧光红/橙选区高能发亮。',
      },
    ],
  },
  {
    id: 'glow',
    name: '夜光',
    desc: '基材覆夜光膜，常规墨水打印纹理遮盖，暗处未遮盖区发亮',
    category: '纹理',
    dev: 'e',
    estMinutes: 16,
    requiredInks: ['彩墨', '白墨'],
    requiredInkPack: 'standard',
    extraSupplies: ['蓄光夜光膜（预先覆贴在基材表面）', '强光手电（照光蓄能后暗处验效）'],
    pitfalls: [
      '夜光本质是在覆有夜光膜的基材上直接打印纹理与遮盖图案，无需换装特种夜光墨水。',
      '黑暗中未遮盖区域透出底层夜光膜余辉，打印图案区域遮光形成明暗剪影对比。',
    ],
    layerStack3D: [
      { name: '硬质基材', role: '平整亚克力或硬质底板', color: '#1e293b' },
      { name: '蓄光夜光膜（预覆）', role: '贴覆在基材表面，吸光后在暗处持续发亮', color: '#4ade80', accent: '#22c55e' },
      { name: '常规白彩纹理遮盖层', role: '直印图案与纹理遮挡局部夜光，留白未遮盖处透出夜光', color: '#0f172a', accent: '#38bdf8' },
    ],
    steps: ['image', 'effect', 'place', 'run', 'verify'],
    stepLabels: {
      image: '准备原图',
      effect: '纹理遮盖与暗室预览',
      place: '放覆夜光膜基材与对位',
      run: '开始加工',
      verify: '【手工】照光暗处验效',
    },
    plainGuidance: '在基材表面预先覆贴蓄光夜光膜 → 常规墨水直接打印纹理与遮盖图案 → 照光后移至暗处查看未遮盖发光与图案遮盖对比。',
    image: GENERATED_IMAGES.glow,
    guideSummary: '基材覆夜光膜后直接用常规墨水打印纹理遮盖，暗处未遮盖区域亮起夜光、图案区遮盖成形。',
    guidePoints: [
      '夜光效果来自基材覆贴的夜光膜，使用常规标配墨水即可打印',
      '打印墨层遮盖不需要发光的图案区域，留空未遮盖区透出夜光',
      '成品照光蓄能后移至暗室观察夜光反差效果',
    ],
    stepHints: {
      effect: '调整图案纹理与遮盖范围，可预览暗室下未遮盖区域发光效果。',
      verify: '将成品照光蓄能约 10 秒，移至暗处检查发光与遮盖边缘。',
    },
    imageTips: ['明暗层次清晰或带留白轮廓的图案在暗室遮盖反差更明显。'],
    imageTools: ['import', 'adjust'],
    inkRequirement: {
      title: '常规标配墨水（彩墨 + 白墨）',
      summary: '使用出厂标配常规墨水直印，无需特种墨水。',
      channels: ['彩墨', '白墨'],
    },
    guideChapters: [
      {
        id: 'glow-3d',
        title: '为什么夜光要整图发光 + 精简线稿',
        subtitle: '整图蓄光亮度更均匀持久，干净线稿在暗处轮廓更清楚',
        visualKind: 'layers_3d',
        goodTip: '不做黑底、不局限于细边缘，整幅发光的暗室观感更通透。',
      },
      {
        id: 'glow-verify',
        stepId: 'verify',
        title: '暗室验效示意',
        subtitle: '照光蓄能后关灯查看夜光余辉',
        visualKind: 'verify_fx',
        goodTip: '点击对比自然光与暗室发光状态。',
      },
    ],
  },
  {
    id: 'foil',
    name: '烫金/烫银',
    desc: '局部烫金/烫银/玫瑰金，多区顺序冷裱转印',
    category: '平面',
    dev: 'e',
    defaultFx: '烫金',
    estMinutes: 18,
    requiredInks: ['彩墨', '白墨', '烫金光油'],
    requiredInkPack: 'cold_foil',
    extraSupplies: ['烫金 / 烫银 / 玫瑰金箔膜', '覆膜机（冷裱模式 · 29℃）'],
    pitfalls: [
      '多区域使用不同颜色箔膜时，系统自动按顺序拆分打印，每次贴一种箔膜冷裱慢撕后再放回重扫对位。',
      '覆膜机使用 29℃ 冷裱，压合后缓慢撕除废膜，不要撕太快太用力。',
    ],
    layerStack3D: [
      { name: '基材', role: '特种卡纸、皮革或深色亚克力', color: '#27272a' },
      { name: '白彩底图', role: '常规全彩图案与背景文字', color: '#3b82f6', accent: '#cbd5e1' },
      { name: '局部烫金光油层', role: '仅随烫金/烫银出现，在选中区域喷出粘性层', color: '#fde68a', accent: '#f59e0b' },
      { name: '金属箔转印层', role: '冷裱压合慢撕后留下的烫金/烫银/玫瑰金箔', color: '#f59e0b', accent: '#fef08a' },
    ],
    steps: ['image', 'zone', 'place', 'run', 'film_peel', 'verify'],
    stepLabels: {
      image: '准备一张原图',
      zone: '选择烫金/烫银/玫瑰金并框选区域',
      place: '放料与扫描对位',
      run: '加工当前烫印区',
      film_peel: '【手工】29℃ 冷裱贴膜与慢撕',
      verify: '【手工】多区循环与成品验效',
    },
    plainGuidance: '准备一张原图 → 在编辑区直接选烫金/烫银/玫瑰金并框选区域（支持多区不同箔膜自动排分次顺序）→ 预览放料扫描加工第1区 → 手工29℃冷裱贴膜慢撕 → 放回重扫加工下一区直至全部完成。',
    image: GENERATED_IMAGES.foil,
    guideSummary: '直接选烫金/烫银/玫瑰金并框选局部区域（不生成灰度图），多色箔膜自动排分次打印与冷裱慢撕顺序。',
    guidePoints: [
      '编辑区直接选「烫金 / 烫银 / 玫瑰金」并框选区域，无需单独选箔材',
      '多区域不同颜色箔膜自动拆分为顺序打印任务，贴完一种再打下一种',
      '覆膜机 29℃ 冷裱压合，出料后缓慢撕废膜，不要撕太快太用力',
    ],
    stepHints: {
      zone: '先选烫金 / 烫银 / 玫瑰金，再在画布框选对应区域；可继续新增其他颜色区域。',
      film_peel: '覆膜机冷裱（29℃）压合对应箔膜，出料后缓慢轻柔撕掉废膜。',
    },
    imageTips: ['只需提供一张原图，无需在外部软件提前做遮罩图。'],
    imageTools: ['import'],
    executionStages: ['打印底图与第1区烫金光油', '【手工】29℃冷裱压箔与缓慢撕废膜', '（如有多区）放回重扫对位加工下一区'],
    inkRequirement: {
      title: '彩墨 + 白墨 + 烫金光油',
      summary: '烫金光油仅随烫金/烫银与仿螺钿出现。',
      channels: ['彩墨', '白墨', '烫金光油'],
    },
    guideChapters: [
      {
        id: 'foil-3d',
        title: '为什么烫金光油只在烫金/仿螺钿出现',
        subtitle: '烫金光油通过低固化保持表面微粘性，供冷裱压合金属箔转印',
        visualKind: 'layers_3d',
        goodTip: '所有固化参数均由后台自动匹配，无需手动调整 UV 功率数值。',
      },
      {
        id: 'foil-laminator',
        stepId: 'film_peel',
        title: '覆膜机冷裱与慢撕要点',
        subtitle: '冷裱 29℃ 平推压合 → 出料后缓慢轻柔撕除废膜',
        visualKind: 'laminator_guide',
        goodTip: '多区不同箔膜请按系统提示顺序逐区冷裱、放回重扫对位。',
        badTip: '不要撕太快或用力过猛，避免金属边脱落。',
      },
    ],
  },
  {
    id: 'gem',
    name: '仿宝石',
    desc: '局部硬性光油圆弧堆高，晶莹宝石透镜质感',
    category: '立体质感',
    dev: 'e',
    defaultFx: '仿宝石',
    estMinutes: 22,
    requiredInks: ['彩墨', '白墨', '硬性光油（镜面）'],
    requiredInkPack: 'standard',
    extraSupplies: ['硬质平整底板（亚克力、木板或徽章底托）'],
    pitfalls: [
      '软件自动按 SOP 校验 ≥300dpi、CMYK、白墨与光油内缩 0.1–0.2mm、圆弧中心 K100 到边缘 K20、固化收缩预抬 10–20%、总高 ≤0.8mm。',
      '加工结束后须静置 ≥24h（建议 48h）再做附着力与表面验效。',
    ],
    layerStack3D: [
      { name: '硬质平整基材', role: '平整承托高透弧面，避免弯折开裂', color: '#334155' },
      { name: '白彩底色（自动内缩 0.1–0.2mm）', role: '防止白边外露，色彩饱和通透', color: '#ec4899', accent: '#9333ea' },
      { name: '圆弧灰度堆叠层（总高 ≤0.8mm）', role: '中心 K100 到边缘 K20 高斯圆弧，自动预抬 10–20%', color: '#a855f7', accent: '#e9d5ff' },
      { name: '表层镜面光油（局部 / 满铺）', role: '硬性镜面光油收尾增亮，静置 ≥24h', color: '#f5f3ff' },
    ],
    steps: ['generator', 'place', 'run', 'verify'],
    stepLabels: {
      generator: '仿宝石画生成器',
      place: '放置基材与对位',
      run: '开始打印',
      verify: '【手工】静置固化与检查',
    },
    plainGuidance: '打开「仿宝石画生成器」选图、选区并一键导出到画布 → 放料对位 → 启动打印 → 静置固化完成。',
    image: GENERATED_IMAGES.gem,
    guideSummary: '仿宝石画生成器支持自动选区与画笔微调，设定立体高度后一键导入即可打印。',
    guidePoints: [
      '选图、选区与高度设置都在生成器内一步完成',
      '导出时系统会自动配好立体高度图与镜面效果',
      '打印完成后建议静置固化再轻触表面',
    ],
    stepHints: {
      generator: '打开「仿宝石画生成器」，选图、框选宝石区域并点击生成，导出到画布即可。',
      verify: '打印完成后请静置固化，待表面完全硬化后再拿取检查。',
    },
    imageTips: ['在仿宝石画生成器中导入高清原图（≥300dpi），自动产出三工序套图。'],
    imageTools: ['import', 'depth'],
    inkRequirement: {
      title: '彩墨 + 白墨 + 硬性光油',
      summary: '后台自动分配硬性光油堆叠，无需手动调 UV 数值。',
      channels: ['彩墨', '白墨', '硬性光油'],
    },
    guideChapters: [
      {
        id: 'gem-3d',
        title: '为什么仿宝石要做内缩与固化预抬',
        subtitle: '0.1–0.2mm 内缩防白边外露，10–20% 预抬补偿 UV 固化收缩',
        visualKind: 'layers_3d',
        goodTip: '圆弧灰度中心 K100 到边缘 K20 高斯过渡，才能呈现自然水滴透镜折光。',
      },
      {
        id: 'gem-dome',
        stepId: 'effect',
        title: '薄 / 标准 / 厚 三档弧面对比',
        subtitle: '总高严格控制在 ≤0.8mm，兼顾立体感与附着力',
        visualKind: 'gem_dome',
        goodTip: '硬性光油完全固化需要时间，静置 24–48h 后表面硬度与亮度最佳。',
      },
    ],
  },
  {
    id: 'nacre',
    name: '仿螺钿',
    desc: '彩底+烫金光油同印 · 29℃冷裱螺钿膜 · 二次彩印',
    category: '纹理',
    dev: 'e',
    defaultFx: '仿螺钿',
    estMinutes: 24,
    requiredInks: ['彩墨', '白墨', '烫金光油'],
    requiredInkPack: 'cold_foil',
    extraSupplies: [
      '2mm 透明亚克力 / 玻璃等平面基材（配对应专用底涂）',
      '仿螺钿贝壳幻彩膜 + 覆膜机（29℃ 冷裱）',
      '酒精、无尘布、一次性手套',
    ],
    pitfalls: [
      '第 1 遍是「彩色底图 + 烫金光油一起印」，软件会自动校验 300dpi、无压缩、底图与螺钿灰度图同尺寸。',
      '覆膜机 29℃ 冷裱压合螺钿膜后缓慢撕除废膜，不要撕太快太用力；二次彩印固化后静置 ≥2h（建议过夜）。',
    ],
    layerStack3D: [
      { name: '平面基材（底涂+手套操作）', role: '2mm 透明亚克力/玻璃酒精擦净并涂底涂', color: '#cbd5e1', accent: '#64748b' },
      { name: '第 1 遍：彩色底图 + 烫金光油同印', role: '一次同印底色与烫金光油，后台自动配置低固化', color: '#475569', accent: '#f59e0b' },
      { name: '【手工】29℃ 冷裱贴螺钿膜 + 慢撕', role: '冷裱压合螺钿膜，缓慢撕除废膜保留幻彩流光', color: '#ec4899', accent: '#38bdf8' },
      { name: '第 2 遍：二次对位表层罩印彩色', role: '放回二次扫描对位，表层罩印彩色细节', color: '#06b6d4', accent: '#a855f7' },
      { name: '【可选】镜面保护光油', role: '增亮保护，固化后静置 ≥2h（建议过夜）验效', color: '#e0f2fe' },
    ],
    steps: ['image', 'zone', 'split_assets', 'effect', 'place', 'run', 'film_peel', 'second_print', 'nacre_gloss', 'verify'],
    stepLabels: {
      image: '准备一张原图',
      zone: '框出螺钿膜区域（支持多选区）',
      split_assets: '拆分底色图 + 螺钿灰度图（SOP校验）',
      effect: '烫金光油一键配置',
      place: '前处理放料与扫描对位',
      run: '第 1 遍：彩色底图 + 烫金光油同印',
      film_peel: '【手工】29℃ 冷裱贴螺钿膜与慢撕',
      second_print: '第 2 遍：放回二次扫描罩印彩色',
      nacre_gloss: '【可选】表层镜面保护光油',
      verify: '【手工】固化静置 ≥2h 验效',
    },
    plainGuidance: '准备一张原图 → 在画布上框出要贴螺钿膜的区域 → 软件拆「打印底色图 + 烫螺钿膜灰度图」并自动校验 300dpi/无压缩/同尺寸 → 一键配置烫金光油 → 放料扫描印第1遍（彩色底图+烫金光油一起印）→ 手工29℃冷裱贴螺钿膜并缓慢撕废膜 → 放回二次扫描罩印第2遍彩色 → 可选镜面保护光油 → 静置 ≥2h（建议过夜）验效。',
    image: GENERATED_IMAGES.nacre,
    guideSummary: '严格遵循仿螺钿 SOP：原图框选螺钿区并拆双图校验 → 彩底+烫金光油第1遍同印 → 29℃冷裱慢撕 → 二次扫描罩印彩色 → 可选保护光油与静置。',
    guidePoints: [
      '自动校验无压缩、300dpi、清晰无马赛克、底图与灰度图尺寸完全一致，不满足将拦阻提示重做',
      '烫金光油一键配置，后台自动完成六光油与低固化设置，无需手动设 UV 功率',
      '第 1 遍彩色底图与烫金光油一起印；冷裱温度 29℃，缓慢撕废膜勿太快太用力',
    ],
    stepHints: {
      zone: '在画布上框出要覆仿螺钿贝壳膜的区域（支持添加多个选区）。',
      split_assets: '基于已框选区域自动将原图拆为「打印底色图」与「烫螺钿膜灰度图」并校验 300dpi / 无压缩 / 同尺寸。',
      effect: '点击一键配置烫金光油（后台自动配置通道与固化参数）。',
      run: '第 1 遍将同时打印「彩色底图 + 烫金光油」，请勿单独打胶。',
      film_peel: '覆膜机冷裱（29℃）压合螺钿膜，出料后缓慢撕除废膜，不要撕太快太用力。',
      second_print: '放回平台二次扫描对位后，进行第 2 遍表层罩印彩色。',
      nacre_gloss: '按需选择是否追加表层镜面保护光油增亮，也可跳过直接进入静置验效。',
      verify: '固化后静置 ≥2 小时（建议过夜）再检查附着力与幻彩流光效果。',
    },
    imageTips: ['请提供 300dpi 无压缩高清原图，避免马赛克与锯齿。'],
    imageTools: ['import', 'films'],
    executionStages: [
      '第 1 遍：彩色底图 + 烫金光油一起印',
      '【手工】29℃ 冷裱贴螺钿膜并缓慢撕废膜',
      '第 2 遍：放回二次扫描对位罩印彩色（可选镜面保护光油）',
    ],
    inkRequirement: {
      title: '彩墨 + 白墨 + 烫金光油',
      summary: '另备仿螺钿膜、覆膜机（29℃冷裱）、酒精与基材底涂。',
      channels: ['彩墨', '白墨', '烫金光油'],
    },
    guideChapters: [
      {
        id: 'nacre-3d',
        title: '为什么第 1 遍彩底与烫金光油要一起印',
        subtitle: '彩色底图衬托贝壳膜底色，同步低固化烫金光油保证贴膜牢度与精准套位',
        visualKind: 'layers_3d',
        goodTip: '所有通道与固化参数均在后台自动完成，用户无需记忆或输入 UV 功率数值。',
        badTip: '严禁裸手触摸打印面；底图与灰度图尺寸不一致会导致贴膜错位。',
      },
      {
        id: 'nacre-laminator',
        stepId: 'film_peel',
        title: '29℃ 冷裱与缓慢撕膜要点',
        subtitle: '冷裱 29℃ 平推压合螺钿膜 → 出料后缓慢撕除废膜',
        visualKind: 'laminator_guide',
        goodTip: '缓慢、平稳撕除废膜可避免边缘拉毛与漏烫。',
        badTip: '不要撕太快或用力过猛；手指切勿伸入胶辊。',
      },
      {
        id: 'nacre-realign',
        stepId: 'second_print',
        title: '二次放回扫描对位罩印彩色',
        subtitle: '放回平台二次扫描对位后罩印表层彩色，固化后静置 ≥2h（建议过夜）',
        visualKind: 'nacre_realign',
        goodTip: '可按需追加一遍镜面保护光油进一步增亮耐刮。',
      },
    ],
  },
  {
    id: 'relief',
    name: '彩色浮雕',
    desc: '单张原图生成深度图，逐层堆叠立体浮雕',
    category: '立体质感',
    dev: 'e',
    estMinutes: 26,
    requiredInks: ['彩墨', '白墨'],
    requiredInkPack: 'standard',
    extraSupplies: ['3mm 以上硬质平整板材（亚克力、实木或油画板）'],
    pitfalls: [
      '立体堆高需消耗较多白墨，开工前请留意白墨余量。',
      '使用 3mm 以上硬质平整底板，避免堆高后翘曲。',
    ],
    layerStack3D: [
      { name: '硬质厚板基材', role: '稳固承托立体浮雕高度', color: '#475569' },
      { name: '白墨立体堆高层（深度图）', role: '按深度图明暗逐层堆叠真实凹凸肌理', color: '#f8fafc', accent: '#94a3b8' },
      { name: '表层全彩覆盖', role: '精准贴合凹凸起伏的全彩画面', color: '#f97316', accent: '#3b82f6' },
    ],
    steps: ['image', 'depth_gen', 'effect', 'place', 'run'],
    stepLabels: {
      image: '准备一张原图',
      depth_gen: '生成深度图',
      effect: '调节厚度 / 平滑度 / 边缘类型',
      place: '放料与扫描对位',
      run: '开始加工',
    },
    plainGuidance: '准备一张原图 → 软件一键生成深度图 → 设置浮雕厚度、平滑度与边缘类型 → 放料扫描加工。',
    image: GENERATED_IMAGES.relief,
    guideSummary: '单张原图生成深度图，调节厚度、平滑度与边缘类型后直接打印立体彩色浮雕。',
    guidePoints: ['软件直接从原图生成深度图，无需外部制作灰度图', '在效果步调节厚度 (mm)、平滑度与边缘类型', '放平 3mm 以上硬质底材扫描对位后加工'],
    stepHints: {
      depth_gen: '点击生成深度图并确认凹凸起伏效果。',
      effect: '设置浮雕厚度 (mm)、平滑度与边缘类型（垂直 / 斜坡）。',
    },
    imageTips: ['只需上传或生成一张高清原图，下一步由软件生成深度图。'],
    imageTools: ['import', 'depth'],
    inkRequirement: {
      title: '彩墨 + 白墨',
      summary: '标准墨水即可加工，建议白墨余量充足。',
      channels: ['彩墨', '白墨'],
    },
    guideChapters: [
      {
        id: 'relief-3d',
        title: '3D 浮雕分层结构',
        subtitle: '基材 → 白墨立体堆高层（深度图） → 表层全彩覆盖',
        visualKind: 'layers_3d',
        goodTip: '明暗层次鲜明的画面立体浮雕感最强。',
      },
      {
        id: 'relief-grow',
        stepId: 'effect',
        title: '立体浮雕效果示意',
        subtitle: '亮部自然隆起，边缘可选垂直或斜坡过渡',
        visualKind: 'relief_grow',
        goodTip: '平滑度越高，起伏过渡越柔和。',
      },
    ],
  },
  {
    id: 'enamel',
    name: '仿玻璃珐琅',
    desc: '透明基材免白墨 · 透明光油浮雕 + CMYK 彩窗渐变',
    category: '立体质感',
    dev: 'e',
    defaultFx: '仿珐琅',
    estMinutes: 16,
    requiredInks: ['彩墨', '透明光油（浮雕）'],
    requiredInkPack: 'standard',
    extraSupplies: ['高透亚克力板或透明玻璃片'],
    pitfalls: [
      '不要打白墨，免白墨才能保持透明基材通透感，让光线穿透形成彩色光影。',
      '透明亚克力撕膜后单向除尘防静电；玻璃表面先擦酒精去指纹油污，必要时涂玻璃底涂液。',
    ],
    layerStack3D: [
      { name: '透明基材', role: '高透亚克力板或透明玻璃', color: '#cbd5e1', accent: '#f8fafc' },
      { name: 'CMYK 变色渐变层', role: '免白墨透彩 CMYK 渐变，光线可直接穿透', color: '#06b6d4', accent: '#a855f7' },
      { name: '透明光油浮雕层', role: '透明光油按高度图堆叠出立体晶莹浮雕纹理', color: '#38bdf8', accent: '#e0f2fe' },
    ],
    steps: ['ai_art', 'depth_gen', 'effect', 'place', 'run'],
    stepLabels: {
      ai_art: '生成 CMYK 透彩渐变图',
      depth_gen: '生成透明光油浮雕高度图',
      effect: '确认免白墨彩光参数与预览',
      place: '放透明基材对位',
      run: '开始打印',
    },
    plainGuidance: '在透明亚克力或玻璃上免白墨打印 CMYK 变色渐变，再叠加透明光油浮雕，透光呈现琉璃珐琅立体光影。',
    image: GENERATED_IMAGES.enamel,
    guideSummary: '透明基材免白墨打印 CMYK 变色渐变 + 透明光油浮雕，透光晶莹立体。',
    guidePoints: [
      '透明亚克力或玻璃作为基材，全程免打白墨保证通透',
      'CMYK 呈现细腻变色渐变，阳光穿透可在桌面投出彩色光影',
      '透明光油按高度图堆高出立体浮雕起伏，晶莹折光',
    ],
    stepHints: {
      ai_art: '上传图案或选择透彩渐变风格。',
      depth_gen: '确认透明光油浮雕高度图与起伏厚度。',
      effect: '采用免白墨「彩墨 + 透明光油」配置。',
    },
    imageTips: ['线条清晰、色彩过渡丰富的花卉、蝶翼或插画最能突出透彩渐变与透明光油浮雕。'],
    imageTools: ['import', 'depth'],
    inkRequirement: {
      title: 'CMYK 彩墨 + 透明光油（免白墨）',
      summary: '不打白墨，依靠透明基材透光呈现 CMYK 渐变与透明光油立体浮雕。',
      channels: ['彩墨', '透明光油'],
    },
    guideChapters: [
      {
        id: 'enamel-3d',
        title: '透明光油浮雕 + CMYK 变色渐变',
        subtitle: '免白墨透彩配多层透明光油浮雕，光线穿透即现彩色琉璃光影',
        visualKind: 'enamel_light',
        goodTip: '透明亚克力撕膜后避免用手直接触碰打印面，防止指纹影响透光度。',
      },
    ],
  },
  {
    id: 'lent',
    name: '光栅卡',
    desc: '光栅图编辑器多帧合成（内置浮雕光栅子模式）',
    category: '光栅',
    dev: 'e',
    estMinutes: 16,
    requiredInks: ['彩墨', '白墨'],
    requiredInkPack: 'standard',
    extraSupplies: ['柱镜光栅片（浮雕光栅模式可免光栅片）'],
    pitfalls: [
      '普通光栅片务必「平滑面朝上、条纹面朝下」固定，印反会彻底发糊。',
      '开启「镜像打印」并选择「先彩后白」，完成后从光栅片背面倾斜观看视差效果。',
    ],
    layerStack3D: [
      { name: '柱镜光栅片（条纹朝下）', role: '凹凸条纹面朝下贴平台，平滑面朝上打印', color: '#cbd5e1', accent: '#64748b' },
      { name: '镜像交错彩墨（先彩）', role: '开启水平镜像与多帧交错复合编码', color: '#0ea5e9', accent: '#f43f5e' },
      { name: '背面遮底白墨（后白）', role: '先彩后白封底遮光，从背面柱镜看视差清晰', color: '#f8fafc', accent: '#cbd5e1' },
    ],
    steps: ['raster', 'lent_face', 'place', 'run', 'verify'],
    stepLabels: {
      raster: '光栅图编辑器（生成复合图）',
      lent_face: '【手工】平滑面朝上、条纹朝下固定',
      place: '扫描对位与镜像/先彩后白核对',
      run: '开始加工',
      verify: '【手工】从背面倾斜观看视差',
    },
    plainGuidance: '打开光栅图编辑器选场景与上传图片帧（可选开启「浮雕光栅」子模式）并生成复合图 → 手工将光栅片平滑面朝上、条纹面朝下固定 → 扫描对位并确认镜像开、先彩后白 → 加工 → 从背面倾斜观看视差。',
    image: GENERATED_IMAGES.lent,
    guideSummary: '专用光栅图编辑器（支持图片变换/可打印动画/3D效果/自由创作，并内置「浮雕光栅」子模式），生成复合图后背印镜像先彩后白。',
    guidePoints: [
      '编辑器内按场景自动预选方向，光栅参数默认收起（自定义卡片才显示 LPI）',
      '支持在编辑器内一键切换「浮雕光栅」子模式，无需单独建工艺',
      '光栅片平滑面朝上、条纹面朝下固定；镜像开 + 先彩后白，成品从背面倾斜看视差',
    ],
    stepHints: {
      raster: '打开光栅图编辑器，选玩法上传多帧点击「生成复合图」（需要立体前景可开启「浮雕光栅」）。',
      lent_face: '手摸光栅片：凹凸条纹面朝下贴平台，光滑平面朝上固定，切勿放反。',
      place: '完成扫描对位，确认已自动开启「图像镜像」与「先彩后白（彩色+白墨）」。',
      verify: '取下光栅片翻到条纹面（背面），左右或上下倾斜观察视差变画效果。',
    },
    imageTips: ['在光栅图编辑器中上传 2–20 帧图片，点击「生成复合图」。'],
    imageTools: ['import'],
    inkRequirement: {
      title: '彩墨 + 白墨',
      summary: '光栅卡需配柱镜光栅片；浮雕光栅子模式直印微棱镜。',
      channels: ['彩墨', '白墨'],
    },
    guideChapters: [
      {
        id: 'lent-3d',
        title: '为什么要先彩后白且开启镜像',
        subtitle: '画面印在光栅片背面平滑面，透过正面柱镜观赏，因此必须镜像且彩墨在前、白墨封底',
        visualKind: 'layers_3d',
        goodTip: '开启「浮雕光栅」子模式时，可在复合图上叠加前景主体浮雕深度图。',
      },
      {
        id: 'lent-face',
        stepId: 'lent_face',
        title: '辨认光栅片正反面示意',
        subtitle: '凹凸条纹面朝下贴平台，平滑面朝上打印',
        visualKind: 'lent_side',
        goodTip: '放反面会导致画面完全模糊无法成像。',
        badTip: '切勿在凹凸条纹面上直接喷墨。',
      },
      {
        id: 'lent-tilt',
        stepId: 'verify',
        title: '倾斜观看视差示意',
        subtitle: '从背面柱镜倾斜角度检查画面切换',
        visualKind: 'lent_tilt',
        goodTip: '图片变换/动画默认上下翻转，3D 效果默认左右翻转。',
      },
    ],
  },
  {
    id: 'relief_lent',
    name: '浮雕光栅画',
    desc: '光栅卡内置浮雕光栅子模式',
    category: '光栅',
    dev: 'e',
    hiddenFromLibrary: true,
    estMinutes: 28,
    requiredInks: ['彩墨', '白墨', '硬性光油'],
    requiredInkPack: 'standard',
    extraSupplies: ['平整浅色硬质板材（亚克力或木板）'],
    pitfalls: ['已并入「光栅卡」编辑器的「浮雕光栅」子模式开关。'],
    layerStack3D: [
      { name: '硬质平整基材', role: '浅色亚克力或平整画板', color: '#475569' },
      { name: '交错彩墨层', role: '多帧交错复合图', color: '#3b82f6', accent: '#f59e0b' },
      { name: '前景立体浮雕层', role: '浮雕深度图叠加立体前景', color: '#e0f2fe', accent: '#38bdf8' },
    ],
    steps: ['raster', 'place', 'run'],
    stepLabels: {
      raster: '光栅图编辑器（浮雕光栅模式）',
      place: '放料与扫描对位',
      run: '开始加工',
    },
    plainGuidance: '浮雕光栅已作为「光栅卡」内的子模式开关提供。',
    image: GENERATED_IMAGES.lent,
    guideSummary: '光栅图编辑器内开启「浮雕光栅」子模式即可叠加前景立体浮雕。',
    guidePoints: ['在光栅图编辑器内勾选「浮雕光栅」开关'],
    stepHints: {},
    imageTips: ['在光栅图编辑器中上传画面并开启浮雕光栅子模式。'],
    imageTools: ['import', 'depth'],
    inkRequirement: {
      title: '彩墨 + 白墨 + 硬性光油',
      summary: '标准墨水即可加工。',
      channels: ['彩墨', '白墨', '硬性光油'],
    },
    guideChapters: [],
  },
  {
    id: 'lightbox',
    name: '灯光画',
    desc: '关灯白底线稿 · 开灯彩画透光，单层两态分次印',
    category: '平面',
    dev: 'e',
    estMinutes: 18,
    requiredInks: ['彩墨', '白墨'],
    requiredInkPack: 'standard',
    extraSupplies: ['导光板 / 透光灯片 / 透明亚克力', 'LED 灯光画框'],
    pitfalls: [
      '关灯态（白底线稿）与开灯态（去白底显背景）共用单层，通过「显示」切换，不使用双层执行开关。',
      '第 1 遍背印镜像彩色+白墨，手工翻面放回对位后切另一态印第 2 遍仅彩色黑白线稿。',
    ],
    layerStack3D: [
      { name: '导光板 / 透光亚克力', role: '双面承墨，均匀导光', color: '#cbd5e1', accent: '#f8fafc' },
      { name: '第 1 遍（背面）：彩色 + 白墨镜像', role: '开灯态彩画背印镜像，亮灯高饱和透光', color: '#38bdf8', accent: '#f8fafc' },
      { name: '第 2 遍（正面）：仅彩色黑白线稿', role: '关灯态白底线稿，关灯时呈精致线稿画', color: '#1e293b', accent: '#94a3b8' },
    ],
    steps: ['generator', 'place', 'run', 'film_peel', 'second_print'],
    stepLabels: {
      generator: '灯光画生成器',
      place: '放导光板与对位',
      run: '第 1 遍：打印开灯彩画',
      film_peel: '【手工】翻面放回对位',
      second_print: '第 2 遍：打印关灯线稿',
    },
    plainGuidance: '打开「灯光画生成器」选图并预览开灯/关灯效果，一键导出到画布 → 放导光板打印第 1 遍 → 翻面放回 → 打印第 2 遍。',
    image: GENERATED_IMAGES.lightbox,
    guideSummary: '灯光画生成器一键生成开灯彩画与关灯线稿，所见即所得，导出即可分两面打印。',
    guidePoints: [
      '选图、选光色与尺寸在生成器内一步搞定，实时预览开关灯效果',
      '第 1 遍打印背面彩画，翻面后再打第 2 遍正面线稿',
    ],
    stepHints: {
      generator: '打开「灯光画生成器」，选好图片与光色预览开关灯效果，导出到画布即可。',
      run: '确认导光板放平后，启动第 1 遍打印。',
      film_peel: '第 1 遍完成后，将导光板翻面放回原位。',
      second_print: '对位后启动第 2 遍打印正面线稿。',
    },
    imageTips: ['只需一张原图，在灯光画编辑器内自动拆分关灯态与开灯态。'],
    imageTools: ['import', 'adjust'],
    inkRequirement: {
      title: '彩墨 + 白墨',
      summary: '第 1 遍彩色+白墨镜像，第 2 遍仅彩色黑白线稿。',
      channels: ['彩墨', '白墨'],
    },
    guideChapters: [
      {
        id: 'lightbox-3d',
        title: '为什么要分两遍印在导光板两面',
        subtitle: '背面彩+白保证开灯色彩饱满，正面仅彩线稿保证关灯时只显素雅线稿',
        visualKind: 'layers_3d',
        goodTip: '单层「显示」切换即可完成两遍输出，无需手动去图层面板开关执行。',
      },
    ],
  },
  {
    id: 'quicksand',
    name: '流沙画',
    desc: '前景抠背景 + 后景全图镜像，流沙板前后纯平面印',
    category: '平面',
    dev: 'e',
    estMinutes: 15,
    requiredInks: ['彩墨', '白墨'],
    requiredInkPack: 'standard',
    extraSupplies: ['流沙亚克力外壳（前板/后板）', '流沙亮片与流沙油'],
    pitfalls: [
      '流沙画属于平面工艺（零高度，不走纹理/浮雕），只是在流沙板前后两面分别做平面打印。',
      '前景抠除背景留出透明流沙视窗，后景全图水平镜像打印。',
    ],
    layerStack3D: [
      { name: '流沙前板（平面第 1 遍）', role: '前景抠除背景，留出中空流沙透明视窗', color: '#bae6fd', accent: '#ec4899' },
      { name: '流沙腔体', role: '装入亮片与流沙油形成流动景深', color: '#f59e0b', accent: '#fde68a' },
      { name: '流沙后板（平面第 2 遍镜像）', role: '后景全图水平镜像平面打印', color: '#38bdf8', accent: '#f8fafc' },
    ],
    steps: ['generator', 'place', 'run', 'film_peel', 'second_print'],
    stepLabels: {
      generator: '流沙画生成器',
      place: '正面放料与对位',
      run: '第 1 遍：打印前景',
      film_peel: '【手工】换后板放回对位',
      second_print: '第 2 遍：打印后景',
    },
    plainGuidance: '打开「流沙画生成器」选图并抠出前景，预览流沙效果后一键导出到画布 → 打印前景 → 换后板打印后景。',
    image: GENERATED_IMAGES.quicksand,
    guideSummary: '流沙画生成器支持自动识别前景与画笔微调，实时预览流沙流动效果，导出即可打印。',
    guidePoints: [
      '选前景与选流沙配色在生成器内一步完成，无需手动调参',
      '第 1 遍打前景，换上后板再打第 2 遍后景',
    ],
    stepHints: {
      generator: '打开「流沙画生成器」，选好图片与前景区域并点击生成，导出到画布即可。',
      run: '放好前板后，启动第 1 遍前景打印。',
      film_peel: '第 1 遍完成后，换上后板放回原位。',
      second_print: '对位后启动第 2 遍后景打印。',
    },
    imageTips: ['只需一张主体清晰的原图，在流沙画编辑器内一键拆分前景与后景。'],
    imageTools: ['import', 'cutout'],
    inkRequirement: {
      title: '彩墨 + 白墨',
      summary: '前后两遍均为平面打印，第 2 遍自动镜像。',
      channels: ['彩墨', '白墨'],
    },
    guideChapters: [
      {
        id: 'quicksand-3d',
        title: '为什么流沙画前后两面都是平面',
        subtitle: '立体景深来自前后亚克力板之间的流沙夹层，无需打印浮雕高度',
        visualKind: 'layers_3d',
        goodTip: '前景抠除背景后，摇晃流沙亮片会在主体后方流动穿梭。',
      },
    ],
  },
  {
    id: 'oilpaint',
    name: '油画',
    desc: '图像 AI 笔触效果图 · 深度图立体厚涂',
    category: '立体质感',
    dev: 'e',
    estMinutes: 24,
    requiredInks: ['彩墨', '白墨', '硬性光油（哑光）'],
    requiredInkPack: 'standard',
    extraSupplies: ['油画布框、实木画板或厚亚克力板'],
    pitfalls: [
      '笔触堆高消耗较多白墨，打印前请留意白墨余量。',
      '搭配哑光硬性光油更贴近真实亚麻油画观感。',
    ],
    layerStack3D: [
      { name: '油画布 / 硬质画板', role: '平整承托多层立体笔触', color: '#78350f', accent: '#b45309' },
      { name: '笔触白墨浮雕层（深度图）', role: '按油画效果图生成的笔触深度图逐层堆高', color: '#f8fafc', accent: '#cbd5e1' },
      { name: '高饱和彩墨 + 哑光光油', role: '呈现真实油画色彩层次与温润肌理', color: '#ea580c', accent: '#2563eb' },
    ],
    steps: ['ai_art', 'depth_gen', 'effect', 'place', 'run'],
    stepLabels: {
      ai_art: '图像 AI 生成油画笔触效果图',
      depth_gen: '深度图编辑器生成深度图',
      effect: '画笔纹理与浮雕高度',
      place: '放料与扫描对位',
      run: '开始加工',
    },
    plainGuidance: '先在图像 AI 生成油画笔触效果图 → 深度图编辑器按效果图生成深度图 → 调节画笔纹理与高度 → 放料扫描加工。',
    image: GENERATED_IMAGES.oilpaint,
    guideSummary: '图像 AI 生成油画笔触效果图，再由深度图编辑器生成笔触深度图，调节画笔纹理与高度后立体打印。',
    guidePoints: ['先用图像 AI 生成带厚涂笔触的油画效果图', '在深度图编辑器按效果图一键生成笔触深度图', '调节画笔纹理与高度后放画板扫描加工'],
    stepHints: {
      ai_art: '在「图像 AI」生成油画笔触效果图（也可直接上传高清油画原图）。',
      depth_gen: '在深度图编辑器按当前油画效果图一键生成笔触深度图。',
      effect: '调节画笔纹理风格与立体高度 (mm)，推荐哑光光油。',
    },
    imageTips: ['前往图像 AI 生成厚涂油画笔触效果图，或上传已有画作。'],
    imageTools: ['import', 'depth'],
    inkRequirement: {
      title: '彩墨 + 白墨 + 硬性光油',
      summary: '标准墨水即可复刻立体油画质感。',
      channels: ['彩墨', '白墨', '硬性光油'],
    },
    guideChapters: [
      {
        id: 'oilpaint-3d',
        title: '油画笔触分层结构',
        subtitle: '画板 → 笔触深度图白墨堆高 → 彩墨覆盖 → 哑光光油',
        visualKind: 'layers_3d',
        goodTip: '搭配哑光硬性光油可避免强反光，更贴近真实亚麻油画。',
      },
    ],
  },
  {
    id: 'embroidery',
    name: '仿刺绣',
    desc: 'AI 无底刺绣 + 必做自动抠图 · 针迹深度立体打印',
    category: '纹理',
    dev: 'e',
    estMinutes: 22,
    requiredInks: ['彩墨', '白墨', '硬性光油'],
    requiredInkPack: 'standard',
    extraSupplies: ['织物纹理板、皮革、硬质布板或亚克力'],
    pitfalls: [
      '仿刺绣必须执行自动抠图去除背景与针迹空隙，再生成深度图，才能做出真实绣花边缘。',
      '创作参数支持调节层数、方向、密度、线宽、光泽五项针迹质感。',
    ],
    layerStack3D: [
      { name: '布纹板 / 皮革 / 平板基材', role: '作为绣布底托衬托立体丝线', color: '#475569', accent: '#94a3b8' },
      { name: '定向针迹白墨层（深度图）', role: '按层数/方向/密度/线宽生成微凸走线', color: '#f8fafc', accent: '#e2e8f0' },
      { name: '丝感彩墨 + 针迹光泽层', role: '模拟真丝绣线在侧光下的柔润光泽', color: '#e11d48', accent: '#f59e0b' },
    ],
    steps: ['ai_art', 'depth_gen', 'effect', 'place', 'run'],
    stepLabels: {
      ai_art: '图像 AI 无底刺绣 + 必做自动抠图',
      depth_gen: '深度图编辑器生成针迹深度图',
      effect: '针迹参数（层数/方向/密度/线宽/光泽）',
      place: '放料与扫描对位',
      run: '开始加工',
    },
    plainGuidance: '在图像 AI 生成无底刺绣效果图并必做自动抠图（去背景+针迹空隙）→ 深度图编辑器按效果图生成深度图 → 调节针迹参数（层数/方向/密度/线宽/光泽）→ 放料扫描加工。',
    image: GENERATED_IMAGES.embroidery,
    guideSummary: 'AI 无底刺绣图 + 必做自动抠图去空隙 → 生成针迹深度图 → 调节层数/方向/密度/线宽/光泽五项针迹参数。',
    guidePoints: [
      '第 1 步必做自动抠图，彻底去除背景与针迹间空隙',
      '第 2 步由深度图编辑器生成刺绣针迹深度图',
      '第 3 步提供「层数 / 方向 / 密度 / 线宽 / 光泽」独立针迹参数',
    ],
    stepHints: {
      ai_art: '生成无底刺绣效果图后，务必点击「自动抠图」去除背景与针迹空隙。',
      depth_gen: '按抠净后的刺绣效果图一键生成针迹深度图。',
      effect: '调节针迹层数、走线方向、密度、线宽与丝线光泽。',
    },
    imageTips: ['AI 生成无底刺绣图后必做自动抠图去除背景与针迹空隙。'],
    imageTools: ['import', 'cutout', 'depth'],
    inkRequirement: {
      title: '彩墨 + 白墨 + 硬性光油',
      summary: '标准墨水即可打印高仿真立体针脚肌理。',
      channels: ['彩墨', '白墨', '硬性光油'],
    },
    guideChapters: [
      {
        id: 'embroidery-3d',
        title: '为什么仿刺绣必须先自动抠图',
        subtitle: '去除背景与针迹缝隙，避免底色干扰走线深度与丝线边缘',
        visualKind: 'layers_3d',
        goodTip: '侧光观察可见细腻丝线方向起伏，手感立体饱满。',
      },
    ],
  },
  {
    id: 'crystal',
    name: 'UV 水晶标',
    desc: '粘板贴 A 膜打印 · 覆膜机覆 B 膜 · 揭膜转贴器物',
    category: '平面',
    dev: 'e',
    estMinutes: 14,
    requiredInks: ['彩墨', '白墨', '光油'],
    requiredInkPack: 'standard',
    extraSupplies: ['水晶标 A 膜', '水晶标 B 膜（装于覆膜机）', '打印粘板', '覆膜机'],
    pitfalls: [
      'A 膜需胶面朝上铺平在粘板上，避免翘边。',
      'B 膜安装在覆膜机上，打印完 A 膜后过机覆合，再裁剪揭膜贴到器物上。',
    ],
    layerStack3D: [
      { name: '粘板 + A 膜（胶面朝上）', role: '粘板固定 A 膜，承接白彩光油打印', color: '#e2e8f0', accent: '#cbd5e1' },
      { name: '白墨 + 彩墨 + 光油', role: '打印立体晶莹图文', color: '#0ea5e9', accent: '#f43f5e' },
      { name: 'B 膜（覆膜机压合）', role: '覆膜机覆合 B 膜，揭开底纸转贴器物后撕除', color: '#bae6fd', accent: '#ffffff' },
    ],
    steps: ['image', 'effect', 'place', 'run', 'after'],
    stepLabels: {
      image: '导入透明底图案',
      effect: '设置光油厚度',
      place: '粘板铺 A 膜（胶朝上）',
      run: '打印到 A 膜',
      after: '覆膜机覆 B 膜 → 揭膜贴到器物',
    },
    plainGuidance: '将 A 膜胶面朝上铺平在粘板上打印，再将印好的 A 膜送入装有 B 膜的覆膜机压合，最后揭开底纸贴到器物表面并撕去 B 膜。',
    image: GENERATED_IMAGES.crystal,
    guideSummary: '粘板铺 A 膜打印 → 覆膜机覆 B 膜 → 揭膜贴到器物上。',
    guidePoints: [
      '粘板平铺 A 膜（胶面朝上）直接打印',
      '将印好的 A 膜过装有 B 膜的覆膜机压合',
      '裁剪揭开底纸，贴压到器物表面后撕去 B 膜',
    ],
    stepHints: {
      image: '上传透明背景 PNG 或先抠图去底。',
      effect: '按需调整水晶厚度。',
      place: '将 A 膜胶面朝上平贴在粘板上压平。',
      after: '将印好的 A 膜送入装有 B 膜的覆膜机覆合，裁剪揭膜贴到器物后撕去 B 膜。',
    },
    imageTips: ['建议上传透明背景 PNG。'],
    imageTools: ['import', 'cutout'],
    inkRequirement: {
      title: '常规 UV 墨水',
      summary: '配 A 膜、B 膜与覆膜机使用。',
      channels: ['彩墨', '白墨', '光油'],
    },
    guideChapters: [
      {
        id: 'crystal-3d',
        title: '水晶标工艺流程',
        subtitle: '粘板贴 A 膜打印 → 覆膜机覆 B 膜 → 揭膜贴到器物上',
        visualKind: 'layers_3d',
        goodTip: '覆完 B 膜压实后，撕膜更顺滑不易起边。',
      },
    ],
  },
  {
    id: 'cut',
    name: '激光加工',
    desc: '沿外轮廓切割、雕刻或划线',
    category: '激光',
    dev: 'r',
    estMinutes: 8,
    requiredInks: ['激光模组（如 Ray5 20W）'],
    requiredInkPack: 'laser',
    extraSupplies: ['蜂窝工作台', '排烟净化器', '激光防护眼镜'],
    pitfalls: [
      '穿透切割务必垫放蜂窝工作台，保护桌面并减少背面熏黑。',
      '切割过程务必开启排烟风机与吹气辅助，严禁无人看守。',
    ],
    layerStack3D: [
      { name: '蜂窝工作台', role: '架空板材底部，便于排烟防反烧', color: '#334155', accent: '#64748b' },
      { name: '板材（木板 / 亚克力）', role: '平放并调好激光焦距', color: '#b45309', accent: '#d97706' },
      { name: '闭合矢量穿透切口', role: '沿外轮廓精准穿透切割，支持防掉落连接点', color: '#ef4444', accent: '#fca5a5' },
    ],
    steps: ['image', 'place', 'run'],
    stepLabels: {
      image: '导入矢量/图案',
      place: '放置材料与对位',
      run: '确认并加工',
    },
    plainGuidance: '先导入矢量或提取外轮廓，垫好蜂窝台放件扫描即可开始切割。',
    image: GENERATED_IMAGES.cut,
    guideSummary: '沿闭合矢量轮廓穿透切割椴木、亚克力与皮革。',
    guidePoints: ['功率与速度按材料自动锁定', '小件建议开启防掉落连接点', '必须垫放蜂窝工作台并开启排烟'],
    stepHints: {},
    imageTips: ['导入 SVG/矢量图，或导入图片后一键提取闭合外轮廓。'],
    imageTools: ['import', 'lineart'],
    inkRequirement: {
      title: '激光模组（如 Ray5 20W）',
      summary: '仅激光设备支持。',
      channels: ['激光模组'],
    },
    guideChapters: [
      {
        id: 'cut-3d',
        title: '3D 工艺分层结构',
        subtitle: '板材（垫蜂窝台） → 闭合矢量穿透切口',
        visualKind: 'layers_3d',
        goodTip: '功率与速度已按所选板材自动锁定，零基础也能一次切透。',
      },
    ],
  },
  {
    id: 'engr',
    name: '激光雕刻照片',
    desc: '照片网点细腻雕刻木板与石板',
    category: '激光',
    dev: 'r',
    estMinutes: 14,
    requiredInks: ['激光模组（如 Ray5 20W）'],
    requiredInkPack: 'laser',
    extraSupplies: ['排烟净化器', '美纹纸（可选，防浅色木面熏黑）'],
    pitfalls: [
      '选择主体清晰、光影对比鲜明的照片，雕刻人像与宠物细节更立体。',
      '雕刻实木时保持吹气与排烟开启，木纹更干净无焦边。',
    ],
    layerStack3D: [
      { name: '木板 / 石板基材', role: '樱桃木、椴木或深色石板表面', color: '#92400e', accent: '#b45309' },
      { name: '细腻网点灰度烧蚀层', role: '自动增强对比度并转为细腻激光网点雕刻', color: '#451a03', accent: '#f59e0b' },
    ],
    steps: ['image', 'place', 'run'],
    stepLabels: {
      image: '导入照片与调色',
      place: '放置材料与对位',
      run: '确认并加工',
    },
    plainGuidance: '导入照片自动提对比度，放平木板扫描定位即可细腻雕刻。',
    image: GENERATED_IMAGES.engr,
    guideSummary: '把照片自动提对比度并转为细腻网点，雕刻在木板与石板表面。',
    guidePoints: ['功率与速度按材料自动锁定', '可选标准/细腻雕刻质感', '支持自动增强照片明暗对比'],
    stepHints: {},
    imageTips: ['导入人像或风景照片，画布调色支持一键增强对比度。'],
    imageTools: ['import', 'adjust'],
    inkRequirement: {
      title: '激光模组（如 Ray5 20W）',
      summary: '仅激光设备支持。',
      channels: ['激光模组'],
    },
    guideChapters: [
      {
        id: 'engr-3d',
        title: '3D 工艺分层结构',
        subtitle: '木板/石板 → 细腻网点灰度烧蚀层',
        visualKind: 'layers_3d',
        goodTip: '细腻网点算法可完整保留毛发与皮肤明暗过渡。',
      },
    ],
  },
];

export const EFFECTS_META: Record<EffectKind, EffectMeta> = {
  荧光: {
    color: '#ef4444',
    desc: '紫光灯下发光（仅荧光红 / 荧光橙）',
    params: [
      { label: '荧光颜色', type: 'choice', options: ['荧光红', '荧光橙'], defaultIdx: 0 },
    ],
  },
  夜光: {
    color: '#22c55e',
    desc: '暗处自主发光（墨水模式：白 / 白彩 / 白彩光）',
    params: [
      { label: '墨水模式', type: 'choice', options: ['白', '白彩', '白彩光'], defaultIdx: 2 },
    ],
  },
  烫金: {
    color: '#d4a017',
    desc: '烫金 / 烫银',
    params: [
      { label: '烫箔类型', type: 'choice', options: ['烫金', '烫银'], defaultIdx: 0 },
    ],
  },
  仿珐琅: {
    color: '#0284c7',
    desc: '透明基材透明光油浮雕 + CMYK 变色渐变',
    params: [],
  },
  哑光: {
    color: '#64748b',
    desc: '硬性光油哑光效果，适合细线条与防反光',
    params: [],
  },
  镜面: {
    color: '#0ea5e9',
    desc: '硬性光油镜面效果，适合块面提亮',
    params: [],
  },
  光油堆高: {
    color: '#06b6d4',
    desc: '局部立体微凸手感',
    params: [],
  },
  仿宝石: {
    color: '#9333ea',
    desc: '圆润凸起透明宝石弧面',
    params: [],
  },
  仿螺钿: {
    color: '#ec4899',
    desc: '幻彩贝壳贴膜流光区域',
    params: [],
  },
};

export const SPOT_INK_META: Record<
  SpotInkChannel,
  { label: string; color: string; shortLabel: string }
> = {
  white: { label: '白墨', shortLabel: '白墨', color: '#94a3b8' },
  cmyk: { label: 'CMYK', shortLabel: 'CMYK', color: '#0ea5e9' },
  varnish: { label: '光油', shortLabel: '光油', color: '#10b981' },
  fluo_red: { label: '荧光红', shortLabel: '荧光红', color: '#ff2a5f' },
  fluo_orange: { label: '荧光橙', shortLabel: '荧光橙', color: '#ff6b1a' },
  glow: { label: '夜光', shortLabel: '夜光', color: '#4ade80' },
  foil: { label: '冷烫胶', shortLabel: '冷烫胶', color: '#eab308' },
};

export function getLayerSpotInk(l: EffectLayer): SpotInkChannel {
  if (l.spotInk) return l.spotInk;
  if (l.fx === '荧光') {
    const idx = l.params['荧光颜色'] ?? l.params['荧光色系'] ?? 0;
    return idx === 1 ? 'fluo_orange' : 'fluo_red';
  }
  if (l.fx === '夜光') return 'glow';
  if (l.fx === '烫金') return 'foil';
  return 'varnish';
}

export function getAvailableSpotInks(
  device?: DeviceInfo | null,
  craftId?: string | null
): SpotInkChannel[] {
  const list: SpotInkChannel[] = ['white', 'cmyk', 'varnish'];
  if (device?.inkPack === 'fluorescent' || craftId === 'fluo') {
    list.push('fluo_red', 'fluo_orange');
  }
  if (device?.inkPack === 'glow' || craftId === 'glow') {
    list.push('glow');
  }
  if (device?.inkPack === 'cold_foil' || craftId === 'foil' || craftId === 'nacre') {
    list.push('foil');
  }
  return list;
}

export const TEXT_PRESETS: TextPreset[] = [
  {
    id: 'tp-vintage-1',
    category: '复古',
    label: '经典工坊',
    text: 'ATELIER 1986',
    fontFamily: 'Georgia',
    fontSize: 22,
    fontWeight: 700,
    letterSpacing: 3,
    fill: '#1e1b18',
    previewBg: 'linear-gradient(135deg, #f5efe6 0%, #e7dcc8 100%)',
  },
  {
    id: 'tp-vintage-2',
    category: '复古',
    label: '黑金招牌',
    text: 'HANDCRAFT',
    fontFamily: 'Georgia',
    fontSize: 21,
    fontWeight: 700,
    letterSpacing: 4,
    fill: '#b45309',
    strokeEnabled: true,
    strokeColor: '#78350f',
    strokeWidth: 0.6,
    previewBg: 'linear-gradient(135deg, #27221d 0%, #171411 100%)',
  },
  {
    id: 'tp-vintage-3',
    category: '复古',
    label: '弧形老字号',
    text: 'EST. STUDIO',
    fontFamily: 'Georgia',
    fontSize: 20,
    fontWeight: 700,
    letterSpacing: 3,
    fill: '#141923',
    arc: 38,
    previewBg: 'linear-gradient(135deg, #eef2f6 0%, #dfe7ef 100%)',
  },
  {
    id: 'tp-slogan-1',
    category: '标语',
    label: '潮玩粗体',
    text: 'LIMITED DROP',
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 24,
    fontWeight: 800,
    letterSpacing: 1,
    fill: '#111827',
    previewBg: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
  },
  {
    id: 'tp-slogan-2',
    category: '标语',
    label: '霓虹描边',
    text: 'CYBER UV',
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 24,
    fontWeight: 800,
    letterSpacing: 2,
    fill: '#ec4899',
    strokeEnabled: true,
    strokeColor: '#ffffff',
    strokeWidth: 1.5,
    previewBg: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)',
  },
  {
    id: 'tp-slogan-3',
    category: '标语',
    label: '极简编号',
    text: 'NO. 001 / 099',
    fontFamily: 'JetBrains Mono',
    fontSize: 16,
    fontWeight: 700,
    letterSpacing: 2,
    fill: '#2563eb',
    previewBg: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
  },
  {
    id: 'tp-grace-1',
    category: '优雅',
    label: '法式手写',
    text: 'Amour',
    fontFamily: 'Georgia',
    fontSize: 28,
    fontWeight: 400,
    fontItalic: true,
    letterSpacing: 1,
    fill: '#374151',
    previewBg: 'linear-gradient(135deg, #fdf2f8 0%, #fce7f3 100%)',
  },
  {
    id: 'tp-grace-2',
    category: '优雅',
    label: '烫金礼颂',
    text: 'GOLDEN',
    fontFamily: 'Georgia',
    fontSize: 24,
    fontWeight: 700,
    letterSpacing: 5,
    fill: '#ca8a04',
    previewBg: 'linear-gradient(135deg, #18181b 0%, #27272a 100%)',
  },
  {
    id: 'tp-badge-1',
    category: '徽章',
    label: '环形徽记',
    text: 'CUSTOM CRAFT',
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 18,
    fontWeight: 700,
    letterSpacing: 3,
    fill: '#dc2626',
    arc: 52,
    previewBg: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)',
  },
  {
    id: 'tp-badge-2',
    category: '徽章',
    label: '底弧印章',
    text: 'MADE IN STUDIO',
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 16,
    fontWeight: 700,
    letterSpacing: 2,
    fill: '#0f766e',
    arc: -44,
    previewBg: 'linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%)',
  },
  {
    id: 'tp-cn-1',
    category: '国风',
    label: '朱砂雅印',
    text: '东方造物',
    fontFamily: 'Noto Serif SC',
    fontSize: 26,
    fontWeight: 700,
    letterSpacing: 6,
    fill: '#b91c1c',
    previewBg: 'linear-gradient(135deg, #faf5f0 0%, #f3e5d8 100%)',
  },
  {
    id: 'tp-cn-2',
    category: '国风',
    label: '水墨题字',
    text: '山海清欢',
    fontFamily: 'Noto Serif SC',
    fontSize: 24,
    fontWeight: 600,
    letterSpacing: 5,
    fill: '#1e293b',
    previewBg: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
  },
];

export const PLATFORMS: Record<DeviceType, PlatformSpec[]> = {
  e: [
    {
      id: 'std',
      name: '标准平台',
      w: 330,
      h: 420,
      desc: '330×420',
      iconKey: 'flatbed',
      shapeKind: 'flatbed',
    },
    {
      id: 'mini',
      name: '迷你平台',
      w: 330,
      h: 110,
      desc: '330×110',
      iconKey: 'mini',
      shapeKind: 'mini',
    },
    {
      id: 'rotary',
      name: '旋转体',
      w: 314,
      h: 150,
      desc: 'Ø40–100',
      iconKey: 'rotary',
      shapeKind: 'rotary',
    },
    {
      id: 'roll',
      name: '卷对卷',
      w: 280,
      h: 360,
      desc: 'W280',
      iconKey: 'roll',
      shapeKind: 'roll',
    },
    {
      id: 'dtg',
      name: '服装平台',
      w: 300,
      h: 380,
      desc: '300×380',
      iconKey: 'dtg',
      shapeKind: 'dtg',
      clampMarginMm: 18,
    },
  ],
  r: [
    {
      id: 'std',
      name: '蜂窝平台',
      w: 400,
      h: 400,
      desc: '400×400',
      iconKey: 'flatbed',
      shapeKind: 'flatbed',
    },
    {
      id: 'rotary',
      name: '旋转体',
      w: 314,
      h: 150,
      desc: 'Ø5–100',
      iconKey: 'rotary',
      shapeKind: 'rotary',
    },
    {
      id: 'conv',
      name: '传送平台',
      w: 300,
      h: 380,
      desc: 'W300',
      iconKey: 'conveyor',
      shapeKind: 'roll',
    },
  ],
};

export const MATERIAL_CATEGORIES: MaterialCategory[] = [
  '常用',
  '塑料',
  '木材',
  '金属',
  '陶瓷与石材',
  '皮革与布料',
  '纸与转印膜',
  '玻璃与硅胶',
];

export const MATERIALS: MaterialSpec[] = [
  {
    id: 0,
    name: '透明亚克力',
    sku: 'AC001-03',
    brand: 'Longer 官方',
    category: '塑料',
    popular: true,
    defaultThickness: 3,
    color: '#d9ecff',
    textureGradient: 'linear-gradient(135deg, #f3f9ff 0%, #dbeeff 52%, #c7e3ff 100%)',
    recommendedModes: ['UV 平板模式', '彩色浮雕', '激光切割'],
    uvInkTip: '推荐白→彩或背印彩→白镜像模式，透明边更通透',
    surfaceFinish: '高光镜面透明',
    laserPower: 85,
    laserSpeed: 8,
    price: '¥ 49.00',
    packSpec: '300 × 300 × 3mm · 5 片装',
    inStock: true,
    buyUrl: 'https://www.longer3d.com/collections/materials',
    precautions: [
      {
        icon: 'static',
        title: '移除保护膜后去除静电',
        summary: '撕掉亚克力表面保护膜会产生静电，可能导致墨滴飞溅或边缘毛糙。',
        detail: '撕膜后请使用无尘布蘸取少量 75% 酒精轻拭板面，自然晾干 30 秒后再开始打印，可显著提升边缘锐度。',
      },
      {
        icon: 'primer',
        title: '高耐磨场景建议薄涂底涂液',
        summary: '亚克力表面光滑致密，制作钥匙扣、徽章等高频摩擦成品建议先底涂。',
        detail: '均匀薄擦一遍亚克力专用 UV 涂层液，静置 2 分钟挥发后打印，附着力可达百格测试 5B 级。',
      },
    ],
  },
  {
    id: 1,
    name: '黑色亚克力',
    sku: 'AC005-01',
    brand: 'Longer 官方',
    category: '塑料',
    popular: true,
    defaultThickness: 3,
    color: '#26292e',
    textureGradient: 'linear-gradient(135deg, #3c4149 0%, #23262b 52%, #17191d 100%)',
    recommendedModes: ['UV 平板模式', '烫金烫银', '激光切割'],
    uvInkTip: '深色基材务必开启高遮盖白墨打底，内缩 0.05mm 防露白边',
    surfaceFinish: '镜面亮黑',
    laserPower: 82,
    laserSpeed: 9,
    price: '¥ 56.00',
    packSpec: '300 × 300 × 3mm · 5 片装',
    inStock: true,
    buyUrl: 'https://www.longer3d.com/collections/materials',
    precautions: [
      {
        icon: 'primer',
        title: '打印前需要进行底涂处理',
        summary: '当前选择材料的表面较光滑，不易附着墨水，可能影响附着力、显色效果与耐磨性。',
        detail: '建议打印前使用亚克力专用表面处理剂单向薄涂，避免堆积产生白雾，待表面完全干燥后上机定位。',
      },
      {
        icon: 'static',
        title: '移除保护膜后去除静电',
        summary: '撕掉亚克力表面保护膜后，可能会产生少量静电影响落墨精度。',
        detail: '建议使用酒精布或防静电湿巾轻轻擦拭亚克力表面即可有效去除静电，待表面自然晾干后再执行视觉扫描。',
      },
    ],
  },
  {
    id: 2,
    name: '陶瓷冰箱贴',
    sku: 'OT017-01',
    brand: 'Longer 官方',
    category: '陶瓷与石材',
    popular: true,
    defaultThickness: 4.5,
    color: '#ecebe7',
    textureGradient: 'linear-gradient(145deg, #f5f4f0 0%, #e7e5df 60%, #dad7cf 100%)',
    recommendedModes: ['UV 平板模式', '局部光油'],
    uvInkTip: '釉面反光强，建议开启自动激光测高并叠加哑光/局部光油',
    surfaceFinish: '亮面陶瓷釉面',
    laserPower: 60,
    laserSpeed: 35,
    price: '¥ 68.00',
    packSpec: '65 × 65 × 4.5mm · 10 枚装',
    inStock: true,
    buyUrl: 'https://www.longer3d.com/collections/materials',
    precautions: [
      {
        icon: 'primer',
        title: '打印前需要进行底涂处理',
        summary: '陶瓷釉面极其光滑且无孔隙，直接打印可能导致固化后墨层起皮脱落。',
        detail: '打印前先用酒精清洁油污，再用陶瓷/玻璃专用底涂剂均匀擦涂一遍，晾干 3 分钟后即可获得持久防水附着力。',
      },
      {
        icon: 'focus',
        title: '摆放时确保表面平稳',
        summary: '陶瓷坯体可能存在轻微高低差，摆放平稳有助于提升边缘清晰度。',
        detail: '将陶瓷件平放在打印平台区域内，避免垫起或倾斜，打印前执行一次视觉扫描对位即可。',
      },
    ],
  },
  {
    id: 3,
    name: '白色釉面陶瓷板',
    sku: 'CE012-02',
    brand: 'Longer 官方',
    category: '陶瓷与石材',
    popular: true,
    defaultThickness: 5,
    color: '#f2f3f5',
    textureGradient: 'linear-gradient(155deg, #ffffff 0%, #eef0f3 58%, #e2e5ea 100%)',
    recommendedModes: ['UV 平板模式', '彩色浮雕', '仿螺钿'],
    uvInkTip: '底色洁白可选择“仅彩色”或薄白墨模式，画质更细腻',
    surfaceFinish: '高白瓷釉',
    laserPower: 65,
    laserSpeed: 30,
    price: '¥ 79.00',
    packSpec: '150 × 150 × 5mm · 6 片装',
    inStock: false,
    buyUrl: 'https://www.longer3d.com/collections/materials',
    precautions: [
      {
        icon: 'primer',
        title: '打印前需要进行底涂处理',
        summary: '釉面致密光滑，未做底涂预处理会影响防刮与水洗耐久性。',
        detail: '配合陶瓷专用 UV 底涂液，在无尘环境下薄擦并静置 3 分钟，可支持长期室内摆件与杯垫使用。',
      },
      {
        icon: 'clean',
        title: '避免边缘溢墨沾染',
        summary: '陶瓷板边缘带有微倒角，建议图文距离边缘预留 2mm 安全出血。',
        detail: '视觉扫描对齐后可通过右侧对齐工具居中并适当缩小 2mm，边缘轮廓更规整。',
      },
    ],
  },
  {
    id: 4,
    name: '椴木胶合板',
    sku: 'WD003-03',
    brand: 'Longer 官方',
    category: '木材',
    popular: true,
    defaultThickness: 3,
    color: '#e0c7a0',
    textureGradient: 'repeating-linear-gradient(92deg, #e5cfa9 0px, #d9bc8e 16px, #ebd7b5 30px, #d5b687 46px)',
    recommendedModes: ['激光切割', '激光雕刻', 'UV 平板模式'],
    uvInkTip: '多孔木纹吸墨较快，建议白墨打底 100% 防止木色透底偏黄',
    surfaceFinish: '细腻哑光原木纹',
    laserPower: 80,
    laserSpeed: 10,
    price: '¥ 42.00',
    packSpec: '300 × 300 × 3mm · 10 片装',
    inStock: true,
    buyUrl: 'https://www.longer3d.com/collections/materials',
    precautions: [
      {
        icon: 'ventilation',
        title: '激光切割请开启气泵辅助与排烟',
        summary: '胶合板切割时容易在切口边缘产生焦痕与烟油。',
        detail: '开启气泵辅助并将木板架空于蜂窝工作台，可在切面表面贴一层美纹纸进一步防止烟熏发黄。',
      },
      {
        icon: 'clean',
        title: '检查板材平整度',
        summary: '薄木板受潮可能微翘，影响激光焦距或 UV 落墨清晰度。',
        detail: '建议使用磁吸压块固定四角，并在平台中心执行一次机器自动测高。',
      },
    ],
  },
  {
    id: 5,
    name: '樱桃木实木板',
    sku: 'WD008-05',
    brand: 'Longer 官方',
    category: '木材',
    popular: true,
    defaultThickness: 5,
    color: '#c99363',
    textureGradient: 'repeating-linear-gradient(90deg, #cf9a6b 0px, #c08655 18px, #d7a577 32px, #ba7e4d 48px)',
    recommendedModes: ['激光雕刻', 'UV 彩色浮雕'],
    uvInkTip: '自带温润暖棕木纹，局部彩印留白露出原木肌理质感极佳',
    surfaceFinish: '细磨天然实木',
    laserPower: 70,
    laserSpeed: 42,
    price: '¥ 88.00',
    packSpec: '200 × 300 × 5mm · 4 片装',
    inStock: true,
    buyUrl: 'https://www.longer3d.com/collections/materials',
    precautions: [
      {
        icon: 'focus',
        title: '照片雕刻推荐开启 Floyd 抖动算法',
        summary: '樱桃木碳化色阶丰富，采用灰度 + Floyd-Steinberg 抖动细节过渡最自然。',
        detail: '在“调整图片”中开启灰度与 Floyd 抖动，适当提高对比度 +15，可清晰呈现人物发丝与山林层次。',
      },
    ],
  },
  {
    id: 6,
    name: '深棕色头层牛皮皮革',
    sku: 'LT004-02',
    brand: 'Longer 官方',
    category: '皮革与布料',
    popular: true,
    defaultThickness: 2,
    color: '#6e4226',
    textureGradient: 'radial-gradient(circle at 28% 24%, #825132 0%, #633920 62%, #4c2a16 100%)',
    recommendedModes: ['UV 平板模式', '烫金烫银', '激光雕刻'],
    uvInkTip: '深棕皮面请开启白墨打底并选用柔性光油，弯折不易开裂',
    surfaceFinish: '天然荔枝细纹牛皮',
    laserPower: 48,
    laserSpeed: 28,
    price: '¥ 95.00',
    packSpec: '200 × 300 × 2mm · 3 张装',
    inStock: true,
    buyUrl: 'https://www.longer3d.com/collections/materials',
    precautions: [
      {
        icon: 'clean',
        title: '打印前擦除表面油脂与蜡层',
        summary: '头层牛皮表面可能含有护皮油脂，会降低 UV 墨水润湿附着。',
        detail: '用干软布轻擦去除浮油，避免使用强溶剂破坏皮面纹理；激光雕刻后可用微湿布轻拭焦粉。',
      },
      {
        icon: 'heat',
        title: '避免过厚堆高导致弯折龟裂',
        summary: '柔性皮具（卡包、表带）建议将光油堆高控制在 0.4mm 以内。',
        detail: '硬质桌面皮垫可正常使用立体浮雕，频繁弯折部位建议选择标准彩印或局部烫金。',
      },
    ],
  },
  {
    id: 7,
    name: '拉丝阳极氧化金属板',
    sku: 'MT002-01',
    brand: 'Longer 官方',
    category: '金属',
    popular: true,
    defaultThickness: 1,
    color: '#b8c0cc',
    textureGradient: 'repeating-linear-gradient(0deg, #cfd6e0 0px, #b8c1ce 2px, #dce1e8 4px)',
    recommendedModes: ['UV 平板模式', '激光雕刻', '仿宝石'],
    uvInkTip: '金属拉丝反光强，可选择局部留白透出金属拉丝原质感',
    surfaceFinish: '金属拉丝银灰',
    laserPower: 95,
    laserSpeed: 18,
    price: '¥ 62.00',
    packSpec: '200 × 300 × 1mm · 5 片装',
    inStock: true,
    buyUrl: 'https://www.longer3d.com/collections/materials',
    precautions: [
      {
        icon: 'primer',
        title: '金属表面需涂抹金属专用底涂',
        summary: '未涂层的铝合金表面张力低，UV 墨层在金属划擦测试中易脱落。',
        detail: '清洁指纹后均匀喷涂/擦涂金属专用 UV 底涂液，晾干后打印，户外铭牌建议再覆盖全幅保护光油。',
      },
      {
        icon: 'focus',
        title: '注意强光反射干扰视觉识别',
        summary: '镜面或高反光金属在相机扫描时可能产生局部高光过曝。',
        detail: '建议适当微调机舱补光或使用精准激光测高确认 Z 轴高度。',
      },
    ],
  },
  {
    id: 8,
    name: '特种美术卡纸（350g）',
    sku: 'PP011-01',
    brand: 'Longer 官方',
    category: '纸与转印膜',
    popular: true,
    defaultThickness: 0.5,
    color: '#e9c8db',
    textureGradient: 'linear-gradient(140deg, #f3dae9 0%, #e5bed4 55%, #d9aec7 100%)',
    recommendedModes: ['UV 平板模式', '烫金烫银', '激光切割'],
    uvInkTip: '纸张平整度敏感，请将四角压平固定并控制墨量防卷边',
    surfaceFinish: '细腻棉感哑光纸面',
    laserPower: 25,
    laserSpeed: 38,
    price: '¥ 29.00',
    packSpec: 'A4 尺寸 · 30 张装',
    inStock: true,
    buyUrl: 'https://www.longer3d.com/collections/materials',
    precautions: [
      {
        icon: 'clean',
        title: '确保纸张平铺贴紧平台固定',
        summary: '轻薄纸张受打印头气流影响容易翘起蹭头。',
        detail: '将纸张平铺贴紧平台原点，并使用低粘定位胶带固定四角防止翘边。',
      },
    ],
  },
  {
    id: 9,
    name: '官方 75 LPI 光栅卡',
    sku: 'LN075-01',
    brand: 'Longer 官方',
    category: '纸与转印膜',
    popular: false,
    defaultThickness: 0.6,
    color: '#cfe2f3',
    textureGradient: 'repeating-linear-gradient(90deg, #e7f1fb 0px, #cde0f2 3px, #f6fbff 6px)',
    recommendedModes: ['光栅卡模式', 'UV 平板模式'],
    uvInkTip: '光栅面朝下，在背面光面开启镜像背印（彩→白墨覆盖）',
    surfaceFinish: '精密柱镜光学 PET',
    laserPower: 0,
    laserSpeed: 0,
    price: '¥ 75.00',
    packSpec: '120 × 76mm · 20 张装',
    inStock: true,
    buyUrl: 'https://www.longer3d.com/collections/materials',
    precautions: [
      {
        icon: 'focus',
        title: '严格核对光栅纹路方向与正反面',
        summary: '打印面为光栅卡光滑背面，且物理纹路方向需与光栅编辑器设置完全一致。',
        detail: '放反面或纹路旋转 90° 会导致无法产生变图与 3D 视差；请在“UV 打印参数”中确保开启背印镜像。',
      },
    ],
  },
  {
    id: 10,
    name: '纯棉 T 恤布料（DTG）',
    sku: 'TX001-01',
    brand: 'Longer 官方',
    category: '皮革与布料',
    popular: false,
    defaultThickness: 1.5,
    color: '#f4f4f6',
    textureGradient: 'repeating-linear-gradient(45deg, #f8f8fa 0px, #eceef2 4px, #f8f8fa 8px)',
    recommendedModes: ['DTG 服装打印平台', 'UV / DTF 转印'],
    uvInkTip: '请切换至 DTG 服装打印平台并确保织物拉平压框固定',
    surfaceFinish: '260g 高支精梳纯棉',
    laserPower: 20,
    laserSpeed: 60,
    price: '¥ 59.00',
    packSpec: '白色 / 黑色 M–XL 均码 · 单件',
    inStock: true,
    buyUrl: 'https://www.longer3d.com/collections/materials',
    precautions: [
      {
        icon: 'primer',
        title: '深色棉织物需先喷涂衣物预处理液',
        summary: '预处理液可锁住白墨不渗入纤维，大幅提升耐水洗牢度与色彩鲜艳度。',
        detail: '均匀雾化喷涂预处理液后，用热压机 160°C 压平烘干 30 秒，抚平毛羽后再装入 DTG 托盘压框。',
      },
      {
        icon: 'heat',
        title: '打印完成后需热压固色',
        summary: 'DTG 织物打印完成后需高温固色以确保机洗不褪色。',
        detail: '覆上耐高温隔离纸，以 165°C 中等压力热压 60 秒即可完成固色。',
      },
    ],
  },
  {
    id: 11,
    name: '磨砂玻璃保温杯（圆柱）',
    sku: 'GL009-01',
    brand: 'Longer 官方',
    category: '玻璃与硅胶',
    popular: false,
    defaultThickness: 2.5,
    color: '#d8e9e8',
    textureGradient: 'linear-gradient(125deg, #eaf5f4 0%, #cce0df 55%, #b8d3d1 100%)',
    recommendedModes: ['圆柱体 / 旋转体平台', 'UV 荧光 / 浮雕'],
    uvInkTip: '请切换为圆柱体平台并核对杯身直径与中轴线对位',
    surfaceFinish: '细腻磨砂硼硅玻璃',
    laserPower: 55,
    laserSpeed: 30,
    price: '¥ 89.00',
    packSpec: '直径 76mm · 高 180mm · 2 只装',
    inStock: true,
    buyUrl: 'https://www.longer3d.com/collections/materials',
    precautions: [
      {
        icon: 'primer',
        title: '玻璃材质必须进行底涂处理',
        summary: '玻璃表面化学惰性强，未底涂遇温水浸泡容易整体剥离。',
        detail: '用酒精彻底脱脂后薄擦玻璃专用 UV 底涂液，晾干后再卡入圆柱体旋转夹具水平调平。',
      },
      {
        icon: 'focus',
        title: '确认杯身中轴线与夹具水平',
        summary: '杯身若有锥度请先调节尾部支架高度，使打印母线保持绝对水平。',
        detail: '在圆柱体画布上将主体 Logo 对齐绿色“中轴线”，避免接缝错位。',
      },
    ],
  },
];

export const FONTS = [
  'Plus Jakarta Sans',
  'Noto Sans SC',
  'Georgia',
  'JetBrains Mono',
  'Arial Black',
  'Times New Roman',
];

export const LENTICULAR_SCENES: Array<{
  name: string;
  min: number;
  max: number;
  desc: string;
  defaultDir: number | null;
}> = [
  { name: '图片变换', min: 2, max: 5, desc: '2–5 帧差异画面，默认上下翻转', defaultDir: 1 },
  { name: '可打印动画', min: 5, max: 12, desc: '5–12 帧连续动作，默认上下翻转', defaultDir: 1 },
  { name: '3D 效果', min: 8, max: 20, desc: '8–20 帧多角度视图，默认左右视差', defaultDir: 0 },
  { name: '自由创作', min: 2, max: 20, desc: '2–20 帧自选方向与规格合成', defaultDir: null },
];

export const SAMPLE_ART_GALLERY = [
  { id: 'art-lent-1', name: '日落海浪平面图', tag: '平面插画 · 适合光栅/浮雕', url: CRAFT_BEFORE_IMAGES.lent },
  { id: 'art-lent-2', name: '赛博机甲平面图', tag: '平面漫画 · 适合光栅变画', url: CRAFT_FLAT_SAMPLES.lent },
  { id: 'art-fox', name: '秋林狐狸插画', tag: '插画 · 适合彩印/浮雕', url: GENERATED_IMAGES.artwork },
  { id: 'art-lightbox', name: '和风灯笼街插画', tag: '清晰线稿 · 适合灯光画', url: CRAFT_FLAT_SAMPLES.lightbox },
  { id: 'art-deer', name: '星夜月鹿平面图', tag: '线稿插画 · 适合夜光画', url: CRAFT_BEFORE_IMAGES.glow },
  { id: 'art-crest', name: '皇家纹章平面图', tag: '扁平矢量 · 适合烫金', url: CRAFT_FLAT_SAMPLES.foil },
  { id: 'art-lotus', name: '玉兰锦鲤平面图', tag: '国风漆画 · 适合仿螺钿', url: CRAFT_FLAT_SAMPLES.nacre },
  { id: 'art-enamel', name: '秋林红狐彩窗图', tag: '分区线稿 · 适合仿玻璃珐琅', url: CRAFT_FLAT_SAMPLES.enamel },
  { id: 'art-oil', name: '海岸灯塔风景原画', tag: '平涂风景 · 适合立体油画', url: CRAFT_FLAT_SAMPLES.oilpaint },
];

export const AI_WORKFLOWS = [
  { name: '照片 → 荧光海报', recId: 'fluo', duration: '约 5 分钟', img: GENERATED_IMAGES.fluo },
  { name: 'Logo → 烫金徽章', recId: 'foil', duration: '约 4 分钟', img: GENERATED_IMAGES.foil },
  { name: '多张图 → 光栅卡', recId: 'lent', duration: '约 8 分钟', img: GENERATED_IMAGES.lent },
  { name: '照片 → 仿玻璃珐琅', recId: 'enamel', duration: '约 5 分钟', img: GENERATED_IMAGES.enamel },
  { name: '照片 → 樱桃木雕刻', recId: 'engr', duration: '约 4 分钟', img: GENERATED_IMAGES.engr },
];

export function createDefaultImageOps(src: string = GENERATED_IMAGES.artwork): ImageOps {
  return {
    src,
    cutoutSeeds: [],
    cutoutDots: [],
    cutoutInvert: false,
    smartCutout: false,
    adj: {
      br: 0,
      ct: 0,
      sat: 0,
      temp: 0,
      gray: false,
      inv: false,
      bin: false,
      dith: 0,
    },
    line: {
      on: false,
      dt: 52,
      w: 2,
      detail: 50,
      inv: false,
    },
    dp: {
      gen: 0,
      src: 0,
      th: 2.5,
      sm: 14,
      inv: false,
      lo: 5,
      hi: 95,
      brightness: 0,
      contrast: 0,
      highlights: 0,
      shadows: 0,
      hardness: 50,
      customMapUrl: null,
      customMapName: undefined,
      dots: [],
      tool: 1,
      br: 50,
      strength: 50,
    },
    crop: {
      x: 0,
      y: 0,
      w: 1,
      h: 1,
      shape: 'rect',
    },
    film: {
      pat: 0,
      scale: 60,
      rot: 30,
    },
    upscaled: false,
  };
}

export function createDefaultLenticular(): LenticularState {
  return {
    scene: 0,
    frames: [],
    dir: 0,
    card: 0,
    w: 120,
    h: 76,
    lpi: 75,
    tab: 'edit',
    gen: 0,
    view: 35,
    aiLoading: false,
    parallelCalibrated: false,
    testChartPrinted: false,
    reliefLayers: 8,
    reliefTotalHeight: 0.8,
    reliefPreviewKind: 'color',
    reliefMapReady: false,
  };
}

export function getRecommendedPrintParams(
  recId: string | null,
  matIdx: number
): PrintParams {
  const mat = MATERIALS[matIdx] ?? MATERIALS[0];
  const isLightWhiteBase = mat.id === 2 || mat.id === 8;
  const isWoodOrLeather = mat.category === '木材' || mat.category === '皮革与布料';

  if (recId === 'gem') {
    return {
      useRecommended: true,
      freeModeUnlocked: false,
      printMode: 'relief',
      quality: 2,
      inkMode: 'wcv',
      whitePasses: 2,
      colorPasses: 1,
      varnishPasses: 2,
      varnishFinish: 'glossy',
      uvPrintPower: 1,
      uvCurePower: 100,
      cureOnlyPass: true,
      varnishOrder: ['镜面', '哑光'],
      inset: 0.15,
      reliefHeight: 2.4,
      smoothness: 4,
      invertRelief: false,
      edgeStyle: 'smooth',
      mirror: false,
    };
  }

  if (recId === 'relief') {
    return {
      useRecommended: true,
      freeModeUnlocked: false,
      printMode: 'relief',
      quality: 2,
      inkMode: 'wcv',
      whitePasses: 2,
      colorPasses: 1,
      varnishPasses: 1,
      varnishFinish: 'matte',
      uvPrintPower: 100,
      uvCurePower: 100,
      cureOnlyPass: false,
      varnishOrder: ['镜面', '哑光'],
      inset: 0.05,
      reliefHeight: 2.5,
      smoothness: 3,
      invertRelief: false,
      edgeStyle: 'smooth',
      mirror: false,
    };
  }

  if (recId === 'varn') {
    return {
      useRecommended: true,
      freeModeUnlocked: false,
      printMode: 'flat',
      quality: 2,
      inkMode: 'wcv',
      whitePasses: 1,
      colorPasses: 1,
      varnishPasses: 2,
      varnishFinish: 'glossy',
      uvPrintPower: 0,
      uvCurePower: 100,
      cureOnlyPass: true,
      varnishOrder: ['镜面', '哑光'],
      inset: 0.05,
      reliefHeight: 0.8,
      smoothness: 2,
      invertRelief: false,
      edgeStyle: 'smooth',
      mirror: false,
    };
  }

  if (recId === 'lent') {
    return {
      useRecommended: true,
      freeModeUnlocked: false,
      printMode: 'flat',
      quality: 2,
      inkMode: 'cw',
      whitePasses: 2,
      colorPasses: 1,
      varnishPasses: 0,
      varnishFinish: 'glossy',
      uvPrintPower: 100,
      uvCurePower: 100,
      cureOnlyPass: false,
      varnishOrder: ['镜面', '哑光'],
      inset: 0.05,
      reliefHeight: 1.0,
      smoothness: 2,
      invertRelief: false,
      edgeStyle: 'vertical',
      mirror: true,
    };
  }

  if (recId === 'relief_lent') {
    return {
      useRecommended: true,
      freeModeUnlocked: false,
      printMode: 'relief',
      quality: 2,
      inkMode: 'wc',
      whitePasses: 8,
      colorPasses: 1,
      varnishPasses: 0,
      varnishFinish: 'glossy',
      uvPrintPower: 100,
      uvCurePower: 100,
      cureOnlyPass: false,
      varnishOrder: ['镜面', '哑光'],
      inset: 0.05,
      reliefHeight: 0.8,
      smoothness: 2,
      invertRelief: false,
      edgeStyle: 'smooth',
      mirror: false,
    };
  }

  if (recId === 'nacre') {
    const needsWhiteBase = matIdx !== 0 && matIdx !== 2 && matIdx !== 7 && matIdx !== 8;
    return {
      useRecommended: true,
      freeModeUnlocked: false,
      printMode: 'flat',
      quality: 1,
      inkMode: needsWhiteBase ? 'wcv' : 'cv',
      whitePasses: needsWhiteBase ? 1 : 0,
      colorPasses: 1,
      varnishPasses: 1,
      varnishFinish: 'glossy',
      uvPrintPower: 1,
      uvCurePower: 100,
      cureOnlyPass: false,
      varnishOrder: ['镜面', '哑光'],
      inset: 0.1,
      reliefHeight: 0.8,
      smoothness: 2,
      invertRelief: false,
      edgeStyle: 'vertical',
      mirror: false,
    };
  }

  if (recId === 'foil') {
    return {
      useRecommended: true,
      freeModeUnlocked: false,
      printMode: 'flat',
      quality: 2,
      inkMode: 'wcv',
      whitePasses: 1,
      colorPasses: 1,
      varnishPasses: 1,
      varnishFinish: 'glossy',
      uvPrintPower: 1,
      uvCurePower: 100,
      cureOnlyPass: false,
      varnishOrder: ['镜面', '哑光'],
      inset: 0.1,
      reliefHeight: 0.6,
      smoothness: 2,
      invertRelief: false,
      edgeStyle: 'vertical',
      mirror: false,
    };
  }

  if (recId === 'enamel') {
    return {
      useRecommended: true,
      freeModeUnlocked: false,
      printMode: 'relief',
      quality: 2,
      inkMode: 'wcv',
      whitePasses: 5,
      colorPasses: 1,
      varnishPasses: 2,
      varnishFinish: 'glossy',
      uvPrintPower: 0,
      uvCurePower: 100,
      cureOnlyPass: true,
      varnishOrder: ['镜面', '哑光'],
      inset: 0.05,
      reliefHeight: 1.2,
      smoothness: 4,
      invertRelief: false,
      edgeStyle: 'smooth',
      mirror: false,
    };
  }

  if (recId === 'fluo' || recId === 'glow') {
    return {
      useRecommended: true,
      freeModeUnlocked: false,
      printMode: 'flat',
      quality: 2,
      inkMode: 'wcv',
      whitePasses: 2,
      colorPasses: 1,
      varnishPasses: 1,
      varnishFinish: 'matte',
      uvPrintPower: 100,
      uvCurePower: 100,
      cureOnlyPass: false,
      varnishOrder: ['镜面', '哑光'],
      inset: 0.05,
      reliefHeight: 0.6,
      smoothness: 2,
      invertRelief: false,
      edgeStyle: 'smooth',
      mirror: false,
    };
  }

  if (recId === 'lightbox') {
    return {
      useRecommended: true,
      freeModeUnlocked: false,
      printMode: 'flat',
      quality: 2,
      inkMode: 'cwc',
      whitePasses: 2,
      colorPasses: 2,
      varnishPasses: 0,
      varnishFinish: 'glossy',
      uvPrintPower: 100,
      uvCurePower: 100,
      cureOnlyPass: false,
      varnishOrder: ['镜面', '哑光'],
      inset: 0.1,
      reliefHeight: 0.6,
      smoothness: 2,
      invertRelief: false,
      edgeStyle: 'smooth',
      mirror: false,
    };
  }

  if (recId === 'quicksand') {
    return {
      useRecommended: true,
      freeModeUnlocked: false,
      printMode: 'flat',
      quality: 2,
      inkMode: 'cw',
      whitePasses: 2,
      colorPasses: 1,
      varnishPasses: 0,
      varnishFinish: 'glossy',
      uvPrintPower: 100,
      uvCurePower: 100,
      cureOnlyPass: false,
      varnishOrder: ['镜面', '哑光'],
      inset: 0.1,
      reliefHeight: 0.6,
      smoothness: 2,
      invertRelief: false,
      edgeStyle: 'vertical',
      mirror: true,
    };
  }

  if (recId === 'oilpaint') {
    return {
      useRecommended: true,
      freeModeUnlocked: false,
      printMode: 'relief',
      quality: 2,
      inkMode: 'wcv',
      whitePasses: 5,
      colorPasses: 1,
      varnishPasses: 1,
      varnishFinish: 'matte',
      uvPrintPower: 100,
      uvCurePower: 100,
      cureOnlyPass: false,
      varnishOrder: ['镜面', '哑光'],
      inset: 0.1,
      reliefHeight: 1.2,
      smoothness: 3,
      invertRelief: false,
      edgeStyle: 'smooth',
      mirror: false,
    };
  }

  if (recId === 'embroidery') {
    return {
      useRecommended: true,
      freeModeUnlocked: false,
      printMode: 'texture',
      quality: 2,
      inkMode: 'wc',
      whitePasses: 4,
      colorPasses: 1,
      varnishPasses: 0,
      varnishFinish: 'matte',
      uvPrintPower: 100,
      uvCurePower: 100,
      cureOnlyPass: false,
      varnishOrder: ['镜面', '哑光'],
      inset: 0.1,
      reliefHeight: 0.8,
      smoothness: 2,
      invertRelief: false,
      edgeStyle: 'smooth',
      mirror: false,
    };
  }

  if (recId === 'woodgrain') {
    return {
      useRecommended: true,
      freeModeUnlocked: false,
      printMode: 'texture',
      quality: 2,
      inkMode: 'wcv',
      whitePasses: 2,
      colorPasses: 1,
      varnishPasses: 1,
      varnishFinish: 'matte',
      uvPrintPower: 100,
      uvCurePower: 100,
      cureOnlyPass: false,
      varnishOrder: ['镜面', '哑光'],
      inset: 0.1,
      reliefHeight: 0.8,
      smoothness: 2,
      invertRelief: false,
      edgeStyle: 'smooth',
      mirror: false,
    };
  }

  if (recId === 'stonegrain') {
    return {
      useRecommended: true,
      freeModeUnlocked: false,
      printMode: 'texture',
      quality: 2,
      inkMode: 'wcv',
      whitePasses: 2,
      colorPasses: 1,
      varnishPasses: 1,
      varnishFinish: 'matte',
      uvPrintPower: 100,
      uvCurePower: 100,
      cureOnlyPass: false,
      varnishOrder: ['镜面', '哑光'],
      inset: 0.1,
      reliefHeight: 1.0,
      smoothness: 2,
      invertRelief: false,
      edgeStyle: 'smooth',
      mirror: false,
    };
  }

  if (recId === 'crystal') {
    return {
      useRecommended: true,
      freeModeUnlocked: false,
      printMode: 'texture',
      quality: 2,
      inkMode: 'wcv',
      whitePasses: 2,
      colorPasses: 1,
      varnishPasses: 2,
      varnishFinish: 'glossy',
      uvPrintPower: 0,
      uvCurePower: 100,
      cureOnlyPass: true,
      varnishOrder: ['镜面', '哑光'],
      inset: 0.1,
      reliefHeight: 0.6,
      smoothness: 4,
      invertRelief: false,
      edgeStyle: 'smooth',
      mirror: false,
    };
  }

  const defaultInk: InkChannelMode = isLightWhiteBase ? 'c' : 'wc';
  return {
    useRecommended: true,
    freeModeUnlocked: recId === null,
    printMode: 'flat',
    quality: 1,
    inkMode: defaultInk,
    whitePasses: defaultInk.includes('w') ? 1 : 0,
    colorPasses: defaultInk.includes('c') ? 1 : 0,
    varnishPasses: 0,
    varnishFinish: isWoodOrLeather ? 'matte' : 'glossy',
    uvPrintPower: 100,
    uvCurePower: 100,
    cureOnlyPass: false,
    varnishOrder: ['镜面', '哑光'],
    inset: 0.2,
    reliefHeight: 1.0,
    smoothness: 2,
    invertRelief: false,
    edgeStyle: 'smooth',
    mirror: false,
  };
}

export function getRecommendedPrintReason(recId: string | null, matIdx: number): string {
  const mat = MATERIALS[matIdx] ?? MATERIALS[0];
  if (recId === 'enamel') {
    return `仿玻璃珐琅在透明亚克力或玻璃上免白墨打印 CMYK 彩窗渐变，并叠加透明光油浮雕，透光晶莹立体。`;
  }
  if (recId === 'relief') {
    return `${mat.name}做浮雕推荐精细画质，画面更清楚，凸起层次更明显。`;
  }
  if (recId === 'gem') {
    return `${mat.name}做仿宝石推荐精细画质加镜面光油，表面更圆润透亮。`;
  }
  if (recId === 'varn') {
    return `${mat.name}推荐纹理模式加镜面光油，局部高亮而且摸起来有质感。`;
  }
  if (recId === 'lent') {
    return `光栅片平滑面朝上印刷（先打彩色后打白色并自动镜像），翻看底面光栅纹路即可看到变画效果。`;
  }
  if (recId === 'relief_lent') {
    return `浮雕光栅画通过 6–11 层白墨棱镜与交错彩图同步成型，总高建议 0.6–1.0 mm。`;
  }
  if (recId === 'nacre') {
    return `${mat.name}适合 2mm 平面前处理底涂后一轮底色+冷烫光油、冷裱转印螺钿膜再二次彩印；深色基材可开启白墨打底。`;
  }
  if (recId === 'foil') {
    return `${mat.name}推荐精细画质加冷烫光油，金属光泽更饱满。`;
  }
  if (recId === 'fluo' || recId === 'glow') {
    return `${mat.name}推荐精细画质加白墨打底，颜色和发光效果更明显。`;
  }
  if (recId === 'lightbox') {
    return `灯光画推荐「彩色+白墨+彩色」双层叠印，关灯仅显线稿、开灯背光透出彩色画。`;
  }
  if (recId === 'quicksand') {
    return `流沙画前片抠背景正印、背板全图左右镜像并采用「彩色+白墨」封底，夹层流沙通透立体。`;
  }
  if (recId === 'oilpaint') {
    return `油画由 AI 生成油画图与配套灰度图（高度图），按设定打印层数逐层堆叠颜料厚度。`;
  }
  if (recId === 'embroidery') {
    return `仿刺绣由 AI 生成无底透明刺绣图，直接通过打印层数控制丝线立体隆起高度。`;
  }
  if (recId === 'woodgrain') {
    return `仿真木纹通过年轮导管肌理与哑光保护层，在平板表面呈现真实原木手感。`;
  }
  if (recId === 'stonegrain') {
    return `仿真石纹通过矿物颗粒微浮雕还原板岩/洞石/大理石触感。`;
  }
  if (recId === 'crystal') {
    return `水晶贴推荐白墨+彩色+双层镜面光油，边缘立挺晶莹、即撕即贴。`;
  }
  if (mat.id === 2 || mat.id === 8) {
    return `${mat.name}本身是浅白底色，直接彩色打印即可。`;
  }
  if (mat.category === '木材' || mat.category === '皮革与布料') {
    return `${mat.name}建议打白墨让颜色更鲜艳，搭配哑光光油手感更自然。`;
  }
  return `${mat.name}日常打印推荐标准画质、白墨打底加镜面光油，画质和速度比较均衡。`;
}

export function inferDefaultWorkpieceShape(
  matIdx: number,
  recId: string | null
): 'roundedRect' | 'circle' | 'arch' {
  if (recId === 'gem' || recId === 'foil' || matIdx === 2) return 'circle';
  if (recId === 'rel') return 'arch';
  return 'roundedRect';
}

export function createWorkpieceForBed(params: {
  bedX: number;
  bedY: number;
  bedW: number;
  bedH: number;
  clampPx: number;
  scanY: number;
  k: number;
  matIdx: number;
  shape: 'roundedRect' | 'circle' | 'arch';
}) {
  const { bedX, bedY, bedW, bedH, clampPx, scanY, k, matIdx, shape } = params;
  const mat = MATERIALS[matIdx] ?? MATERIALS[0];
  const minX = bedX + clampPx;
  const maxX = bedX + bedW - clampPx;
  const minY = Math.max(bedY + clampPx, scanY);
  const maxY = bedY + bedH - clampPx;
  const availW = Math.max(60, maxX - minX);
  const availH = Math.max(60, maxY - minY);

  let w: number;
  let h: number;
  if (shape === 'circle') {
    const d = Math.min(availW * 0.72, availH * 0.76, 224);
    w = d;
    h = d;
  } else if (shape === 'arch') {
    w = Math.min(availW * 0.68, 210);
    h = Math.min(availH * 0.78, w * 1.28);
    if (h > availH * 0.8) {
      h = availH * 0.8;
      w = Math.min(availW * 0.74, h / 1.28);
    }
  } else {
    w = Math.min(availW * 0.74, 238);
    h = Math.min(availH * 0.74, w * 1.18);
    if (h > availH * 0.78) {
      h = availH * 0.78;
      w = Math.min(availW * 0.78, h * 1.15);
    }
  }

  const x = +(minX + (availW - w) / 2).toFixed(1);
  const y = +(minY + (availH - h) / 2).toFixed(1);
  w = +w.toFixed(1);
  h = +h.toFixed(1);

  const shapeLabel =
    shape === 'circle' ? '圆形工件' : shape === 'arch' ? '拱形立牌工件' : '圆角方片工件';
  const widthMm = Math.max(10, Math.round(w / Math.max(0.1, k)));
  const heightMm = Math.max(10, Math.round(h / Math.max(0.1, k)));

  return {
    id: `wp-${mat.id}-${shape}`,
    label: `${mat.name} · ${shapeLabel}`,
    shape,
    x,
    y,
    w,
    h,
    cornerRadius: shape === 'roundedRect' ? 14 : 0,
    widthMm,
    heightMm,
    materialName: mat.name,
    materialGradient: mat.textureGradient,
  };
}

export function createProjectTab(opts: {
  id: string;
  name: string;
  recId: string | null;
  dev?: DeviceType;
  deviceId?: string;
  platIdx?: number;
  matIdx?: number;
  artworkUrl?: string;
  updatedAt?: string;
  emptyCanvas?: boolean;
}): ProjectTab {
  const craft = CRAFT_CASES.find((c) => c.id === opts.recId);
  const dev: DeviceType = opts.dev ?? craft?.dev ?? 'e';
  const deviceId = opts.deviceId ?? (dev === 'r' ? 'ray5-1' : 'eprint-1');
  const artworkUrl = opts.artworkUrl ?? craft?.image ?? GENERATED_IMAGES.print;
  const isLaser = dev === 'r';
  const defaultMatIdx = opts.matIdx !== undefined ? opts.matIdx : isLaser ? 5 : 0;
  const defaultShape = inferDefaultWorkpieceShape(defaultMatIdx, opts.recId);
  const platMap: Record<DeviceType, number> = {
    e: dev === 'e' && opts.platIdx !== undefined ? opts.platIdx : 0,
    r: dev === 'r' && opts.platIdx !== undefined ? opts.platIdx : 0,
  };

  const activeCraftMode = opts.recId ?? (isLaser ? 'cut' : 'print');

  return {
    id: opts.id,
    name: opts.name,
    recId: opts.recId,
    activeCraftMode,
    selectedPresetId: opts.recId ? `preset:${opts.recId}` : null,
    dev,
    deviceId,
    platIdx: platMap,
    rollLengthMm: 360,
    step: 0,
    done: {},
    mat: defaultMatIdx,
    thickness: opts.recId === 'nacre' ? 2 : MATERIALS[defaultMatIdx]?.defaultThickness ?? 3,
    thicknessSource: 'manual',
    scanSize: 0,
    scanned: false,
    workpieceShape: defaultShape,
    scannedWorkpiece: null,
    measuredHeight: null,
    ori: 0,
    objects: opts.emptyCanvas
      ? []
      : [
      {
        id: 'obj-img',
        name: craft ? `${craft.name}示例图` : '画布图案',
        kind: 'image',
        x: 78,
        y: 96,
        w: 264,
        h: 320,
        cornerRadius: 0,
        rotation: 0,
        opacity: 100,
        visible: true,
        locked: false,
        lockAspect: true,
        flipH: false,
        flipV: false,
        process: dev,
        strokeEnabled: false,
        strokeColor: '#0c1017',
        strokeWidth: 2,
        strokeDash: 'solid',
        shadowEnabled: false,
        shadowBlur: 10,
        shadowOffsetY: 6,
        shadowColor: '#00000040',
      },
      ...(isLaser
        ? [
            {
              id: 'obj-ol',
              name: '激光外轮廓',
              kind: 'shape' as const,
              shapeType: 'rect' as const,
              x: 64,
              y: 82,
              w: 292,
              h: 348,
              cornerRadius: 20,
              rotation: 0,
              opacity: 100,
              visible: true,
              locked: false,
              lockAspect: false,
              process: 'r' as DeviceType,
              fill: 'none',
              strokeEnabled: true,
              strokeColor: '#c2410c',
              strokeWidth: 2,
              strokeDash: 'solid' as const,
            },
          ]
        : []),
    ],
    selectedId: null,
    selectedIds: [],
    selectedEffectLayerId: null,
    layers: [],
    activeLayerId: null,
    im: createDefaultImageOps(artworkUrl),
    pp: getRecommendedPrintParams(opts.recId, defaultMatIdx),
    lz: {
      mode: opts.recId === 'engr' ? 1 : 0,
      power: opts.recId === 'engr' ? 65 : 85,
      speed: opts.recId === 'engr' ? 45 : 10,
      passes: 1,
      tabs: opts.recId === 'cut',
    },
    rz: createDefaultLenticular(),
    postChecks: {},
    gemTier: 'std',
    gemBrightScope: 'gem',
    enamelStyle: 'cloisonne',
    enamelEdgeColor: 'gold',
    nacreTopGloss: true,
    reliefTier: 'std',
    updatedAt: opts.updatedAt ?? '刚刚编辑',
    history: [],
    future: [],
  };
}

export const INK_PACK_OPTIONS: Array<{
  id: Exclude<DeviceInkPack, 'laser'>;
  name: string;
  shortName: string;
  channels: string[];
  desc: string;
}> = [
  {
    id: 'standard',
    name: '标准配置（硬性光油）',
    shortName: '彩 + 白 + 硬性光油（镜面/哑光）',
    channels: ['彩墨', '白墨', '硬性光油'],
    desc: '支持灯光画、流沙画、油画、仿刺绣、水晶标、仿宝石、仿玻璃珐琅与光栅卡',
  },
  {
    id: 'cold_foil',
    name: '含烫金光油',
    shortName: '彩 + 白 + 烫金光油',
    channels: ['彩墨', '白墨', '烫金光油'],
    desc: '仅随烫金/烫银、仿螺钿出现（同时支持常规彩印/浮雕/光栅）',
  },
  {
    id: 'fluorescent',
    name: '含荧光墨水（红/橙）',
    shortName: '彩 + 白 + 荧光红/荧光橙',
    channels: ['彩墨', '白墨', '荧光红', '荧光橙'],
    desc: '解锁荧光工艺（硬件支持荧光红、荧光橙两色，紫光灯下发光）',
  },
];

export function getDeviceInksForPack(
  pack: DeviceInkPack,
  prevInks?: Array<{ name: string; color: string; pct: number }>
): Array<{ name: string; color: string; pct: number }> | undefined {
  if (pack === 'laser') return undefined;
  const basePct = (key: string, fallback: number) =>
    prevInks?.find((i) => i.name.includes(key))?.pct ?? fallback;
  const specialSlot =
    pack === 'cold_foil'
      ? { name: '冷烫光油', color: '#f59e0b', pct: 78 }
      : pack === 'fluorescent'
      ? { name: '荧光专色 F', color: '#fb7185', pct: 84 }
      : pack === 'glow'
      ? { name: '夜光专色 G', color: '#4ade80', pct: 80 }
      : { name: '透明光油 V', color: '#38bdf8', pct: basePct('光油', 58) };
  return [
    { name: '青 C', color: '#06b6d4', pct: basePct('青', 82) },
    { name: '品红 M', color: '#ec4899', pct: basePct('品红', 64) },
    { name: '黄 Y', color: '#eab308', pct: basePct('黄', 71) },
    { name: '黑 K', color: '#1e293b', pct: basePct('黑', 90) },
    { name: '白 W', color: '#94a3b8', pct: basePct('白', 24) },
    specialSlot,
  ];
}

export const INITIAL_DEVICES: DeviceInfo[] = [
  {
    id: 'eprint-1',
    type: 'e',
    name: 'ePrint',
    model: 'Longer ePrint UV',
    bedLabel: 'UV 打印机 · 330 × 420 mm',
    ip: '192.168.1.108',
    firmware: 'v2.4.18',
    connected: true,
    inkPack: 'standard',
    installedPlatformId: 'std',
    job: null,
    queue: [
      { id: 'q1', title: '亚克力国潮书签 × 6', craftName: '彩色打印 · 白墨+彩色+光油', material: '透明亚克力', estMinutes: 14 },
    ],
    inks: getDeviceInksForPack('standard'),
    jog: { x: 0, y: 0, z: 0, step: 1 },
    temps: { head: 34.2, bed: 26.5, humidity: 48 },
    alerts: [
      {
        id: 'al-1',
        level: 'warn',
        title: '白墨余量偏低（24%）',
        detail: '建议在开始大面积白墨打底或浮雕任务前补充墨盒，避免加工中途暂停。',
        actionLabel: '标记已补充',
        resolved: false,
      },
    ],
    settings: {
      autoSleep: true,
      safetyLid: true,
      airAssist: false,
      autoWhiteCirc: true,
    },
    maintenanceLog: {
      喷嘴检查: '今天 09:15 · 正常',
      清洗喷头: '昨天 18:40',
      白墨循环: '2 小时前 · 自动完成',
      平台与视觉校准: '3 天前 · 偏差 0.04mm',
    },
  },
  {
    id: 'ray5-1',
    type: 'r',
    name: 'Ray5',
    model: 'Longer Ray5 20W',
    bedLabel: '激光雕刻机 · 400 × 400 mm',
    ip: '192.168.1.114',
    firmware: 'v1.9.4',
    connected: true,
    inkPack: 'laser',
    installedPlatformId: 'std',
    job: null,
    queue: [],
    jog: { x: 0, y: 0, z: 0, step: 1 },
    temps: { head: 29.8, bed: 24.0, humidity: 46 },
    alerts: [],
    settings: {
      autoSleep: false,
      safetyLid: true,
      airAssist: true,
      autoWhiteCirc: false,
    },
    maintenanceLog: {
      激光镜片检查: '昨天 14:20 · 洁净',
      气泵压力检测: '今天 10:00 · 正常',
      焦点高度校准: '2 天前',
      限位开关测试: '7 天前 · 通过',
    },
  },
  {
    id: 'eprint-2',
    type: 'e',
    name: 'ePrint 二号机',
    model: 'Longer ePrint UV',
    bedLabel: 'UV 打印机 · 330 × 420 mm',
    ip: '192.168.1.125',
    firmware: 'v2.4.15',
    connected: false,
    inkPack: 'standard',
    installedPlatformId: 'std',
    job: null,
    queue: [],
    inks: [
      { name: '青 C', color: '#06b6d4', pct: 68 },
      { name: '品红 M', color: '#ec4899', pct: 55 },
      { name: '黄 Y', color: '#eab308', pct: 61 },
      { name: '黑 K', color: '#1e293b', pct: 74 },
      { name: '白 W', color: '#94a3b8', pct: 62 },
      { name: '透明光油 V', color: '#38bdf8', pct: 49 },
    ],
    jog: { x: 0, y: 0, z: 0, step: 1 },
    temps: { head: 25.0, bed: 24.0, humidity: 47 },
    alerts: [],
    settings: {
      autoSleep: true,
      safetyLid: true,
      airAssist: false,
      autoWhiteCirc: true,
    },
    maintenanceLog: {
      喷嘴检查: '4 天前',
      清洗喷头: '4 天前',
      白墨循环: '离线待机',
      平台与视觉校准: '7 天前',
    },
  },
];

export const INITIAL_RECIPES: SavedRecipe[] = [
  {
    id: 'rcp-0',
    name: '透明亚克力 · 白墨+彩色+光油',
    craftId: 'print',
    dev: 'e',
    materialIdx: 0,
    thickness: 3,
    summary: '标准画质 · 白墨+彩色+光油 · 镜面',
    updatedAt: '今天保存',
  },
  {
    id: 'rcp-1',
    name: '透明亚克力 · 局部荧光徽章',
    craftId: 'fluo',
    dev: 'e',
    materialIdx: 0,
    thickness: 3,
    summary: '精细画质 · 局部荧光',
    updatedAt: '昨天保存',
  },
  {
    id: 'rcp-2',
    name: '樱桃木实木板 · 照片雕刻',
    craftId: 'engr',
    dev: 'r',
    materialIdx: 5,
    thickness: 5,
    summary: '细腻雕刻 · 自动锁定功率速度',
    updatedAt: '3 天前',
  },
  {
    id: 'rcp-3',
    name: '头层牛皮 · 烫金品牌礼卡',
    craftId: 'foil',
    dev: 'e',
    materialIdx: 6,
    thickness: 2,
    summary: '标准画质 · 24K 烫金效果',
    updatedAt: '上周',
  },
];

/** H.3: Craft card top-right ink & material summary (replaces "N步") */
export function getCraftInkMaterialSummary(craft: CraftCase): string {
  if (craft.inkMaterialLabel) return craft.inkMaterialLabel;
  switch (craft.id) {
    case 'print':
      return '彩白墨 · 亚克力/木板';
    case 'fluo':
      return '荧光墨 · 亚克力';
    case 'glow':
      return '常规彩白墨 · 覆夜光膜板材';
    case 'foil':
      return '冷烫光油 · 箔膜';
    case 'varn':
      return '光油 · 哑光/镜面';
    case 'gem':
      return '高透光油 · 徽章/板材';
    case 'nacre':
      return '冷烫光油 · 2mm亚克力/玻璃 · 螺钿膜';
    case 'relief':
      return '白墨堆高 · 厚板';
    case 'lent':
      return '彩白背印 · 光栅片';
    case 'relief_lent':
      return '白墨棱镜 · 硬质板';
    case 'enamel':
      return '无白透彩 · 透明亚克力';
    case 'lightbox':
      return '彩白彩背光 · 导光板';
    case 'quicksand':
      return '背印镜像 · 流沙亚克力';
    case 'oilpaint':
      return '笔触堆高 · 画板/亚克力';
    case 'embroidery':
      return '针脚肌理 · 皮革/平板';
    case 'woodgrain':
      return '木纹浮雕 · 哑光平板';
    case 'stonegrain':
      return '石纹肌理 · 硬质板材';
    case 'crystal':
      return '白彩厚光油 · AB 水晶膜';
    case 'cut':
      return '20W 激光 · 椴木/亚克力';
    case 'engr':
      return '20W 激光 · 樱桃木';
    default:
      return craft.dev === 'r' ? '激光 · 木/石/金属' : 'CMYK+W+V · UV';
  }
}

/** Hardware Ink Compatibility Engine (Section 2.1 & 2.3) */
export function checkCraftInkCompatibility(
  craftId: string | null | undefined,
  device: DeviceInfo | null | undefined
): InkCompatibilityResult {
  if (!craftId || !device) {
    return { compatible: true, missingInks: [], missingLabel: null, bannerText: null };
  }
  const craft = CRAFT_CASES.find((c) => c.id === craftId);
  if (!craft) {
    return { compatible: true, missingInks: [], missingLabel: null, bannerText: null };
  }

  // Laser vs UV mismatch
  if (craft.dev === 'r' && device.type !== 'r') {
    return {
      compatible: false,
      missingInks: ['激光模组'],
      missingLabel: '需激光模组',
      bannerText: `当前设备「${device.name}」未安装激光模组，无法执行「${craft.name}」（可先预览或切换至 Ray5 设备）`,
    };
  }
  if (craft.dev === 'e' && device.type !== 'e') {
    return {
      compatible: false,
      missingInks: ['UV 墨水通道'],
      missingLabel: '需 UV 设备',
      bannerText: `当前设备「${device.name}」为激光雕刻机，无法执行「${craft.name}」UV 打印（可先预览或切换至 ePrint）`,
    };
  }

  const pack = device.inkPack ?? (device.type === 'r' ? 'laser' : 'standard');

  // Strict per-craft hardware ink rules (Table 2.1)
  if (craft.id === 'fluo' && pack !== 'fluorescent') {
    return {
      compatible: false,
      missingInks: ['荧光墨'],
      missingLabel: '缺荧光墨',
      bannerText: '当前设备未装入「荧光墨」，无法执行此工艺打印（可先预览或前往设备页更换墨水）',
    };
  }
  if ((craft.id === 'foil' || craft.id === 'nacre') && pack !== 'cold_foil') {
    return {
      compatible: false,
      missingInks: ['冷烫光油'],
      missingLabel: '缺冷烫光油',
      bannerText: '当前设备未装入「冷烫光油」，无法执行此工艺打印（可先预览或前往设备页更换墨水）',
    };
  }
  if (
    (craft.id === 'gem' ||
      craft.id === 'enamel' ||
      craft.id === 'relief_lent' ||
      craft.id === 'crystal') &&
    pack !== 'standard'
  ) {
    return {
      compatible: false,
      missingInks: ['常规透明光油'],
      missingLabel: '缺透明光油',
      bannerText: '当前设备未装入「常规透明光油」，无法执行此工艺打印（可先预览或前往设备页切回标准墨水）',
    };
  }

  return { compatible: true, missingInks: [], missingLabel: null, bannerText: null };
}

/** Section 2.1: Crafts allowed to appear in "添加工艺/效果" & free-mode craft switcher */
export function getAllowedCraftIdsForDevice(device: DeviceInfo): string[] {
  return CRAFT_CASES.filter((c) => checkCraftInkCompatibility(c.id, device).compatible).map((c) => c.id);
}

/** Section 2.2: Allowed selection zone sub-effect kinds for a single primary craft */
export function getEffectKindsForCraft(craftId: string): EffectKind[] {
  switch (craftId) {
    case 'varn':
      return ['镜面', '哑光'];
    case 'fluo':
      return ['荧光'];
    case 'glow':
      return ['夜光'];
    case 'foil':
      return ['烫金'];
    case 'gem':
      return ['仿宝石'];
    case 'nacre':
      return ['仿螺钿'];
    case 'enamel':
      return ['仿珐琅'];
    default:
      return [];
  }
}

/** Depth map (grayscale heightmap) strictly allowed for relief / gem / enamel / oilpaint / woodgrain / stonegrain / relief_lent (and nacre with reliefBase); NEVER for foil or embroidery */
export function isDepthMapAllowed(
  activeCraftMode: string | null | undefined,
  nacreReliefBase?: boolean
): boolean {
  return (
    activeCraftMode === 'gem' ||
    activeCraftMode === 'relief' ||
    activeCraftMode === 'relief_lent' ||
    activeCraftMode === 'enamel' ||
    activeCraftMode === 'oilpaint' ||
    activeCraftMode === 'woodgrain' ||
    activeCraftMode === 'stonegrain' ||
    (activeCraftMode === 'nacre' && !!nacreReliefBase)
  );
}

/** Read-only craft & ink badge displayed in right inspector */
export function getProjectCraftBadge(
  activeCraftMode: string | null,
  device?: DeviceInfo | null,
  dev: DeviceType = 'e'
): { craftLabel: string; inkLabel: string; ok: boolean } {
  const craft = CRAFT_CASES.find((x) => x.id === activeCraftMode);
  const compat = device ? checkCraftInkCompatibility(activeCraftMode, device) : { compatible: true, missingLabel: null };
  if (dev === 'r') {
    return {
      craftLabel: '激光加工',
      inkLabel: compat.compatible ? '20W 激光模组' : compat.missingLabel ?? '设备不匹配',
      ok: compat.compatible,
    };
  }
  const packLabel =
    device?.inkPack === 'cold_foil'
      ? '冷烫光油'
      : device?.inkPack === 'fluorescent'
      ? '荧光墨'
      : device?.inkPack === 'glow'
      ? '夜光墨'
      : '标准墨水';
  return {
    craftLabel: craft?.name ?? '彩色打印',
    inkLabel: compat.compatible ? `${packLabel} · 已就绪` : compat.missingLabel ?? '墨水不匹配',
    ok: compat.compatible,
  };
}

/** Project craft locks the allowed selection zone effect kind(s) */
export function getProjectLockedEffectKind(craftId: string | null): EffectKind {
  const craft = CRAFT_CASES.find((c) => c.id === craftId);
  if (craft?.defaultFx) return craft.defaultFx;
  return '镜面';
}

/** Check whether a project can migrate cleanly to another printer device */
export function checkDeviceCompatibility(
  project: ProjectTab,
  targetDevice: DeviceInfo
): DeviceCompatResult {
  const reasons: string[] = [];
  const craft = CRAFT_CASES.find((c) => c.id === (project.activeCraftMode || project.recId));
  const currentPlat = PLATFORMS[project.dev]?.[project.platIdx[project.dev]] ?? PLATFORMS[project.dev]?.[0];
  const targetPlats = PLATFORMS[targetDevice.type] ?? [];

  const inkCompat = checkCraftInkCompatibility(project.activeCraftMode || project.recId, targetDevice);
  if (!inkCompat.compatible && inkCompat.bannerText) {
    reasons.push(inkCompat.bannerText);
  }

  if (currentPlat && !targetPlats.some((p) => p.id === currentPlat.id)) {
    reasons.push(`${targetDevice.name} 不支持当前平台「${currentPlat.name}」`);
  }

  if (project.dev === 'e' && targetDevice.type === 'r' && craft) {
    reasons.push(`${targetDevice.name} 不支持「${craft.name}」UV 工艺`);
  }

  return {
    compatible: reasons.length === 0,
    reasons,
  };
}

/**
 * Single source of truth for Job Preflight & Pre-Start Confirm Card (Section 2.3 & 4.4)
 * - Hardware ink mismatch is flagged immediately via `inkCompatible` (top banner + button disabled).
 * - Temporary operational states (`tempIssues`: unscanned, platform mismatch, low white ink) pop the lightweight pre-start card.
 * - Duration is unified as single `totalMinutes` (NO print+cure breakdown).
 */
export function evaluateJobPreflight(
  project: ProjectTab,
  device: DeviceInfo,
  craft: CraftCase | null
): JobPreflightResult {
  const blocking: PreflightItem[] = [];
  const warnings: PreflightItem[] = [];
  const passed: PreflightItem[] = [];
  const tempIssues: PreflightItem[] = [];

  const activeCraft =
    craft ?? CRAFT_CASES.find((c) => c.id === project.activeCraftMode) ?? null;
  const mat = MATERIALS[project.mat] ?? MATERIALS[0];
  const platList = PLATFORMS[project.dev] ?? PLATFORMS.e;
  const curPlat = platList[project.platIdx[project.dev]] ?? platList[0];
  const instPlat = platList.find((p) => p.id === device.installedPlatformId) ?? platList[0];
  const hasArtwork = project.objects.some((o) => o.visible);

  // Unified total estimated duration: strictly 0 when canvas has no visible artwork
  const visibleObjects = project.objects.filter((o) => o.visible);
  const totalAreaRatio = visibleObjects.reduce((sum, o) => {
    const area = Math.max(0, o.w) * Math.max(0, o.h);
    return sum + area / (330 * 420);
  }, 0);
  const areaScale = Math.min(1.4, Math.max(0.45, Math.sqrt(Math.max(0.15, totalAreaRatio * 2.2))));
  const baseMin = activeCraft?.estMinutes ?? (project.dev === 'r' ? 10 : 12);
  const whitePassDelta =
    project.dev === 'e' ? (project.pp.whitePasses === 0 ? -1 : project.pp.whitePasses >= 2 ? 2 : 0) : 0;
  const totalMinutes = !hasArtwork
    ? 0
    : Math.max(
        2,
        Math.round(
          (baseMin +
            Math.max(0, project.layers.length - 1) * 2 +
            (project.pp.quality === 2 ? 3 : project.pp.quality === 0 ? -2 : 0) +
            whitePassDelta) *
            areaScale *
            Math.max(1, project.copies ?? 1)
        )
      );

  // White ink usage & remaining
  const usesWhiteInk =
    project.dev === 'e' &&
    project.activeCraftMode !== 'enamel' &&
    project.pp.whitePasses > 0 &&
    project.pp.inkMode.includes('w');
  const whiteInkEntry = device.inks?.find((i) => i.name.includes('白'));
  const whiteInkRemainPct = whiteInkEntry ? whiteInkEntry.pct : null;
  const whiteInkUsagePct = usesWhiteInk
    ? Math.min(40, Math.max(5, Math.round(7 + (project.activeCraftMode === 'relief' ? 9 : 0) + (project.pp.whitePasses > 1 ? 3 : 0))))
    : null;

  // 0. Hardware Ink Compatibility (strict immediate blocker)
  const inkCompat = checkCraftInkCompatibility(project.activeCraftMode || project.recId, device);
  if (!inkCompat.compatible) {
    blocking.push({
      id: 'ink_mismatch',
      tier: 'blocking',
      shortName: '墨水',
      label: inkCompat.missingInks[0]
        ? `当前设备未装「${inkCompat.missingInks[0]}」`
        : '当前设备墨水不匹配',
      actionLabel: '去设备页',
      actionType: 'goto_device_ink',
    });
  } else {
    passed.push({
      id: 'ink',
      tier: 'passed',
      shortName: '墨水',
      label: `墨水 · ${activeCraft?.requiredInks.join(' + ') ?? '已匹配'}`,
      actionLabel: '查看设备',
      actionType: 'goto_device_ink',
    });
  }

  // 1. Device connection (hard blocker)
  if (!device.connected) {
    blocking.push({
      id: 'device',
      tier: 'blocking',
      shortName: '设备',
      label: `${device.name} 当前离线，无法下发任务`,
      actionLabel: '连接设备',
      actionType: 'connect_device',
    });
  } else {
    passed.push({
      id: 'device',
      tier: 'passed',
      shortName: '设备',
      label: `设备 · ${device.name} 在线`,
    });
  }

  // 1b. Insufficient Ink Level (P0-6 hard blocker when remaining < required or critically low < 15%)
  const criticalEmptyInk = device.inks?.find((i) => i.pct < 10);
  if (
    project.dev === 'e' &&
    ((usesWhiteInk &&
      whiteInkRemainPct !== null &&
      whiteInkUsagePct !== null &&
      whiteInkRemainPct < Math.max(15, whiteInkUsagePct)) ||
      !!criticalEmptyInk)
  ) {
    blocking.push({
      id: 'ink_insufficient',
      tier: 'blocking',
      shortName: '墨量',
      label: criticalEmptyInk
        ? `${criticalEmptyInk.name}余量不足（${criticalEmptyInk.pct}%），请先补充`
        : `白墨余量不足（剩 ${whiteInkRemainPct}%，本单约需 ${whiteInkUsagePct}%）`,
      actionLabel: '去补充',
      actionType: 'goto_device_ink',
    });
  } else if (usesWhiteInk && whiteInkRemainPct !== null && whiteInkRemainPct < 30) {
    const lowWhiteItem: PreflightItem = {
      id: 'white_ink_low',
      tier: 'warning',
      shortName: '白墨',
      label: `白墨偏低（剩 ${whiteInkRemainPct}%，本单约用 ${whiteInkUsagePct ?? 9}%）`,
      actionLabel: '查看',
      actionType: 'goto_device_ink',
    };
    warnings.push(lowWhiteItem);
    tempIssues.push(lowWhiteItem);
  }

  // 2. Artwork presence (hard blocker)
  if (!hasArtwork) {
    blocking.push({
      id: 'artwork',
      tier: 'blocking',
      shortName: '图案',
      label: '画布为空，请先导入图案',
      actionLabel: '去导入',
      actionType: 'goto_step_image',
    });
  } else {
    passed.push({
      id: 'artwork',
      tier: 'passed',
      shortName: '图案',
      label: `图案 · ${project.objects.filter((o) => o.visible).length} 个对象已就绪`,
      actionLabel: '修改',
      actionType: 'goto_step_image',
    });
  }

  // 2b. Out of platform bounds check (P0-6 hard blocker)
  const outOfBoundsObj = project.objects.find(
    (o) => o.visible && (o.x < 0 || o.y < 0 || o.x + o.w > 420 || o.y + o.h > 524)
  );
  if (outOfBoundsObj) {
    blocking.push({
      id: 'out_of_bounds',
      tier: 'blocking',
      shortName: '范围',
      label: `「${outOfBoundsObj.name}」超出 ${curPlat.name} 加工范围`,
      actionLabel: '适应平台',
      actionType: 'goto_step_image',
    });
  }

  // 3. Scan state (P0-6 hard blocker if neither scanned nor explicitly skipped)
  if (!project.scanned && !project.scanSkipped) {
    blocking.push({
      id: 'scan',
      tier: 'blocking',
      shortName: '扫描',
      label: '尚未扫描定位材料',
      actionLabel: '去扫描',
      actionType: 'goto_step_place',
    });
  } else if (project.scanSkipped && !project.scanned) {
    const scanItem: PreflightItem = {
      id: 'scan',
      tier: 'warning',
      shortName: '扫描',
      label: '已跳过扫描，请确认材料紧贴平台原点放置',
      actionLabel: '立即扫描',
      actionType: 'goto_step_place',
    };
    warnings.push(scanItem);
    tempIssues.push(scanItem);
  } else {
    passed.push({
      id: 'scan',
      tier: 'passed',
      shortName: '扫描',
      label: '扫描 · 已识别材料轮廓并对齐',
      actionLabel: '重扫',
      actionType: 'goto_step_place',
    });
  }

  // 4. Platform mismatch (P0-6 hard blocker)
  if (curPlat.id !== device.installedPlatformId) {
    blocking.push({
      id: 'platform',
      tier: 'blocking',
      shortName: '平台',
      label: `平台不匹配：设备已装「${instPlat.name}」`,
      actionLabel: '同步平台',
      actionType: 'sync_platform',
    });
  } else {
    passed.push({
      id: 'platform',
      tier: 'passed',
      shortName: '平台',
      label: `平台 · ${curPlat.name}`,
    });
  }

  // 5. Material summary
  passed.push({
    id: 'mat',
    tier: 'passed',
    shortName: '材料',
    label: `材料 · ${mat.name} (${project.thickness}mm)`,
    actionLabel: '修改',
    actionType: 'open_material',
  });

  const canStart = blocking.length === 0;
  const blockingSummary = blocking.length > 0 ? blocking[0].label : null;

  return {
    blocking,
    warnings,
    passed,
    tempIssues,
    canStart,
    inkCompatible: inkCompat.compatible,
    blockingSummary,
    printMinutes: totalMinutes,
    cureMinutes: 0,
    totalMinutes,
    whiteInkUsagePct,
    whiteInkRemainPct,
  };
}


