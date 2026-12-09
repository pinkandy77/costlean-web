/**
 * CostLean local bill scanner — deterministic, browser-only engine.
 *
 * Rules of the engine (enforced by construction, covered by tests):
 *  1. Zero hits = zero savings. There is no floor, multiplier or fallback estimate.
 *  2. The headline "Verified Recoverable" is exactly the sum of the verified findings
 *     (integer cents). Each source row is attributed to at most one finding.
 *     Negative rows (refunds, credits) keep their sign.
 *  3. Unrecognised input is reported as unrecognised. There is no sample fallback.
 *  4. Anything that depends on model quality or network topology is a *candidate*
 *     (upper bound, requires evaluation) and is never added to the verified total.
 *  5. No network access. Input arrives as text from FileReader or a textarea.
 */

export type Lang = 'en' | 'zh' | 'ja';
export type SourceKind = 'llm_usage' | 'aws_cost' | 'card_charges';
export type ScanStatus = 'ok' | 'empty' | 'unsupported' | 'unrecognized';
export type FindingTier = 'verified' | 'candidate' | 'observation';
export type FindingKind =
  | 'duplicate_charge'
  | 'idle_public_ip'
  | 'billed_failed_requests'
  | 'model_tier_candidate'
  | 'nat_gateway_bytes'
  | 'nat_gateway_hours'
  | 'overlapping_subscriptions';

export interface EvidenceRow {
  /** 1-based row number in the source file (header row included), or JSONL line number. */
  row: number;
  label: string;
  /** Verified: recoverable amount. Candidate: estimated upper-bound saving. Observation: observed cost. */
  amountMicros: number;
  detail: string;
}

export interface Finding {
  id: string;
  kind: FindingKind;
  tier: FindingTier;
  title: string;
  rationale: string;
  action: string;
  /** Integer cents = round(sum of evidence micros / 10^4). */
  amountCents: number;
  rowCount: number;
  evidence: EvidenceRow[];
}

export interface ScanPeriod {
  hasDates: boolean;
  start: string | null;
  end: string | null;
  days: number | null;
}

export interface ScanResult {
  status: ScanStatus;
  source: SourceKind | null;
  sourceLabel: string;
  fileName: string;
  currency: string;
  currencyAssumed: boolean;
  totalRows: number;
  parsedRows: number;
  skippedRows: number;
  period: ScanPeriod;
  /** Net observed spend in the file (refunds / credits included with their sign). */
  observedSpendCents: number;
  /** Sum of negative rows (<= 0). */
  refundCents: number;
  /** True only when the file has no cost column and spend was priced from token counts. */
  spendIsEstimated: boolean;
  /** Linear 30-day normalisation of observed spend; only when a date column spans >= 7 days. */
  normalized30dCents: number | null;
  verifiedRecoverableCents: number;
  candidateHighCents: number;
  findings: Finding[];
  notes: string[];
  headers: string[];
  message: string;
}

export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const NORMALIZATION_WINDOW_DAYS = 30;
export const ROUTING_MAX_INPUT_TOKENS = 800;
export const ROUTING_MAX_OUTPUT_TOKENS = 400;
export const PRICE_TABLE_NOTE = 'public list prices, USD per 1M tokens, snapshot 2026-12';

/* ------------------------------------------------------------------ */
/* Price table (used only for relative repricing of routing candidates */
/* and, when a file has no cost column, for an explicitly-labelled     */
/* list-price estimate).                                               */
/* ------------------------------------------------------------------ */

interface PriceEntry {
  id: string;
  label: string;
  match: RegExp;
  input: number;
  cached: number;
  output: number;
  /** Same-vendor next tier used for routing candidates. */
  lean?: string;
}

const PRICE_TABLE: PriceEntry[] = [
  /* December 2026 active production models */
  { id: 'gpt-6.2-astra', label: 'gpt-6.2-astra', match: /gpt-6(\.\d+)?-astra/i, input: 8, cached: 0.4, output: 40, lean: 'gpt-6.2-sol' },
  { id: 'gpt-6.2-sol', label: 'gpt-6.2-sol', match: /gpt-6(\.\d+)?-sol/i, input: 2, cached: 0.1, output: 10, lean: 'gpt-6-luna' },
  { id: 'gpt-6-luna', label: 'gpt-6-luna', match: /gpt-6(\.\d+)?-(luna|mini|nano)/i, input: 0.1, cached: 0.01, output: 0.5 },
  { id: 'gpt-6', label: 'gpt-6', match: /gpt-6/i, input: 2, cached: 0.1, output: 10, lean: 'gpt-6-luna' },
  { id: 'gpt-5.3', label: 'gpt-5.3', match: /gpt-5\.[23]/i, input: 1.75, cached: 0.18, output: 14, lean: 'gpt-5-mini' },
  { id: 'claude-fable-5.2', label: 'claude-fable-5.2', match: /fable-5|fable 5/i, input: 8, cached: 0.2, output: 40, lean: 'claude-opus-5.5' },
  { id: 'claude-opus-5.5', label: 'claude-opus-5.5', match: /opus-5[-.]5|opus 5\.5|claude-5[-.]5-opus/i, input: 4, cached: 0.2, output: 20, lean: 'claude-sonnet-5.5' },
  { id: 'claude-sonnet-5.5', label: 'claude-sonnet-5.5', match: /sonnet-5[-.]5|sonnet 5\.5|claude-5[-.]5-sonnet/i, input: 2, cached: 0.1, output: 10, lean: 'claude-haiku-5.5' },
  { id: 'claude-haiku-5.5', label: 'claude-haiku-5.5', match: /haiku-5[-.]5|haiku 5\.5|claude-5[-.]5-haiku/i, input: 0.1, cached: 0.01, output: 0.5 },
  { id: 'gemini-4-flash', label: 'gemini-4-flash', match: /gemini-4[-.](flash|hydrogen|lite)/i, input: 1.5, cached: 0.15, output: 7.5 },
  { id: 'gemini-4-pro', label: 'gemini-4-pro', match: /gemini-4/i, input: 4, cached: 0.4, output: 20, lean: 'gemini-3.8-flash' },
  { id: 'gemini-3.8-flash', label: 'gemini-3.8-flash', match: /gemini-3\.[78]-flash/i, input: 0.75, cached: 0.075, output: 3.75 },
  { id: 'gemini-3.5-flash-lite', label: 'gemini-3.5-flash-lite', match: /gemini-3(\.\d+)?-flash-lite/i, input: 0.3, cached: 0.03, output: 2.5 },
  { id: 'gemini-3.5-flash', label: 'gemini-3.5-flash', match: /gemini-3(\.\d+)?-flash/i, input: 1.5, cached: 0.15, output: 9 },
  { id: 'gemini-3.1-pro', label: 'gemini-3.1-pro', match: /gemini-3(\.\d+)?-pro/i, input: 2, cached: 0.2, output: 12, lean: 'gemini-3.8-flash' },
  { id: 'deepseek-v4.1-flash', label: 'deepseek-v4.1-flash', match: /deepseek-v4(\.\d+)?-flash|deepseek-flash/i, input: 0.3, cached: 0.006, output: 1.2 },
  { id: 'deepseek-v4-pro', label: 'deepseek-v4-pro', match: /deepseek-v4([-.]pro)?/i, input: 1.32, cached: 0.044, output: 3.96, lean: 'deepseek-v4.1-flash' },
  { id: 'qwen4-max', label: 'qwen4-max', match: /qwen4[-.]max|qwen-4-max|qwen4/i, input: 1.5, cached: 0.075, output: 4.5, lean: 'qwen3.8-flash' },
  { id: 'qwen3.8-flash', label: 'qwen3.8-flash', match: /qwen3\.[78][-.](omni)?flash/i, input: 0.15, cached: 0.015, output: 0.47 },
  { id: 'qwen3.8-max', label: 'qwen3.8-max', match: /qwen3\.8[-.]max/i, input: 2, cached: 0.2, output: 6, lean: 'qwen3.8-flash' },
  { id: 'qwen3.7-plus', label: 'qwen3.7-plus', match: /qwen3\.7[-.]plus/i, input: 0.4, cached: 0.04, output: 1.6 },
  /* Prior-generation & historical invoice SKUs (backward compatibility) */
  { id: 'gpt-4.1-nano', label: 'gpt-4.1-nano', match: /gpt-4\.1-nano/i, input: 0.1, cached: 0.025, output: 0.4 },
  { id: 'gpt-4.1-mini', label: 'gpt-4.1-mini', match: /gpt-4\.1-mini/i, input: 0.4, cached: 0.1, output: 1.6 },
  { id: 'gpt-4.1', label: 'gpt-4.1', match: /gpt-4\.1/i, input: 2, cached: 0.5, output: 8, lean: 'gpt-4.1-mini' },
  { id: 'gpt-4o-mini', label: 'gpt-4o-mini', match: /gpt-4o-mini/i, input: 0.15, cached: 0.075, output: 0.6 },
  { id: 'gpt-4o', label: 'gpt-4o', match: /gpt-4o/i, input: 2.5, cached: 1.25, output: 10, lean: 'gpt-4o-mini' },
  { id: 'gpt-4-turbo', label: 'gpt-4-turbo', match: /gpt-4-turbo/i, input: 10, cached: 10, output: 30, lean: 'gpt-4o-mini' },
  { id: 'gpt-5-nano', label: 'gpt-5-nano', match: /gpt-5(\.\d+)?-nano/i, input: 0.05, cached: 0.005, output: 0.4 },
  { id: 'gpt-5-mini', label: 'gpt-5-mini', match: /gpt-5(\.\d+)?-mini/i, input: 0.25, cached: 0.025, output: 2 },
  { id: 'gpt-5', label: 'gpt-5', match: /gpt-5/i, input: 1.25, cached: 0.125, output: 10, lean: 'gpt-5-mini' },
  { id: 'o4-mini', label: 'o4-mini', match: /(^|[^a-z0-9])o4-mini/i, input: 1.1, cached: 0.275, output: 4.4 },
  { id: 'o3-mini', label: 'o3-mini', match: /(^|[^a-z0-9])o3-mini/i, input: 1.1, cached: 0.55, output: 4.4 },
  { id: 'o3', label: 'o3', match: /(^|[^a-z0-9])o3($|[^a-z0-9])/i, input: 2, cached: 0.5, output: 8, lean: 'o4-mini' },
  { id: 'o1', label: 'o1', match: /(^|[^a-z0-9])o1($|[^a-z0-9])/i, input: 15, cached: 7.5, output: 60, lean: 'o4-mini' },
  { id: 'claude-haiku-4.5', label: 'claude-haiku-4.5', match: /haiku-4|haiku 4/i, input: 1, cached: 0.1, output: 5 },
  { id: 'claude-3.5-haiku', label: 'claude-3.5-haiku', match: /3[-.]5-haiku/i, input: 0.8, cached: 0.08, output: 4 },
  { id: 'claude-3-haiku', label: 'claude-3-haiku', match: /3-haiku/i, input: 0.25, cached: 0.03, output: 1.25 },
  { id: 'claude-opus-4.5', label: 'claude-opus-4.5', match: /opus-4[-.]5|opus 4\.5/i, input: 5, cached: 0.5, output: 25, lean: 'claude-sonnet' },
  { id: 'claude-opus', label: 'claude-opus', match: /opus/i, input: 15, cached: 1.5, output: 75, lean: 'claude-sonnet' },
  { id: 'claude-sonnet', label: 'claude-sonnet', match: /sonnet/i, input: 3, cached: 0.3, output: 15, lean: 'claude-haiku-4.5' },
  { id: 'gemini-2.5-flash-lite', label: 'gemini-2.5-flash-lite', match: /gemini-2\.5-flash-lite/i, input: 0.1, cached: 0.025, output: 0.4 },
  { id: 'gemini-2.5-flash', label: 'gemini-2.5-flash', match: /gemini-2\.5-flash/i, input: 0.3, cached: 0.075, output: 2.5 },
  { id: 'gemini-2.5-pro', label: 'gemini-2.5-pro', match: /gemini-2\.5-pro/i, input: 1.25, cached: 0.31, output: 10, lean: 'gemini-2.5-flash' },
  { id: 'deepseek-reasoner', label: 'deepseek-reasoner', match: /deepseek-reasoner|deepseek-r1/i, input: 0.55, cached: 0.14, output: 2.19, lean: 'deepseek-chat' },
  { id: 'deepseek-chat', label: 'deepseek-chat', match: /deepseek-chat|deepseek-v3(\.\d+)?/i, input: 0.27, cached: 0.07, output: 1.1 },
  { id: 'qwen3-235b', label: 'qwen3-235b', match: /qwen3-235b/i, input: 0.7, cached: 0.175, output: 2.8, lean: 'qwen3-32b' },
  { id: 'qwen3-32b', label: 'qwen3-32b', match: /qwen3-32b|qwen3/i, input: 0.15, cached: 0.04, output: 0.6 },
  { id: 'qwen2.5-7b', label: 'qwen2.5-7b', match: /qwen2\.5/i, input: 0.05, cached: 0.01, output: 0.2 },
];

function priceFor(model: string): PriceEntry | null {
  const m = model.trim();
  if (!m) return null;
  return PRICE_TABLE.find((p) => p.match.test(m)) ?? null;
}

function priceById(id: string): PriceEntry | null {
  return PRICE_TABLE.find((p) => p.id === id) ?? null;
}

/** List-price cost in USD (float) for one row. `cached` is treated as part of `input` when cached <= input. */
function listCostUsd(p: PriceEntry, input: number, cached: number, output: number): number {
  const promptTotal = cached > input ? input + cached : input;
  const uncached = Math.max(0, promptTotal - cached);
  return (uncached * p.input + cached * p.cached + output * p.output) / 1e6;
}

/* ------------------------------------------------------------------ */
/* SaaS vendor dictionary (only for the overlapping-tool candidate)    */
/* ------------------------------------------------------------------ */

type SaasCategory = 'ai_assistant' | 'ai_coding' | 'ai_writing' | 'ai_image' | 'meeting_notes';

const SAAS_VENDORS: Array<{ name: string; cat: SaasCategory; match: RegExp }> = [
  { name: 'GitHub Copilot', cat: 'ai_coding', match: /github.*copilot|copilot\s+(business|enterprise|individual)/i },
  { name: 'ChatGPT', cat: 'ai_assistant', match: /chatgpt|openai\s*\*\s*chat/i },
  { name: 'Claude', cat: 'ai_assistant', match: /claude\.ai|claude\s+(pro|team|max)|anthropic.*claude/i },
  { name: 'Gemini', cat: 'ai_assistant', match: /gemini\s+(advanced|business|enterprise)|google\s+one\s+ai/i },
  { name: 'Perplexity', cat: 'ai_assistant', match: /perplexity/i },
  { name: 'Microsoft Copilot', cat: 'ai_assistant', match: /copilot\s+pro|microsoft.*copilot/i },
  { name: 'Poe', cat: 'ai_assistant', match: /(^|[^a-z])poe([^a-z]|$)/i },
  { name: 'Cursor', cat: 'ai_coding', match: /cursor/i },
  { name: 'Windsurf', cat: 'ai_coding', match: /windsurf|codeium/i },
  { name: 'Tabnine', cat: 'ai_coding', match: /tabnine/i },
  { name: 'JetBrains AI', cat: 'ai_coding', match: /jetbrains\s+ai/i },
  { name: 'Jasper', cat: 'ai_writing', match: /jasper/i },
  { name: 'Grammarly', cat: 'ai_writing', match: /grammarly/i },
  { name: 'Copy.ai', cat: 'ai_writing', match: /copy\.ai/i },
  { name: 'Writesonic', cat: 'ai_writing', match: /writesonic/i },
  { name: 'Midjourney', cat: 'ai_image', match: /midjourney/i },
  { name: 'Leonardo', cat: 'ai_image', match: /leonardo\.ai|leonardo\s+ai/i },
  { name: 'Runway', cat: 'ai_image', match: /runwayml|runway\s+ai/i },
  { name: 'Ideogram', cat: 'ai_image', match: /ideogram/i },
  { name: 'Otter', cat: 'meeting_notes', match: /otter\.ai/i },
  { name: 'Fireflies', cat: 'meeting_notes', match: /fireflies/i },
  { name: 'Fathom', cat: 'meeting_notes', match: /fathom/i },
  { name: 'tl;dv', cat: 'meeting_notes', match: /tl;?dv/i },
];

const CATEGORY_LABEL: Record<SaasCategory, { en: string; zh: string; ja: string }> = {
  ai_assistant: { en: 'AI assistants', zh: 'AI 助手', ja: 'AI アシスタント' },
  ai_coding: { en: 'AI coding tools', zh: 'AI 编程工具', ja: 'AI コーディングツール' },
  ai_writing: { en: 'AI writing tools', zh: 'AI 写作工具', ja: 'AI ライティングツール' },
  ai_image: { en: 'AI image / video tools', zh: 'AI 图像 / 视频工具', ja: 'AI 画像・動画ツール' },
  meeting_notes: { en: 'AI meeting-notes tools', zh: 'AI 会议纪要工具', ja: 'AI 議事録ツール' },
};

/* ------------------------------------------------------------------ */
/* Generic helpers                                                     */
/* ------------------------------------------------------------------ */

const DAY_MS = 86_400_000;

function tx(lang: Lang, en: string, zh: string, ja: string = en): string {
  if (lang === 'ja') return ja;
  if (lang === 'zh') return zh;
  return en;
}

export function toMicros(value: number): number {
  return Math.round(value * 1e6);
}

export function microsToCents(micros: number): number {
  return Math.round(micros / 1e4);
}

export function normHeader(h: string): string {
  return String(h ?? '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function detectDelimiter(line: string): string {
  const counts: Record<string, number> = { ',': 0, '\t': 0, ';': 0, '|': 0 };
  let inQ = false;
  for (const ch of line) {
    if (ch === '"') inQ = !inQ;
    else if (!inQ && ch in counts) counts[ch] += 1;
  }
  let best = ',';
  for (const d of Object.keys(counts)) if (counts[d] > counts[best]) best = d;
  return best;
}

/** RFC 4180 style parser with delimiter auto-detection (comma, tab, semicolon, pipe). */
export function parseDelimited(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '');
  const firstLine = src.split(/\r?\n/, 1)[0] ?? '';
  const delim = detectDelimiter(firstLine);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQ = false;
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (inQ) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQ = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"' && cell.trim() === '') {
      inQ = true;
      cell = '';
    } else if (ch === delim) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** Parses a monetary or numeric cell. Keeps the sign; "(12.00)" and "12.00 CR" are negative. */
export function parseAmount(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (raw === null || raw === undefined) return null;
  let s = String(raw).trim();
  if (!s) return null;
  if (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) {
    const direct = Number(s);
    return Number.isFinite(direct) ? direct : null;
  }
  let neg = false;
  if (/^\(.*\)$/.test(s)) {
    neg = true;
    s = s.slice(1, -1).trim();
  }
  if (/[\d\s]CR$/i.test(s)) {
    neg = !neg;
    s = s.slice(0, -2).trim();
  } else if (/[\d\s]DR$/i.test(s)) {
    s = s.slice(0, -2).trim();
  }
  if (/-$/.test(s) && !/^-/.test(s)) {
    neg = !neg;
    s = s.slice(0, -1);
  }
  s = s.replace(/[\s\u00a0']/g, '').replace(/[A-Za-z$€£¥￥]/g, '');
  if (s.startsWith('+')) s = s.slice(1);
  if (s.startsWith('-')) {
    neg = !neg;
    s = s.slice(1);
  }
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) || /^\d+,\d{1,2}$/.test(s)) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else {
    s = s.replace(/,/g, '');
  }
  if (!/^(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
  const v = Number(s);
  if (!Number.isFinite(v)) return null;
  return neg ? -v : v;
}

function currencyFromSymbol(raw: string): string | null {
  const s = String(raw ?? '');
  if (/€|\bEUR\b/i.test(s)) return 'EUR';
  if (/£|\bGBP\b/i.test(s)) return 'GBP';
  if (/\bJPY\b/i.test(s)) return 'JPY';
  if (/[¥￥]|\bRMB\b|\bCNY\b/i.test(s)) return 'CNY';
  if (/\$|\bUSD\b/i.test(s)) return 'USD';
  return null;
}

function utcDate(y: number, m: number, d: number): number | null {
  if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const t = Date.UTC(y, m - 1, d);
  const dt = new Date(t);
  if (dt.getUTCMonth() !== m - 1) return null;
  return t;
}

function truncUtc(t: number): number | null {
  const d = new Date(t);
  if (Number.isNaN(d.getTime())) return null;
  return utcDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/** Returns the UTC midnight timestamp of the calendar date written in the cell, or null. */
export function parseDate(raw: unknown): number | null {
  const s = String(raw ?? '').trim();
  if (!s) return null;
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return utcDate(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{4})年(\d{1,2})月(\d{1,2})日/);
  if (m) return utcDate(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (m) {
    const a = +m[1];
    const b = +m[2];
    const y = +m[3];
    return a > 12 && b <= 12 ? utcDate(y, b, a) : utcDate(y, a, b);
  }
  m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (m) return utcDate(+m[1], +m[2], +m[3]);
  if (/^\d{10}(\.\d+)?$/.test(s)) return truncUtc(Number(s) * 1000);
  if (/^\d{13}$/.test(s)) return truncUtc(Number(s));
  if (/[a-z]/i.test(s) && /\d{4}/.test(s)) {
    const t = Date.parse(s);
    if (!Number.isNaN(t)) return truncUtc(t);
  }
  return null;
}

function isoDay(t: number): string {
  return new Date(t).toISOString().slice(0, 10);
}

function monthKey(t: number | null): string {
  return t === null ? 'all' : isoDay(t).slice(0, 7);
}

export function formatMoneyCents(cents: number, currency = 'USD'): string {
  const value = cents / 100;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value < 0 ? '-' : ''}${currency} ${Math.abs(value).toFixed(2)}`;
  }
}

/** Formats micro-units; values under one unit keep 4 decimals so per-call LLM costs stay readable. */
export function formatMicros(micros: number, currency = 'USD'): string {
  const value = micros / 1e6;
  const digits = Math.abs(value) < 1 && value !== 0 ? 4 : 2;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  } catch {
    return `${value < 0 ? '-' : ''}${currency} ${Math.abs(value).toFixed(digits)}`;
  }
}

function fmtInt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

/* ------------------------------------------------------------------ */
/* Column aliases                                                      */
/* ------------------------------------------------------------------ */

const A = {
  date: ['date', 'usage_date', 'day', 'timestamp', 'time', 'created_at', 'created', 'start_time', 'start_date', 'transaction_date', 'trans_date', 'posted_date', 'posting_date', 'post_date', 'bill_date', 'billing_date', 'lineitem_usagestartdate', 'line_item_usage_start_date', 'usage_start_date', 'bill_billingperiodstartdate', '交易日期', '日期', '记账日期', '时间', '日付', '利用日', '取引日', '日時'],
  model: ['model', 'model_name', 'model_id', 'snapshot_id', 'api_model', 'model_version', '模型', 'モデル', 'モデル名'],
  input: ['input_tokens', 'prompt_tokens', 'n_context_tokens_total', 'context_tokens', 'tokens_input', 'input_token_count', 'prompt_token_count', 'uncached_input_tokens', 'input', '输入_tokens', '输入token', '入力トークン', '入力_tokens'],
  output: ['output_tokens', 'completion_tokens', 'n_generated_tokens_total', 'generated_tokens', 'tokens_output', 'output_token_count', 'completion_token_count', 'output', '输出_tokens', '输出token', '出力トークン', '出力_tokens'],
  cached: ['cached_tokens', 'cache_read_input_tokens', 'cached_input_tokens', 'input_cached_tokens', 'cache_read_tokens', 'n_cached_tokens_total', 'cache_hit_tokens'],
  requests: ['num_requests', 'n_requests', 'requests', 'request_count', 'num_model_requests', 'calls', 'リクエスト数'],
  llmCost: ['cost_usd', 'cost', 'total_cost', 'total_cost_usd', 'amount_usd', 'amount', 'usd', 'spend', 'cost_in_usd', '费用', '金额', '費用', '金額'],
  status: ['status', 'status_code', 'http_status', 'outcome', 'finish_status', 'ステータス'],
  requestId: ['request_id', 'requestid', 'call_id', 'trace_id', 'id'],
  usageType: ['usagetype', 'usage_type', 'lineitem_usagetype', 'line_item_usage_type', '利用タイプ'],
  awsCost: ['unblendedcost', 'unblended_cost', 'lineitem_unblendedcost', 'line_item_unblended_cost', 'netunblendedcost', 'net_unblended_cost', 'blendedcost', 'blended_cost', 'lineitem_blendedcost', 'line_item_blended_cost', 'cost', 'amount'],
  service: ['service', 'productcode', 'product_code', 'lineitem_productcode', 'line_item_product_code', 'product_servicecode', 'product_product_name', 'サービス'],
  resourceId: ['resourceid', 'resource_id', 'lineitem_resourceid', 'line_item_resource_id'],
  desc: ['description', 'merchant', 'merchant_name', 'vendor', 'vendor_name', 'payee', 'name', 'memo', 'details', 'narrative', 'transaction_description', 'counterparty', 'supplier', '商户', '商户名称', '描述', '摘要', '交易描述', '对方', '交易对方', '利用先', '加盟店', '加盟店名', '内容', '取引内容'],
  amount: ['amount', 'amount_usd', 'charge', 'charges', 'total', 'value', 'transaction_amount', 'billing_amount', 'net_amount', '金额', '交易金额', '金額', '利用金額', '請求金額'],
  debit: ['debit', 'debit_amount', 'withdrawal', 'withdrawals', 'money_out', 'paid_out', '支出', '出金', '支払金額'],
  credit: ['credit', 'credit_amount', 'deposit', 'deposits', 'money_in', 'paid_in', '收入', '入金', 'お預り金額'],
  currency: ['currency', 'currency_code', 'ccy', 'lineitem_currencycode', 'line_item_currency_code', '币种', '通貨'],
  txnId: ['transaction_id', 'txn_id', 'reference', 'reference_number', 'ref', 'invoice_id', 'charge_id', 'receipt_id', '交易号', '流水号', '取引番号', '伝票番号'],
};

const ALL_ALIASES = new Set<string>(Object.values(A).flat());

function findCol(norm: string[], aliases: string[], exclude: number[] = []): number {
  for (const alias of aliases) {
    const i = norm.findIndex((h, idx) => h === alias && !exclude.includes(idx));
    if (i >= 0) return i;
  }
  return -1;
}

/** All columns matching any alias, in alias-priority order (for JSON rows with mixed schemas). */
function findCols(norm: string[], aliases: string[]): number[] {
  const out: number[] = [];
  for (const alias of aliases) {
    norm.forEach((h, idx) => {
      if (h === alias && !out.includes(idx)) out.push(idx);
    });
  }
  return out;
}

/** First non-empty cell among the given columns. */
function pick(r: string[], cols: number[]): string {
  for (const c of cols) {
    const v = String(r[c] ?? '').trim();
    if (v !== '') return v;
  }
  return '';
}

/* ------------------------------------------------------------------ */
/* Table model                                                         */
/* ------------------------------------------------------------------ */

interface Table {
  headers: string[];
  norm: string[];
  rows: string[][];
  rowNumbers: number[];
  totalRows: number;
}

function isBlankRow(r: string[]): boolean {
  return r.every((c) => String(c ?? '').trim() === '');
}

function tableFromDelimited(text: string): Table | null {
  const all = parseDelimited(text);
  const nonBlank = all.map((r, i) => ({ r, i })).filter(({ r }) => !isBlankRow(r));
  if (nonBlank.length === 0) return null;
  let headerPos = 0;
  for (let k = 0; k < Math.min(10, nonBlank.length); k += 1) {
    const cells = nonBlank[k].r.map(normHeader);
    const filled = cells.filter(Boolean).length;
    if (filled >= 2 && cells.some((c) => ALL_ALIASES.has(c))) {
      headerPos = k;
      break;
    }
  }
  const header = nonBlank[headerPos];
  const body = nonBlank.slice(headerPos + 1);
  return {
    headers: header.r.map((h) => String(h ?? '').trim()),
    norm: header.r.map(normHeader),
    rows: body.map(({ r }) => r),
    rowNumbers: body.map(({ i }) => i + 1),
    totalRows: body.length,
  };
}

function flattenJson(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const take = (src: unknown) => {
    if (!src || typeof src !== 'object' || Array.isArray(src)) return;
    for (const [k, v] of Object.entries(src as Record<string, unknown>)) {
      if (v === null || typeof v !== 'object') {
        if (!(k in out)) out[k] = v;
      }
    }
  };
  take(obj);
  const msg = obj.message as Record<string, unknown> | undefined;
  const resp = obj.response as Record<string, unknown> | undefined;
  for (const holder of [obj, msg, resp]) {
    if (!holder || typeof holder !== 'object') continue;
    if (holder !== obj && typeof holder.model === 'string' && !('model' in out)) out.model = holder.model;
    const usage = holder.usage as Record<string, unknown> | undefined;
    if (usage && typeof usage === 'object') {
      take(usage);
      const details = usage.prompt_tokens_details as Record<string, unknown> | undefined;
      if (details && typeof details.cached_tokens === 'number' && !('cached_tokens' in out)) {
        out.cached_tokens = details.cached_tokens;
      }
      const inDetails = usage.input_tokens_details as Record<string, unknown> | undefined;
      if (inDetails && typeof inDetails.cached_tokens === 'number' && !('cached_tokens' in out)) {
        out.cached_tokens = inDetails.cached_tokens;
      }
    }
  }
  return out;
}

function tableFromJson(text: string): { table: Table | null; malformed: number } {
  const trimmed = text.trim();
  const records: Array<{ rec: Record<string, unknown>; line: number }> = [];
  let malformed = 0;
  if (trimmed.startsWith('[')) {
    try {
      const arr = JSON.parse(trimmed);
      if (Array.isArray(arr)) {
        arr.forEach((item, i) => {
          if (item && typeof item === 'object' && !Array.isArray(item)) {
            records.push({ rec: flattenJson(item as Record<string, unknown>), line: i + 1 });
          } else {
            malformed += 1;
          }
        });
      }
    } catch {
      return { table: null, malformed: 1 };
    }
  } else {
    const lines = text.split(/\r?\n/);
    lines.forEach((line, i) => {
      const l = line.trim();
      if (!l) return;
      try {
        const obj = JSON.parse(l);
        if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
          records.push({ rec: flattenJson(obj as Record<string, unknown>), line: i + 1 });
        } else {
          malformed += 1;
        }
      } catch {
        malformed += 1;
      }
    });
  }
  if (records.length === 0) return { table: null, malformed };
  const keys: string[] = [];
  const seen = new Set<string>();
  for (const { rec } of records) {
    for (const k of Object.keys(rec)) {
      if (!seen.has(k)) {
        seen.add(k);
        keys.push(k);
      }
    }
  }
  return {
    table: {
      headers: keys,
      norm: keys.map(normHeader),
      rows: records.map(({ rec }) => keys.map((k) => (rec[k] === undefined || rec[k] === null ? '' : String(rec[k])))),
      rowNumbers: records.map(({ line }) => line),
      totalRows: records.length + malformed,
    },
    malformed,
  };
}

/* ------------------------------------------------------------------ */
/* Accumulator                                                         */
/* ------------------------------------------------------------------ */

interface Ctx {
  lang: Lang;
  claimed: Set<number>;
  findings: Finding[];
  notes: string[];
}

function addFinding(
  ctx: Ctx,
  f: { kind: FindingKind; tier: FindingTier; title: string; rationale: string; action: string; evidence: EvidenceRow[] }
): void {
  if (f.evidence.length === 0) return;
  const micros = f.evidence.reduce((s, e) => s + e.amountMicros, 0);
  ctx.findings.push({
    id: '',
    kind: f.kind,
    tier: f.tier,
    title: f.title,
    rationale: f.rationale,
    action: f.action,
    amountCents: microsToCents(micros),
    rowCount: f.evidence.length,
    evidence: f.evidence,
  });
}

function periodFrom(dates: number[]): ScanPeriod {
  if (dates.length === 0) return { hasDates: false, start: null, end: null, days: null };
  let min = dates[0];
  let max = dates[0];
  for (const d of dates) {
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { hasDates: true, start: isoDay(min), end: isoDay(max), days: Math.floor((max - min) / DAY_MS) + 1 };
}

function emptyResult(fileName: string, lang: Lang): ScanResult {
  return {
    status: 'unrecognized',
    source: null,
    sourceLabel: '',
    fileName,
    currency: 'USD',
    currencyAssumed: true,
    totalRows: 0,
    parsedRows: 0,
    skippedRows: 0,
    period: { hasDates: false, start: null, end: null, days: null },
    observedSpendCents: 0,
    refundCents: 0,
    spendIsEstimated: false,
    normalized30dCents: null,
    verifiedRecoverableCents: 0,
    candidateHighCents: 0,
    findings: [],
    notes: [],
    headers: [],
    message: tx(lang, '', ''),
  };
}

/** Picks the dominant currency; rows in other currencies are excluded and reported. */
function currencyFilter(
  table: Table,
  currencyCol: number,
  amountCols: number[],
  fallback: string | null
): { currency: string; assumed: boolean; allowed: (rowIdx: number) => boolean; otherRows: number; others: string[] } {
  const perRow: Array<string | null> = table.rows.map((r) => {
    if (currencyCol >= 0) {
      const v = String(r[currencyCol] ?? '').trim().toUpperCase();
      if (/^[A-Z]{3}$/.test(v)) return v;
    }
    for (const c of amountCols) {
      if (c < 0) continue;
      const sym = currencyFromSymbol(String(r[c] ?? ''));
      if (sym) return sym;
    }
    return null;
  });
  const counts = new Map<string, number>();
  for (const c of perRow) if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
  if (counts.size === 0) {
    return { currency: fallback ?? 'USD', assumed: fallback === null, allowed: () => true, otherRows: 0, others: [] };
  }
  let best = '';
  let bestN = -1;
  for (const [c, n] of counts) {
    if (n > bestN) {
      best = c;
      bestN = n;
    }
  }
  const others = [...counts.keys()].filter((c) => c !== best);
  const otherRows = perRow.filter((c) => c !== null && c !== best).length;
  return { currency: best, assumed: false, allowed: (i) => perRow[i] === null || perRow[i] === best, otherRows, others };
}

/* ------------------------------------------------------------------ */
/* LLM usage                                                           */
/* ------------------------------------------------------------------ */

const FAILED_STATUS = /(error|fail|timeout|timed[\s_-]?out|cancel|abort|rate[\s_-]?limit|^4\d\d$|^5\d\d$)/i;

function analyzeLlm(table: Table, ctx: Ctx, res: ScanResult): void {
  const { lang } = ctx;
  const n = table.norm;
  const cCached = findCol(n, A.cached);
  const cReq = findCol(n, A.requests);
  const cCost = findCol(n, A.llmCost);
  const cStatus = findCol(n, A.status);
  const cId = findCol(n, A.requestId);
  const cCur = findCol(n, A.currency);
  const cur = currencyFilter(table, cCur, [cCost], 'USD');

  res.source = 'llm_usage';
  res.sourceLabel = tx(lang, 'LLM API usage log', '大模型 API 用量日志', 'LLM API 利用ログ');
  res.currency = cur.currency;
  res.currencyAssumed = false;
  res.spendIsEstimated = cCost < 0;

  interface Rec { idx: number; row: number; model: string; entry: PriceEntry | null; inp: number; out: number; cached: number; reqs: number; cost: number; status: string; id: string }
  const recs: Rec[] = [];
  const dates: number[] = [];
  let observed = 0;
  let refunds = 0;
  let skipped = 0;
  let unpriced = 0;
  let sumIn = 0;
  let sumCached = 0;
  const num = (r: string[], g: number[]) => parseAmount(pick(r, g)) ?? 0;
  const gModel = findCols(table.norm, A.model);
  const gIn = findCols(table.norm, A.input);
  const gOut = findCols(table.norm, A.output);
  const gCached = findCols(table.norm, A.cached);
  const gReq = findCols(table.norm, A.requests);
  const gCost = findCols(table.norm, A.llmCost);
  const gStatus = findCols(table.norm, A.status);
  const gDate = findCols(table.norm, A.date);
  const gId = findCols(table.norm, A.requestId);
  let estRows = 0;

  table.rows.forEach((r, idx) => {
    if (isBlankRow(r)) return;
    if (!cur.allowed(idx)) {
      skipped += 1;
      return;
    }
    const model = pick(r, gModel);
    const inp = Math.max(0, num(r, gIn));
    const out = Math.max(0, num(r, gOut));
    const cached = Math.max(0, num(r, gCached));
    const reqs = gReq.length > 0 ? Math.max(1, num(r, gReq)) : 1;
    let cost = 0;
    let hasCost = false;
    if (gCost.length > 0) {
      const rawCost = pick(r, gCost);
      const v = parseAmount(rawCost);
      if (v === null && rawCost !== '') {
        skipped += 1;
        return;
      }
      if (v !== null) {
        cost = toMicros(v);
        hasCost = true;
      }
    }
    if (!model && inp === 0 && out === 0 && cost === 0) {
      skipped += 1;
      return;
    }
    const entry = priceFor(model);
    if (!hasCost) {
      if (entry) cost = toMicros(listCostUsd(entry, inp, cached, out));
      else unpriced += 1;
      if (gCost.length > 0) estRows += 1;
    }
    observed += cost;
    if (cost < 0) refunds += cost;
    sumIn += cached > inp ? inp + cached : inp;
    sumCached += cached;
    if (gDate.length > 0) {
      const d = parseDate(pick(r, gDate));
      if (d !== null) dates.push(d);
    }
    recs.push({
      idx,
      row: table.rowNumbers[idx],
      model,
      entry,
      inp,
      out,
      cached,
      reqs,
      cost,
      status: pick(r, gStatus),
      id: pick(r, gId),
    });
  });
  if (estRows > 0) {
    res.spendIsEstimated = true;
    ctx.notes.push(
      tx(
        lang,
        `${estRows} row(s) have an empty cost cell and were priced from token counts at ${PRICE_TABLE_NOTE}.`,
        `${estRows} 行费用为空，已按 Token 数与${PRICE_TABLE_NOTE}估算。`,
        `${estRows} 行の費用セルが空のため、トークン数と公開定価（${PRICE_TABLE_NOTE}）から試算しました。`
      )
    );
  }

  res.parsedRows = recs.length;
  res.skippedRows = skipped;
  res.observedSpendCents = microsToCents(observed);
  res.refundCents = microsToCents(refunds);
  res.period = periodFrom(dates);

  // 1. Billed failed requests (candidate: spend that produced no usable output).
  if (cStatus >= 0) {
    const ev: EvidenceRow[] = [];
    for (const rec of recs) {
      if (rec.cost > 0 && rec.status && FAILED_STATUS.test(rec.status) && !ctx.claimed.has(rec.idx)) {
        ctx.claimed.add(rec.idx);
        ev.push({
          row: rec.row,
          label: rec.model || '—',
          amountMicros: rec.cost,
          detail: `status=${rec.status}`,
        });
      }
    }
    addFinding(ctx, {
      kind: 'billed_failed_requests',
      tier: 'candidate',
      title: tx(lang, 'Billed requests with a failed status', '状态为失败但已计费的请求', 'エラーステータスで課金されたリクエスト'),
      rationale: tx(
        lang,
        'These rows carry a cost although their status indicates an error, timeout or cancellation. The amount is an upper bound: some providers credit failed calls, and a retry may have produced the result.',
        '这些行的状态为错误、超时或取消，但仍产生了费用。金额为上限：部分服务商会返还失败调用费用，且重试可能已产出结果。',
        'ステータスがエラー・タイムアウト・キャンセルであるにもかかわらず費用が発生している行です。プロバイダー側で後日クレジット返還される場合や、リトライで結果が得られている場合があるため、金額は上限値として扱います。'
      ),
      action: tx(
        lang,
        'Check retry and timeout settings for these callers, and ask the provider whether failed calls are billable under your contract.',
        '检查这些调用方的重试与超时配置，并向服务商确认合同下失败调用是否计费。',
        '呼び出し元のリトライおよびタイムアウト設定を確認し、契約上エラー呼び出しが課金対象となるかプロバイダーへ確認してください。'
      ),
      evidence: ev,
    });
  }

  // 2. Routing candidates: short flagship calls repriced at same-vendor next tier.
  const routeEv: EvidenceRow[] = [];
  for (const rec of recs) {
    if (ctx.claimed.has(rec.idx) || rec.cost <= 0 || !rec.entry || !rec.entry.lean) continue;
    const lean = priceById(rec.entry.lean);
    if (!lean) continue;
    const promptTotal = rec.cached > rec.inp ? rec.inp + rec.cached : rec.inp;
    const inPerReq = promptTotal / rec.reqs;
    const outPerReq = rec.out / rec.reqs;
    if (promptTotal + rec.out <= 0) continue;
    if (!(inPerReq < ROUTING_MAX_INPUT_TOKENS && outPerReq < ROUTING_MAX_OUTPUT_TOKENS)) continue;
    const flagList = listCostUsd(rec.entry, rec.inp, rec.cached, rec.out);
    const leanList = listCostUsd(lean, rec.inp, rec.cached, rec.out);
    if (flagList <= 0 || leanList >= flagList) continue;
    const saving = Math.round(rec.cost * (1 - leanList / flagList));
    if (saving <= 0) continue;
    ctx.claimed.add(rec.idx);
    routeEv.push({
      row: rec.row,
      label: `${rec.model} → ${lean.label}`,
      amountMicros: saving,
      detail: tx(
        lang,
        `in ${fmtInt(inPerReq)} / out ${fmtInt(outPerReq)} tokens per request · row cost ${formatMicros(rec.cost, res.currency)}`,
        `每请求输入 ${fmtInt(inPerReq)} / 输出 ${fmtInt(outPerReq)} Token · 该行费用 ${formatMicros(rec.cost, res.currency)}`,
        `1リクエストあたり入力 ${fmtInt(inPerReq)} / 出力 ${fmtInt(outPerReq)} トークン · 当該行費用 ${formatMicros(rec.cost, res.currency)}`
      ),
    });
  }
  addFinding(ctx, {
    kind: 'model_tier_candidate',
    tier: 'candidate',
    title: tx(lang, 'Routing candidates: short calls on a flagship model', '路由候选：旗舰模型上的短调用', 'ルーティング候補：フラッグシップモデルでの短文呼び出し'),
    rationale: tx(
      lang,
      `Calls with fewer than ${ROUTING_MAX_INPUT_TOKENS} input and ${ROUTING_MAX_OUTPUT_TOKENS} output tokens per request, repriced at the same vendor's next tier using the ratio of ${PRICE_TABLE_NOTE}. Your actual row cost is scaled by that ratio. This is an estimated candidate, not a guarantee of equal quality.`,
      `每请求输入少于 ${ROUTING_MAX_INPUT_TOKENS}、输出少于 ${ROUTING_MAX_OUTPUT_TOKENS} Token 的调用，按同厂商下一档模型的价格比（${PRICE_TABLE_NOTE}）对实际行费用等比重算。这是估算候选（Estimated Candidate），不代表质量不变。`,
      `1リクエストあたり入力 ${ROUTING_MAX_INPUT_TOKENS} 未満かつ出力 ${ROUTING_MAX_OUTPUT_TOKENS} トークン未満の呼び出しについて、同一ベンダー次階層モデルとの価格比（${PRICE_TABLE_NOTE}）で実費用を再試算しました。品質維持を保証するものではなく、評価待ちの試算候補（Estimated Candidate）です。`
    ),
    action: tx(
      lang,
      'Run a task-level evaluation (shadow traffic or a labelled sample) on these call types before switching; promote only routes that meet your quality and latency bounds.',
      '切换前先对这些调用类型做任务级评测（影子流量或标注样本），只上线满足质量与延迟约束的路由。',
      '切り替え前にシャドウトラフィックまたは評価セットでタスク単位の品質評価を実施し、品質およびレイテンシ制約を満たすルートのみ本番昇格させてください。'
    ),
    evidence: routeEv,
  });

  // Notes (no amounts attached).
  if (res.spendIsEstimated) {
    ctx.notes.push(
      tx(
        lang,
        `No cost column found: spend is estimated from token counts at ${PRICE_TABLE_NOTE}. It is not an observed amount.`,
        `未找到费用列：支出按 Token 数与${PRICE_TABLE_NOTE}估算，并非观测金额。`,
        `費用列が見つかりません：トークン数と公開定価（${PRICE_TABLE_NOTE}）に基づく試算値であり、実測請求額ではありません。`
      )
    );
  }
  if (unpriced > 0) {
    ctx.notes.push(
      tx(
        lang,
        `${unpriced} row(s) use a model that is not in the price table and have no cost column; they are counted as $0.`,
        `${unpriced} 行的模型不在价格表中且无费用列，按 0 计。`,
        `${unpriced} 行は価格表にないモデルかつ費用列がないため、$0 として処理しました。`
      )
    );
  }
  if (cCached >= 0 && sumIn > 0) {
    const share = (sumCached / sumIn) * 100;
    ctx.notes.push(
      tx(
        lang,
        `Prompt-cache reads: ${share.toFixed(1)}% of input tokens (${fmtInt(sumCached)} of ${fmtInt(sumIn)}). Reported as an observation only; repeatable prefixes cannot be inferred from a bill.`,
        `提示缓存命中：占输入 Token 的 ${share.toFixed(1)}%（${fmtInt(sumCached)} / ${fmtInt(sumIn)}）。仅作观测，账单本身无法推断可复用前缀。`,
        `プロンプトキャッシュ読取：入力トークンの ${share.toFixed(1)}%（${fmtInt(sumCached)} / ${fmtInt(sumIn)}）。観測値としてのみ報告します（請求明細からは再利用可能なプレフィックスを推定できません）。`
      )
    );
  }
  if (cId >= 0) {
    const seen = new Map<string, number>();
    for (const rec of recs) if (rec.id) seen.set(rec.id, (seen.get(rec.id) ?? 0) + 1);
    const dupIds = [...seen.values()].filter((v) => v > 1).length;
    if (dupIds > 0) {
      ctx.notes.push(
        tx(
          lang,
          `${dupIds} request ID(s) appear on more than one row. Check whether the export duplicated them before relying on the total.`,
          `${dupIds} 个请求 ID 出现在多行中，请先确认是否为导出重复，再使用合计金额。`,
          `${dupIds} 件のリクエスト ID が複数行に出現しています。合計値を使用する前にエクスポート時の重複がないか確認してください。`
        )
      );
    }
  }
  if (cReq < 0 && cId < 0 && cStatus < 0) {
    ctx.notes.push(
      tx(
        lang,
        'No request-count column: each row is treated as one request. Aggregated daily rows are therefore never flagged as short calls.',
        '无请求数列：每行按一次请求处理，因此按日汇总的行不会被判为短调用。',
        'リクエスト数列がないため、各行を1リクエストとして処理しています（日次集計行が短文呼び出しとして誤検知されることはありません）。'
      )
    );
  }
}

/* ------------------------------------------------------------------ */
/* AWS cost exports                                                    */
/* ------------------------------------------------------------------ */

interface AwsRec {
  idx: number;
  row: number;
  usageType: string;
  service: string;
  cost: number;
  date: number | null;
  resource: string;
}

const WIDE_FIRST = new Set(['service', 'usage_type', 'usagetype', 'linked_account', 'region', 'instance_type', 'api_operation', 'purchase_option', 'charge_type', 'resource']);

function isAwsWide(table: Table): boolean {
  if (!WIDE_FIRST.has(table.norm[0] ?? '')) return false;
  const dollarCols = table.headers.slice(1).filter((h) => /\(\$\)\s*$/.test(h)).length;
  return dollarCols >= 1 && dollarCols >= (table.headers.length - 1) / 2;
}

function analyzeAws(table: Table, ctx: Ctx, res: ScanResult): void {
  const { lang } = ctx;
  const recs: AwsRec[] = [];
  const dates: number[] = [];
  let skipped = 0;
  let summary = 0;
  let observed = 0;
  let refunds = 0;
  let recIdx = 0;
  let currency = 'USD';

  if (isAwsWide(table)) {
    table.rows.forEach((r, i) => {
      if (isBlankRow(r)) return;
      const first = String(r[0] ?? '').trim();
      const d = parseDate(first);
      if (d === null) {
        if (/total/i.test(first)) summary += 1;
        else skipped += 1;
        return;
      }
      dates.push(d);
      table.headers.forEach((h, c) => {
        if (c === 0 || /^total/i.test(h.trim())) return;
        const v = parseAmount(r[c]);
        if (v === null || v === 0) return;
        const micros = toMicros(v);
        observed += micros;
        if (micros < 0) refunds += micros;
        recs.push({
          idx: recIdx++,
          row: table.rowNumbers[i],
          usageType: h.replace(/\(\$\)\s*$/, '').trim(),
          service: '',
          cost: micros,
          date: d,
          resource: '',
        });
      });
    });
    res.parsedRows = table.rows.filter((r) => !isBlankRow(r) && parseDate(r[0]) !== null).length;
    ctx.notes.push(
      tx(
        lang,
        'Cost Explorer wide export detected (one column per group). Each non-zero cell is evaluated; the "Total costs" column is ignored to avoid double counting.',
        '识别为 Cost Explorer 宽表导出（每个分组一列）。逐个非零单元格评估；忽略「Total costs」合计列以免重复计算。',
        'Cost Explorer ワイド形式エクスポート（グループ別列）を検出しました。非ゼロの各セルを評価し、二重計上を防ぐため「Total costs」合計列は除外しています。'
      )
    );
  } else {
    const n = table.norm;
    const cType = findCol(n, A.usageType);
    const cCost = findCol(n, A.awsCost);
    const cDate = findCol(n, A.date);
    const cSvc = findCol(n, A.service);
    const cRes = findCol(n, A.resourceId);
    const cCur = findCol(n, A.currency);
    const cur = currencyFilter(table, cCur, [cCost], 'USD');
    currency = cur.currency;
    let parsed = 0;
    table.rows.forEach((r, i) => {
      if (isBlankRow(r)) return;
      if (!cur.allowed(i)) {
        skipped += 1;
        return;
      }
      const usageType = String(r[cType] ?? '').trim();
      const service = cSvc >= 0 ? String(r[cSvc] ?? '').trim() : '';
      if (/^total$|^grand total$|total$/i.test(usageType) || /^total$/i.test(service)) {
        summary += 1;
        return;
      }
      const v = parseAmount(r[cCost]);
      if (v === null) {
        skipped += 1;
        return;
      }
      parsed += 1;
      const micros = toMicros(v);
      observed += micros;
      if (micros < 0) refunds += micros;
      const d = cDate >= 0 ? parseDate(r[cDate]) : null;
      if (d !== null) dates.push(d);
      recs.push({
        idx: recIdx++,
        row: table.rowNumbers[i],
        usageType,
        service,
        cost: micros,
        date: d,
        resource: cRes >= 0 ? String(r[cRes] ?? '').trim() : '',
      });
    });
    res.parsedRows = parsed;
  }

  res.source = 'aws_cost';
  res.sourceLabel = tx(lang, 'AWS cost & usage export', 'AWS 成本与用量导出', 'AWS コスト・利用状況エクスポート');
  res.currency = currency;
  res.currencyAssumed = false;
  res.skippedRows = skipped;
  res.observedSpendCents = microsToCents(observed);
  res.refundCents = microsToCents(refunds);
  res.period = periodFrom(dates);
  if (summary > 0) {
    ctx.notes.push(
      tx(
        lang,
        `${summary} summary / total row(s) excluded from the observed total.`,
        `已排除 ${summary} 行汇总 / 合计行，不计入观测总额。`,
        `集計・合計行 ${summary} 行を観測総額から除外しました。`
      )
    );
  }

  const label = (r: AwsRec) => [r.usageType, r.resource].filter(Boolean).join(' · ');
  const dateTxt = (r: AwsRec) => (r.date !== null ? isoDay(r.date) : '');

  // Verified: explicitly idle public IPv4 / Elastic IP addresses.
  const idleEv: EvidenceRow[] = [];
  for (const r of recs) {
    if (r.cost > 0 && /idleaddress/i.test(r.usageType) && !ctx.claimed.has(r.idx)) {
      ctx.claimed.add(r.idx);
      idleEv.push({ row: r.row, label: label(r), amountMicros: r.cost, detail: dateTxt(r) });
    }
  }
  addFinding(ctx, {
    kind: 'idle_public_ip',
    tier: 'verified',
    title: tx(lang, 'Idle public IPv4 / Elastic IP addresses', '闲置的公网 IPv4 / 弹性 IP 地址', '未使用のパブリック IPv4 / Elastic IP アドレス'),
    rationale: tx(
      lang,
      'The usage type itself (…IdleAddress) states that these addresses were allocated but not attached to a running resource. The charge stops when they are released.',
      '用量类型本身（…IdleAddress）表明这些地址已分配但未绑定运行中的资源，释放后该费用即停止。',
      '利用タイプ（…IdleAddress）自体が、アドレスが割り当て済みであるものの稼働中リソースにアタッチされていないことを示しています。解放すると課金は停止します。'
    ),
    action: tx(
      lang,
      'Release the addresses (or attach them where they are genuinely needed), then confirm the line disappears in the next bill.',
      '释放这些地址（或绑定到确有需要的资源），并在下期账单确认该行消失。',
      '不要なアドレスを解放（または必要なリソースへアタッチ）し、次回請求書で当該行が消滅することを確認してください。'
    ),
    evidence: idleEv,
  });

  // Candidate: NAT Gateway data processing.
  const natBytes: EvidenceRow[] = [];
  for (const r of recs) {
    if (r.cost > 0 && /natgateway-bytes/i.test(r.usageType) && !ctx.claimed.has(r.idx)) {
      ctx.claimed.add(r.idx);
      natBytes.push({ row: r.row, label: label(r), amountMicros: r.cost, detail: dateTxt(r) });
    }
  }
  addFinding(ctx, {
    kind: 'nat_gateway_bytes',
    tier: 'candidate',
    title: tx(lang, 'NAT Gateway data processing — verify S3 / DynamoDB share', 'NAT 网关数据处理费 — 待核实 S3 / DynamoDB 流量占比', 'NAT ゲートウェイデータ処理費 — S3 / DynamoDB 通信比率の要確認'),
    rationale: tx(
      lang,
      'S3 and DynamoDB gateway endpoints are free and take same-region traffic to those two services off the NAT gateway. The bill does not show the destination, so the full processing charge is only an upper bound; internet egress (DataTransfer-Out) and cross-AZ traffic are not affected by endpoints.',
      'S3 与 DynamoDB 网关终端节点免费，可将同区域访问这两项服务的流量从 NAT 网关旁路。账单不显示流量去向，因此全部处理费只是上限；公网出流量（DataTransfer-Out）与跨可用区流量不受终端节点影响。',
      'S3 および DynamoDB 用のゲートウェイ VPC エンドポイントは無料で、同一リージョン内の両サービス宛て通信を NAT ゲートウェイからオフロードできます。請求明細には通信先が記録されないため処理費全額は上限値に過ぎず、インターネット送信（DataTransfer-Out）やクロス AZ 通信はエンドポイントでは削減されません。'
    ),
    action: tx(
      lang,
      'Query VPC Flow Logs for the S3 / DynamoDB prefix lists to measure the real share before adding gateway endpoints to the private route tables.',
      '先用 VPC Flow Logs 按 S3 / DynamoDB 前缀列表统计真实占比，再为私有路由表添加网关终端节点。',
      'プライベートルートテーブルにゲートウェイエンドポイントを追加する前に、VPC Flow Logs で S3 / DynamoDB プレフィックスリスト宛ての実通信比率を計測してください。'
    ),
    evidence: natBytes,
  });

  // Observation: NAT Gateway hours (not counted — endpoints do not remove them).
  const natHours: EvidenceRow[] = [];
  for (const r of recs) {
    if (r.cost > 0 && /natgateway-hours/i.test(r.usageType) && !ctx.claimed.has(r.idx)) {
      ctx.claimed.add(r.idx);
      natHours.push({ row: r.row, label: label(r), amountMicros: r.cost, detail: dateTxt(r) });
    }
  }
  addFinding(ctx, {
    kind: 'nat_gateway_hours',
    tier: 'observation',
    title: tx(lang, 'NAT Gateway hourly charge (observation, not counted)', 'NAT 网关小时费（观测项，不计入节省）', 'NAT ゲートウェイ時間課金（観測項目・削減額には非算入）'),
    rationale: tx(
      lang,
      'Hourly charges remain as long as the gateway exists; gateway endpoints do not reduce them. Whether gateways can be consolidated is an availability decision, so no saving is claimed.',
      '只要网关存在就会产生小时费，网关终端节点不会降低它。是否合并网关属于可用性架构决策，因此不计任何节省。',
      'ゲートウェイが存在する限り時間課金は継続し、VPC エンドポイントを追加しても減少しません。ゲートウェイの集約可否は可用性設計上の判断であるため、削減額としては一切計上しません。'
    ),
    action: tx(
      lang,
      'Review the number of NAT gateways per environment against your availability requirements (one per AZ is the usual production pattern).',
      '对照可用性要求复核各环境的 NAT 网关数量（生产环境通常每个可用区一个）。',
      '可用性要件（本番環境では通常 AZ ごとに1台）に照らして、環境ごとの NAT ゲートウェイ台数を確認してください。'
    ),
    evidence: natHours,
  });

  if (recs.some((r) => /datatransfer-out/i.test(r.usageType))) {
    ctx.notes.push(
      tx(
        lang,
        'DataTransfer-Out (internet egress) rows are reported as observed spend only; they are not affected by S3 / DynamoDB gateway endpoints and are not part of any finding.',
        'DataTransfer-Out（公网出流量）行仅计入观测支出；它不受 S3 / DynamoDB 网关终端节点影响，不属于任何发现项。',
        'DataTransfer-Out（インターネット送信）行は観測支出としてのみ計上しています。S3 / DynamoDB ゲートウェイエンドポイントの影響を受けず、指摘項目には含まれません。'
      )
    );
  }
}

/* ------------------------------------------------------------------ */
/* Card / SaaS charge statements                                       */
/* ------------------------------------------------------------------ */

function normVendor(desc: string): string {
  return desc
    .toLowerCase()
    .replace(/\d{4,}/g, ' ')
    .replace(/[^a-z\u3040-\u30ff\u4e00-\u9fff]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function analyzeCharges(table: Table, ctx: Ctx, res: ScanResult): void {
  const { lang } = ctx;
  const n = table.norm;
  const cDesc = findCol(n, A.desc);
  const cDebit = findCol(n, A.debit);
  const cCredit = findCol(n, A.credit);
  const cAmount = findCol(n, A.amount, [cDebit, cCredit].filter((c) => c >= 0));
  const cDate = findCol(n, A.date);
  const cTxn = findCol(n, A.txnId, [cDesc]);
  const cCur = findCol(n, A.currency);
  const cur = currencyFilter(table, cCur, [cAmount, cDebit, cCredit], null);
  const useDebitCredit = cDebit >= 0 || cCredit >= 0;

  interface Rec { idx: number; row: number; desc: string; vendor: string; amount: number; date: number | null; txn: string }
  const recs: Rec[] = [];
  const dates: number[] = [];
  let skipped = 0;
  let summary = 0;

  table.rows.forEach((r, idx) => {
    if (isBlankRow(r)) return;
    if (!cur.allowed(idx)) {
      skipped += 1;
      return;
    }
    const desc = String(r[cDesc] ?? '').trim();
    if (/^(total|subtotal|sub-total|balance|opening balance|closing balance|合计|总计|小计|合計|小計|残高)\b/i.test(desc)) {
      summary += 1;
      return;
    }
    let amount: number | null;
    if (useDebitCredit) {
      const d = cDebit >= 0 ? parseAmount(r[cDebit]) : null;
      const c = cCredit >= 0 ? parseAmount(r[cCredit]) : null;
      amount = d === null && c === null ? (cAmount >= 0 ? parseAmount(r[cAmount]) : null) : (d ?? 0) - (c ?? 0);
    } else {
      amount = parseAmount(r[cAmount]);
    }
    if (amount === null) {
      skipped += 1;
      return;
    }
    const d = cDate >= 0 ? parseDate(r[cDate]) : null;
    if (d !== null) dates.push(d);
    recs.push({
      idx,
      row: table.rowNumbers[idx],
      desc,
      vendor: normVendor(desc),
      amount: toMicros(amount),
      date: d,
      txn: cTxn >= 0 ? String(r[cTxn] ?? '').trim() : '',
    });
  });

  // Sign convention: if most non-zero single-column amounts are negative, charges are negative.
  if (!useDebitCredit) {
    const nonZero = recs.filter((r) => r.amount !== 0);
    const negatives = nonZero.filter((r) => r.amount < 0).length;
    if (nonZero.length > 0 && negatives > nonZero.length / 2) {
      for (const r of recs) r.amount = -r.amount;
      ctx.notes.push(
        tx(
          lang,
          'Most amounts in this file are negative, so negative values were read as charges and positive values as refunds / credits (signs are inverted consistently, never discarded).',
          '该文件多数金额为负，因此将负值视为扣费、正值视为退款 / 贷记（整体一致地反转符号，从不丢弃符号）。',
          '本ファイルでは大半の金額が負数のため、負数を請求額、正数を返金・クレジットとして読み込みました（符号を一貫して反転しており、符号を破棄することはありません）。'
        )
      );
    }
  }

  let observed = 0;
  let refunds = 0;
  for (const r of recs) {
    observed += r.amount;
    if (r.amount < 0) refunds += r.amount;
  }

  res.source = 'card_charges';
  res.sourceLabel = tx(lang, 'Card / SaaS charge statement', '信用卡 / SaaS 扣费账单', '法人カード / SaaS 利用明細');
  res.currency = cur.currency;
  res.currencyAssumed = cur.assumed;
  res.parsedRows = recs.length;
  res.skippedRows = skipped;
  res.observedSpendCents = microsToCents(observed);
  res.refundCents = microsToCents(refunds);
  res.period = periodFrom(dates);
  if (summary > 0) {
    ctx.notes.push(
      tx(
        lang,
        `${summary} summary / balance row(s) excluded from the observed total.`,
        `已排除 ${summary} 行汇总 / 余额行，不计入观测总额。`,
        `集計・残高行 ${summary} 行を観測総額から除外しました。`
      )
    );
  }

  // Verified: exact duplicate charges not offset by a matching refund.
  const dupEv: EvidenceRow[] = [];
  const canKeyByContent = cDate >= 0;
  if (cTxn >= 0 || canKeyByContent) {
    const groups = new Map<string, Rec[]>();
    for (const r of recs) {
      if (r.amount <= 0) continue;
      let key: string;
      if (r.txn) key = `id|${r.txn}|${r.amount}`;
      else if (canKeyByContent && r.date !== null) key = `c|${r.date}|${r.vendor}|${r.amount}`;
      else continue;
      const g = groups.get(key);
      if (g) g.push(r);
      else groups.set(key, [r]);
    }
    const refundPool = new Map<string, number>();
    for (const r of recs) {
      if (r.amount < 0) {
        const k = `${r.vendor}|${-r.amount}`;
        refundPool.set(k, (refundPool.get(k) ?? 0) + 1);
      }
    }
    for (const [key, g] of groups) {
      if (g.length < 2) continue;
      const rk = `${g[0].vendor}|${g[0].amount}`;
      const available = refundPool.get(rk) ?? 0;
      const offset = Math.min(available, g.length - 1);
      if (offset > 0) refundPool.set(rk, available - offset);
      const extras = g.slice(1 + offset);
      for (const r of extras) {
        if (ctx.claimed.has(r.idx)) continue;
        ctx.claimed.add(r.idx);
        dupEv.push({
          row: r.row,
          label: r.desc || '—',
          amountMicros: r.amount,
          detail: key.startsWith('id|')
            ? tx(lang, `same transaction ID as row ${g[0].row}`, `与第 ${g[0].row} 行交易号相同`, `第 ${g[0].row} 行と同一の取引 ID`)
            : tx(lang, `same date, merchant and amount as row ${g[0].row}`, `与第 ${g[0].row} 行日期、商户、金额完全相同`, `第 ${g[0].row} 行と日付・加盟店・金額が完全一致`),
        });
      }
    }
  }
  addFinding(ctx, {
    kind: 'duplicate_charge',
    tier: 'verified',
    title: tx(lang, 'Duplicate charges without a matching refund', '未被退款冲销的重复扣费', '返金で相殺されていない重複請求'),
    rationale: tx(
      lang,
      'Each listed row repeats an earlier row exactly (same transaction ID, or same date, merchant and amount) and no refund of the same amount from the same merchant appears in the file.',
      '所列每一行都与前面某行完全重复（交易号相同，或日期、商户、金额均相同），且文件中没有同一商户同等金额的退款。',
      '列挙された各行は先行する行と完全に一致（同一取引 ID、または同一の日付・加盟店・金額）しており、かつ同一加盟店からの同額返金がファイル内に存在しません。'
    ),
    action: tx(
      lang,
      'Confirm against the issuer statement, then dispute the duplicate or request a refund from the merchant.',
      '与发卡行对账单核对后，向发卡行发起争议或向商户申请退款。',
      'カード会社の利用明細と照合した上で、重複請求の異議申し立てまたは加盟店への返金依頼を行ってください。'
    ),
    evidence: dupEv,
  });
  if (cTxn < 0 && !canKeyByContent) {
    ctx.notes.push(
      tx(
        lang,
        'No date or transaction-ID column: duplicate charges cannot be distinguished from normal recurring billing, so none are reported.',
        '无日期列或交易号列：无法区分重复扣费与正常周期扣费，因此不报告重复扣费。',
        '日付列および取引 ID 列がないため、重複請求と通常の定期課金を区別できず、重複請求の判定は行いません。'
      )
    );
  }

  // Candidate: overlapping AI tools in the same category within the same month.
  const buckets = new Map<string, Map<string, Rec[]>>();
  for (const r of recs) {
    if (r.amount <= 0 || ctx.claimed.has(r.idx)) continue;
    const v = SAAS_VENDORS.find((s) => s.match.test(r.desc));
    if (!v) continue;
    const key = `${monthKey(r.date)}|${v.cat}`;
    const byVendor = buckets.get(key) ?? new Map<string, Rec[]>();
    const list = byVendor.get(v.name) ?? [];
    list.push(r);
    byVendor.set(v.name, list);
    buckets.set(key, byVendor);
  }
  const overlapEv: EvidenceRow[] = [];
  for (const [key, byVendor] of buckets) {
    if (byVendor.size < 2) continue;
    const [month, cat] = key.split('|') as [string, SaasCategory];
    const totals = [...byVendor.entries()].map(([name, rows]) => ({ name, rows, sum: rows.reduce((s, r) => s + r.amount, 0) }));
    totals.sort((a, b) => b.sum - a.sum || a.name.localeCompare(b.name));
    const kept = totals[0];
    for (const t of totals.slice(1)) {
      for (const r of t.rows) {
        ctx.claimed.add(r.idx);
        overlapEv.push({
          row: r.row,
          label: r.desc,
          amountMicros: r.amount,
          detail: tx(
            lang,
            `${CATEGORY_LABEL[cat].en}${month === 'all' ? '' : ` · ${month}`} · overlaps ${kept.name}`,
            `${CATEGORY_LABEL[cat].zh}${month === 'all' ? '' : ` · ${month}`} · 与 ${kept.name} 功能重叠`,
            `${CATEGORY_LABEL[cat].ja}${month === 'all' ? '' : ` · ${month}`} · ${kept.name} と機能重複`
          ),
        });
      }
    }
  }
  addFinding(ctx, {
    kind: 'overlapping_subscriptions',
    tier: 'candidate',
    title: tx(lang, 'Overlapping AI tools in the same category', '同类 AI 工具重叠订阅', '同一カテゴリ内の AI ツール重複契約'),
    rationale: tx(
      lang,
      'Two or more vendors in the same functional category were billed in the same month. The highest-spend vendor is kept; the others are listed as an upper bound. Different teams may legitimately need different tools.',
      '同一月份内同一功能类别出现两个及以上供应商扣费。保留支出最高者，其余列为节省上限。不同团队确有可能需要不同工具。',
      '同一月内に同一機能カテゴリで2社以上のベンダーから課金が発生しています。支出額最大のベンダーを残し、残りを削減上限値として列挙しています。部門ごとに異なるツールが正当に必要な場合もあります。'
    ),
    action: tx(
      lang,
      'Check seat assignments and active users per tool, then consolidate where the same people hold overlapping licences.',
      '核查各工具的席位分配与活跃用户，对同一批人重复持有的许可进行合并。',
      'ツールごとのシート割当とアクティブユーザー数を確認し、同一メンバーが重複ライセンスを保有している箇所を集約してください。'
    ),
    evidence: overlapEv,
  });
}

/* ------------------------------------------------------------------ */
/* Entry point                                                         */
/* ------------------------------------------------------------------ */

function detectSource(table: Table): SourceKind | null {
  const n = table.norm;
  if (isAwsWide(table)) return 'aws_cost';
  if (findCol(n, A.usageType) >= 0 && findCol(n, A.awsCost) >= 0) return 'aws_cost';
  if (findCol(n, A.model) >= 0 && (findCol(n, A.input) >= 0 || findCol(n, A.output) >= 0)) return 'llm_usage';
  const hasAmount = findCol(n, A.amount) >= 0 || findCol(n, A.debit) >= 0 || findCol(n, A.credit) >= 0;
  if (hasAmount && findCol(n, A.desc) >= 0) return 'card_charges';
  return null;
}

export function analyzeText(raw: string, fileName: string, lang: Lang): ScanResult {
  const res = emptyResult(fileName, lang);
  const text = String(raw ?? '');

  if (!text.trim()) {
    res.status = 'empty';
    res.message = tx(lang, 'The file or pasted text is empty.', '文件或粘贴内容为空。', 'ファイルまたは貼り付けテキストが空です。');
    return res;
  }
  if (/\.(xlsx|xlsm|xls|numbers|pdf|zip|docx?|pptx?)$/i.test(fileName) || text.includes('\u0000') || text.startsWith('PK\u0003\u0004')) {
    res.status = 'unsupported';
    res.message = tx(
      lang,
      'Unsupported format. Binary files (XLSX, PDF, ZIP) are not parsed; export the bill as CSV, TSV, JSON or JSONL and try again.',
      '不支持的格式。二进制文件（XLSX、PDF、ZIP）不做解析；请将账单导出为 CSV、TSV、JSON 或 JSONL 后重试。',
      '未対応の形式です。バイナリファイル（XLSX、PDF、ZIP）は解析しません。CSV、TSV、JSON、または JSONL 形式でエクスポートしてから再度お試しください。'
    );
    return res;
  }

  const trimmed = text.trim();
  let table: Table | null = null;
  let malformed = 0;
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const j = tableFromJson(text);
    table = j.table;
    malformed = j.malformed;
  } else {
    table = tableFromDelimited(text);
  }

  if (!table || table.rows.length === 0) {
    res.status = 'unrecognized';
    res.headers = table?.headers ?? [];
    res.message = tx(
      lang,
      'Unrecognised format: no data rows could be read. Expected a header row followed by one row per line item.',
      '未识别格式：未能读取任何数据行。需要一行表头，其后每行一条明细。',
      '未認識の形式：データ行を読み取れませんでした。ヘッダー行に続けて1行1明細の形式が必要です。'
    );
    return res;
  }

  res.headers = table.headers;
  res.totalRows = table.totalRows;
  const source = detectSource(table);
  if (!source) {
    res.status = 'unrecognized';
    res.message = tx(
      lang,
      'Unrecognised format or insufficient fields. Supported: (1) LLM usage with model + input/output token columns; (2) AWS exports with usage type + cost columns, or a Cost Explorer CSV; (3) card / SaaS statements with description + amount (or debit/credit) columns.',
      '未识别格式 / 字段不足。支持：(1) 含模型与输入/输出 Token 列的大模型用量；(2) 含用量类型与费用列的 AWS 导出或 Cost Explorer CSV；(3) 含描述与金额（或借/贷）列的信用卡 / SaaS 账单。',
      '未認識の形式、または必須フィールド不足です。対応形式：(1) モデル列＋入出力トークン列を含む LLM 利用明細、(2) 利用タイプ列＋費用列を含む AWS エクスポートまたは Cost Explorer CSV、(3) 摘要（加盟店）列＋金額（または出金/入金）列を含むカード / SaaS 明細。'
    );
    return res;
  }

  const ctx: Ctx = { lang, claimed: new Set<number>(), findings: [], notes: [] };
  if (source === 'llm_usage') analyzeLlm(table, ctx, res);
  else if (source === 'aws_cost') analyzeAws(table, ctx, res);
  else analyzeCharges(table, ctx, res);

  if (malformed > 0) {
    res.skippedRows += malformed;
    ctx.notes.push(
      tx(
        lang,
        `${malformed} malformed JSON line(s) skipped.`,
        `已跳过 ${malformed} 行无法解析的 JSON。`,
        `解析できない JSON 行 ${malformed} 行をスキップしました。`
      )
    );
  }
  if (res.skippedRows > 0) {
    ctx.notes.push(
      tx(
        lang,
        `${res.skippedRows} row(s) skipped (unparseable amount, other currency or no usable fields). They are excluded from every total.`,
        `已跳过 ${res.skippedRows} 行（金额无法解析、币种不同或无可用字段），不计入任何合计。`,
        `${res.skippedRows} 行をスキップしました（金額解析不可、他通貨、または有効フィールドなし）。すべての合計から除外されています。`
      )
    );
  }
  if (res.currencyAssumed) {
    ctx.notes.push(
      tx(
        lang,
        'No currency column or symbol found: amounts are displayed as USD.',
        '未找到币种列或货币符号：金额按 USD 显示。',
        '通貨列および通貨記号が見つからないため、金額は USD として表示しています。'
      )
    );
  }
  if (!res.period.hasDates) {
    ctx.notes.push(
      tx(
        lang,
        'No usable date column: figures are totals for this file only. No monthly or annual projection is made.',
        '无可用日期列：所有数字仅为本文件观测总额，不做月化或年化推算。',
        '有効な日付列がないため、数値は本ファイル内の合計のみを表示しています。月次・年次への引き延ばし推計は一切行いません。'
      )
    );
  } else if (res.period.days !== null && res.period.days >= 7) {
    // Linear normalisation of OBSERVED spend to a 30-day window, from real dates only (never applied to savings).
    res.normalized30dCents = Math.round((res.observedSpendCents * NORMALIZATION_WINDOW_DAYS) / res.period.days);
  }

  // Order: verified, candidate, observation; larger amounts first. Then assign stable IDs.
  const rank: Record<FindingTier, number> = { verified: 0, candidate: 1, observation: 2 };
  ctx.findings.sort((a, b) => rank[a.tier] - rank[b.tier] || b.amountCents - a.amountCents);
  ctx.findings.forEach((f, i) => {
    f.id = `F${String(i + 1).padStart(2, '0')}`;
    f.evidence.sort((a, b) => a.row - b.row);
  });

  res.findings = ctx.findings;
  res.verifiedRecoverableCents = ctx.findings.filter((f) => f.tier === 'verified').reduce((s, f) => s + f.amountCents, 0);
  res.candidateHighCents = ctx.findings.filter((f) => f.tier === 'candidate').reduce((s, f) => s + f.amountCents, 0);
  res.notes = ctx.notes;
  res.status = 'ok';
  res.message = '';
  return res;
}

/* ------------------------------------------------------------------ */
/* Exports (all generated locally as Blobs by the UI)                  */
/* ------------------------------------------------------------------ */

function csvCell(v: string | number): string {
  if (typeof v === 'number') return String(v);
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Evidence-level CSV of every finding (amounts in the file currency, 6 decimals). */
export function buildFindingsCsv(result: ScanResult): string {
  const lines = [['finding_id', 'tier', 'kind', 'title', 'source_row', 'label', 'amount', 'currency', 'detail'].join(',')];
  for (const f of result.findings) {
    for (const e of f.evidence) {
      lines.push(
        [
          csvCell(f.id),
          csvCell(f.tier),
          csvCell(f.kind),
          csvCell(f.title),
          csvCell(e.row),
          csvCell(e.label),
          (e.amountMicros / 1e6).toFixed(6),
          csvCell(result.currency),
          csvCell(e.detail),
        ].join(',')
      );
    }
  }
  return `${lines.join('\r\n')}\r\n`;
}

/** Monthly reminder to re-run the audit. Contains no amounts or file data. */
export function buildReminderIcs(lang: Lang, now: Date = new Date()): string {
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 9, 0, 0));
  const pad = (x: number) => String(x).padStart(2, '0');
  const local = `${next.getUTCFullYear()}${pad(next.getUTCMonth() + 1)}01T090000`;
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const url =
    lang === 'ja'
      ? 'https://costlean.com/ja/scanner/'
      : lang === 'zh'
        ? 'https://costlean.com/zh/scanner/'
        : 'https://costlean.com/scanner/';
  const summary = tx(
    lang,
    'Re-run the CostLean local bill audit',
    '重新运行 CostLean 本地账单审计',
    'CostLean ローカル請求監査の再実行'
  );
  const desc = tx(
    lang,
    'Export last month\'s LLM, cloud and SaaS bills as CSV and run them through the local scanner.',
    '将上月大模型、云与 SaaS 账单导出为 CSV，并在本地扫描器中重新审计。',
    '先月の LLM・クラウド・SaaS 請求明細を CSV でエクスポートし、ローカルスキャナーで再監査します。'
  );
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CostLean AI//Local Bill Audit//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:costlean-audit-${stamp}@costlean.com`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${local}`,
    'DURATION:PT30M',
    'RRULE:FREQ=MONTHLY;BYMONTHDAY=1',
    `SUMMARY:${summary}`,
    `DESCRIPTION:${desc.replace(/,/g, '\\,').replace(/;/g, '\\;')}`,
    `URL:${url}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

/* ------------------------------------------------------------------ */
/* Synthetic demos — raw files run through the same engine.            */
/* ------------------------------------------------------------------ */

export type DemoId = 'llm' | 'aws' | 'saas' | 'clean';
export const DEMO_IDS: DemoId[] = ['llm', 'aws', 'saas', 'clean'];

function demoCost(model: string, inp: number, cached: number, out: number): string {
  const p = priceFor(model);
  return p ? listCostUsd(p, inp, cached, out).toFixed(6) : '0';
}

function demoDay(i: number): string {
  return isoDay(Date.UTC(2026, 10, 1) + i * DAY_MS);
}

function buildLlmDemo(clean: boolean): string {
  // One row per day x workflow x model x status, with request counts (aggregated export).
  const rows = ['date,workflow,model,num_requests,input_tokens,cached_tokens,output_tokens,status,cost_usd'];
  for (let d = 0; d < 14; d += 1) {
    const day = demoDay(d);
    const push = (wf: string, model: string, reqs: number, inPer: number, cachedPer: number, outPer: number, status = 'ok') => {
      const inp = reqs * inPer;
      const cached = reqs * cachedPer;
      const out = reqs * outPer;
      rows.push(`${day},${wf},${model},${reqs},${inp},${cached},${out},${status},${demoCost(model, inp, cached, out)}`);
    };
    if (clean) {
      push('ticket-triage', 'gpt-6-luna', 2400 + d * 40, 1400, 1152, 220);
      push('contract-review', 'claude-haiku-5-5', 380, 2600, 2304, 310);
      push('research-agent', 'gpt-6.2-sol', 160 + d * 4, 7800, 6144, 950);
      push('faq-bot', 'deepseek-v4.1-flash', 5200, 620, 512, 140);
    } else {
      push('ticket-triage', 'gpt-6.2-sol', 2400 + d * 40, 420 + ((d * 37) % 300), 0, 60 + ((d * 23) % 200));
      push('research-agent', 'gpt-6.2-astra', 160 + d * 4, 6200 + d * 50, 2048, 900);
      push('faq-bot', 'deepseek-v4.1-flash', 5200, 1500, 1024, 300);
      if (d % 3 === 0) push('tagging', 'claude-sonnet-5-5', 900, 510, 0, 180);
      if (d % 4 === 1) push('contract-review', 'claude-sonnet-5-5', 35, 3900, 0, 640, 'timeout');
    }
  }
  return `${rows.join('\n')}\n`;
}

function buildAwsDemo(): string {
  const rows = ['date,service,usage_type,usage_quantity,unblended_cost'];
  for (let d = 0; d < 10; d += 1) {
    const day = demoDay(d);
    const gb = 180 + d * 3;
    rows.push(`${day},Amazon EC2,USE1-NatGateway-Bytes,${gb},${(gb * 0.045).toFixed(4)}`);
    rows.push(`${day},Amazon EC2,USE1-NatGateway-Hours,48,${(48 * 0.045).toFixed(4)}`);
    rows.push(`${day},AWS Data Transfer,USE1-DataTransfer-Out-Bytes,95,${(95 * 0.09).toFixed(4)}`);
    rows.push(`${day},Amazon EC2,USE1-BoxUsage:m6i.large,72,${(72 * 0.096).toFixed(4)}`);
    const ips = d < 5 ? 2 : 1;
    rows.push(`${day},Amazon VPC,USE1-PublicIPv4:IdleAddress,${24 * ips},${(24 * ips * 0.005).toFixed(4)}`);
  }
  rows.push(`${demoDay(9)},AWS Credits,Credit,1,-15.0000`);
  return `${rows.join('\n')}\n`;
}

function buildSaasDemo(): string {
  return [
    'date,description,amount,currency',
    '2026-11-01,SLACK TECHNOLOGIES,87.50,USD',
    '2026-11-02,OPENAI *CHATGPT TEAM,150.00,USD',
    '2026-11-03,ANTHROPIC CLAUDE.AI TEAM,150.00,USD',
    '2026-11-03,PERPLEXITY AI PRO,20.00,USD',
    '2026-11-05,CURSOR AI PRO,40.00,USD',
    '2026-11-05,GITHUB COPILOT BUSINESS,95.00,USD',
    '2026-11-08,FIGMA MONTHLY,45.00,USD',
    '2026-11-12,NOTION LABS,48.00,USD',
    '2026-11-12,NOTION LABS,48.00,USD',
    '2026-11-15,ZOOM VIDEO COMMUNICATIONS,31.98,USD',
    '2026-11-15,ZOOM VIDEO COMMUNICATIONS,31.98,USD',
    '2026-11-18,ZOOM VIDEO COMMUNICATIONS,-31.98,USD',
    '2026-11-21,GOOGLE WORKSPACE,72.00,USD',
    '2026-11-28,DROPBOX BUSINESS,30.00,USD',
    '',
  ].join('\n');
}

export function getSyntheticDemo(id: DemoId, lang: Lang): { fileName: string; label: string; text: string } {
  switch (id) {
    case 'llm':
      return { fileName: 'synthetic-llm-usage.csv', label: tx(lang, 'LLM API usage', '大模型 API 用量', 'LLM API 利用明細'), text: buildLlmDemo(false) };
    case 'aws':
      return { fileName: 'synthetic-aws-cost-explorer.csv', label: tx(lang, 'AWS cost export', 'AWS 成本导出', 'AWS コストエクスポート'), text: buildAwsDemo() };
    case 'saas':
      return { fileName: 'synthetic-card-statement.csv', label: tx(lang, 'Card / SaaS statement', '信用卡 / SaaS 账单', 'カード / SaaS 利用明細'), text: buildSaasDemo() };
    default:
      return { fileName: 'synthetic-clean-llm-usage.csv', label: tx(lang, 'Clean bill (expect $0.00)', '干净账单（应为 $0.00）', 'クリーン明細（期待値 $0.00）'), text: buildLlmDemo(true) };
  }
}
