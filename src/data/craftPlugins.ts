import {
  CRAFT_BEFORE_IMAGES,
  CRAFT_EFFECT_SAMPLES,
  CRAFT_EFFECT_SAMPLES_2,
  CRAFT_FLAT_SAMPLES,
  GENERATED_IMAGES,
} from './studioData';
import { DeviceInkPack, EffectKind, PrintParams } from '../types/studio';
import imgCrystalStep1 from '../assets/images/crystal_step1_print_afilm_1795672086831.jpg';
import imgCrystalStep2 from '../assets/images/crystal_step2_laminate_bfilm_1795672087511.jpg';
import imgCrystalStep3 from '../assets/images/crystal_step3_peel_apply_1795672088810.jpg';

export type CraftPluginEngine = 'unified' | 'lenticular';

export type CraftPreviewMode =
  | 'gem'
  | 'enamel'
  | 'lightbox'
  | 'quicksand'
  | 'fluo'
  | 'glow'
  | 'foil'
  | 'nacre'
  | 'relief_3d'
  | 'gloss_spot';

export interface CraftStyleOption {
  id: string;
  label: string;
  /** Optional accent color swatch for visual feedback */
  swatch?: string;
}

export interface CraftPrepAccessory {
  name: string;
  desc: string;
  actionLabel: string;
}

export type ProcessVisualKey =
  | 'wipe_clean'
  | 'lineart_ai'
  | 'ink_layers'
  | 'charge_glow'
  | 'uv_print'
  | 'foil_laminate'
  | 'nacre_film'
  | 'flip_double'
  | 'split_layers'
  | 'lent_align'
  | 'ab_transfer'
  | 'uv_inspect'
  | 'cure_rest';

export interface CraftProcessStep {
  actor: 'machine' | 'manual';
  visual?: ProcessVisualKey;
  title: string;
  detail: string;
}

export interface CraftPluginSpec {
  id: string;
  title: string;
  shortTitle: string;
  category: '特色玩法' | '立体肌理' | '特种光效' | '平面贴画';
  tagline: string;
  summary: string;
  /** Main showcase image in gallery & guide */
  coverImage: string;
  /** Miniature original inset image shown in bottom-right of gallery card */
  insetImage: string;
  /** Default sample images inside generator (strictly flat 2D source artworks; effectUrl only shown after generation) */
  samples: Array<{ name: string; url: string; effectUrl?: string; aiPrompt?: string }>;
  /** Real workflow steps per craft (variable count: 2, 3, or 4 steps depending on actual process) */
  steps: Array<{ title: string; desc: string }>;
  /** Optional dedicated photo per step card */
  stepImages?: string[];
  /** Detailed physical printing workflow & manual hands-on steps (for multi-pass, lamination, flip, etc.) */
  processGuide?: CraftProcessStep[];
  /** Linked material preparation */
  material: {
    matIdx: number;
    name: string;
    thickness: number;
    specNote: string;
    prepNotice: string;
    buyLabel: string;
  };
  /** Linked ink / varnish preparation */
  ink: {
    requiredPack: DeviceInkPack;
    /** True ONLY for non-standard specialty inks (fluorescent, glow, cold-foil adhesive varnish) */
    isSpecialInk: boolean;
    name: string;
    channels: string;
    /** Shown ONLY for true specialty inks */
    specialNotice?: string;
    /** Optional routine maintenance / printing tip for standard inks (never labeled as specialty ink) */
    routineTip?: string;
    buyLabel: string;
  };
  /** Optional physical accessories/tools */
  accessories: CraftPrepAccessory[];
  /** Plugin generator engine */
  engine: CraftPluginEngine;
  previewMode: CraftPreviewMode;
  supportsSelection: boolean;
  selectLabel?: string;
  genLabel: string;
  stageTip: string;
  styles: CraftStyleOption[];
  /** Optional secondary size pills (e.g. Lightbox A4/A5/方形) */
  sizeOptions?: Array<'A4' | 'A5' | '方形'>;
  /** Quiet background print defaults applied upon export to Studio canvas */
  exportDefaults: {
    activeCraftMode: string;
    printMode: PrintParams['printMode'];
    inkMode: PrintParams['inkMode'];
    reliefHeight?: number;
    inset?: number;
    varnishFinish?: PrintParams['varnishFinish'];
    varnishScope?: PrintParams['varnishScope'];
    mirror?: boolean;
    spotEffect?: EffectKind;
  };
}

export const CRAFT_PLUGINS: CraftPluginSpec[] = [
  {
    id: 'gem',
    title: '仿宝石画',
    shortTitle: '仿宝石画',
    category: '特色玩法',
    tagline: '将画面主体变成晶莹饱满的立体宝石弧面，自带玻璃高光与通透感。',
    summary: '上传任意图片，自动识别宝石区域并生成圆润立体弧面，导出到 Studio 即可打印。',
    coverImage: GENERATED_IMAGES.gem,
    insetImage: CRAFT_BEFORE_IMAGES.gem,
    samples: [
      {
        name: '彩翼蓝蝶（原图）',
        url: CRAFT_BEFORE_IMAGES.gem,
        effectUrl: CRAFT_EFFECT_SAMPLES.gem,
        aiPrompt: '几何彩翼蝴蝶，干净平涂色块，适合宝石弧面',
      },
      {
        name: '蓝莲蜻蜓（原图）',
        url: CRAFT_FLAT_SAMPLES.gem,
        effectUrl: CRAFT_EFFECT_SAMPLES_2.gem,
        aiPrompt: '蓝莲花与几何蜻蜓，扁平矢量插画原图',
      },
    ],
    steps: [
      { title: 'AI 生图 / 选图并抠出宝石区', desc: '选区浮于原图上方，非选区保留原图' },
      { title: '彩底 + 光油堆出宝石弧面', desc: '导入自动加载高度图，逐层堆出立体弧面' },
      { title: '静置 24–48h 完全固化', desc: '印后静置达最佳硬度与通透亮度' },
    ],
    processGuide: [
      {
        actor: 'manual',
        visual: 'wipe_clean',
        title: '单向除尘前处理',
        detail: '撕膜擦净，玻璃/金属涂附着液',
      },
      {
        actor: 'machine',
        visual: 'ink_layers',
        title: '彩底 + 光油堆高',
        detail: '加载高度图自动堆出宝石弧面',
      },
      {
        actor: 'manual',
        visual: 'cure_rest',
        title: '静置完全固化',
        detail: '印后静置 24–48h 达最佳硬度',
      },
    ],
    material: {
      matIdx: 0,
      name: '透明亚克力板（推荐 2–3mm）',
      thickness: 3,
      specNote: '透明亚克力、金属板、玻璃等硬质平整基材均可',
      prepNotice:
        '撕除保护膜后用无尘布蘸酒精单向擦拭除尘（切勿来回擦拭）；玻璃、金属或光滑亚克力表面建议薄涂专用附着涂层并静置干燥后再打印。',
      buyLabel: '补充购买基材',
    },
    ink: {
      requiredPack: 'standard',
      isSpecialInk: false,
      name: '常规标配墨水（CMYK 彩墨 + 白墨 + 标配光油）',
      channels: 'CMYK + W + V（出厂标配，无需换墨）',
      routineTip:
        '日常开机请保持白墨循环搅拌正常（停机超 4 小时建议先打测试条）；印后静置 24–48 小时再测试硬光油附着力。',
      buyLabel: '补充购买常规耗材',
    },
    accessories: [
      { name: '无尘布与酒精擦拭套装', desc: '打印前单向去尘除静电，避免弧面出现颗粒杂质', actionLabel: '去购买' },
      { name: '亚克力/玻璃专用涂层液', desc: '显著提升高厚光油层的长期附着力，防止翘边', actionLabel: '去购买' },
    ],
    engine: 'unified',
    previewMode: 'gem',
    supportsSelection: true,
    selectLabel: '选区',
    genLabel: '生成宝石画',
    stageTip: '点「选区」指定宝石凸起部位，非选区保留原图',
    styles: [],
    exportDefaults: {
      activeCraftMode: 'gem',
      printMode: 'relief',
      inkMode: 'wcv',
      reliefHeight: 0.6,
      inset: 0.15,
      varnishFinish: 'glossy',
      varnishScope: 'zones',
    },
  },
  {
    id: 'lightbox',
    title: '灯光画',
    shortTitle: '灯光画',
    category: '特色玩法',
    tagline: '关灯时呈现素雅黑白线稿，通电开灯瞬间焕发绚丽通透彩画。',
    summary: '上传图片拆分出开灯彩画与关灯线稿，正反双面打印到导光板。',
    coverImage: GENERATED_IMAGES.lightbox,
    insetImage: CRAFT_BEFORE_IMAGES.lightbox,
    samples: [
      {
        name: '樱花暮色街（原图）',
        url: CRAFT_BEFORE_IMAGES.lightbox,
        effectUrl: CRAFT_EFFECT_SAMPLES.lightbox,
        aiPrompt: '暮色樱花街道，清晰线稿动漫平涂插画',
      },
      {
        name: '和风灯笼巷（原图）',
        url: CRAFT_FLAT_SAMPLES.lightbox,
        effectUrl: CRAFT_EFFECT_SAMPLES_2.lightbox,
        aiPrompt: '日式灯笼古街夜景，清晰墨线平涂插画',
      },
    ],
    steps: [
      { title: 'AI 生图 / 选图并设定画框尺寸', desc: '支持自定义宽高，自动拆出彩画与线稿' },
      { title: '导光板背面镜像印彩画', desc: '先印背面彩墨 + 白墨均光层' },
      { title: '翻面对齐，正面印关灯线稿', desc: '撕正面保护膜，水平翻转 180° 对位打印' },
      { title: '装入 LED 发光画框通电', desc: '关灯素雅线稿，开灯焕发通透彩画' },
    ],
    processGuide: [
      {
        actor: 'manual',
        visual: 'wipe_clean',
        title: '单面撕膜定位',
        detail: '撕背面保护膜，靠尺对齐平台',
      },
      {
        actor: 'machine',
        visual: 'uv_print',
        title: '背面镜像印彩画',
        detail: '彩墨 + 白墨均光层一次完成',
      },
      {
        actor: 'manual',
        visual: 'flip_double',
        title: '撕正面膜并翻面',
        detail: '水平翻转 180° 按原位放回',
      },
      {
        actor: 'machine',
        visual: 'lineart_ai',
        title: '正面印关灯线稿',
        detail: '直印黑白线稿，装框通电即成',
      },
    ],
    material: {
      matIdx: 0,
      name: '高透亚克力导光板（2–3mm）',
      thickness: 3,
      specNote: '建议透光率 ≥92% 的透明亚克力板',
      prepNotice:
        '仅先撕除要打印那一面的保护膜（留着另一面保护膜防刮花）；第 1 遍背面印完后再撕除正面保护膜，翻面对齐放回打印第 2 遍。',
      buyLabel: '补充购买导光板',
    },
    ink: {
      requiredPack: 'standard',
      isSpecialInk: false,
      name: '常规标配墨水（CMYK 彩墨 + 白墨）',
      channels: 'CMYK + W（出厂标配，无需换墨）',
      routineTip: '背面彩画的白墨层决定开灯后的柔和均光效果，打印前确认喷头测试条无断线即可。',
      buyLabel: '补充购买常规墨水',
    },
    accessories: [
      { name: 'LED 实木发光画框（支持自定义尺寸）', desc: '内置三色调光灯带，USB 供电即插即亮', actionLabel: '去购买' },
      { name: '柔光扩散膜（背板）', desc: '贴于灯箱内侧让光效更柔和不露灯珠', actionLabel: '去购买' },
    ],
    engine: 'unified',
    previewMode: 'lightbox',
    supportsSelection: false,
    genLabel: '生成灯光画',
    stageTip: '支持自定义画框宽高，点击预览切换开灯 / 关灯效果',
    styles: [],
    sizeOptions: ['A4', 'A5', '方形'],
    exportDefaults: {
      activeCraftMode: 'lightbox',
      printMode: 'flat',
      inkMode: 'wc',
      mirror: true,
    },
  },
  {
    id: 'quicksand',
    title: '流沙画',
    shortTitle: '流沙画',
    category: '特色玩法',
    tagline: '配合实体流沙亚克力板，自动拆出前景抠图与后景底图，预览流沙效果后分批打印。',
    summary: '流沙效果由实体流沙板呈现；生成器负责将原图拆分为「前景（已扣背景）+ 后景底图」并提供装板效果预览，导出到画布分批打印。',
    coverImage: GENERATED_IMAGES.quicksand,
    insetImage: CRAFT_BEFORE_IMAGES.quicksand,
    samples: [
      {
        name: '星月猫咪（原图）',
        url: CRAFT_BEFORE_IMAGES.quicksand,
        effectUrl: CRAFT_EFFECT_SAMPLES.quicksand,
        aiPrompt: '星月萌猫，前景主体清晰的马卡龙平面插画',
      },
      {
        name: '太空兔兔（原图）',
        url: CRAFT_FLAT_SAMPLES.quicksand,
        effectUrl: CRAFT_EFFECT_SAMPLES_2.quicksand,
        aiPrompt: '宇航员小兔子与弯月，纯色背景平面插画',
      },
    ],
    steps: [
      { title: 'AI 生图 / 选图并抠出前景', desc: '拆分为前景抠图与后景底图' },
      { title: '流沙板正面印前景抠图', desc: '固定在定位治具上打印前景主体' },
      { title: '翻面或换后板靠尺对位', desc: '贴紧原定位治具保证前后精准套位' },
      { title: '背面印后景底图并合盖', desc: '打印完整后景底图，装框即成' },
    ],
    processGuide: [
      {
        actor: 'manual',
        visual: 'wipe_clean',
        title: '准备流沙板定位',
        detail: '流沙由实体板提供，撕膜放治具',
      },
      {
        actor: 'machine',
        visual: 'split_layers',
        title: '第 1 遍印前景图',
        detail: '前板直印已抠背景的前景主体',
      },
      {
        actor: 'manual',
        visual: 'flip_double',
        title: '翻面或换后板',
        detail: '贴紧原定位治具保证精准套位',
      },
      {
        actor: 'machine',
        visual: 'uv_print',
        title: '第 2 遍印后景图',
        detail: '印完整后景底图，合盖即成',
      },
    ],
    material: {
      matIdx: 0,
      name: '成品流沙亚克力板 / 流沙相框（含流沙夹层）',
      thickness: 3,
      specNote: '流沙效果由实体流沙板本身提供，正反两面分别承印前景与后景',
      prepNotice:
        '打印前撕除流沙板外侧保护膜并用防静电无尘布轻拭；先在正面打印已扣背景的前景图，再在背面（或后板）打印后景底图。',
      buyLabel: '补充购买流沙板',
    },
    ink: {
      requiredPack: 'standard',
      isSpecialInk: false,
      name: '常规标配墨水（CMYK 彩墨 + 白墨）',
      channels: 'CMYK + W（出厂标配，无需换墨）',
      routineTip: '前景与后景均默认开启白墨垫底，确保流沙经过前景背后时不透底、色彩饱满。',
      buyLabel: '补充购买常规墨水',
    },
    accessories: [
      { name: '成品流沙亚克力板（粉金 / 星蓝 / 香槟）', desc: '已封装流沙亮片与流沙油，直接双面 UV 打印即可成品', actionLabel: '去购买' },
      { name: '亚克力定位治具 / 防滑垫', desc: '分批打印前景与后景时保持精准对位不偏移', actionLabel: '去购买' },
    ],
    engine: 'unified',
    previewMode: 'quicksand',
    supportsSelection: true,
    selectLabel: '选前景',
    genLabel: '拆分前后景',
    stageTip: '流沙由实体板呈现，此处负责拆分前景抠图与后景底图',
    styles: [],
    exportDefaults: {
      activeCraftMode: 'quicksand',
      printMode: 'flat',
      inkMode: 'wc',
      mirror: false,
    },
  },
  {
    id: 'lent',
    title: '光栅变画卡',
    shortTitle: '光栅变画',
    category: '特色玩法',
    tagline: '左右轻轻倾斜即可丝滑切换多帧画面，呈现裸眼 3D 或动态翻转特效。',
    summary: '在专业光栅图编辑器中合成多帧交错画面，自动匹配光栅线数并镜像背印。',
    coverImage: GENERATED_IMAGES.lent,
    insetImage: CRAFT_BEFORE_IMAGES.lent,
    samples: [
      {
        name: '日落海浪（原图）',
        url: CRAFT_BEFORE_IMAGES.lent,
        effectUrl: CRAFT_EFFECT_SAMPLES.lent,
        aiPrompt: '日落海浪风景，前后层次清晰的平面插画',
      },
      {
        name: '赛博机甲（原图）',
        url: CRAFT_FLAT_SAMPLES.lent,
        effectUrl: CRAFT_EFFECT_SAMPLES_2.lent,
        aiPrompt: '蓝白科幻机甲战士，漫画线稿平涂插画',
      },
    ],
    steps: [
      { title: '放置光栅卡', desc: '凹凸条纹面朝下、光滑面朝上平放至平台' },
      { title: '校正卡片方向', desc: '确认光栅纹路方向与变画方向一致并放正' },
      { title: '选择光栅卡模式', desc: '进入光栅卡模式并匹配卡片规格与 LPI' },
      { title: '扫描光栅卡', desc: '相机拍照扫描识别光栅卡位置与边框轮廓' },
      { title: '选择玩法并上传图片', desc: '选择变画、动画或 3D 玩法并上传多帧图片' },
      { title: '预览并生成光栅图', desc: '滑动模拟倾斜预览并生成交错条纹光栅图' },
      { title: '确认并开始打印', desc: '自动开启镜像背印与先彩后白封底，开始打印' },
      { title: '查看光栅效果', desc: '取下翻至条纹正面，左右或上下晃动查看效果' },
    ],
    processGuide: [
      {
        actor: 'manual',
        visual: 'lent_align',
        title: '放置光栅卡并校正方向',
        detail: '条纹面朝下、光滑面朝上平放，核对纹路方向',
      },
      {
        actor: 'machine',
        visual: 'uv_print',
        title: '扫描定位与镜像背印',
        detail: '相机扫描光栅卡，生成交错图后先彩后白打印',
      },
      {
        actor: 'manual',
        visual: 'flip_double',
        title: '翻转查看光栅效果',
        detail: '翻回条纹正面，轻晃查看动态变画与 3D 效果',
      },
    ],
    material: {
      matIdx: 6,
      name: '专用光栅片（50 / 75 LPI）',
      thickness: 0.6,
      specNote: '一面圆柱微棱镜纹理，另一面光滑平整',
      prepNotice:
        '将光栅片「光滑平面朝上、条纹面朝下」平放至工作台，通过相机扫描识别位置与边框。',
      buyLabel: '补充购买光栅片',
    },
    ink: {
      requiredPack: 'standard',
      isSpecialInk: false,
      name: '常规标配墨水（CMYK 彩墨 + 白墨）',
      channels: 'CMYK + W（出厂标配，先彩后白）',
      routineTip: '采用常规白彩墨水背面镜像打印，无需更换特种墨盒。',
      buyLabel: '补充购买常规墨水',
    },
    accessories: [],
    engine: 'lenticular',
    previewMode: 'gloss_spot',
    supportsSelection: false,
    genLabel: '打开光栅编辑器',
    stageTip: '打开专用光栅编辑器导入多帧合成',
    styles: [],
    exportDefaults: {
      activeCraftMode: 'lent',
      printMode: 'flat',
      inkMode: 'cw',
      mirror: true,
    },
  },
  {
    id: 'fluo',
    title: '荧光霓虹画',
    shortTitle: '荧光霓虹',
    category: '特种光效',
    tagline: '日常明艳潮酷，在紫光灯照射下选定区域瞬间迸发高饱和霓虹荧光。',
    summary: '框选发光区域，指定荧光红或荧光橙专色，紫光灯照射即亮。',
    coverImage: GENERATED_IMAGES.fluo,
    insetImage: CRAFT_BEFORE_IMAGES.fluo,
    samples: [
      {
        name: '几何猛虎（原图）',
        url: CRAFT_BEFORE_IMAGES.fluo,
        effectUrl: CRAFT_EFFECT_SAMPLES.fluo,
        aiPrompt: '深底几何猛虎，高饱和撞色平面矢量图',
      },
      {
        name: '波普孤狼（原图）',
        url: CRAFT_FLAT_SAMPLES.fluo,
        effectUrl: CRAFT_EFFECT_SAMPLES_2.fluo,
        aiPrompt: '几何波普风格狼头，深底品红与青色平涂插画',
      },
    ],
    steps: [
      { title: '确认换装荧光特种墨水', desc: '装入荧光墨盒组并清洁基材表面' },
      { title: 'AI 生图 / 选图并框选发光区', desc: '仅选区印荧光专色，其余保留原图' },
      { title: '彩底叠加荧光专色打印', desc: '自动写入专色墨层，精准套印荧光红/橙' },
      { title: '365nm 紫光灯照射验效', desc: '紫光照射选区即现高饱和霓虹发光' },
    ],
    processGuide: [
      {
        actor: 'manual',
        visual: 'wipe_clean',
        title: '确认换装荧光墨',
        detail: '装入荧光特种墨水并清洁基材',
      },
      {
        actor: 'machine',
        visual: 'ink_layers',
        title: '彩底 + 荧光专色',
        detail: '专色墨层精准叠加荧光红/橙',
      },
      {
        actor: 'manual',
        visual: 'uv_inspect',
        title: '365nm 紫光验效',
        detail: '紫光手电照射即现霓虹发光',
      },
    ],
    material: {
      matIdx: 0,
      name: '亚克力板 / 深色卡纸 / 手机壳',
      thickness: 3,
      specNote: '黑色或透明亚克力最能凸显荧光反差',
      prepNotice:
        '透明或黑色亚克力撕膜后单向除尘；手机壳类曲面件请先用酒精棉片去油脱脂，防止荧光层脱落。',
      buyLabel: '补充购买基材',
    },
    ink: {
      requiredPack: 'fluorescent',
      isSpecialInk: true,
      name: '荧光特种墨水（荧光红 / 荧光橙专色）',
      channels: 'CMYK + W + 荧光特种专色',
      specialNotice:
        '属于特种功能墨水，需在设备中换装「荧光墨水包」；不同体系墨水切换前必须彻底清洗墨路与墨盒，防止混墨沉淀堵塞喷头。',
      buyLabel: '购买荧光特种墨水',
    },
    accessories: [
      { name: '365nm 便携 UV 验效紫光手电', desc: '成品打完随手一照，即刻验收荧光饱和度', actionLabel: '去购买' },
    ],
    engine: 'unified',
    previewMode: 'fluo',
    supportsSelection: true,
    selectLabel: '选区',
    genLabel: '生成荧光画',
    stageTip: '点「选区」指定发光部位，点击预览开关「紫光灯」',
    styles: [
      { id: 'fluo_red', label: '荧光红', swatch: '#ff2a5f' },
      { id: 'fluo_orange', label: '荧光橙', swatch: '#ff6b1a' },
    ],
    exportDefaults: {
      activeCraftMode: 'fluo',
      printMode: 'flat',
      inkMode: 'wcv',
      spotEffect: '荧光',
    },
  },
  {
    id: 'glow',
    title: '夜光打印画',
    shortTitle: '夜光画',
    category: '特种光效',
    tagline: '图片转线稿后选择白 / 白彩 / 白彩光打印，光照蓄能后在暗处发光。',
    summary: '将图片转为线稿，选择墨水模式（白 / 白彩 / 白彩光）直接打印，光照 1–3 分钟后在暗处发光。',
    coverImage: GENERATED_IMAGES.glow,
    insetImage: CRAFT_BEFORE_IMAGES.glow,
    samples: [
      {
        name: '星夜新月鹿（原图）',
        url: CRAFT_BEFORE_IMAGES.glow,
        effectUrl: CRAFT_EFFECT_SAMPLES.glow,
        aiPrompt: '星夜森林鹿与新月，清晰轮廓平面插画',
      },
      {
        name: '弯月猫头鹰（原图）',
        url: CRAFT_FLAT_SAMPLES.glow,
        effectUrl: CRAFT_EFFECT_SAMPLES_2.glow,
        aiPrompt: '弯月松枝猫头鹰，细腻轮廓线平面插画',
      },
    ],
    steps: [
      { title: 'AI 生图 / 选案例图', desc: '转为清晰线稿' },
      { title: '选择墨水模式（白 / 白彩 / 白彩光）', desc: '白 / 白彩 / 白彩光' },
      { title: '打印并光照蓄能', desc: '照光 1–3 分钟暗处验效' },
    ],
    material: {
      matIdx: 0,
      name: '覆夜光膜基材（亚克力 / 玻璃 / 金属）',
      thickness: 3,
      specNote: '平整承印基材，夜光由膜本身蓄光决定',
      prepNotice: '用无尘软布擦净表面灰尘指纹，干燥后再放回设备打印。',
      buyLabel: '立即购买',
    },
    ink: {
      requiredPack: 'standard',
      isSpecialInk: false,
      name: '常规软墨（白 / 彩 / 光油）',
      channels: '白 / 白彩 / 白彩光',
      routineTip: '不确定效果时可先用「白彩光」打小样对比白天观感与夜间亮度。',
      buyLabel: '立即购买',
    },
    accessories: [
      { name: '无尘软布与美纹纸', desc: '清洁基材表面与固定定位', actionLabel: '立即购买' },
      { name: '遮光暗袋 / 蓄能灯', desc: '光照 1–3 分钟后在暗处检验发光效果', actionLabel: '立即购买' },
    ],
    engine: 'unified',
    previewMode: 'glow',
    supportsSelection: false,
    genLabel: '生成夜光线稿',
    stageTip: '切换白 / 白彩 / 白彩光预览',
    styles: [
      { id: 'glow_w', label: '白', swatch: '#f8fafc' },
      { id: 'glow_wc', label: '白彩', swatch: '#38bdf8' },
      { id: 'glow_wcv', label: '白彩光', swatch: '#34d399' },
    ],
    exportDefaults: {
      activeCraftMode: 'glow',
      printMode: 'flat',
      inkMode: 'wcv',
      varnishFinish: 'glossy',
    },
  },
  {
    id: 'foil',
    title: '冷烫金 / 烫银',
    shortTitle: '烫金/烫银',
    category: '特种光效',
    tagline: '无需制版开模，局部区域精准覆上镜面金属金箔或银箔质感。',
    summary: '选定需要烫金的徽章、文字或边饰，挑选金/银/玫瑰金预览真实金属反光。',
    coverImage: GENERATED_IMAGES.foil,
    insetImage: CRAFT_BEFORE_IMAGES.foil,
    samples: [
      {
        name: '太阳月桂纹章（原图）',
        url: CRAFT_BEFORE_IMAGES.foil,
        effectUrl: CRAFT_EFFECT_SAMPLES.foil,
        aiPrompt: '复古太阳月桂纹章，深底扁平线稿矢量',
      },
      {
        name: '皇家王冠徽章（原图）',
        url: CRAFT_FLAT_SAMPLES.foil,
        effectUrl: CRAFT_EFFECT_SAMPLES_2.foil,
        aiPrompt: '深蓝底皇家王冠橄榄枝徽章，扁平哑光矢量图',
      },
    ],
    steps: [
      { title: '换装冷烫胶并框选烫印区', desc: '选定需要覆箔的徽章、文字或图案区域' },
      { title: '打印底图与冷烫胶', desc: '选区精准喷印半固化粘性冷烫胶' },
      { title: '覆金/银箔过覆膜机撕膜', desc: '盖烫金/银箔匀速压合，45° 揭除废膜' },
      { title: '可选：回位光油封层', desc: '回位满铺透明光油保护金属箔面防刮' },
    ],
    processGuide: [
      {
        actor: 'machine',
        visual: 'uv_print',
        title: '印底色 + 冷烫胶',
        detail: '专色层精准喷印半固化烫金胶',
      },
      {
        actor: 'manual',
        visual: 'foil_laminate',
        title: '覆箔压合与揭膜',
        detail: '盖金/银箔过覆膜机，45° 撕膜',
      },
      {
        actor: 'machine',
        visual: 'cure_rest',
        title: '可选：光油封层',
        detail: '回位满铺常规透明光油防刮',
      },
    ],
    material: {
      matIdx: 1,
      name: '哑光特种卡纸 / 亚克力 / 皮革礼盒',
      thickness: 2,
      specNote: '表面平整的纸卡、亚克力、PVC 板均可',
      prepNotice:
        '打印前清除纸屑与表面油渍；若底材过于粗糙，先打一层平滑底漆再印烫金胶可让金属箔更镜面不毛边。',
      buyLabel: '补充购买特种纸/板',
    },
    ink: {
      requiredPack: 'cold_foil',
      isSpecialInk: true,
      name: '冷烫专用粘性光油（特种冷烫胶）',
      channels: 'CMYK + W + 特种冷烫光油',
      specialNotice:
        '区别于标配普通硬光油，冷烫工艺需换装特种高粘冷烫光油（半固化留粘性），专用于配合冷烫箔过覆膜机压印转烫。',
      buyLabel: '购买冷烫特种光油',
    },
    accessories: [
      { name: 'UV 冷烫金/银箔卷', desc: '镜面金属拉丝质感，冷压转印不起皱', actionLabel: '去购买' },
      { name: '桌面热/冷两用覆膜机', desc: '均匀压实金属箔，确保细小文字边缘完整转印', actionLabel: '去购买' },
    ],
    engine: 'unified',
    previewMode: 'foil',
    supportsSelection: true,
    selectLabel: '选烫印区',
    genLabel: '生成烫金画',
    stageTip: '点「选烫印区」圈出烫印部位，其余保留原图',
    styles: [
      { id: 'gold', label: '烫金', swatch: '#eab308' },
      { id: 'silver', label: '烫银', swatch: '#cbd5e1' },
    ],
    exportDefaults: {
      activeCraftMode: 'foil',
      printMode: 'flat',
      inkMode: 'wcv',
      varnishFinish: 'glossy',
      spotEffect: '烫金',
    },
  },
  {
    id: 'nacre',
    title: '仿螺钿贝母画',
    shortTitle: '仿螺钿',
    category: '特种光效',
    tagline: '复刻传统漆器镶嵌贝母流光，随光线角度折射出柔和虹彩珠光。',
    summary: '选定花瓣与纹饰区域印冷烫贴合胶，覆螺钿膜后再叠彩封层。',
    coverImage: GENERATED_IMAGES.nacre,
    insetImage: CRAFT_BEFORE_IMAGES.nacre,
    samples: [
      {
        name: '漆艺双鹤莲荷（原图）',
        url: CRAFT_BEFORE_IMAGES.nacre,
        effectUrl: CRAFT_EFFECT_SAMPLES.nacre,
        aiPrompt: '纯黑底双鹤荷花，中式工笔平面插画',
      },
      {
        name: '玉兰双锦鲤（原图）',
        url: CRAFT_FLAT_SAMPLES.nacre,
        effectUrl: CRAFT_EFFECT_SAMPLES_2.nacre,
        aiPrompt: '纯黑底玉兰花与双锦鲤，国风漆画构图平面原图',
      },
    ],
    steps: [
      { title: 'AI 生图 / 选图并框选贝母区', desc: '仅选区贴合螺钿膜，非选区保留原图' },
      { title: '打印底色与冷烫贴合胶', desc: '一次同印底图与贴合贝母膜的冷烫胶' },
      { title: '覆螺钿膜过覆膜机撕离', desc: '贴幻彩贝母膜匀速冷裱压合后慢撕废膜' },
      { title: '回位叠彩并满铺光油封层', desc: '放回原位彩印叠色，满铺镜面光油提亮' },
    ],
    processGuide: [
      {
        actor: 'machine',
        visual: 'uv_print',
        title: '印底色 + 贴合胶',
        detail: '选定贝母纹饰区喷冷烫贴合胶',
      },
      {
        actor: 'manual',
        visual: 'nacre_film',
        title: '覆螺钿膜压合撕离',
        detail: '贴幻彩贝母膜过覆膜机后揭纸',
      },
      {
        actor: 'machine',
        visual: 'ink_layers',
        title: '回位叠彩 + 封层',
        detail: '放回原位彩印叠色再满铺镜面光油',
      },
    ],
    material: {
      matIdx: 2,
      name: '深色漆面木板 / 黑色亚克力',
      thickness: 3,
      specNote: '深黑或深胡桃底色最能衬托螺钿流光',
      prepNotice:
        '黑色亚克力撕膜后单向除尘防静电；工艺木板需确保表面已做封漆打磨平整，避免吸墨暗淡。',
      buyLabel: '补充购买黑亚克力',
    },
    ink: {
      requiredPack: 'cold_foil',
      isSpecialInk: true,
      name: '冷烫专用贴合光油（特种冷烫胶）',
      channels: 'CMYK + W + 特种冷烫光油',
      specialNotice:
        '需换装特种冷烫贴合光油以牢牢粘附幻彩螺钿膜；第 2 遍封层提亮可使用常规镜面光油。',
      buyLabel: '购买冷烫特种光油',
    },
    accessories: [
      { name: '幻彩贝母冷烫膜', desc: '细腻贝壳折射纹，贴合后呈现自然螺钿流光', actionLabel: '去购买' },
      { name: '桌面覆膜机', desc: '匀速压合幻彩膜，不起泡不漏边', actionLabel: '去购买' },
    ],
    engine: 'unified',
    previewMode: 'nacre',
    supportsSelection: true,
    selectLabel: '选贝母区',
    genLabel: '生成仿螺钿',
    stageTip: '点「选贝母区」圈出贴膜部位，流光效果由实体螺钿膜呈现',
    styles: [],
    exportDefaults: {
      activeCraftMode: 'nacre',
      printMode: 'flat',
      inkMode: 'wcv',
      varnishFinish: 'glossy',
      spotEffect: '仿螺钿',
    },
  },
  {
    id: 'enamel',
    title: '仿玻璃珐琅',
    shortTitle: '仿玻璃珐琅',
    category: '立体肌理',
    tagline: '透明基材免白墨打印彩窗玻璃效果，叠加透明光油浮雕与 CMYK 透彩渐变。',
    summary: '在透明亚克力或玻璃上免白墨打印 CMYK 彩窗渐变，叠加透明光油浮雕，透光呈现彩色玻璃珐琅质感。',
    coverImage: GENERATED_IMAGES.enamel,
    insetImage: CRAFT_BEFORE_IMAGES.enamel,
    samples: [
      {
        name: '彩窗孔雀木兰（原图）',
        url: CRAFT_BEFORE_IMAGES.enamel,
        effectUrl: CRAFT_EFFECT_SAMPLES.enamel,
        aiPrompt: '孔雀与木兰花彩窗分区线稿，扁平色块原图',
      },
      {
        name: '秋林彩窗红狐（原图）',
        url: CRAFT_FLAT_SAMPLES.enamel,
        effectUrl: CRAFT_EFFECT_SAMPLES_2.enamel,
        aiPrompt: '秋林红狐与枫叶彩窗分区线稿，扁平色块原图',
      },
    ],
    steps: [
      { title: 'AI 生图 / 选示例图', desc: '生成或选择彩窗玻璃珐琅图案' },
      { title: '透明基材免白墨打印', desc: 'CMYK 透彩渐变 + 透明光油浮雕，不打白墨' },
    ],
    material: {
      matIdx: 0,
      name: '高透亚克力板 / 透明玻璃片',
      thickness: 3,
      specNote: '透明基材让光线直接穿透，呈现彩窗玻璃透光感',
      prepNotice:
        '透明亚克力撕掉保护膜后单向除尘防静电；玻璃片需用酒精擦净指纹油污，必要时涂透明玻璃底涂液。',
      buyLabel: '立即购买',
    },
    ink: {
      requiredPack: 'standard',
      isSpecialInk: false,
      name: '常规墨水（CMYK 彩墨 + 透明光油，免白墨）',
      channels: 'CMYK + 透明光油浮雕（不打白墨）',
      routineTip: '不打白墨才能保持透明通透感，CMYK 负责彩窗渐变，透明光油堆叠出玻璃浮雕起伏。',
      buyLabel: '立即购买',
    },
    accessories: [
      { name: '高透亚克力立牌底座', desc: '窗边或灯光下立放，透光呈现彩色光影', actionLabel: '立即购买' },
    ],
    engine: 'unified',
    previewMode: 'enamel',
    supportsSelection: false,
    genLabel: '生成仿玻璃珐琅',
    stageTip: '透明基材免白墨打印，CMYK 彩窗渐变叠加透明光油浮雕',
    styles: [],
    exportDefaults: {
      activeCraftMode: 'enamel',
      printMode: 'relief',
      inkMode: 'cv',
      reliefHeight: 0.8,
      varnishFinish: 'glossy',
    },
  },
  {
    id: 'oilpaint',
    title: '立体油画',
    shortTitle: '立体油画',
    category: '立体肌理',
    tagline: '真实还原画刀厚涂肌理与亚光笔触起伏，指尖可触手绘油画质感。',
    summary: '生成带立体笔触凹凸的厚涂油画与高度图，直接导出打印。',
    coverImage: GENERATED_IMAGES.oilpaint,
    insetImage: CRAFT_BEFORE_IMAGES.oilpaint,
    samples: [
      {
        name: '向日葵星空（原图）',
        url: CRAFT_BEFORE_IMAGES.oilpaint,
        effectUrl: CRAFT_EFFECT_SAMPLES.oilpaint,
        aiPrompt: '向日葵与星空田野，平涂水粉构图原画',
      },
      {
        name: '暮色海岸灯塔（原图）',
        url: CRAFT_FLAT_SAMPLES.oilpaint,
        effectUrl: CRAFT_EFFECT_SAMPLES_2.oilpaint,
        aiPrompt: '日落海崖红白灯塔，扁平水粉风景原画',
      },
    ],
    steps: [
      { title: 'AI 生图 / 选示例图', desc: '生成带立体笔触的油画原图' },
      { title: '导出画布直接打印', desc: '自动匹配笔触纹理高度与哑光质感' },
    ],
    material: {
      matIdx: 2,
      name: '油画布板 / 艺术画框木板',
      thickness: 3,
      specNote: '带轻微织纹的绷框油画布或硬质画板最佳',
      prepNotice:
        '打印前轻扫画布表面浮毛线头，并将画板固定平整；厚度超过 5mm 的绷框画布请注意自动测高。',
      buyLabel: '补充购买油画板',
    },
    ink: {
      requiredPack: 'standard',
      isSpecialInk: false,
      name: '常规标配墨水（CMYK 彩墨 + 白墨 + 标配光油）',
      channels: 'CMYK + W + V（出厂标配，哑光收尾）',
      buyLabel: '补充购买常规墨水',
    },
    accessories: [
      { name: '实木复古油画外框', desc: '装裱后即成展厅级立体装饰画', actionLabel: '去购买' },
    ],
    engine: 'unified',
    previewMode: 'relief_3d',
    supportsSelection: false,
    genLabel: '生成立体油画',
    stageTip: '自动生成画刀笔触高度图，导出直接打印',
    styles: [],
    exportDefaults: {
      activeCraftMode: 'oilpaint',
      printMode: 'texture',
      inkMode: 'wcv',
      reliefHeight: 0.6,
      varnishFinish: 'matte',
    },
  },
  {
    id: 'embroidery',
    title: '仿刺绣徽章',
    shortTitle: '仿刺绣',
    category: '立体肌理',
    tagline: '丝线走向根根分明、缎面微凸光泽，免走针即可印出精致刺绣贴。',
    summary: '为图案生成立体丝线针脚纹理，导出画布直接打印。',
    coverImage: GENERATED_IMAGES.embroidery,
    insetImage: CRAFT_BEFORE_IMAGES.embroidery,
    samples: [
      {
        name: '花丛红狐徽章（原图）',
        url: CRAFT_BEFORE_IMAGES.embroidery,
        effectUrl: CRAFT_EFFECT_SAMPLES.embroidery,
        aiPrompt: '花丛小红狐卡通徽章，纯色扁平矢量图形',
      },
      {
        name: '雏菊柴犬徽章（原图）',
        url: CRAFT_FLAT_SAMPLES.embroidery,
        effectUrl: CRAFT_EFFECT_SAMPLES_2.embroidery,
        aiPrompt: '微笑柴犬与小雏菊花环，纯色扁平矢量徽章',
      },
    ],
    steps: [
      { title: 'AI 生图 / 选示例图', desc: '生成立体丝线针脚纹理' },
      { title: '导出画布直接打印', desc: '自动加载立体纹理高度，直接开印' },
    ],
    material: {
      matIdx: 1,
      name: '硬质布纹板 / 皮革贴片 / 手机壳',
      thickness: 2,
      specNote: '浅色帆布贴片或哑光皮革质感最逼真',
      prepNotice:
        '软性皮革或布贴需用微粘定位垫铺平压紧，避免打印过程中边角翘起刮碰喷头。',
      buyLabel: '补充购买布纹/皮革贴',
    },
    ink: {
      requiredPack: 'standard',
      isSpecialInk: false,
      name: '常规标配墨水（CMYK 彩墨 + 白墨 + 标配光油）',
      channels: 'CMYK + W + V（出厂标配，无需换墨）',
      buyLabel: '补充购买常规墨水',
    },
    accessories: [],
    engine: 'unified',
    previewMode: 'relief_3d',
    supportsSelection: false,
    genLabel: '生成仿刺绣',
    stageTip: '调节纹理高度，移动光标预览立体针脚起伏',
    styles: [],
    exportDefaults: {
      activeCraftMode: 'embroidery',
      printMode: 'texture',
      inkMode: 'wcv',
      reliefHeight: 0.5,
      varnishFinish: 'matte',
    },
  },
  {
    id: 'crystal',
    title: 'UV 水晶标',
    shortTitle: '水晶标',
    category: '平面贴画',
    tagline: '打印到 A 膜，过覆膜机覆 B 膜，揭开即贴杯子与礼盒。',
    summary: '将图案打印到粘板上的 A 膜，过装有 B 膜的覆膜机压合，揭膜即可转贴到各类硬质器物表面。',
    coverImage: GENERATED_IMAGES.crystal,
    insetImage: CRAFT_BEFORE_IMAGES.crystal,
    stepImages: [imgCrystalStep1, imgCrystalStep2, imgCrystalStep3],
    samples: [
      {
        name: '花卉杯贴（原图）',
        url: CRAFT_BEFORE_IMAGES.crystal,
        effectUrl: CRAFT_EFFECT_SAMPLES.crystal,
        aiPrompt: '纯白底彩色花卉图案，扁平矢量贴纸原图',
      },
      {
        name: '野花花环字母（原图）',
        url: CRAFT_FLAT_SAMPLES.crystal,
        effectUrl: CRAFT_EFFECT_SAMPLES_2.crystal,
        aiPrompt: '纯白底极简野花花环字母，扁平矢量贴纸原图',
      },
    ],
    steps: [
      { title: '粘板贴 A 膜打印', desc: 'A 膜胶面朝上平铺粘板，直接打印' },
      { title: '覆膜机覆 B 膜', desc: '将印好的 A 膜过装有 B 膜的覆膜机压合' },
      { title: '揭膜贴到器物上', desc: '裁剪揭开底纸，贴压器物后撕去 B 膜' },
    ],
    processGuide: [
      {
        actor: 'machine',
        visual: 'ink_layers',
        title: '粘板铺 A 膜打印',
        detail: 'A 膜胶面朝上铺平在粘板上，打印白彩光油',
      },
      {
        actor: 'manual',
        visual: 'foil_laminate',
        title: '覆膜机覆 B 膜',
        detail: 'B 膜装在覆膜机上，将印好的 A 膜过机压平覆合',
      },
      {
        actor: 'manual',
        visual: 'ab_transfer',
        title: '揭膜贴到器物上',
        detail: '裁剪并揭开 A 膜底纸，贴到器物压实后撕去 B 膜',
      },
    ],
    material: {
      matIdx: 4,
      name: '水晶标 A 膜',
      thickness: 0.5,
      specNote: '胶面朝上平铺固定在粘板上',
      prepNotice: '撕去 A 膜保护膜，胶面朝上平贴粘板压平无气泡。',
      buyLabel: '立即购买',
    },
    ink: {
      requiredPack: 'standard',
      isSpecialInk: false,
      name: '常规 UV 墨水',
      channels: 'CMYK + 白墨 + 光油',
      routineTip: '使用标配白彩光油打印即可，无需换墨。',
      buyLabel: '立即购买',
    },
    accessories: [
      { name: '水晶标 B 膜（装于覆膜机）', desc: '装在覆膜机上与印好的 A 膜压合转贴', actionLabel: '立即购买' },
      { name: '打印粘板', desc: '平铺固定 A 膜，打印不移位', actionLabel: '立即购买' },
      { name: '覆膜机', desc: '均匀压合 B 膜，无气泡', actionLabel: '立即购买' },
    ],
    engine: 'unified',
    previewMode: 'relief_3d',
    supportsSelection: false,
    genLabel: '生成水晶标',
    stageTip: '调节光油立体厚度，打印到 A 膜后过覆膜机覆 B 膜',
    styles: [],
    exportDefaults: {
      activeCraftMode: 'crystal',
      printMode: 'relief',
      inkMode: 'wcv',
      reliefHeight: 0.4,
      inset: 0.1,
      varnishFinish: 'glossy',
      varnishScope: 'full',
    },
  },
];

export function getCraftPluginById(id: string | null | undefined): CraftPluginSpec | null {
  if (!id) return null;
  return CRAFT_PLUGINS.find((p) => p.id === id) ?? null;
}
