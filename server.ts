import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const ALLOWED_EFFECTS = [
  '荧光',
  '夜光',
  '烫金',
  '仿珐琅',
  '透明玻璃',
  '哑光',
  '镜面',
  '光油堆高',
  '仿宝石',
  '仿螺钿',
] as const;

const ALLOWED_COVERAGE = ['subject', 'border', 'accent', 'full'] as const;

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/download-html', (req, res) => {
    const htmlFile = path.resolve(__dirname, 'longer-studio-local.html');
    if (!fs.existsSync(htmlFile)) {
      res.status(404).json({ error: '离线 HTML 文件尚未构建，请运行 npm run build:html' });
      return;
    }
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('X-Longer-Standalone', '1');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Disposition', 'attachment; filename="longer-studio-local.html"');
    const acceptEnc = String(req.headers['accept-encoding'] || '');
    if (acceptEnc.includes('gzip')) {
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      fs.createReadStream(htmlFile).pipe(zlib.createGzip({ level: 6 })).pipe(res);
      return;
    }
    res.sendFile(htmlFile);
  });

  app.post('/api/gemini/recommend-texture', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(500).json({
          error: '未检测到有效的 GEMINI_API_KEY，请在 Settings > Secrets 面板配置后重试。',
        });
        return;
      }

      const {
        materialName = '亚克力',
        craftName = '彩色打印',
        craftDesc = '',
        deviceType = 'e',
        existingEffects = [],
      } = req.body ?? {};

      const existingList = Array.isArray(existingEffects) ? existingEffects : [];

      const prompt = [
        `你是一位资深的 UV 平板打印与特种工艺工程师，正在 Longer Studio 中为创作者推荐最优化的“辅助纹理效果层”。`,
        `当前项目上下文：`,
        `- 材料类型：${materialName}`,
        `- 当前工艺案例：${craftName}${craftDesc ? `（${craftDesc}）` : ''}`,
        `- 目标设备：${deviceType === 'r' ? 'Ray5 激光雕刻机（可搭配后续 UV 辅助工艺）' : 'ePrint UV 打印机（CMYK + 白墨 + 光油）'}`,
        `- 画布已有效果层：${existingList.length > 0 ? existingList.join('、') : '无'}`,
        ``,
        `请从以下 10 种软件内置效果中选出 1 种最适合作为“辅助纹理”搭配当前材料与工艺的效果（尽量与已有效果互补而不重复）：`,
        `可选 effectKind：荧光、夜光、烫金、仿珐琅、透明玻璃、哑光、镜面、光油堆高、仿宝石、仿螺钿`,
        ``,
        `参数映射说明：`,
        `- 荧光：choiceIndex (0=霓虹红, 1=电光绿, 2=极光蓝), secondaryChoiceIndex (0=柔和, 1=标准, 2=鲜艳)`,
        `- 夜光：choiceIndex (0=经典绿光, 1=冰湖蓝光, 2=紫罗兰光), secondaryChoiceIndex (0=柔和, 1=标准, 2=明亮)`,
        `- 烫金：choiceIndex (0=烫金, 1=烫银, 2=烫玫瑰金), secondaryChoiceIndex (0=镜面高光, 1=拉丝金属)`,
        `- 仿珐琅：choiceIndex (0=高透釉面, 1=温润半透), secondaryChoiceIndex (0=24K金边, 1=亮银边), heightMm (0.4 到 2.0)`,
        `- 透明玻璃：choiceIndex (0=水晶清透, 1=长虹磨砂, 2=水波冰裂), secondaryChoiceIndex (0=单层清透, 1=双层晶亮)`,
        `- 光油堆高：heightMm (0.1 到 3.0 的数值，如 0.8)`,
        `- 仿宝石：choiceIndex (0=薄, 1=标准, 2=厚), secondaryChoiceIndex (0=局部镜面光油, 1=满铺镜面光油)`,
        `- 仿螺钿：choiceIndex (0=不叠加浮雕, 1=叠加浮雕), secondaryChoiceIndex (0=无保护光油, 1=保护光油)`,
        `- 哑光 / 镜面：无需额外参数（choiceIndex 填 0）`,
        ``,
        `coveragePreset 取值：`,
        `- subject：覆盖核心主体色块`,
        `- accent：点缀高光或视觉焦点局部`,
        `- border：沿画面边框装饰强化轮廓`,
        `- full：大面积背景或基底铺陈`,
        ``,
        `请用简洁专业、易懂的中文输出推荐结果。`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              effectKind: {
                type: Type.STRING,
                description: 'Must be one of: 荧光, 夜光, 烫金, 仿珐琅, 透明玻璃, 哑光, 镜面, 光油堆高, 仿宝石, 仿螺钿',
              },
              title: {
                type: Type.STRING,
                description: '简短的辅助纹理方案名称（8-16字）',
              },
              reason: {
                type: Type.STRING,
                description: '结合当前材料特性与主工艺的推荐理由（1-2句话）',
              },
              coveragePreset: {
                type: Type.STRING,
                description: 'Must be one of: subject, border, accent, full',
              },
              coverageLabel: {
                type: Type.STRING,
                description: '选区策略的简短中文描述（如：主体局部高光点缀）',
              },
              choiceIndex: {
                type: Type.INTEGER,
                description: '主选项索引 (0, 1, 或 2)',
              },
              secondaryChoiceIndex: {
                type: Type.INTEGER,
                description: '次选项索引 (0 或 1)',
              },
              heightMm: {
                type: Type.NUMBER,
                description: '光油堆高高度毫米数 (0.1 - 3.0)',
              },
              processTip: {
                type: Type.STRING,
                description: '一句可落地的工艺参数或打印顺序建议',
              },
            },
            required: [
              'effectKind',
              'title',
              'reason',
              'coveragePreset',
              'coverageLabel',
              'choiceIndex',
              'secondaryChoiceIndex',
              'heightMm',
              'processTip',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini 未返回推荐内容，请稍后重试。' });
        return;
      }

      const parsed = JSON.parse(rawText);
      const validEffect = ALLOWED_EFFECTS.includes(parsed.effectKind)
        ? parsed.effectKind
        : '光油堆高';
      const validCoverage = ALLOWED_COVERAGE.includes(parsed.coveragePreset)
        ? parsed.coveragePreset
        : 'subject';

      res.json({
        effectKind: validEffect,
        title: String(parsed.title || `${validEffect}辅助纹理方案`),
        reason: String(parsed.reason || ''),
        coveragePreset: validCoverage,
        coverageLabel: String(parsed.coverageLabel || '主体区域覆盖'),
        choiceIndex: Math.max(0, Math.min(2, Number(parsed.choiceIndex) || 0)),
        secondaryChoiceIndex: Math.max(0, Math.min(1, Number(parsed.secondaryChoiceIndex) || 0)),
        heightMm: Math.max(0.1, Math.min(3.0, Number(parsed.heightMm) || 0.8)),
        processTip: String(parsed.processTip || ''),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '未知服务错误';
      const status =
        message.includes('API_KEY_INVALID') || message.includes('400')
          ? 400
          : message.includes('PERMISSION_DENIED') || message.includes('403')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED') || message.includes('429')
          ? 429
          : 500;
      res.status(status).json({
        error:
          status === 403 || status === 400
            ? 'Gemini API Key 无效或权限不足，请检查 Settings > Secrets 配置。'
            : status === 429
            ? 'Gemini API 请求额度已达上限，请稍后再试或检查配额设置。'
            : `AI 推荐请求失败：${message}`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Longer Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
