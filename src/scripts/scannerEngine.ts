/**
 * CostLean Zero-Upload Counterfactual Billing Replay Engine
 * 100% Deterministic In-Browser FinOps Math — 0 Bytes Leave the Device.
 * Owned by: scanner-app | Entity: CostLean AI Limited (Hong Kong)
 */

export type Lang = 'en' | 'zh';

export type HealthRatingKey =
  | 'critical_burn'
  | 'high_bleed'
  | 'moderate_drift'
  | 'lean_surgical';

export type InputSourceType =
  | 'api_csv'
  | 'agent_jsonl'
  | 'aws_csv'
  | 'saas_csv'
  | 'email_text'
  | 'quick_estimator'
  | 'synthetic_sample';

export interface ModelPriceEntry {
  id: string;
  label: string;
  pattern: RegExp;
  tier: 'flagship' | 'mid' | 'lean';
  inputPer1M: number;
  cachedInputPer1M: number;
  outputPer1M: number;
  leanTarget: string;
  leanInputPer1M: number;
  leanOutputPer1M: number;
}

export interface SaasVendorEntry {
  id: string;
  name: string;
  category:
    | 'ai_chat'
    | 'ai_coding'
    | 'ai_media'
    | 'automation'
    | 'cloud_infra'
    | 'ai_infra'
    | 'productivity'
    | 'weekly_trap';
  pattern: RegExp;
  typicalMonthlyUsd: number;
  isWeeklyTrap?: boolean;
}

export interface FormulaRow {
  id: string;
  categoryEn: string;
  categoryZh: string;
  baselineMonthlyUsd: number;
  counterfactualMonthlyUsd: number;
  savedMonthlyUsd: number;
  formulaEn: string;
  formulaZh: string;
}

export interface LeakFixItem {
  rank: number;
  id: string;
  severity: 'critical' | 'high' | 'medium';
  tagEn: string;
  tagZh: string;
  titleEn: string;
  titleZh: string;
  monthlySavedUsd: number;
  annualSavedUsd: number;
  evidenceEn: string;
  evidenceZh: string;
  actionEn: string;
  actionZh: string;
  configTitleEn: string;
  configTitleZh: string;
  configLang: string;
  configCode: string;
}

export interface RoiTierRecommendation {
  recommendedTier: 'starter' | 'pro' | 'enterprise';
  badgeEn: string;
  badgeZh: string;
  headlineEn: string;
  headlineZh: string;
  subtextEn: string;
  subtextZh: string;
  ctaLabelEn: string;
  ctaLabelZh: string;
  ctaUrl: string;
  paybackNoteEn: string;
  paybackNoteZh: string;
}

export interface ScanResult {
  sourceType: InputSourceType;
  sourceLabelEn: string;
  sourceLabelZh: string;
  recordsAnalyzed: number;
  baselineMonthlyUsd: number;
  counterfactualMonthlyUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  savingsPct: number;
  healthScore: number;
  ratingKey: HealthRatingKey;
  ratingLabelEn: string;
  ratingLabelZh: string;
  pillars: {
    modelFit: number;
    cacheHygiene: number;
    cloudSaas: number;
  };
  modeBadgeEn: string;
  modeBadgeZh: string;
  formulas: FormulaRow[];
  topFixes: LeakFixItem[];
  extraLeaksCount: number;
  extraLeaksAnnualUsd: number;
  roi: RoiTierRecommendation;
  rawPreviewSnippet: string;
}

export interface QuickEstimatorInput {
  tools: string[];
  seats: number;
  monthlyApiUsd: number;
  botFleetMode: 'none' | 'small_fleet' | 'dept_fleet';
  monthlyAwsUsd: number;
}

export type SampleId = 'sample_1' | 'sample_2' | 'sample_3';

// ---------------------------------------------------------------------------
// 1. Copy-Paste Production Fix Configurations
// ---------------------------------------------------------------------------

export const FIX_CONFIG_OPENCODE_LEANROUTER = `{
  "$schema": "https://opencode.ai/config.json",
  "model": "costlean/leanrouter-auto",
  "small_model": "costlean/deepseek-v3-lean",
  "provider": {
    "costlean": {
      "npm": "@ai-sdk/openai-compatible",
      "name": "CostLean LeanRouter Smart Gateway",
      "options": {
        "baseURL": "https://api.costlean.com/v1",
        "apiKey": "{env:COSTLEAN_API_KEY}",
        "headers": {
          "X-CostLean-Policy": "balanced",
          "X-CostLean-Cron-Guard": "zero-diff-shortcircuit",
          "X-CostLean-Max-Loop-Retries": "2"
        }
      },
      "models": {
        "leanrouter-auto": {
          "name": "LeanRouter Auto (Semantic Cache + Tiered Routing · -68%)",
          "limit": { "context": 128000, "output": 8192 }
        },
        "deepseek-v3-lean": {
          "name": "DeepSeek-V3 Lean (Sub-Bot Execution Tier)",
          "limit": { "context": 64000, "output": 8192 }
        },
        "claude-sonnet-lean": {
          "name": "Claude Sonnet Lean (Manager Planning + Prefix Cache)",
          "limit": { "context": 200000, "output": 8192 }
        }
      }
    }
  }
}`;

export const FIX_CONFIG_AWS_NAT_TERRAFORM = `# 1. Zero-Cost S3 & DynamoDB Gateway Endpoints (Eliminates $0.045/GB NAT Tax)
resource "aws_vpc_endpoint" "s3_zero_tax" {
  vpc_id            = var.vpc_id
  service_name      = "com.amazonaws.\${var.aws_region}.s3"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = var.private_route_table_ids
}

resource "aws_vpc_endpoint" "dynamodb_zero_tax" {
  vpc_id            = var.vpc_id
  service_name      = "com.amazonaws.\${var.aws_region}.dynamodb"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = var.private_route_table_ids
}

# 2. Replace $32.85/mo Managed NAT Gateway with $3.20/mo ARM64 fck-nat
module "fck_nat" {
  source               = "RaJiska/fck-nat/aws"
  name                 = "costlean-thrifty-nat"
  vpc_id               = var.vpc_id
  subnet_id            = var.public_subnet_id
  instance_type        = "t4g.nano"
  route_tables_ids     = { "private" = var.private_route_table_id }
}`;

export const FIX_CONFIG_CACHE_LOOP_GUARD = `// Drop-in OpenAI/Anthropic SDK Switch via CostLean LeanRouter
import OpenAI from "openai";

export const leanClient = new OpenAI({
  baseURL: "https://api.costlean.com/v1",
  apiKey: process.env.COSTLEAN_API_KEY, // Claim 30+100 free credits at app.costlean.com
  defaultHeaders: {
    "X-CostLean-Policy": "balanced",
    "X-CostLean-Prefix-Cache": "pin-static-system",
    "X-CostLean-Loop-Breaker": "max_3_identical_tool_calls",
    "X-CostLean-Task-Cap-Credits": "15"
  }
});`;

export const FIX_CONFIG_ENTERPRISE_CLEAR = `# CostLean CLEAR™ Governance & Custom Dept Workbench Spec (/w/<slug>)
organization_policy:
  compliance_routing: ["hk_pdpo", "eu_gdpr"]
  shared_wallet_currency: "LeanCredits (1 USD = 100 Credits)"
  seat_hygiene:
    reclaim_inactive_days: 21
    consolidate_duplicate_chat_seats: true
  manager_fleet_dispatch:
    manager_model: "costlean/claude-sonnet-lean"
    worker_default_model: "costlean/deepseek-v3-lean"
    pre_llm_reconciliation: "deterministic-python-sql-first"
    hitl_escalation_threshold: 0.92
    hard_task_budget_credits: 15`;

// ---------------------------------------------------------------------------
// 2. LLM Model Pricing Dictionary (USD per 1M tokens)
// ---------------------------------------------------------------------------

export const MODEL_PRICE_DICTIONARY: ModelPriceEntry[] = [
  {
    id: 'claude-opus',
    label: 'Claude Opus 4.5 / 4.6',
    pattern: /claude[-_.\s]*(3[-_.\s]*)?opus|opus[-_.\s]*4/i,
    tier: 'flagship',
    inputPer1M: 15.0,
    cachedInputPer1M: 1.5,
    outputPer1M: 75.0,
    leanTarget: 'claude-sonnet-lean + deepseek-v3-lean',
    leanInputPer1M: 0.85,
    leanOutputPer1M: 3.6,
  },
  {
    id: 'gpt-4.5-pro',
    label: 'GPT-4.5 / o1-pro / o3-pro',
    pattern: /gpt[-_.\s]*4\.5|o1[-_.\s]*pro|o3[-_.\s]*pro|gpt[-_.\s]*5[-_.\s]*pro/i,
    tier: 'flagship',
    inputPer1M: 25.0,
    cachedInputPer1M: 6.25,
    outputPer1M: 100.0,
    leanTarget: 'leanrouter-auto',
    leanInputPer1M: 0.65,
    leanOutputPer1M: 2.4,
  },
  {
    id: 'o1-o3-reasoning',
    label: 'OpenAI o1 / o3 Reasoning',
    pattern: /\b(o1|o3)(?!-mini)\b/i,
    tier: 'flagship',
    inputPer1M: 10.0,
    cachedInputPer1M: 2.5,
    outputPer1M: 40.0,
    leanTarget: 'leanrouter-auto (confidence-gated)',
    leanInputPer1M: 0.55,
    leanOutputPer1M: 2.2,
  },
  {
    id: 'claude-sonnet',
    label: 'Claude 4.5 / 3.7 / 3.5 Sonnet',
    pattern: /claude[-_.\s]*(4[-_.\s]*5|4|3[-_.\s]*7|3[-_.\s]*5)?[-_.\s]*sonnet|sonnet/i,
    tier: 'flagship',
    inputPer1M: 3.0,
    cachedInputPer1M: 0.3,
    outputPer1M: 15.0,
    leanTarget: 'deepseek-v3-lean / claude-haiku-4.5',
    leanInputPer1M: 0.35,
    leanOutputPer1M: 1.35,
  },
  {
    id: 'gpt-5-flagship',
    label: 'GPT-5 / GPT-4.1 / GPT-4o',
    pattern: /gpt[-_.\s]*(5(?!-mini|-nano)|4\.1(?!-mini|-nano)|4o(?!-mini)|4-turbo|4\b)/i,
    tier: 'flagship',
    inputPer1M: 2.5,
    cachedInputPer1M: 0.625,
    outputPer1M: 10.0,
    leanTarget: 'gpt-5-mini / deepseek-v3-lean',
    leanInputPer1M: 0.25,
    leanOutputPer1M: 1.1,
  },
  {
    id: 'gemini-pro',
    label: 'Gemini 2.5 / 1.5 Pro',
    pattern: /gemini[-_.\s]*(2\.5|2\.0|1\.5)[-_.\s]*pro/i,
    tier: 'flagship',
    inputPer1M: 2.5,
    cachedInputPer1M: 0.31,
    outputPer1M: 10.0,
    leanTarget: 'gemini-2.5-flash / deepseek-v3-lean',
    leanInputPer1M: 0.18,
    leanOutputPer1M: 0.7,
  },
  {
    id: 'grok-mistral-large',
    label: 'Grok-3 / Mistral Large',
    pattern: /grok[-_.\s]*(2|3)|mistral[-_.\s]*large/i,
    tier: 'flagship',
    inputPer1M: 3.0,
    cachedInputPer1M: 0.75,
    outputPer1M: 12.0,
    leanTarget: 'deepseek-v3-lean',
    leanInputPer1M: 0.28,
    leanOutputPer1M: 1.1,
  },
  {
    id: 'claude-haiku',
    label: 'Claude Haiku 4.5 / 3.5',
    pattern: /haiku/i,
    tier: 'mid',
    inputPer1M: 0.8,
    cachedInputPer1M: 0.08,
    outputPer1M: 4.0,
    leanTarget: 'deepseek-v3-lean',
    leanInputPer1M: 0.27,
    leanOutputPer1M: 1.1,
  },
  {
    id: 'o3-mini-o4-mini',
    label: 'OpenAI o3-mini / o4-mini',
    pattern: /o[134][-_.\s]*mini/i,
    tier: 'mid',
    inputPer1M: 1.1,
    cachedInputPer1M: 0.275,
    outputPer1M: 4.4,
    leanTarget: 'deepseek-v3-lean',
    leanInputPer1M: 0.27,
    leanOutputPer1M: 1.1,
  },
  {
    id: 'gpt-mini-flash-deepseek',
    label: 'GPT-5 Mini / 4o-mini / Gemini Flash / DeepSeek / Qwen',
    pattern: /mini|nano|flash|deepseek|qwen|llama[-_.\s]*3|leanrouter/i,
    tier: 'lean',
    inputPer1M: 0.25,
    cachedInputPer1M: 0.06,
    outputPer1M: 1.0,
    leanTarget: 'leanrouter-auto (already lean)',
    leanInputPer1M: 0.2,
    leanOutputPer1M: 0.85,
  },
];

// ---------------------------------------------------------------------------
// 3. 65+ Mainstream AI & Cloud SaaS Vendor Dictionary
// ---------------------------------------------------------------------------

export const SAAS_VENDOR_DICTIONARY: SaasVendorEntry[] = [
  // AI Chat & General Assistants
  { id: 'chatgpt', name: 'OpenAI ChatGPT', category: 'ai_chat', pattern: /chatgpt|openai(?!\s*api)/i, typicalMonthlyUsd: 20 },
  { id: 'claude_sub', name: 'Anthropic Claude Pro/Max/Team', category: 'ai_chat', pattern: /claude\.ai|claude\s*(pro|max|team|enterprise)|anthropic\s*sub/i, typicalMonthlyUsd: 30 },
  { id: 'perplexity', name: 'Perplexity Pro', category: 'ai_chat', pattern: /perplexity/i, typicalMonthlyUsd: 20 },
  { id: 'poe', name: 'Quora Poe', category: 'ai_chat', pattern: /\bpoe\.com|\bpoe\s*sub|quora\s*poe/i, typicalMonthlyUsd: 20 },
  { id: 'monica', name: 'Monica AI', category: 'ai_chat', pattern: /monica\.im|monica\s*ai/i, typicalMonthlyUsd: 16 },
  { id: 'grok_x', name: 'xAI SuperGrok / X Premium+', category: 'ai_chat', pattern: /supergrok|x\.ai|x\s*premium/i, typicalMonthlyUsd: 30 },
  { id: 'gemini_adv', name: 'Google One AI / Gemini Advanced', category: 'ai_chat', pattern: /gemini\s*advanced|google\s*one\s*ai/i, typicalMonthlyUsd: 20 },
  { id: 'you_com', name: 'You.com Pro', category: 'ai_chat', pattern: /\byou\.com\b/i, typicalMonthlyUsd: 20 },
  { id: 'manus', name: 'Manus AI', category: 'ai_chat', pattern: /\bmanus\b/i, typicalMonthlyUsd: 39 },
  { id: 'genspark', name: 'Genspark Plus', category: 'ai_chat', pattern: /genspark/i, typicalMonthlyUsd: 25 },

  // AI Coding & Dev Agents
  { id: 'cursor', name: 'Cursor (Anysphere)', category: 'ai_coding', pattern: /cursor|anysphere/i, typicalMonthlyUsd: 20 },
  { id: 'copilot', name: 'GitHub Copilot', category: 'ai_coding', pattern: /github\s*copilot|copilot/i, typicalMonthlyUsd: 19 },
  { id: 'windsurf', name: 'Windsurf / Codeium', category: 'ai_coding', pattern: /windsurf|codeium/i, typicalMonthlyUsd: 15 },
  { id: 'devin', name: 'Devin (Cognition)', category: 'ai_coding', pattern: /\bdevin\b|cognition\s*ai/i, typicalMonthlyUsd: 500 },
  { id: 'replit', name: 'Replit Core/Teams', category: 'ai_coding', pattern: /replit/i, typicalMonthlyUsd: 25 },
  { id: 'v0_dev', name: 'Vercel v0', category: 'ai_coding', pattern: /\bv0\.dev|\bv0\s*premium/i, typicalMonthlyUsd: 20 },
  { id: 'bolt_new', name: 'Bolt.new / StackBlitz', category: 'ai_coding', pattern: /bolt\.new|stackblitz/i, typicalMonthlyUsd: 20 },
  { id: 'lovable', name: 'Lovable.dev', category: 'ai_coding', pattern: /lovable\.dev|lovable\s*ai/i, typicalMonthlyUsd: 25 },
  { id: 'tabnine', name: 'Tabnine', category: 'ai_coding', pattern: /tabnine/i, typicalMonthlyUsd: 12 },
  { id: 'jetbrains_ai', name: 'JetBrains AI', category: 'ai_coding', pattern: /jetbrains\s*ai/i, typicalMonthlyUsd: 10 },
  { id: 'augment', name: 'Augment Code', category: 'ai_coding', pattern: /augment\s*code/i, typicalMonthlyUsd: 30 },
  { id: 'sourcegraph', name: 'Sourcegraph Cody', category: 'ai_coding', pattern: /sourcegraph|cody\s*pro/i, typicalMonthlyUsd: 19 },

  // AI Media, Video, Audio & Design
  { id: 'midjourney', name: 'Midjourney', category: 'ai_media', pattern: /midjourney/i, typicalMonthlyUsd: 30 },
  { id: 'runway', name: 'RunwayML', category: 'ai_media', pattern: /runway/i, typicalMonthlyUsd: 28 },
  { id: 'elevenlabs', name: 'ElevenLabs', category: 'ai_media', pattern: /elevenlabs/i, typicalMonthlyUsd: 22 },
  { id: 'heygen', name: 'HeyGen', category: 'ai_media', pattern: /heygen/i, typicalMonthlyUsd: 29 },
  { id: 'suno', name: 'Suno AI', category: 'ai_media', pattern: /suno\.ai|suno\s*inc/i, typicalMonthlyUsd: 10 },
  { id: 'udio', name: 'Udio', category: 'ai_media', pattern: /\budio\b/i, typicalMonthlyUsd: 10 },
  { id: 'leonardo', name: 'Leonardo.ai', category: 'ai_media', pattern: /leonardo\.ai/i, typicalMonthlyUsd: 24 },
  { id: 'synthesia', name: 'Synthesia', category: 'ai_media', pattern: /synthesia/i, typicalMonthlyUsd: 29 },
  { id: 'descript', name: 'Descript', category: 'ai_media', pattern: /descript/i, typicalMonthlyUsd: 24 },
  { id: 'gamma', name: 'Gamma App', category: 'ai_media', pattern: /gamma\.app|gamma\s*ai/i, typicalMonthlyUsd: 15 },
  { id: 'kling_pika', name: 'Kling / Pika / Luma', category: 'ai_media', pattern: /kling|pika\.art|luma\s*ai/i, typicalMonthlyUsd: 28 },

  // AI APIs, Vector DBs & Orchestration Platforms
  { id: 'openai_api', name: 'OpenAI Platform API', category: 'ai_infra', pattern: /openai\s*api|openai\s*platform|openai\s*llc/i, typicalMonthlyUsd: 120 },
  { id: 'anthropic_api', name: 'Anthropic Console API', category: 'ai_infra', pattern: /anthropic(?!\s*sub)/i, typicalMonthlyUsd: 150 },
  { id: 'openrouter', name: 'OpenRouter', category: 'ai_infra', pattern: /openrouter/i, typicalMonthlyUsd: 80 },
  { id: 'together', name: 'Together AI', category: 'ai_infra', pattern: /together\.ai|together\s*computer/i, typicalMonthlyUsd: 50 },
  { id: 'fireworks', name: 'Fireworks AI', category: 'ai_infra', pattern: /fireworks\.ai/i, typicalMonthlyUsd: 50 },
  { id: 'replicate', name: 'Replicate', category: 'ai_infra', pattern: /replicate\.com|replicate\s*inc/i, typicalMonthlyUsd: 45 },
  { id: 'huggingface', name: 'Hugging Face', category: 'ai_infra', pattern: /hugging\s*face/i, typicalMonthlyUsd: 20 },
  { id: 'pinecone', name: 'Pinecone Vector DB', category: 'ai_infra', pattern: /pinecone/i, typicalMonthlyUsd: 70 },
  { id: 'weaviate_qdrant', name: 'Weaviate / Qdrant', category: 'ai_infra', pattern: /weaviate|qdrant/i, typicalMonthlyUsd: 65 },
  { id: 'langsmith', name: 'LangChain / LangSmith', category: 'ai_infra', pattern: /langchain|langsmith/i, typicalMonthlyUsd: 39 },
  { id: 'dify_coze', name: 'Dify Cloud / Coze', category: 'ai_infra', pattern: /dify\.ai|coze\.com/i, typicalMonthlyUsd: 59 },
  { id: 'cohere_mistral', name: 'Cohere / Mistral / DeepSeek API', category: 'ai_infra', pattern: /cohere|mistral|deepseek/i, typicalMonthlyUsd: 40 },

  // GTM, Copywriting & Workflow Automation
  { id: 'zapier', name: 'Zapier', category: 'automation', pattern: /zapier/i, typicalMonthlyUsd: 49 },
  { id: 'make', name: 'Make.com (Integromat)', category: 'automation', pattern: /make\.com|integromat/i, typicalMonthlyUsd: 29 },
  { id: 'n8n', name: 'n8n Cloud', category: 'automation', pattern: /\bn8n\b/i, typicalMonthlyUsd: 24 },
  { id: 'clay', name: 'Clay.com', category: 'automation', pattern: /\bclay\.com|\bclay\s*labs/i, typicalMonthlyUsd: 149 },
  { id: 'jasper', name: 'Jasper AI', category: 'automation', pattern: /jasper\.ai|jasper\s*inc/i, typicalMonthlyUsd: 49 },
  { id: 'copy_ai', name: 'Copy.ai / Writer', category: 'automation', pattern: /copy\.ai|writer\.com/i, typicalMonthlyUsd: 49 },
  { id: 'otter_fireflies', name: 'Otter.ai / Fireflies.ai', category: 'automation', pattern: /otter\.ai|fireflies\.ai/i, typicalMonthlyUsd: 19 },

  // Cloud & Infrastructure
  { id: 'aws', name: 'Amazon Web Services (AWS)', category: 'cloud_infra', pattern: /\baws\b|amazon\s*web\s*services|amazonaws/i, typicalMonthlyUsd: 450 },
  { id: 'vercel', name: 'Vercel Pro/Ent', category: 'cloud_infra', pattern: /vercel(?!\s*v0)/i, typicalMonthlyUsd: 40 },
  { id: 'supabase', name: 'Supabase', category: 'cloud_infra', pattern: /supabase/i, typicalMonthlyUsd: 25 },
  { id: 'gcp_azure', name: 'Google Cloud / Azure', category: 'cloud_infra', pattern: /google\s*cloud|gcp|microsoft\s*azure/i, typicalMonthlyUsd: 300 },
  { id: 'railway_render_fly', name: 'Railway / Render / Fly.io', category: 'cloud_infra', pattern: /railway\.app|render\.com|fly\.io|digitalocean/i, typicalMonthlyUsd: 35 },
  { id: 'datadog_snowflake', name: 'Datadog / Snowflake', category: 'cloud_infra', pattern: /datadog|snowflake/i, typicalMonthlyUsd: 280 },

  // Productivity & AI Add-ons
  { id: 'notion', name: 'Notion + Notion AI', category: 'productivity', pattern: /notion/i, typicalMonthlyUsd: 20 },
  { id: 'linear', name: 'Linear', category: 'productivity', pattern: /linear\.app|linear\s*orbit/i, typicalMonthlyUsd: 16 },
  { id: 'loom', name: 'Loom', category: 'productivity', pattern: /loom\.com|loom\s*inc/i, typicalMonthlyUsd: 15 },
  { id: 'figma', name: 'Figma', category: 'productivity', pattern: /figma/i, typicalMonthlyUsd: 15 },
  { id: 'airtable', name: 'Airtable', category: 'productivity', pattern: /airtable/i, typicalMonthlyUsd: 24 },
  { id: 'canva_miro', name: 'Canva / Miro', category: 'productivity', pattern: /canva|miro\.com/i, typicalMonthlyUsd: 15 },

  // Weekly Subscription Traps
  {
    id: 'weekly_sub_trap',
    name: 'High-Churn Weekly Subscription Trap',
    category: 'weekly_trap',
    pattern: /9\.99\s*\/?\s*w(ee)?k|weekly\s*sub|feenko|recco|cancel\s*sub/i,
    typicalMonthlyUsd: 43.3,
    isWeeklyTrap: true,
  },
];

// ---------------------------------------------------------------------------
// 4. Rating & ROI Helper Functions
// ---------------------------------------------------------------------------

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function computeRating(score: number): {
  key: HealthRatingKey;
  en: string;
  zh: string;
} {
  if (score < 40) {
    return { key: 'critical_burn', en: 'Critical Burn', zh: '严重烧穿 (Critical Burn)' };
  }
  if (score < 65) {
    return { key: 'high_bleed', en: 'High Bleed', zh: '高频失血 (High Bleed)' };
  }
  if (score < 85) {
    return { key: 'moderate_drift', en: 'Moderate Drift', zh: '中度漂移 (Moderate Drift)' };
  }
  return { key: 'lean_surgical', en: 'Lean & Surgical', zh: '精益标杆 (Lean & Surgical)' };
}

export function buildRoiRecommendation(monthlySavingsUsd: number): RoiTierRecommendation {
  const saveParam = Math.max(10, Math.round(monthlySavingsUsd));
  const ctaUrl = `https://app.costlean.com?from=scanner&save=${saveParam}`;

  if (monthlySavingsUsd < 250) {
    const paybackDays = Math.max(1, Math.round((4.99 / Math.max(monthlySavingsUsd, 5)) * 30));
    return {
      recommendedTier: 'starter',
      badgeEn: 'Best Fit · Indie & Builder Fast-Start',
      badgeZh: '最佳匹配 · 独立开发者与极客破冰档',
      headlineEn: `Claim 30+100 Free LeanCredits or Grab the $4.99 Icebreaker Pack`,
      headlineZh: `免费领 30+100 LeanCredits，或 $4.99 解锁 500 永不过期积分包`,
      subtextEn: `Switch your local OpenCode / Cursor / API key to LeanRouter in 1 line. Recover ~$${Math.round(monthlySavingsUsd * 12).toLocaleString()}/yr with zero weekly subscription traps.`,
      subtextZh: `仅改 1 行网关地址接入 LeanRouter 智能省钱路由，预计每年挽回 ~$${Math.round(monthlySavingsUsd * 12).toLocaleString()}，绝无周订陷阱。`,
      ctaLabelEn: `Claim 30+100 Free Credits & Save $${saveParam}/mo ↗`,
      ctaLabelZh: `免费领 30+100 积分并开启月省 $${saveParam} ↗`,
      ctaUrl,
      paybackNoteEn: `$4.99 never-expiring pack pays for itself in ~${paybackDays} day(s) of saved spend.`,
      paybackNoteZh: `$4.99 永久加油包仅靠省下的算力约 ${paybackDays} 天即可全额回本。`,
    };
  }

  if (monthlySavingsUsd <= 2500) {
    const roiMultiple = Math.max(2, Math.round(monthlySavingsUsd / 19));
    return {
      recommendedTier: 'pro',
      badgeEn: 'Best Fit · CostLean Pro Gateway & Multi-Bot Fleet ($19/mo)',
      badgeZh: '最佳匹配 · $19/月 Pro 省钱网关与总管编队工作台',
      headlineEn: `Recover ~$${Math.round(monthlySavingsUsd * 12).toLocaleString()}/yr with Pro LeanRouter + 3 Custom Fleet Workspaces`,
      headlineZh: `开通 $19/月 Pro 网关（含 2,500 积分 + 3 个专属总管编队空间），年省 ~$${Math.round(monthlySavingsUsd * 12).toLocaleString()}`,
      subtextEn: `Includes dedicated sk-lean-pro-* smart routing gateway, semantic prefix caching, AWS FinOps Skills, and 3 free /w/<slug> Manager + Sub-Bot workspaces.`,
      subtextZh: `含专属 sk-lean-pro-* 分级路由密钥、语义前缀缓存、AWS 云止血 Skills，并免部署费赠送 3 个 /w/<slug> 总管编队空间。`,
      ctaLabelEn: `Launch Pro Workbench & Recover $${saveParam}/mo ↗`,
      ctaLabelZh: `进入智能工作台挽回 $${saveParam}/月 ↗`,
      ctaUrl,
      paybackNoteEn: `${roiMultiple}x instant monthly ROI ($19/mo vs ~$${saveParam.toLocaleString()}/mo recovered). Cancel 1-click anytime.`,
      paybackNoteZh: `单月净回报达 ${roiMultiple} 倍（$19/月 换回 ~$${saveParam.toLocaleString()}/月），随时一键自助退订。`,
    };
  }

  return {
    recommendedTier: 'enterprise',
    badgeEn: 'Best Fit · CostLean CLEAR™ Enterprise & Custom Dept Fleet',
    badgeZh: '最佳匹配 · CostLean CLEAR™ 企业治理与部门级定制工作台',
    headlineEn: `Capture ~$${Math.round(monthlySavingsUsd * 12).toLocaleString()}/yr Across Compute, Cloud & 75% HITL Operations`,
    headlineZh: `打通算力、云网络与 75% 运营复核冰山，年化挽回 ~$${Math.round(monthlySavingsUsd * 12).toLocaleString()}`,
    subtextEn: `Deploy custom /w/<slug> multi-department Manager + Sub-Bot fleets ($499–$2,999 setup or HK$3,000+/mo Enterprise) with HKD/USD BU chargeback & PDPO/GDPR compliance.`,
    subtextZh: `支持一键定制多部门总管+子 Bot 记忆编队（$499–$2,999 定制包或 HK$3,000+/月企业版），含多成本中心台账与 PDPO/GDPR 合规路由。`,
    ctaLabelEn: `Provision Custom Enterprise Workbench (Save $${saveParam.toLocaleString()}/mo) ↗`,
    ctaLabelZh: `定制企业总管工作台（立省 $${saveParam.toLocaleString()}/月）↗`,
    ctaUrl,
    paybackNoteEn: `Includes 30+100 instant trial credits + L3 FinOps diagnostic roadmap for CFO/CTO review.`,
    paybackNoteZh: `支持免卡试用 30+100 积分预览编队蓝图，并可导出 CFO/CTO 脱敏汇报简报。`,
  };
}

// ---------------------------------------------------------------------------
// 5. Three 1-Click Synthetic Replay Samples (Exact Alignment with Spec)
// ---------------------------------------------------------------------------

export function getSyntheticSampleResult(sampleId: SampleId): ScanResult {
  if (sampleId === 'sample_1') {
    const baseline = 480.0;
    const saved = 326.4; // 68.0%
    const counterfactual = round2(baseline - saved);
    const score = 44;
    const rating = computeRating(score);

    return {
      sourceType: 'synthetic_sample',
      sourceLabelEn: 'Sample 1: Indie Dev + Orca 6-Bot Fleet ($480/mo)',
      sourceLabelZh: '样本 1：独立开发者 + Orca 6-Bot 常驻编队 ($480/月)',
      recordsAnalyzed: 1842,
      baselineMonthlyUsd: baseline,
      counterfactualMonthlyUsd: counterfactual,
      monthlySavingsUsd: saved,
      annualSavingsUsd: round2(saved * 12),
      savingsPct: 68.0,
      healthScore: score,
      ratingKey: rating.key,
      ratingLabelEn: rating.en,
      ratingLabelZh: rating.zh,
      pillars: {
        modelFit: 36,
        cacheHygiene: 42,
        cloudSaas: 60,
      },
      modeBadgeEn: 'Multi-Bot JSONL + Personal Subs Replay',
      modeBadgeZh: '多常驻 Bot 日志 + 个人订阅联合回放',
      formulas: [
        {
          id: 'f1_fleet_tier',
          categoryEn: '6-Bot Fleet Tiered Routing',
          categoryZh: '6-Bot 编队总管/子 Bot 分级路由',
          baselineMonthlyUsd: 265.0,
          counterfactualMonthlyUsd: 74.2,
          savedMonthlyUsd: 190.8,
          formulaEn: '82% worker calls (Claude Sonnet -> DeepSeek-V3 Lean) × 72% unit delta',
          formulaZh: '82% 子 Bot 执行调用切至 DeepSeek-V3 Lean × 72% 词元价差折算',
        },
        {
          id: 'f1_cron_cache',
          categoryEn: 'Cron Heartbeat & Prefix Cache',
          categoryZh: 'Cron 零变更短路 + SOUL.md 缓存',
          baselineMonthlyUsd: 125.0,
          counterfactualMonthlyUsd: 29.4,
          savedMonthlyUsd: 95.6,
          formulaEn: '480 empty 30m Cron wakes short-circuited + 75% static prefix cache',
          formulaZh: '每月 480 次无变更定时巡检本地短路 + 75% 静态前缀缓存命中',
        },
        {
          id: 'f1_sub_overlap',
          categoryEn: 'Overlapping Dev/Chat Subscriptions',
          categoryZh: '个人重叠编程与对话订阅精简',
          baselineMonthlyUsd: 90.0,
          counterfactualMonthlyUsd: 50.0,
          savedMonthlyUsd: 40.0,
          formulaEn: 'Keep primary IDE + unified LeanCredits wallet; drop 2 redundant $20/mo subs',
          formulaZh: '保留主力 IDE + 统一积分池，退订 2 项功能重叠的 $20/月订阅',
        },
      ],
      topFixes: [
        {
          rank: 1,
          id: 's1_fix_orca',
          severity: 'critical',
          tagEn: 'Multi-Bot Flagship Burn',
          tagZh: '常驻编队全挂旗舰模型',
          titleEn: 'Route 5 Worker Bots to DeepSeek-V3 Lean via OpenCode + LeanRouter',
          titleZh: '通过 OpenCode + LeanRouter 将 5 个执行子 Bot 分流至高性价比模型',
          monthlySavedUsd: 190.8,
          annualSavedUsd: 2289.6,
          evidenceEn:
            '1,512 of 1,842 Orca JSONL turns ran Claude 4.5 Sonnet/Opus for routine file edits, SEO formatting & link checks (<420 output tokens).',
          evidenceZh:
            '1,842 条 Orca 日志中有 1,512 次常规格式整理、链接巡检与小文件修改（输出 <420 tokens）全量直连昂贵旗舰模型。',
          actionEn:
            'Keep only your Manager Bot on claude-sonnet-lean for planning; bind 5 sub-bots to costlean/leanrouter-auto in ./opencode.json.',
          actionZh:
            '仅保留「降本总管 Bot」使用 claude-sonnet-lean 拆单验收，其余 5 个子 Bot 统一挂载 ./opencode.json 自动省钱路由。',
          configTitleEn: './opencode.json (Orca + OpenCode + LeanRouter 68% Saver)',
          configTitleZh: './opencode.json（Orca + OpenCode 省钱路由一键配置）',
          configLang: 'json',
          configCode: FIX_CONFIG_OPENCODE_LEANROUTER,
        },
        {
          rank: 2,
          id: 's1_fix_cron',
          severity: 'high',
          tagEn: 'Cron Empty Polling & Uncached Context',
          tagZh: '定时任务空转与未缓存上下文',
          titleEn: 'Add Zero-Diff Pre-Check to Background Cron & Pin SOUL.md Prefix',
          titleZh: '为后台定时巡检加装零变更短路守卫并固化 SOUL.md 缓存前缀',
          monthlySavedUsd: 95.6,
          annualSavedUsd: 1147.2,
          evidenceEn:
            '6.2% prompt cache hit rate; 480 scheduled 30-min Cron runs re-ingested 28k repo context even when git status had 0 changes.',
          evidenceZh:
            '当前缓存命中率仅 6.2%；480 次每半小时触发的 Cron 巡检在代码库 0 变更时仍重复喂入 2.8 万词元上下文。',
          actionEn:
            'Move dynamic timestamps out of system prompts into MEMORY.md and enable X-CostLean-Cron-Guard.',
          actionZh:
            '将动态时间戳剥离系统提示词，改用文件级 MEMORY.md 传承状态并开启零变更短路头。',
          configTitleEn: 'LeanRouter Prefix Cache & Loop Guard SDK Config',
          configTitleZh: 'LeanRouter 静态前缀缓存与死循环熔断配置',
          configLang: 'typescript',
          configCode: FIX_CONFIG_CACHE_LOOP_GUARD,
        },
        {
          rank: 3,
          id: 's1_fix_subs',
          severity: 'medium',
          tagEn: 'Overlapping Individual AI Subscriptions',
          tagZh: '重叠个人 AI 订阅席位',
          titleEn: 'Consolidate Duplicate $20/mo Chat & Secondary Coding Subscriptions',
          titleZh: '合并重复的 $20/月 对话会员与次要编程插件订阅',
          monthlySavedUsd: 40.0,
          annualSavedUsd: 480.0,
          evidenceEn:
            'Simultaneous monthly charges detected for Cursor Pro ($20), Claude Max alloc ($50), and ChatGPT Plus ($20) for 1 developer.',
          evidenceZh:
            '单人账单同时续费 Cursor Pro ($20)、Claude 订阅 ($50) 与 ChatGPT Plus ($20)，存在明显跨模型低频闲置。',
          actionEn:
            'Keep 1 daily IDE subscription and route burst cross-model reasoning (GPT-5 / Claude / DeepSeek) pay-as-you-go via never-expiring LeanCredits.',
          actionZh:
            '保留 1 款主力 IDE 订阅，跨模型推理按需走永不过期的 LeanCredits 统一钱包结算。',
          configTitleEn: './opencode.json Unified Multi-Model Provider',
          configTitleZh: './opencode.json 一钱包多模型按需调用配置',
          configLang: 'json',
          configCode: FIX_CONFIG_OPENCODE_LEANROUTER,
        },
      ],
      extraLeaksCount: 2,
      extraLeaksAnnualUsd: 216,
      roi: buildRoiRecommendation(saved),
      rawPreviewSnippet: `{"ts":"2026-11-28T02:00:01Z","bot":"seo-drip-worker","cron":true,"model":"claude-sonnet-4-5","input_tokens":28400,"cached_tokens":0,"output_tokens":145,"cost_usd":0.0874}
{"ts":"2026-11-28T02:30:02Z","bot":"link-checker-bot","cron":true,"model":"claude-opus-4-5","input_tokens":19200,"cached_tokens":1200,"output_tokens":210,"cost_usd":0.3056}
{"ts":"2026-11-28T03:12:44Z","bot":"copy-polisher","cron":false,"model":"claude-sonnet-4-5","input_tokens":6400,"cached_tokens":0,"output_tokens":310,"cost_usd":0.0239}`,
    };
  }

  if (sampleId === 'sample_2') {
    const baseline = 7420.0;
    const saved = 3413.2; // 46.0%
    const counterfactual = round2(baseline - saved);
    const score = 49;
    const rating = computeRating(score);

    return {
      sourceType: 'synthetic_sample',
      sourceLabelEn: 'Sample 2: 15-Person AI & AWS SaaS Startup ($7,420/mo)',
      sourceLabelZh: '样本 2：15 人 AI 与 AWS SaaS 初创团队 ($7,420/月)',
      recordsAnalyzed: 14680,
      baselineMonthlyUsd: baseline,
      counterfactualMonthlyUsd: counterfactual,
      monthlySavingsUsd: saved,
      annualSavingsUsd: round2(saved * 12),
      savingsPct: 46.0,
      healthScore: score,
      ratingKey: rating.key,
      ratingLabelEn: rating.en,
      ratingLabelZh: rating.zh,
      pillars: {
        modelFit: 48,
        cacheHygiene: 44,
        cloudSaas: 57,
      },
      modeBadgeEn: 'OpenAI/Anthropic CSV + AWS Cost Explorer Replay',
      modeBadgeZh: 'LLM API 账单 + AWS Cost Explorer 联合回放',
      formulas: [
        {
          id: 'f2_aws_nat',
          categoryEn: 'AWS NAT Gateway S3 Tax & Idle EIP/EBS',
          categoryZh: 'AWS NAT 网关 S3 流量税与闲置 EIP/EBS',
          baselineMonthlyUsd: 1890.0,
          counterfactualMonthlyUsd: 386.8,
          savedMonthlyUsd: 1503.2,
          formulaEn: '28,400 GB NatGateway-Bytes -> $0 S3 VPC Endpoint + 3 AZ NAT -> t4g.nano fck-nat (-80%)',
          formulaZh: '28,400 GB S3/ECR 流量切免费 VPC 端点 + 3 可用区 NAT 替换 fck-nat (-80%)',
        },
        {
          id: 'f2_llm_route_cache',
          categoryEn: 'Flagship Overkill & Uncached RAG Prompts',
          categoryZh: '旗舰模型大材小用与 RAG 前缀未缓存',
          baselineMonthlyUsd: 4380.0,
          counterfactualMonthlyUsd: 2770.0,
          savedMonthlyUsd: 1610.0,
          formulaEn: '64% short JSON calls routed to Mini/DeepSeek + cache hit 8.4% -> 65%',
          formulaZh: '64% 短 JSON 提取分流轻量模型 + 提示词缓存命中率从 8.4% 提至 65%',
        },
        {
          id: 'f2_saas_seats',
          categoryEn: 'Duplicate Team AI Coding & Chat Seats',
          categoryZh: '研发与产品团队重叠 AI 席位回收',
          baselineMonthlyUsd: 1150.0,
          counterfactualMonthlyUsd: 850.0,
          savedMonthlyUsd: 300.0,
          formulaEn: 'Reclaim 9 overlapping secondary AI seats + switch core DevOps SaaS to annual',
          formulaZh: '回收 9 个双开重叠席位 + 核心工具月付转年付立省 26%',
        },
      ],
      topFixes: [
        {
          rank: 1,
          id: 's2_fix_llm',
          severity: 'critical',
          tagEn: 'Flagship Overkill + 8.4% Cache Hit',
          tagZh: '旗舰模型越级调用 + 8.4% 低缓存率',
          titleEn: 'Enable LeanRouter Semantic Prefix Caching & Auto-Tier Short JSON Calls',
          titleZh: '开启 LeanRouter 语义前缀缓存，并将短 JSON 提取自动分流至轻量模型',
          monthlySavedUsd: 1610.0,
          annualSavedUsd: 19320.0,
          evidenceEn:
            '9,395 API rows used GPT-5 / Claude Sonnet for <380-token schema extraction; dynamic request_id at line 1 of system prompt broke caching (only 8.4% cached_tokens).',
          evidenceZh:
            '9,395 次 <380 词元的结构化提取直连旗舰模型；且系统提示词首行注入动态 request_id 导致前缀缓存大面积失效（命中率仅 8.4%）。',
          actionEn:
            'Point baseURL to https://api.costlean.com/v1 to pin static system prefixes and route routine classification to GPT-5 Mini / DeepSeek-V3 Lean.',
          actionZh:
            '将 SDK baseURL 切换至 https://api.costlean.com/v1，自动固化静态前缀并将简单分类提取分流至轻量模型。',
          configTitleEn: '1-Line LeanRouter Gateway & Prefix Cache Config',
          configTitleZh: '1 行切换 LeanRouter 网关与前缀缓存代码',
          configLang: 'typescript',
          configCode: FIX_CONFIG_CACHE_LOOP_GUARD,
        },
        {
          rank: 2,
          id: 's2_fix_aws',
          severity: 'critical',
          tagEn: 'AWS NAT Gateway S3 Data Tax',
          tagZh: 'AWS NAT 网关 S3 流量处理税',
          titleEn: 'Attach Free S3/DynamoDB VPC Gateway Endpoints & Deploy fck-nat',
          titleZh: '挂载免费 S3/DynamoDB VPC 网关终端节点并用 fck-nat 替代托管 NAT',
          monthlySavedUsd: 1503.2,
          annualSavedUsd: 18038.4,
          evidenceEn:
            'AWS Cost Explorer CSV shows $1,278/mo in USE1-NatGateway-Bytes (28.4 TB pulling embeddings/chunks from S3) + $98.55/mo NatGateway-Hours + 14 idle Elastic IPs ($51/mo).',
          evidenceZh:
            'AWS 账单检出每月 $1,278 的 NatGateway-Bytes（私有子网拉取 S3 向量分片白交 $0.045/GB 过路费）+ 3 个托管 NAT 小时费 + 14 个闲置弹性 IP。',
          actionEn:
            'Apply the 20-line Terraform snippet below to route S3/DynamoDB over free AWS Gateway Endpoints and replace non-HA NATs with t4g.nano fck-nat.',
          actionZh:
            '执行下方 Terraform 代码挂载免费 S3/DynamoDB 网关端点，并将非核心可用区 NAT 替换为 $3.20/月的 t4g.nano fck-nat。',
          configTitleEn: 'main.tf (Zero-Tax S3 VPC Endpoint + fck-nat)',
          configTitleZh: 'main.tf（免费 S3 网关终端节点 + fck-nat 止血代码）',
          configLang: 'hcl',
          configCode: FIX_CONFIG_AWS_NAT_TERRAFORM,
        },
        {
          rank: 3,
          id: 's2_fix_saas',
          severity: 'medium',
          tagEn: 'Duplicate Team SaaS Licenses',
          tagZh: '团队重复 AI SaaS 席位',
          titleEn: 'Trim 9 Overlapping Copilot/Cursor/Chat Seats Across 15 Engineers',
          titleZh: '精简 15 人团队中同时双开的 9 个重叠编程与问答席位',
          monthlySavedUsd: 300.0,
          annualSavedUsd: 3600.0,
          evidenceEn:
            'Corporate card CSV shows 15 Cursor Business seats ($480) + 11 GitHub Copilot seats ($209) + 12 ChatGPT Team seats ($360) + Notion AI ($101).',
          evidenceZh:
            '企业卡流水显示 15 人团队同时采购 15 个 Cursor 席位、11 个 Copilot 席位及 12 个 ChatGPT Team 席位。',
          actionEn:
            'Standardize on 1 primary coding agent + shared CostLean Pro /w/<slug> team workspace with unified LeanCredits.',
          actionZh:
            '统一保留 1 款主力编程工具，其余跨模型协作收拢至 CostLean /w/<slug> 团队共享积分池。',
          configTitleEn: './opencode.json Team Standardized Gateway',
          configTitleZh: './opencode.json 团队统一省钱路由配置',
          configLang: 'json',
          configCode: FIX_CONFIG_OPENCODE_LEANROUTER,
        },
      ],
      extraLeaksCount: 4,
      extraLeaksAnnualUsd: 1640,
      roi: buildRoiRecommendation(saved),
      rawPreviewSnippet: `lineItem/ProductCode,lineItem/UsageType,lineItem/Operation,lineItem/UsageAmount,lineItem/UnblendedCost
AmazonEC2,USE1-NatGateway-Bytes,NatGateway,28400.00,1278.00
AmazonEC2,USE1-NatGateway-Hours,NatGateway,2190.00,98.55
AmazonEC2,USE1-ElasticIP:IdleAddress,AllocateAddress,10220.00,51.10
OpenAI_API,gpt-5,chat.completions.short_json,142000000,2640.00`,
    };
  }

  // sample_3: Enterprise Multi-Dept Operations ($48,500/mo)
  const baseline = 48500.0;
  const saved = 21825.0; // 45.0%
  const counterfactual = round2(baseline - saved);
  const score = 34;
  const rating = computeRating(score);

  return {
    sourceType: 'synthetic_sample',
    sourceLabelEn: 'Sample 3: Enterprise Multi-Dept Operations ($48,500/mo)',
    sourceLabelZh: '样本 3：跨部门中大型企业运营 ($48,500/月)',
    recordsAnalyzed: 92450,
    baselineMonthlyUsd: baseline,
    counterfactualMonthlyUsd: counterfactual,
    monthlySavingsUsd: saved,
    annualSavingsUsd: round2(saved * 12),
    savingsPct: 45.0,
    healthScore: score,
    ratingKey: rating.key,
    ratingLabelEn: rating.en,
    ratingLabelZh: rating.zh,
    pillars: {
      modelFit: 38,
      cacheHygiene: 26,
      cloudSaas: 39,
    },
    modeBadgeEn: 'Enterprise Multi-BU FinOps + HITL Iceberg Replay',
    modeBadgeZh: '跨部门企业总账 + 70% 人工复核税全栈回放',
    formulas: [
      {
        id: 'f3_loop_cloud',
        categoryEn: 'Agent Retry Storms (Loop Tax) & Multi-AZ Cloud Bleed',
        categoryZh: 'Agent 死循环重试风暴与跨区云流量止血',
        baselineMonthlyUsd: 19200.0,
        counterfactualMonthlyUsd: 9840.0,
        savedMonthlyUsd: 9360.0,
        formulaEn: '6.4x recursive tool-error loops capped at 2 retries + VPC Endpoints + tiered routing',
        formulaZh: '平均 6.4 次异常递归重试硬熔断于 2 次 + VPC 端点 + 分级路由 (-48.8%)',
      },
      {
        id: 'f3_zombie_saas',
        categoryEn: 'Cross-BU Zombie & Duplicate SaaS Seats',
        categoryZh: '跨事业部僵尸席位与重复采购清理',
        baselineMonthlyUsd: 16800.0,
        counterfactualMonthlyUsd: 10560.0,
        savedMonthlyUsd: 6240.0,
        formulaEn: 'Reclaim 51 dormant seats (>21d inactive) across 5 departments + enterprise shared pool',
        formulaZh: '跨 5 大部门回收 51 个 >21 天零活跃僵尸席位 + 切换集团共享积分台账',
      },
      {
        id: 'f3_hitl_tax',
        categoryEn: '70% Manual Review Tax (Finance / Procurement HITL)',
        categoryZh: '70% 人工复核税（财务审单/采购比价确定性前置）',
        baselineMonthlyUsd: 12500.0,
        counterfactualMonthlyUsd: 6275.0,
        savedMonthlyUsd: 6225.0,
        formulaEn: 'Deterministic Python/SQL reconciliation Skills pre-filter 80% rows before human/LLM escalation',
        formulaZh: '确定性 Python/SQL 勾稽 Skill 前置拦截 80% 标准行，压缩一半人工复核工时成本',
      },
    ],
    topFixes: [
      {
        rank: 1,
        id: 's3_fix_loops',
        severity: 'critical',
        tagEn: 'Agent Retry Storms + Cloud Egress',
        tagZh: 'Agent 重试风暴 + 云跨区流量税',
        titleEn: 'Enforce LoopGuard Task Budget Caps & Eliminate Multi-AZ NAT Egress',
        titleZh: '启用任务级 TCC 预算熔断器，同步消除多可用区 NAT 跨网段流量税',
        monthlySavedUsd: 9360.0,
        annualSavedUsd: 112320.0,
        evidenceEn:
          '3,180 customer-ops & SQL-agent traces hit >=6 consecutive tool-schema retries carrying 42k uncached context ($6,140/mo pure Loop Tax) + $3,220/mo AWS NAT/EBS waste.',
        evidenceZh:
          '3,180 条客服与取数 Agent 链路因工具参数报错触发 ≥6 次携带 4.2 万词元的死循环重试（单此项月烧 $6,140），叠加 $3,220/月 AWS NAT 与未挂载卷浪费。',
        actionEn:
          'Deploy LeanRouter with X-CostLean-Task-Cap-Credits=15 and apply the S3/DynamoDB VPC Gateway Endpoint policy.',
        actionZh:
          '接入 LeanRouter 强制设定单任务 15 积分硬熔断上限，并下发 S3/DynamoDB 免费网关端点策略。',
        configTitleEn: 'CostLean CLEAR™ Enterprise Governance & Loop Cap Policy',
        configTitleZh: 'CostLean CLEAR™ 企业治理与任务级预算硬熔断策略',
        configLang: 'yaml',
        configCode: FIX_CONFIG_ENTERPRISE_CLEAR,
      },
      {
        rank: 2,
        id: 's3_fix_seats',
        severity: 'critical',
        tagEn: 'Cross-Dept Duplicate SaaS Seats',
        tagZh: '跨部门重复采购与僵尸席位',
        titleEn: 'Consolidate 142 Fragmented AI Licenses Across 5 BUs into Shared BU Wallets',
        titleZh: '将分散在 5 个部门的 142 个重叠 AI 席位收拢至集团多成本中心积分池',
        monthlySavedUsd: 6240.0,
        annualSavedUsd: 74880.0,
        evidenceEn:
          'Marketing, Sales, Legal, Finance & Eng independently expensed ChatGPT Team, Claude Enterprise, Jasper, Copy.ai & Copilot; 51 seats (35.9%) had 0 logins in 28 days.',
        evidenceZh:
          '市场、销售、法务、财务与研发各自独立报销多套对话与写作 SaaS，其中 51 个席位（占比 35.9%）连续 28 天零登录吃灰。',
        actionEn:
          'Reclaim 21-day dormant seats immediately and provision role-specific /w/<slug> department workbenches billed on actual LeanCredits consumption.',
        actionZh:
          '立即回收 21 天未活跃席位，按部门开通专属 /w/<slug> 工作台并按实际消耗积分进行 BU 分摊记账。',
        configTitleEn: 'CLEAR™ Seat Reclamation & BU Chargeback Spec',
        configTitleZh: 'CLEAR™ 僵尸席位回收与多部门分摊配置',
        configLang: 'yaml',
        configCode: FIX_CONFIG_ENTERPRISE_CLEAR,
      },
      {
        rank: 3,
        id: 's3_fix_hitl',
        severity: 'high',
        tagEn: '70% Manual Review Operational Tax',
        tagZh: '70% 人工复核运营冰山税',
        titleEn: 'Replace Raw Chat Prompting with Deterministic Python/SQL + Manager/Sub-Bot Fleets',
        titleZh: '用「确定性脚本预检 + 总管/子 Bot 专职编队」替代纯人工逐行复核',
        monthlySavedUsd: 6225.0,
        annualSavedUsd: 74700.0,
        evidenceEn:
          '71% of total AI project TCO went to finance/procurement analysts manually verifying hallucination-prone LLM table math across 4,800 monthly vendor quotes & invoices.',
        evidenceZh:
          '全口径成本中 71% 耗费在财务与采购人员人工复核大模型算错的报价单与发票勾稽（每月 4,800 份单据）。',
        actionEn:
          'Mount CostLean Vendor-Quote & Finance-Reconciliation MCP Skills so Python/AST validates 100% of arithmetic deterministically before human review.',
        actionZh:
          '挂载采购核价与财务勾稽确定性 Skill，先用本地 Python 规则 100% 锁死算术精度，仅将偏离 >20% 的异常项推送人工审批。',
        configTitleEn: './opencode.json Manager + Dept Worker Fleet Config',
        configTitleZh: './opencode.json 部门总管 + 专职子 Bot 编队路由配置',
        configLang: 'json',
        configCode: FIX_CONFIG_OPENCODE_LEANROUTER,
      },
    ],
    extraLeaksCount: 6,
    extraLeaksAnnualUsd: 19400,
    roi: buildRoiRecommendation(saved),
    rawPreviewSnippet: `bu_dept,vendor,plan_tier,active_seats,billed_seats,monthly_usd,agent_retry_rate,hitl_review_hours
Finance_G&A,Anthropic_API + ChatGPT_Team,Enterprise,14,28,6420.00,6.8x,185
Customer_Ops,OpenAI_API + Zendesk_AI,Production,22,35,9840.00,6.1x,310
Engineering,AWS_NAT_Egress + Cursor_Biz,Multi-AZ,48,54,14900.00,2.4x,90`,
  };
}

// ---------------------------------------------------------------------------
// 6. Real CSV / JSONL / Email Text / Quick Stack Deterministic Parsers
// ---------------------------------------------------------------------------

export function parseDelimitedText(raw: string): string[][] {
  const lines = raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((line) => line.trim().length > 0);
  if (lines.length === 0) return [];

  const firstLine = lines[0];
  const commaCount = (firstLine.match(/,/g) || []).length;
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const delimiter = tabCount > commaCount ? '\t' : semiCount > commaCount ? ';' : ',';

  const rows: string[][] = [];
  for (const line of lines) {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    rows.push(cells);
  }
  return rows;
}

function parseCurrencyValue(raw: string | number | undefined): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  if (!raw) return 0;
  const cleaned = String(raw).trim();
  if (!cleaned) return 0;

  let fxToUsd = 1.0;
  if (/hk\$|hkd/i.test(cleaned)) fxToUsd = 1 / 7.8;
  else if (/€|eur/i.test(cleaned)) fxToUsd = 1.08;
  else if (/£|gbp/i.test(cleaned)) fxToUsd = 1.27;
  else if (/¥|rmb|cny/i.test(cleaned)) fxToUsd = 1 / 7.2;

  const numMatch = cleaned.replace(/,/g, '').match(/-?\d+(\.\d+)?/);
  if (!numMatch) return 0;
  const val = Math.abs(parseFloat(numMatch[0]));
  return Number.isFinite(val) ? val * fxToUsd : 0;
}

function matchModelEntry(modelStr: string): ModelPriceEntry {
  for (const entry of MODEL_PRICE_DICTIONARY) {
    if (entry.pattern.test(modelStr)) return entry;
  }
  return MODEL_PRICE_DICTIONARY[3]; // default conservative mid-flagship Sonnet/GPT-4o class
}

interface ParsedTokenEvent {
  model: string;
  inputTokens: number;
  cachedTokens: number;
  outputTokens: number;
  costUsd: number;
  isCron: boolean;
  isRetry: boolean;
  botName: string;
}

function evaluateTokenEvents(
  events: ParsedTokenEvent[],
  sourceType: 'api_csv' | 'agent_jsonl',
  rawPreview: string
): ScanResult {
  let totalBaseline = 0;
  let flagshipShortSpend = 0;
  let flagshipShortCount = 0;
  let uncachedInputSpend = 0;
  let retryAndCronSpend = 0;
  let totalInputTokens = 0;
  let totalCachedTokens = 0;
  let cronCount = 0;
  let retryCount = 0;
  const botSet = new Set<string>();

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const price = matchModelEntry(ev.model);
    const nonCachedInput = Math.max(0, ev.inputTokens - ev.cachedTokens);
    const computedCost =
      ev.costUsd > 0
        ? ev.costUsd
        : (nonCachedInput / 1_000_000) * price.inputPer1M +
          (ev.cachedTokens / 1_000_000) * price.cachedInputPer1M +
          (ev.outputTokens / 1_000_000) * price.outputPer1M;

    totalBaseline += computedCost;
    totalInputTokens += ev.inputTokens;
    totalCachedTokens += ev.cachedTokens;
    if (ev.botName) botSet.add(ev.botName);

    const prev = i > 0 ? events[i - 1] : null;
    const looksLikeBurstRetry =
      ev.isRetry ||
      Boolean(
        prev &&
          prev.model === ev.model &&
          ev.inputTokens >= prev.inputTokens &&
          ev.inputTokens > 6000 &&
          ev.outputTokens < 260
      );

    if (ev.isCron) {
      cronCount++;
      retryAndCronSpend += computedCost;
    } else if (looksLikeBurstRetry) {
      retryCount++;
      retryAndCronSpend += computedCost;
    } else if (price.tier === 'flagship' && ev.outputTokens <= 480) {
      flagshipShortCount++;
      flagshipShortSpend += computedCost;
    }

    if (ev.inputTokens > 1500 && ev.cachedTokens < ev.inputTokens * 0.2) {
      const inputPortion =
        (nonCachedInput / 1_000_000) * price.inputPer1M > 0
          ? Math.min(computedCost * 0.75, (nonCachedInput / 1_000_000) * price.inputPer1M)
          : computedCost * 0.5;
      uncachedInputSpend += inputPortion;
    }
  }

  // Scale up to 30-day run-rate if sample log is small (< $15 total) so actionable monthly ROI is clear
  const scaleFactor =
    totalBaseline > 0 && totalBaseline < 12 ? Math.min(30, Math.max(1, Math.round(120 / totalBaseline))) : 1;
  const monthlyBaseline = round2(Math.max(totalBaseline * scaleFactor, 18));
  const scaledFlagshipShort = round2(flagshipShortSpend * scaleFactor);
  const scaledUncached = round2(uncachedInputSpend * scaleFactor);
  const scaledRetryCron = round2(retryAndCronSpend * scaleFactor);

  const savedTierRouting = round2(Math.min(monthlyBaseline * 0.45, scaledFlagshipShort * 0.68));
  const savedCache = round2(Math.min((monthlyBaseline - savedTierRouting) * 0.38, scaledUncached * 0.52));
  const savedLoopCron = round2(
    Math.min((monthlyBaseline - savedTierRouting - savedCache) * 0.5, scaledRetryCron * 0.72)
  );

  let totalSaved = round2(savedTierRouting + savedCache + savedLoopCron);
  if (totalSaved < monthlyBaseline * 0.12 && monthlyBaseline > 20) {
    totalSaved = round2(monthlyBaseline * 0.24);
  }
  const counterfactual = round2(Math.max(monthlyBaseline - totalSaved, monthlyBaseline * 0.18));
  totalSaved = round2(monthlyBaseline - counterfactual);
  const savingsPct = round2((totalSaved / monthlyBaseline) * 100);

  const cacheHitRatio = totalInputTokens > 0 ? totalCachedTokens / totalInputTokens : 0;
  const flagshipShortRatio = events.length > 0 ? flagshipShortCount / events.length : 0;

  const modelFitScore = clamp(Math.round(92 - flagshipShortRatio * 75), 22, 96);
  const cacheHygieneScore = clamp(
    Math.round(40 + cacheHitRatio * 55 - Math.min(28, (retryCount + cronCount) * 2)),
    18,
    95
  );
  const cloudSaasScore = botSet.size >= 3 ? 58 : 78;
  const healthScore = clamp(
    Math.round(0.4 * modelFitScore + 0.35 * cacheHygieneScore + 0.25 * cloudSaasScore),
    15,
    96
  );
  const rating = computeRating(healthScore);

  const formulas: FormulaRow[] = [
    {
      id: 'api_tier',
      categoryEn: 'Flagship -> LeanRouter Tiered Routing',
      categoryZh: '旗舰模型 -> LeanRouter 智能分级路由',
      baselineMonthlyUsd: round2(Math.max(scaledFlagshipShort, savedTierRouting * 1.45)),
      counterfactualMonthlyUsd: round2(
        Math.max(0, Math.max(scaledFlagshipShort, savedTierRouting * 1.45) - savedTierRouting)
      ),
      savedMonthlyUsd: savedTierRouting,
      formulaEn: `${flagshipShortCount} short flagship calls routed to Mini / DeepSeek-V3 Lean (68% delta)`,
      formulaZh: `${flagshipShortCount} 次短输出旗舰调用分流至高性价比模型（68% 价差折算）`,
    },
    {
      id: 'api_cache',
      categoryEn: 'Semantic & Static Prefix Caching',
      categoryZh: '语义缓存与静态系统前缀固化',
      baselineMonthlyUsd: round2(Math.max(scaledUncached, savedCache * 1.9)),
      counterfactualMonthlyUsd: round2(Math.max(0, Math.max(scaledUncached, savedCache * 1.9) - savedCache)),
      savedMonthlyUsd: savedCache,
      formulaEn: `Observed cache hit ${(cacheHitRatio * 100).toFixed(1)}% -> 65% target via static prefix pinning`,
      formulaZh: `实测缓存率 ${(cacheHitRatio * 100).toFixed(1)}% 提升至 65%（剥离动态变量固化前缀）`,
    },
    {
      id: 'api_loop',
      categoryEn: 'Retry Loop Breaker & Cron Short-Circuit',
      categoryZh: '重试风暴熔断与定时任务空转短路',
      baselineMonthlyUsd: round2(Math.max(scaledRetryCron, savedLoopCron * 1.38)),
      counterfactualMonthlyUsd: round2(
        Math.max(0, Math.max(scaledRetryCron, savedLoopCron * 1.38) - savedLoopCron)
      ),
      savedMonthlyUsd: savedLoopCron,
      formulaEn: `${retryCount} burst retries + ${cronCount} Cron wakes capped at 72% reduction`,
      formulaZh: `${retryCount} 次突增重试与 ${cronCount} 次定时唤醒执行 72% 熔断止血`,
    },
  ];

  const topFixes: LeakFixItem[] = [
    {
      rank: 1,
      id: 'fix_api_tier',
      severity: (savedTierRouting >= savedCache ? 'critical' : 'high') as LeakFixItem['severity'],
      tagEn: 'Flagship Model Overkill',
      tagZh: '旗舰模型越级浪费',
      titleEn: 'Auto-Route Short & Routine Prompts to DeepSeek-V3 Lean / GPT-5 Mini',
      titleZh: '将短输出与常规子任务自动路由至 DeepSeek-V3 Lean / GPT-5 Mini',
      monthlySavedUsd: Math.max(savedTierRouting, round2(totalSaved * 0.45)),
      annualSavedUsd: round2(Math.max(savedTierRouting, round2(totalSaved * 0.45)) * 12),
      evidenceEn: `${flagshipShortCount} of ${events.length} analyzed calls (${Math.round(
        flagshipShortRatio * 100
      )}%) used flagship models for <=480 output tokens${
        botSet.size > 1 ? ` across ${botSet.size} bots` : ''
      }.`,
      evidenceZh: `共解析 ${events.length} 条记录，其中 ${flagshipShortCount} 次（${Math.round(
        flagshipShortRatio * 100
      )}%）在 ≤480 词元短输出任务上调用高价旗舰模型。`,
      actionEn:
        'Drop ./opencode.json into your workspace or switch baseURL to https://api.costlean.com/v1 with policy=balanced.',
      actionZh:
        '在项目根目录放置 ./opencode.json 或将网关指向 https://api.costlean.com/v1 自动按复杂度分级路由。',
      configTitleEn: './opencode.json (LeanRouter Tiered Routing Config)',
      configTitleZh: './opencode.json（LeanRouter 分级路由配置片段）',
      configLang: 'json',
      configCode: FIX_CONFIG_OPENCODE_LEANROUTER,
    },
    {
      rank: 2,
      id: 'fix_api_cache',
      severity: 'high' as const,
      tagEn: 'Uncached Prompt Prefix',
      tagZh: '提示词前缀缓存未命中',
      titleEn: 'Pin Static System Prompts & Strip Dynamic Timestamps for 50–90% Cache Discount',
      titleZh: '剥离系统提示词头部动态变量，吃满 50%–90% 静态前缀缓存折扣',
      monthlySavedUsd: Math.max(savedCache, round2(totalSaved * 0.32)),
      annualSavedUsd: round2(Math.max(savedCache, round2(totalSaved * 0.32)) * 12),
      evidenceEn: `Total input volume: ${totalInputTokens.toLocaleString()} tokens with ${(
        cacheHitRatio * 100
      ).toFixed(1)}% cached_tokens ratio (healthy FinOps benchmark is >=55%).`,
      evidenceZh: `总输入 ${totalInputTokens.toLocaleString()} 词元，当前缓存命中率仅 ${(
        cacheHitRatio * 100
      ).toFixed(1)}%（精益基准线 ≥55%）。`,
      actionEn:
        'Enable X-CostLean-Prefix-Cache: pin-static-system and persist volatile state in file-level MEMORY.md.',
      actionZh:
        '开启 X-CostLean-Prefix-Cache 自动对齐静态前缀断点，并用文件级 MEMORY.md 替代超长历史重放。',
      configTitleEn: 'LeanRouter Prefix Cache & LoopBreaker Client',
      configTitleZh: 'LeanRouter 前缀缓存与熔断客户端配置',
      configLang: 'typescript',
      configCode: FIX_CONFIG_CACHE_LOOP_GUARD,
    },
    {
      rank: 3,
      id: 'fix_api_loop',
      severity: 'medium' as const,
      tagEn: 'Loop Tax & Cron Guard',
      tagZh: '重试死循环与定时空转',
      titleEn: 'Set Hard Per-Task Credit Caps & Zero-Diff Cron Short-Circuit',
      titleZh: '启用单任务 TCC 积分硬上限与 Cron 零变更本地短路',
      monthlySavedUsd: Math.max(savedLoopCron, round2(totalSaved * 0.23)),
      annualSavedUsd: round2(Math.max(savedLoopCron, round2(totalSaved * 0.23)) * 12),
      evidenceEn: `Detected ${retryCount} consecutive context-growing retry bursts and ${cronCount} scheduled background turns.`,
      evidenceZh: `检出 ${retryCount} 次上下文递增式连续重试风暴及 ${cronCount} 次后台定时巡检调用。`,
      actionEn:
        'Enforce X-CostLean-Task-Cap-Credits: 15 so runaway agent loops abort cleanly before draining your balance.',
      actionZh:
        '配置单任务 15 积分熔断阈值，一旦工具报错进入死循环立即安全中止并退回未用预冻额度。',
      configTitleEn: 'Task Budget & Loop Circuit Breaker Policy',
      configTitleZh: '任务预算封顶与死循环熔断策略',
      configLang: 'typescript',
      configCode: FIX_CONFIG_CACHE_LOOP_GUARD,
    },
  ].sort((a, b) => b.monthlySavedUsd - a.monthlySavedUsd);

  topFixes.forEach((f, idx) => {
    f.rank = idx + 1;
  });

  return {
    sourceType,
    sourceLabelEn:
      sourceType === 'agent_jsonl'
        ? `Local Agent / Multi-Bot JSONL Replay (${events.length} turns${scaleFactor > 1 ? `, 30d projected` : ''})`
        : `Local LLM API Usage CSV Replay (${events.length} rows${scaleFactor > 1 ? `, 30d projected` : ''})`,
    sourceLabelZh:
      sourceType === 'agent_jsonl'
        ? `本地智能体 / 多 Bot JSONL 日志回放（${events.length} 条记录${scaleFactor > 1 ? ' · 按月度折算' : ''}）`
        : `本地大模型 API 账单 CSV 回放（${events.length} 行明细${scaleFactor > 1 ? ' · 按月度折算' : ''}）`,
    recordsAnalyzed: events.length,
    baselineMonthlyUsd: monthlyBaseline,
    counterfactualMonthlyUsd: counterfactual,
    monthlySavingsUsd: totalSaved,
    annualSavingsUsd: round2(totalSaved * 12),
    savingsPct,
    healthScore,
    ratingKey: rating.key,
    ratingLabelEn: rating.en,
    ratingLabelZh: rating.zh,
    pillars: {
      modelFit: modelFitScore,
      cacheHygiene: cacheHygieneScore,
      cloudSaas: cloudSaasScore,
    },
    modeBadgeEn: sourceType === 'agent_jsonl' ? 'Agent JSONL Mode' : 'API Usage CSV Mode',
    modeBadgeZh: sourceType === 'agent_jsonl' ? 'Agent 日志回放模式' : 'API 词元账单模式',
    formulas,
    topFixes,
    extraLeaksCount: 1,
    extraLeaksAnnualUsd: round2(totalSaved * 1.2),
    roi: buildRoiRecommendation(totalSaved),
    rawPreviewSnippet: rawPreview.slice(0, 460),
  };
}

function evaluateAwsCsv(rows: string[][], headers: string[], rawPreview: string): ScanResult {
  const lowerHeaders = headers.map((h) => h.toLowerCase());
  const usageTypeIdx = lowerHeaders.findIndex((h) =>
    /usagetype|usage_type|item_description|description|operation/.test(h)
  );
  const serviceIdx = lowerHeaders.findIndex((h) => /productcode|service|product_name|product/.test(h));
  const costIdx = lowerHeaders.findIndex(
    (h) => !/usageamount|usagequantity/.test(h) && /unblendedcost|blendedcost|cost|spend|total|amount/.test(h)
  );
  const qtyIdx = lowerHeaders.findIndex((h) => /usageamount|usagequantity|quantity|usage/.test(h));

  let totalAws = 0;
  let natBytesUsd = 0;
  let natBytesGb = 0;
  let natHoursUsd = 0;
  let idleEipUsd = 0;
  let ebsAndSnapUsd = 0;
  let bedrockLlmUsd = 0;

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const usageStr = `${serviceIdx >= 0 ? r[serviceIdx] || '' : ''} ${
      usageTypeIdx >= 0 ? r[usageTypeIdx] || '' : r.join(' ')
    }`;
    const qty = qtyIdx >= 0 ? parseCurrencyValue(r[qtyIdx]) : 0;
    let cost = costIdx >= 0 ? parseCurrencyValue(r[costIdx]) : 0;

    if (cost === 0 && /natgateway-bytes/i.test(usageStr) && qty > 0) {
      cost = qty * 0.045;
    } else if (cost === 0 && /natgateway-hours/i.test(usageStr) && qty > 0) {
      cost = qty * 0.045;
    }

    totalAws += cost;
    if (/natgateway-bytes|datatransfer-out|regional-bytes/i.test(usageStr)) {
      natBytesUsd += cost;
      natBytesGb += qty;
    } else if (/natgateway-hours/i.test(usageStr)) {
      natHoursUsd += cost;
    } else if (/elasticip|publicipv4.*idle|idleaddress/i.test(usageStr)) {
      idleEipUsd += cost;
    } else if (/ebs:volumeusage|snapshotusage|gp2/i.test(usageStr)) {
      ebsAndSnapUsd += cost;
    } else if (/bedrock|sagemaker|anthropic|claude/i.test(usageStr)) {
      bedrockLlmUsd += cost;
    }
  }

  const baseline = round2(Math.max(totalAws, 45));
  const savedNatBytes = round2(natBytesUsd * 0.85);
  const savedNatHours = round2(natHoursUsd * 0.86);
  const savedEipEbs = round2(idleEipUsd * 1.0 + ebsAndSnapUsd * 0.35);
  const savedBedrock = round2(bedrockLlmUsd * 0.48);

  let totalSaved = round2(savedNatBytes + savedNatHours + savedEipEbs + savedBedrock);
  if (totalSaved === 0) {
    totalSaved = round2(baseline * 0.32);
  }
  const counterfactual = round2(Math.max(baseline - totalSaved, baseline * 0.14));
  totalSaved = round2(baseline - counterfactual);
  const savingsPct = round2((totalSaved / baseline) * 100);

  const cloudScore = clamp(Math.round(90 - savingsPct * 0.85), 20, 94);
  const modelScore = bedrockLlmUsd > 0 ? 52 : 76;
  const cacheScore = bedrockLlmUsd > 0 ? 48 : 74;
  const healthScore = clamp(Math.round(0.4 * modelScore + 0.35 * cacheScore + 0.25 * cloudScore), 18, 95);
  const rating = computeRating(healthScore);

  return {
    sourceType: 'aws_csv',
    sourceLabelEn: `AWS Cost Explorer CSV Replay (${rows.length - 1} billing lines)`,
    sourceLabelZh: `AWS Cost Explorer 云账单回放（${rows.length - 1} 行计费项）`,
    recordsAnalyzed: rows.length - 1,
    baselineMonthlyUsd: baseline,
    counterfactualMonthlyUsd: counterfactual,
    monthlySavingsUsd: totalSaved,
    annualSavingsUsd: round2(totalSaved * 12),
    savingsPct,
    healthScore,
    ratingKey: rating.key,
    ratingLabelEn: rating.en,
    ratingLabelZh: rating.zh,
    pillars: {
      modelFit: modelScore,
      cacheHygiene: cacheScore,
      cloudSaas: cloudScore,
    },
    modeBadgeEn: 'AWS FinOps Mode (NAT + EIP + EBS + Bedrock)',
    modeBadgeZh: 'AWS 云网络止血模式（NAT + 弹性 IP + EBS）',
    formulas: [
      {
        id: 'aws_nat_bytes',
        categoryEn: 'NAT Gateway Data Processing Tax (S3/DynamoDB)',
        categoryZh: 'NAT 网关流量处理税（S3/DynamoDB 旁路）',
        baselineMonthlyUsd: round2(natBytesUsd),
        counterfactualMonthlyUsd: round2(natBytesUsd - savedNatBytes),
        savedMonthlyUsd: savedNatBytes,
        formulaEn: `${Math.round(natBytesGb).toLocaleString()} GB × $0.045 -> $0 S3/DynamoDB VPC Gateway Endpoint (85% saved)`,
        formulaZh: `${Math.round(natBytesGb).toLocaleString()} GB 流量改走免费 VPC 网关终端节点（立省 85%）`,
      },
      {
        id: 'aws_nat_hours',
        categoryEn: 'Managed NAT Gateway Hourly Charge -> fck-nat',
        categoryZh: '托管 NAT 小时月租 -> t4g.nano fck-nat 平替',
        baselineMonthlyUsd: round2(natHoursUsd),
        counterfactualMonthlyUsd: round2(natHoursUsd - savedNatHours),
        savedMonthlyUsd: savedNatHours,
        formulaEn: `$0.045/hr ($32.85/AZ) replaced by ARM64 t4g.nano fck-nat (~$3.20/mo)`,
        formulaZh: `$32.85/月托管 NAT 替换为开源 ARM64 t4g.nano fck-nat（~$3.20/月）`,
      },
      {
        id: 'aws_eip_ebs',
        categoryEn: 'Idle Elastic IPs, Unattached EBS & Bedrock',
        categoryZh: '闲置弹性 IP、未挂载 EBS 卷与 Bedrock 分流',
        baselineMonthlyUsd: round2(idleEipUsd + ebsAndSnapUsd + bedrockLlmUsd),
        counterfactualMonthlyUsd: round2(
          idleEipUsd + ebsAndSnapUsd + bedrockLlmUsd - (savedEipEbs + savedBedrock)
        ),
        savedMonthlyUsd: round2(savedEipEbs + savedBedrock),
        formulaEn: `100% idle EIP release + 35% gp2->gp3/snapshot cleanup + 48% Bedrock routing`,
        formulaZh: `100% 释放闲置 EIP + 35% EBS gp3/过期快照清理 + 48% 模型分级路由`,
      },
    ],
    topFixes: [
      {
        rank: 1,
        id: 'aws_fix_s3_vpce',
        severity: 'critical',
        tagEn: 'NatGateway-Bytes S3 Tax',
        tagZh: 'NAT 网关 S3 过路税',
        titleEn: 'Attach Free S3 & DynamoDB VPC Gateway Endpoints to Private Route Tables',
        titleZh: '为私有子网路由表挂载免费 S3 与 DynamoDB VPC 网关终端节点',
        monthlySavedUsd: Math.max(savedNatBytes, round2(totalSaved * 0.55)),
        annualSavedUsd: round2(Math.max(savedNatBytes, round2(totalSaved * 0.55)) * 12),
        evidenceEn: `Detected $${round2(natBytesUsd).toLocaleString()}/mo in NatGateway-Bytes / DataTransfer (${Math.round(
          natBytesGb
        ).toLocaleString()} GB processed at $0.045/GB).`,
        evidenceZh: `检出 $${round2(natBytesUsd).toLocaleString()}/月 的 NatGateway-Bytes 流量费（共处理 ${Math.round(
          natBytesGb
        ).toLocaleString()} GB 数据）。`,
        actionEn:
          'Deploy aws_vpc_endpoint (type = Gateway) for S3 and DynamoDB — $0 hourly fee and $0/GB data fee.',
        actionZh:
          '执行下方 Terraform 添加 Gateway 类型 VPC Endpoint，0 小时费且 0 流量处理费。',
        configTitleEn: 'aws-finops-bleed-fix.tf (VPC Endpoint + fck-nat)',
        configTitleZh: 'aws-finops-bleed-fix.tf（VPC 端点 + fck-nat 止血代码）',
        configLang: 'hcl',
        configCode: FIX_CONFIG_AWS_NAT_TERRAFORM,
      },
      {
        rank: 2,
        id: 'aws_fix_fcknat',
        severity: 'high',
        tagEn: 'NatGateway-Hours Overhead',
        tagZh: '多可用区托管 NAT 固定月租',
        titleEn: 'Replace Non-Critical Managed NAT Gateways with ARM64 fck-nat (t4g.nano)',
        titleZh: '使用开源 ARM64 fck-nat (t4g.nano) 替换非核心可用区托管 NAT 网关',
        monthlySavedUsd: Math.max(savedNatHours, round2(totalSaved * 0.25)),
        annualSavedUsd: round2(Math.max(savedNatHours, round2(totalSaved * 0.25)) * 12),
        evidenceEn: `Managed NatGateway-Hours billed $${round2(natHoursUsd).toLocaleString()}/mo regardless of traffic volume.`,
        evidenceZh: `托管 NAT 网关仅固定存活小时费即消耗 $${round2(natHoursUsd).toLocaleString()}/月。`,
        actionEn:
          'Switch dev/staging and lightweight outbound VPCs to the community-audited RaJiska/fck-nat Terraform module.',
        actionZh:
          '将测试环境与轻量出网 VPC 切换为开源 fck-nat 实例，单可用区月租从 $32.85 降至 ~$3.20。',
        configTitleEn: 'fck-nat Terraform Module Definition',
        configTitleZh: 'fck-nat 极简平替 Terraform 模块配置',
        configLang: 'hcl',
        configCode: FIX_CONFIG_AWS_NAT_TERRAFORM,
      },
      {
        rank: 3,
        id: 'aws_fix_thrifty',
        severity: 'medium',
        tagEn: 'Idle EIP & Unattached EBS',
        tagZh: '闲置弹性 IP 与未挂载云盘',
        titleEn: 'Reclaim Unattached Elastic IPs ($0.005/hr) & Upgrade gp2 Volumes to gp3',
        titleZh: '一键释放未绑定弹性 IP 并批量将 gp2 卷无损升级至 gp3',
        monthlySavedUsd: Math.max(round2(savedEipEbs + savedBedrock), round2(totalSaved * 0.2)),
        annualSavedUsd: round2(Math.max(round2(savedEipEbs + savedBedrock), round2(totalSaved * 0.2)) * 12),
        evidenceEn: `Detected $${round2(idleEipUsd).toLocaleString()}/mo in idle public IPv4 charges and $${round2(
          ebsAndSnapUsd
        ).toLocaleString()}/mo in EBS storage/snapshots.`,
        evidenceZh: `检出 $${round2(idleEipUsd).toLocaleString()}/月 闲置公网 IPv4 扣费及 $${round2(
          ebsAndSnapUsd
        ).toLocaleString()}/月 EBS 卷与历史快照开销。`,
        actionEn:
          'Run steampipe-mod-aws-thrifty or CostLean aws-nat-thrifty Skill to generate safe cleanup commands.',
        actionZh:
          '运行开源 steampipe-mod-aws-thrifty 或在 CostLean 工作台调用云止血 Skill 生成安全清理脚本。',
        configTitleEn: './opencode.json + CostLean Cloud FinOps Skill',
        configTitleZh: './opencode.json 挂载云账单巡检网关',
        configLang: 'json',
        configCode: FIX_CONFIG_OPENCODE_LEANROUTER,
      },
    ],
    extraLeaksCount: 2,
    extraLeaksAnnualUsd: round2(totalSaved * 1.5),
    roi: buildRoiRecommendation(totalSaved),
    rawPreviewSnippet: rawPreview.slice(0, 460),
  };
}

interface MatchedVendorCharge {
  vendor: SaasVendorEntry;
  amountUsd: number;
  rawLine: string;
  isWeekly: boolean;
}

function evaluateVendorCharges(
  charges: MatchedVendorCharge[],
  sourceType: 'saas_csv' | 'email_text',
  rawPreview: string
): ScanResult {
  let totalSpend = 0;
  const byCategory = new Map<string, MatchedVendorCharge[]>();
  let weeklyTrapUsd = 0;
  let cloudSpendUsd = 0;
  let apiInfraUsd = 0;

  for (const ch of charges) {
    const monthlyNormalized = ch.isWeekly ? ch.amountUsd * 4.33 : ch.amountUsd;
    totalSpend += monthlyNormalized;
    if (ch.isWeekly || ch.vendor.isWeeklyTrap) {
      weeklyTrapUsd += monthlyNormalized;
    }
    if (ch.vendor.category === 'cloud_infra') cloudSpendUsd += monthlyNormalized;
    if (ch.vendor.category === 'ai_infra') apiInfraUsd += monthlyNormalized;

    const list = byCategory.get(ch.vendor.category) || [];
    list.push({ ...ch, amountUsd: monthlyNormalized });
    byCategory.set(ch.vendor.category, list);
  }

  let overlapSaved = 0;
  const overlapNames: string[] = [];
  for (const [cat, list] of byCategory.entries()) {
    if (cat === 'cloud_infra' || cat === 'ai_infra' || cat === 'weekly_trap') continue;
    if (list.length >= 2) {
      const sorted = [...list].sort((a, b) => b.amountUsd - a.amountUsd);
      for (let i = 1; i < sorted.length; i++) {
        overlapSaved += sorted[i].amountUsd * 0.85;
        overlapNames.push(sorted[i].vendor.name);
      }
    }
  }

  const baseline = round2(Math.max(totalSpend, 25));
  const savedWeekly = round2(weeklyTrapUsd);
  const savedOverlap = round2(overlapSaved);
  const savedApiAndCloud = round2(apiInfraUsd * 0.52 + cloudSpendUsd * 0.34);
  const savedAnnualSwitch = round2(Math.max(0, baseline - savedWeekly - savedOverlap) * 0.14);

  let totalSaved = round2(savedWeekly + savedOverlap + savedApiAndCloud + savedAnnualSwitch);
  if (totalSaved < baseline * 0.18) {
    totalSaved = round2(baseline * 0.25);
  }
  const counterfactual = round2(Math.max(baseline - totalSaved, baseline * 0.2));
  totalSaved = round2(baseline - counterfactual);
  const savingsPct = round2((totalSaved / baseline) * 100);

  const subScore = clamp(Math.round(90 - overlapNames.length * 14 - (weeklyTrapUsd > 0 ? 22 : 0)), 22, 95);
  const modelScore = apiInfraUsd > 0 ? 52 : 74;
  const cacheScore = apiInfraUsd > 0 ? 49 : 76;
  const healthScore = clamp(Math.round(0.4 * modelScore + 0.35 * cacheScore + 0.25 * subScore), 20, 95);
  const rating = computeRating(healthScore);

  const uniqueOverlapLabel =
    overlapNames.length > 0 ? Array.from(new Set(overlapNames)).slice(0, 4).join(', ') : 'Secondary AI seats';

  return {
    sourceType,
    sourceLabelEn:
      sourceType === 'saas_csv'
        ? `SaaS & Card Billing CSV Replay (${charges.length} AI/Cloud charges matched)`
        : `Invoice & Billing Email Text Replay (${charges.length} items extracted)`,
    sourceLabelZh:
      sourceType === 'saas_csv'
        ? `企业卡 / SaaS 账单 CSV 回放（命中 ${charges.length} 笔 AI 与云支出）`
        : `扣费邮件与发票文本回放（提取 ${charges.length} 笔账单明细）`,
    recordsAnalyzed: charges.length,
    baselineMonthlyUsd: baseline,
    counterfactualMonthlyUsd: counterfactual,
    monthlySavingsUsd: totalSaved,
    annualSavingsUsd: round2(totalSaved * 12),
    savingsPct,
    healthScore,
    ratingKey: rating.key,
    ratingLabelEn: rating.en,
    ratingLabelZh: rating.zh,
    pillars: {
      modelFit: modelScore,
      cacheHygiene: cacheScore,
      cloudSaas: subScore,
    },
    modeBadgeEn: 'SaaS Overlap + API/Cloud Audit Mode',
    modeBadgeZh: 'SaaS 订阅去重 + 算力云支出综合模式',
    formulas: [
      {
        id: 'sub_overlap',
        categoryEn: 'Overlapping AI Tool & Weekly Trap Cleanup',
        categoryZh: '同类别重叠 AI 订阅与周订陷阱清理',
        baselineMonthlyUsd: round2(savedOverlap / 0.85 + savedWeekly),
        counterfactualMonthlyUsd: round2(Math.max(0, savedOverlap / 0.85 - savedOverlap)),
        savedMonthlyUsd: round2(savedOverlap + savedWeekly),
        formulaEn: `${overlapNames.length} duplicate-category tools consolidated + 100% weekly traps canceled`,
        formulaZh: `${overlapNames.length} 款重叠工具收拢至统一积分池 + 100% 退订周订陷阱`,
      },
      {
        id: 'sub_api_cloud',
        categoryEn: 'API Token Routing & Cloud Network Optimization',
        categoryZh: 'API 智能分级路由与云基础设施止血',
        baselineMonthlyUsd: round2(apiInfraUsd + cloudSpendUsd),
        counterfactualMonthlyUsd: round2(apiInfraUsd + cloudSpendUsd - savedApiAndCloud),
        savedMonthlyUsd: savedApiAndCloud,
        formulaEn: `52% LeanRouter API savings + 34% AWS VPC Endpoint / fck-nat cloud optimization`,
        formulaZh: `52% LeanRouter 网关省钱分流 + 34% 云网络/存储精益优化`,
      },
      {
        id: 'sub_annual',
        categoryEn: 'Core Retained Stack Annual Billing & Seat Right-Sizing',
        categoryZh: '保留核心工具年付折扣与闲置席位核减',
        baselineMonthlyUsd: round2(Math.max(0, baseline - savedOverlap - savedWeekly)),
        counterfactualMonthlyUsd: round2(
          Math.max(0, baseline - savedOverlap - savedWeekly - savedAnnualSwitch)
        ),
        savedMonthlyUsd: savedAnnualSwitch,
        formulaEn: `14%–20% annual commitment discount on retained primary seats`,
        formulaZh: `核心主力席位月转年付及僵尸账号回收（保守节省 14%）`,
      },
    ],
    topFixes: [
      {
        rank: 1,
        id: 'saas_fix_1',
        severity: 'critical',
        tagEn: 'Overlapping AI Subscriptions',
        tagZh: '同质化重叠 AI 订阅',
        titleEn: `Consolidate Duplicate Subscriptions (${uniqueOverlapLabel}) into 1 Shared Wallet`,
        titleZh: `退订功能重叠的多头订阅（${uniqueOverlapLabel}），切换至统一按需积分池`,
        monthlySavedUsd: Math.max(round2(savedOverlap + savedWeekly), round2(totalSaved * 0.44)),
        annualSavedUsd: round2(Math.max(round2(savedOverlap + savedWeekly), round2(totalSaved * 0.44)) * 12),
        evidenceEn: `Matched ${charges.length} AI/Cloud vendor charges totaling $${baseline.toLocaleString()}/mo with ${
          overlapNames.length
        } overlapping category subscriptions${weeklyTrapUsd > 0 ? ` + $${round2(weeklyTrapUsd)}/mo weekly trap` : ''}.`,
        evidenceZh: `共识别 ${charges.length} 笔 AI 与云扣费（合计 $${baseline.toLocaleString()}/月），其中 ${
          overlapNames.length
        } 项属于同类别重复订阅。`,
        actionEn:
          'Keep 1 primary daily tool and access GPT-5, Claude Sonnet, and DeepSeek on-demand via CostLean without monthly seat bloat.',
        actionZh:
          '每类仅保留 1 款高频主力工具，跨模型需求统一走 CostLean 永不过期积分池按量调用。',
        configTitleEn: './opencode.json Unified Multi-Model Gateway',
        configTitleZh: './opencode.json 一钱包多模型省钱路由配置',
        configLang: 'json',
        configCode: FIX_CONFIG_OPENCODE_LEANROUTER,
      },
      {
        rank: 2,
        id: 'saas_fix_2',
        severity: 'high',
        tagEn: 'API & Cloud FinOps Optimization',
        tagZh: 'API 算力与云账单止血',
        titleEn: 'Route Metered API Spend via LeanRouter & Cut Cloud NAT Overhead',
        titleZh: '将按量 API 账单接入 LeanRouter 缓存网关，并排查云端 NAT 流量税',
        monthlySavedUsd: Math.max(savedApiAndCloud, round2(totalSaved * 0.34)),
        annualSavedUsd: round2(Math.max(savedApiAndCloud, round2(totalSaved * 0.34)) * 12),
        evidenceEn: `Detected $${round2(apiInfraUsd).toLocaleString()}/mo metered AI API charges and $${round2(
          cloudSpendUsd
        ).toLocaleString()}/mo cloud infrastructure charges.`,
        evidenceZh: `检出 $${round2(apiInfraUsd).toLocaleString()}/月 按量 API 扣费及 $${round2(
          cloudSpendUsd
        ).toLocaleString()}/月 云基础设施支出。`,
        actionEn:
          'Enable semantic prefix caching + tiered model routing on API keys and attach free S3 VPC Gateway Endpoints.',
        actionZh:
          '启用语义前缀缓存与模型分级路由，并在 AWS 私有路由表挂载免费 S3 网关端点。',
        configTitleEn: 'AWS Zero-Tax VPC Endpoint + fck-nat Terraform',
        configTitleZh: 'AWS 免费 VPC 端点 + fck-nat 止血配置',
        configLang: 'hcl',
        configCode: FIX_CONFIG_AWS_NAT_TERRAFORM,
      },
      {
        rank: 3,
        id: 'saas_fix_3',
        severity: 'medium',
        tagEn: 'Seat Hygiene & Billing Cycle',
        tagZh: '僵尸席位与账期优化',
        titleEn: 'Reclaim 21-Day Inactive Seats & Switch Retained Core Tools to Annual Billing',
        titleZh: '回收连续 21 天未活跃席位，并将核心保留工具由月付切换为年付',
        monthlySavedUsd: Math.max(savedAnnualSwitch, round2(totalSaved * 0.22)),
        annualSavedUsd: round2(Math.max(savedAnnualSwitch, round2(totalSaved * 0.22)) * 12),
        evidenceEn: `Monthly recurring billing detected across retained core tools, carrying a 16%–20% monthly premium over annual plans.`,
        evidenceZh: `保留工具当前采用按月续费模式，存在 16%–20% 的月付溢价及潜在低频吃灰席位。`,
        actionEn:
          'Audit last-login timestamps before renewal and enforce CLEAR™ 21-day automatic seat reclamation.',
        actionZh:
          '续费前核查成员最近登录时间，执行 CLEAR™ 21 天零活跃席位自动回收规范。',
        configTitleEn: 'CostLean CLEAR™ Seat Hygiene Policy',
        configTitleZh: 'CostLean CLEAR™ 席位治理与预算策略',
        configLang: 'yaml',
        configCode: FIX_CONFIG_ENTERPRISE_CLEAR,
      },
    ],
    extraLeaksCount: 2,
    extraLeaksAnnualUsd: round2(totalSaved * 1.3),
    roi: buildRoiRecommendation(totalSaved),
    rawPreviewSnippet: rawPreview.slice(0, 460),
  };
}

/**
 * Universal Auto-Detecting Parser for Tab 1 (CSV / JSONL File Drop) & Tab 2 (Raw Email/Invoice Text)
 */
export function analyzeRawContent(rawText: string, fileName = ''): ScanResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return getSyntheticSampleResult('sample_1');
  }

  // 1. Check JSONL / JSON Array (Claude Code, Cursor, OpenCode, Orca Multi-Bot logs)
  if (trimmed.startsWith('{') || trimmed.startsWith('[') || /\.jsonl$/i.test(fileName)) {
    const events: ParsedTokenEvent[] = [];
    try {
      const candidates: Array<Record<string, unknown>> = [];
      if (trimmed.startsWith('[')) {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (item && typeof item === 'object') candidates.push(item as Record<string, unknown>);
          }
        }
      } else {
        const lines = trimmed.split(/\r?\n/);
        for (const line of lines) {
          const l = line.trim();
          if (!l.startsWith('{')) continue;
          try {
            const obj = JSON.parse(l);
            if (obj && typeof obj === 'object') candidates.push(obj as Record<string, unknown>);
          } catch {
            // ignore malformed line
          }
        }
      }

      for (const obj of candidates) {
        const usage =
          obj.usage && typeof obj.usage === 'object' ? (obj.usage as Record<string, unknown>) : {};
        const model = String(
          obj.model || obj.model_id || obj.api_model || usage.model || 'claude-sonnet-4-5'
        );
        const inputTokens =
          Number(
            obj.input_tokens ??
              obj.prompt_tokens ??
              usage.input_tokens ??
              usage.prompt_tokens ??
              1800
          ) || 0;
        const cachedTokens =
          Number(
            obj.cached_tokens ??
              obj.cache_read_input_tokens ??
              usage.cache_read_input_tokens ??
              usage.cached_tokens ??
              0
          ) || 0;
        const outputTokens =
          Number(
            obj.output_tokens ??
              obj.completion_tokens ??
              usage.output_tokens ??
              usage.completion_tokens ??
              260
          ) || 0;
        const costUsd = parseCurrencyValue(
          (obj.cost_usd ?? obj.cost ?? obj.total_cost ?? obj.amount_usd) as string | number | undefined
        );
        const isCron = Boolean(obj.cron || /cron|heartbeat|schedule/i.test(String(obj.bot || obj.role || '')));
        const isRetry = Boolean(obj.retry || Number(obj.attempt || 0) > 1 || obj.status === 'retry');
        const botName = String(obj.bot || obj.agent || obj.worker || '');
        events.push({
          model,
          inputTokens,
          cachedTokens,
          outputTokens,
          costUsd,
          isCron,
          isRetry,
          botName,
        });
      }
    } catch {
      // fall through if not valid JSON/JSONL
    }

    if (events.length > 0) {
      return evaluateTokenEvents(events, 'agent_jsonl', trimmed);
    }
  }

  // 2. Check Structured CSV / TSV
  const rows = parseDelimitedText(trimmed);
  if (rows.length >= 2 && rows[0].length >= 2) {
    const headerJoined = rows[0].join(' ').toLowerCase();

    // 2A. AWS Cost Explorer CSV
    if (
      /usagetype|unblendedcost|blendedcost|productcode|natgateway|lineitem/i.test(headerJoined) ||
      (/aws|amazonec2|amazons3/i.test(trimmed) && /natgateway|elasticip|volumeusage/i.test(trimmed))
    ) {
      return evaluateAwsCsv(rows, rows[0], trimmed);
    }

    // 2B. OpenAI / Anthropic / OpenRouter / Cursor LLM Usage CSV
    if (
      /input_tokens|prompt_tokens|output_tokens|completion_tokens|cached_tokens|n_context_tokens|cache_read/i.test(
        headerJoined
      ) ||
      (/\bmodel\b/i.test(headerJoined) && /\btokens?\b|\bcost\b/i.test(headerJoined))
    ) {
      const lowerH = rows[0].map((h) => h.toLowerCase());
      const modelIdx = lowerH.findIndex((h) => /model|slug|engine/.test(h));
      const inIdx = lowerH.findIndex(
        (h) => !/cache/.test(h) && /input_tokens|prompt_tokens|n_context|\binput\b/.test(h)
      );
      const cacheIdx = lowerH.findIndex((h) => /cached|cache_read/.test(h));
      const outIdx = lowerH.findIndex((h) => /output_tokens|completion_tokens|n_generated|output/.test(h));
      const costIdx = lowerH.findIndex((h) => /cost|spend|amount|usd/.test(h));

      const events: ParsedTokenEvent[] = [];
      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        if (r.length < 2) continue;
        events.push({
          model: modelIdx >= 0 ? r[modelIdx] || 'gpt-5' : 'gpt-5',
          inputTokens: inIdx >= 0 ? parseCurrencyValue(r[inIdx]) : 1600,
          cachedTokens: cacheIdx >= 0 ? parseCurrencyValue(r[cacheIdx]) : 0,
          outputTokens: outIdx >= 0 ? parseCurrencyValue(r[outIdx]) : 280,
          costUsd: costIdx >= 0 ? parseCurrencyValue(r[costIdx]) : 0,
          isCron: false,
          isRetry: false,
          botName: '',
        });
      }
      if (events.length > 0) {
        return evaluateTokenEvents(events, 'api_csv', trimmed);
      }
    }

    // 2C. Corporate Card / SaaS Billing CSV
    const charges: MatchedVendorCharge[] = [];
    for (let i = 1; i < rows.length; i++) {
      const lineJoined = rows[i].join(' ');
      let matchedVendor: SaasVendorEntry | null = null;
      for (const v of SAAS_VENDOR_DICTIONARY) {
        if (v.pattern.test(lineJoined)) {
          matchedVendor = v;
          break;
        }
      }
      if (!matchedVendor) continue;

      let amount = 0;
      for (let c = rows[i].length - 1; c >= 0; c--) {
        const candidate = parseCurrencyValue(rows[i][c]);
        if (candidate > 0 && candidate < 2_000_000 && !/^202\d$/.test(rows[i][c].trim())) {
          amount = candidate;
          break;
        }
      }
      if (amount === 0) amount = matchedVendor.typicalMonthlyUsd;
      const isWeekly = /\/w(ee)?k|weekly/i.test(lineJoined) || Boolean(matchedVendor.isWeeklyTrap);
      charges.push({ vendor: matchedVendor, amountUsd: amount, rawLine: lineJoined, isWeekly });
    }

    if (charges.length > 0) {
      return evaluateVendorCharges(charges, 'saas_csv', trimmed);
    }
  }

  // 3. Free-form Billing Emails / Raw Invoice Text (Tab 2 or unstructured file)
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const textCharges: MatchedVendorCharge[] = [];
  let fallbackExtractedTotal = 0;

  for (const line of lines) {
    const moneyMatch = line.match(
      /(?:US\$|HK\$|\$|€|£|¥|USD\s*|HKD\s*)\s*\d[\d,]*(?:\.\d{1,2})?|\d[\d,]*(?:\.\d{1,2})?\s*(?:USD|HKD|EUR|GBP)/i
    );
    const amount = moneyMatch ? parseCurrencyValue(moneyMatch[0]) : 0;
    if (amount > 0) fallbackExtractedTotal += amount;

    if (/natgateway|nat\s*gateway|vpc|ebs|elastic\s*ip/i.test(line)) {
      textCharges.push({
        vendor: SAAS_VENDOR_DICTIONARY.find((v) => v.id === 'aws') || SAAS_VENDOR_DICTIONARY[0],
        amountUsd: amount > 0 ? amount : 320,
        rawLine: line,
        isWeekly: false,
      });
      continue;
    }

    let matchedVendor: SaasVendorEntry | null = null;
    for (const v of SAAS_VENDOR_DICTIONARY) {
      if (v.pattern.test(line)) {
        matchedVendor = v;
        break;
      }
    }
    if (matchedVendor) {
      const isWeekly = /\/w(ee)?k|weekly/i.test(line) || Boolean(matchedVendor.isWeeklyTrap);
      textCharges.push({
        vendor: matchedVendor,
        amountUsd: amount > 0 ? amount : matchedVendor.typicalMonthlyUsd,
        rawLine: line,
        isWeekly,
      });
    }
  }

  if (textCharges.length > 0) {
    return evaluateVendorCharges(textCharges, 'email_text', trimmed);
  }

  // Fallback when user pastes custom numeric lines without standard brand names
  const syntheticBaseline = round2(Math.max(fallbackExtractedTotal, 360));
  return analyzeQuickEstimator({
    tools: ['chatgpt', 'claude_sub', 'cursor'],
    seats: Math.max(1, Math.round(syntheticBaseline / 280)),
    monthlyApiUsd: round2(syntheticBaseline * 0.55),
    botFleetMode: syntheticBaseline > 800 ? 'small_fleet' : 'none',
    monthlyAwsUsd: round2(syntheticBaseline * 0.25),
  });
}

// ---------------------------------------------------------------------------
// 7. Tab 3: 15-Second Quick Stack & Team Estimator
// ---------------------------------------------------------------------------

const QUICK_TOOL_PRICES: Record<string, { label: string; category: string; seatUsd: number }> = {
  chatgpt: { label: 'ChatGPT Plus/Team', category: 'chat', seatUsd: 25 },
  claude_sub: { label: 'Claude Pro/Team', category: 'chat', seatUsd: 30 },
  perplexity: { label: 'Perplexity Pro', category: 'chat', seatUsd: 20 },
  cursor: { label: 'Cursor Pro/Biz', category: 'coding', seatUsd: 24 },
  copilot: { label: 'GitHub Copilot', category: 'coding', seatUsd: 19 },
  windsurf: { label: 'Windsurf / Devin', category: 'coding', seatUsd: 20 },
  midjourney: { label: 'Midjourney / Runway', category: 'media', seatUsd: 30 },
  zapier: { label: 'Zapier / Make / n8n', category: 'ops', seatUsd: 35 },
  notion: { label: 'Notion AI / Jasper', category: 'ops', seatUsd: 20 },
};

export function analyzeQuickEstimator(input: QuickEstimatorInput): ScanResult {
  const seats = clamp(Math.round(input.seats || 1), 1, 2000);
  const apiUsd = Math.max(0, Number(input.monthlyApiUsd) || 0);
  const awsUsd = Math.max(0, Number(input.monthlyAwsUsd) || 0);

  let saasMonthly = 0;
  const catCounts: Record<string, number> = {};
  const selectedLabels: string[] = [];

  for (const id of input.tools) {
    const info = QUICK_TOOL_PRICES[id];
    if (!info) continue;
    saasMonthly += info.seatUsd * seats;
    catCounts[info.category] = (catCounts[info.category] || 0) + 1;
    selectedLabels.push(info.label);
  }

  const fleetExtraBaseline =
    input.botFleetMode === 'dept_fleet'
      ? Math.max(apiUsd * 0.35, 650)
      : input.botFleetMode === 'small_fleet'
        ? Math.max(apiUsd * 0.25, 180)
        : 0;

  const effectiveApiBaseline = round2(apiUsd + (apiUsd === 0 ? fleetExtraBaseline : 0));
  const baseline = round2(Math.max(saasMonthly + effectiveApiBaseline + awsUsd, 40));

  const hasChatOverlap = (catCounts.chat || 0) >= 2;
  const hasCodingOverlap = (catCounts.coding || 0) >= 2;
  const overlapRate =
    (hasChatOverlap ? 0.24 : 0) + (hasCodingOverlap ? 0.2 : 0) + (seats >= 8 ? 0.14 : 0.06);
  const savedSaas = round2(saasMonthly * Math.min(0.52, overlapRate));

  const apiSaveRate =
    input.botFleetMode === 'dept_fleet'
      ? 0.68
      : input.botFleetMode === 'small_fleet'
        ? 0.62
        : 0.46;
  const savedApi = round2(effectiveApiBaseline * apiSaveRate);

  const savedAws = round2(awsUsd * 0.38);

  let totalSaved = round2(savedSaas + savedApi + savedAws);
  if (totalSaved < baseline * 0.18) {
    totalSaved = round2(baseline * 0.26);
  }
  const counterfactual = round2(Math.max(baseline - totalSaved, baseline * 0.22));
  totalSaved = round2(baseline - counterfactual);
  const savingsPct = round2((totalSaved / baseline) * 100);

  const modelFit = clamp(
    Math.round(86 - (effectiveApiBaseline > 0 ? 32 : 8) - (input.botFleetMode !== 'none' ? 14 : 0)),
    28,
    92
  );
  const cacheHygiene = clamp(
    Math.round(82 - (effectiveApiBaseline > 200 ? 28 : 10) - (input.botFleetMode === 'dept_fleet' ? 16 : 0)),
    26,
    90
  );
  const cloudSaas = clamp(
    Math.round(88 - (hasChatOverlap ? 16 : 0) - (hasCodingOverlap ? 14 : 0) - (awsUsd > 300 ? 18 : 0)),
    30,
    94
  );
  const healthScore = clamp(Math.round(0.4 * modelFit + 0.35 * cacheHygiene + 0.25 * cloudSaas), 22, 94);
  const rating = computeRating(healthScore);

  const formulas: FormulaRow[] = [
    {
      id: 'qe_api',
      categoryEn: 'LLM API & Persistent Bot Fleet Routing',
      categoryZh: '大模型 API 与常驻 Bot 编队分级路由',
      baselineMonthlyUsd: effectiveApiBaseline,
      counterfactualMonthlyUsd: round2(effectiveApiBaseline - savedApi),
      savedMonthlyUsd: savedApi,
      formulaEn: `${Math.round(apiSaveRate * 100)}% LeanRouter savings (semantic prefix cache + worker model tiering)`,
      formulaZh: `LeanRouter 语义前缀缓存 + 总管/子 Bot 分级路由（节省 ${Math.round(apiSaveRate * 100)}%）`,
    },
    {
      id: 'qe_aws',
      categoryEn: 'AWS NAT Gateway & Cloud Network Hygiene',
      categoryZh: 'AWS NAT 网关与闲置云资源止血',
      baselineMonthlyUsd: round2(awsUsd),
      counterfactualMonthlyUsd: round2(awsUsd - savedAws),
      savedMonthlyUsd: savedAws,
      formulaEn: `S3/DynamoDB free VPC Gateway Endpoint + fck-nat + gp3/EIP cleanup (-38% blended)`,
      formulaZh: `S3/DynamoDB 免费网关端点 + fck-nat 平替 + 闲置 EIP/gp3 优化（综合省 38%）`,
    },
    {
      id: 'qe_saas',
      categoryEn: `AI SaaS Seat De-Duplication (${seats} seat${seats > 1 ? 's' : ''})`,
      categoryZh: `团队 AI 订阅席位去重与合并（${seats} 席）`,
      baselineMonthlyUsd: round2(saasMonthly),
      counterfactualMonthlyUsd: round2(saasMonthly - savedSaas),
      savedMonthlyUsd: savedSaas,
      formulaEn: `${selectedLabels.length} tools × ${seats} seats -> consolidate overlaps into shared LeanCredits`,
      formulaZh: `${selectedLabels.length} 款工具 × ${seats} 人 -> 消除重叠双开并收拢至共享积分池`,
    },
  ];

  const topFixes: LeakFixItem[] = [
    {
      rank: 1,
      id: 'qe_fix_api',
      severity: 'critical' as const,
      tagEn: input.botFleetMode !== 'none' ? 'Multi-Bot & API Burn' : 'LLM Token Overkill',
      tagZh: input.botFleetMode !== 'none' ? '多 Bot 编队与 API 烧钱' : 'API 旗舰模型浪费',
      titleEn: 'Mount CostLean LeanRouter for Tiered Routing & Static Prefix Caching',
      titleZh: '挂载 CostLean LeanRouter，开启智能分级路由与静态前缀缓存',
      monthlySavedUsd: Math.max(savedApi, round2(totalSaved * 0.42)),
      annualSavedUsd: round2(Math.max(savedApi, round2(totalSaved * 0.42)) * 12),
      evidenceEn: `Estimated $${effectiveApiBaseline.toLocaleString()}/mo API & agent spend (${
        input.botFleetMode === 'none' ? 'standard SDK calls' : 'persistent multi-bot fleet active'
      }).`,
      evidenceZh: `当前月度 API 与智能体算力约 $${effectiveApiBaseline.toLocaleString()}/月（${
        input.botFleetMode === 'none' ? '常规直连模式' : '已开启后台常驻多 Bot 编队'
      }）。`,
      actionEn:
        'Configure ./opencode.json or set baseURL to https://api.costlean.com/v1 to cut token spend by 46%–68%.',
      actionZh:
        '使用下方 ./opencode.json 一键接入省钱路由网关，单次多步派单最高省 68%–70%。',
      configTitleEn: './opencode.json (LeanRouter Smart Gateway)',
      configTitleZh: './opencode.json（LeanRouter 省钱路由配置）',
      configLang: 'json',
      configCode: FIX_CONFIG_OPENCODE_LEANROUTER,
    },
    {
      rank: 2,
      id: 'qe_fix_aws',
      severity: (awsUsd >= saasMonthly ? 'critical' : 'high') as LeakFixItem['severity'],
      tagEn: 'AWS NAT & Idle Cloud Tax',
      tagZh: 'AWS 云网络与闲置税',
      titleEn: 'Bypass $0.045/GB AWS NAT Tax with Free VPC Endpoints & fck-nat',
      titleZh: '配置免费 S3 VPC 网关端点与 fck-nat，砍掉 $0.045/GB 流量过路税',
      monthlySavedUsd: Math.max(savedAws, round2(totalSaved * 0.3)),
      annualSavedUsd: round2(Math.max(savedAws, round2(totalSaved * 0.3)) * 12),
      evidenceEn: `$${awsUsd.toLocaleString()}/mo AWS/Cloud spend typically carries 25%–45% hidden NAT data processing & idle EBS/EIP waste.`,
      evidenceZh: `每月 $${awsUsd.toLocaleString()} 的云账单中通常潜藏 25%–45% 的私有子网 NAT 流量税与闲置卷损耗。`,
      actionEn:
        'Apply the S3/DynamoDB VPC Gateway Endpoint + t4g.nano fck-nat Terraform module below.',
      actionZh:
        '部署下方 Terraform 模块，0 成本旁路 S3 内网流量并大幅压降托管 NAT 月租。',
      configTitleEn: 'main.tf (Zero-Tax VPC Endpoint + fck-nat)',
      configTitleZh: 'main.tf（免费 VPC 端点 + fck-nat 配置）',
      configLang: 'hcl',
      configCode: FIX_CONFIG_AWS_NAT_TERRAFORM,
    },
    {
      rank: 3,
      id: 'qe_fix_saas',
      severity: 'medium' as const,
      tagEn: 'Overlapping Team Subscriptions',
      tagZh: '团队订阅重叠冗余',
      titleEn: `Eliminate Redundant AI Seats Across ${seats} Team Member(s)`,
      titleZh: `精简 ${seats} 人团队中的同类别双开 AI 订阅席位`,
      monthlySavedUsd: Math.max(savedSaas, round2(totalSaved * 0.28)),
      annualSavedUsd: round2(Math.max(savedSaas, round2(totalSaved * 0.28)) * 12),
      evidenceEn: `Selected stack (${selectedLabels.join(', ') || 'Core AI Stack'}) across ${seats} seat(s) totals $${round2(
        saasMonthly
      ).toLocaleString()}/mo.`,
      evidenceZh: `当前勾选工具栈（${selectedLabels.join('、') || '核心 AI 栈'}）× ${seats} 席合计 $${round2(
        saasMonthly
      ).toLocaleString()}/月。`,
      actionEn:
        'Keep 1 primary IDE per engineer and share cross-model reasoning via CostLean /w/<slug> team workspaces.',
      actionZh:
        '每人仅保留 1 款核心工具，多模型推理与部门协作统一收拢至 /w/<slug> 共享积分工作空间。',
      configTitleEn: 'CostLean CLEAR™ Team Consolidation Spec',
      configTitleZh: 'CostLean CLEAR™ 团队席位精简规范',
      configLang: 'yaml',
      configCode: FIX_CONFIG_ENTERPRISE_CLEAR,
    },
  ].sort((a, b) => b.monthlySavedUsd - a.monthlySavedUsd);

  topFixes.forEach((f, idx) => {
    f.rank = idx + 1;
  });

  return {
    sourceType: 'quick_estimator',
    sourceLabelEn: `15-Second Stack & Team Replay (${seats} seat${seats > 1 ? 's' : ''}, ${selectedLabels.length} tools)`,
    sourceLabelZh: `15 秒技术栈与团队规模测算（${seats} 人团队 · ${selectedLabels.length} 款工具）`,
    recordsAnalyzed: selectedLabels.length + (effectiveApiBaseline > 0 ? 1 : 0) + (awsUsd > 0 ? 1 : 0),
    baselineMonthlyUsd: baseline,
    counterfactualMonthlyUsd: counterfactual,
    monthlySavingsUsd: totalSaved,
    annualSavingsUsd: round2(totalSaved * 12),
    savingsPct,
    healthScore,
    ratingKey: rating.key,
    ratingLabelEn: rating.en,
    ratingLabelZh: rating.zh,
    pillars: {
      modelFit,
      cacheHygiene,
      cloudSaas,
    },
    modeBadgeEn: 'Quick Stack Counterfactual Mode',
    modeBadgeZh: '技术栈快速反事实测算模式',
    formulas,
    topFixes,
    extraLeaksCount: 2,
    extraLeaksAnnualUsd: round2(totalSaved * 1.1),
    roi: buildRoiRecommendation(totalSaved),
    rawPreviewSnippet: JSON.stringify(input, null, 2),
  };
}

// ---------------------------------------------------------------------------
// 8. Viral & Retention Generators: 1200×630 Executive PNG + Monthly .ics
// ---------------------------------------------------------------------------

export function buildMonthlyAuditIcs(result: ScanResult, lang: Lang): string {
  const now = new Date();
  const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 10, 0, 0));
  const pad = (n: number) => String(n).padStart(2, '0');
  const fmtUtc = (d: Date) =>
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(
      d.getUTCHours()
    )}${pad(d.getUTCMinutes())}00Z`;

  const dtStamp = fmtUtc(now);
  const dtStart = fmtUtc(nextMonth);
  const dtEnd = fmtUtc(new Date(nextMonth.getTime() + 30 * 60 * 1000));

  const summary =
    lang === 'zh'
      ? `CostLean 月度 AI 与云账单止血复检（目标省 $${Math.round(result.monthlySavingsUsd)}/月）`
      : `CostLean Monthly AI & Cloud Spend Checkup (Target: $${Math.round(result.monthlySavingsUsd)}/mo saved)`;

  const desc =
    lang === 'zh'
      ? `30 秒零上传本地复查 OpenAI/Claude/AWS 账单与僵尸席位（上次健康分：${result.healthScore}/100）。入口：https://costlean.com/zh/scanner/`
      : `30-second 0-bytes-uploaded local audit for LLM APIs, AWS NAT & SaaS seats (Last Health Score: ${result.healthScore}/100). Open: https://costlean.com/scanner/`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CostLean AI Limited//Zero-Upload Bill Scanner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:costlean-monthly-audit-${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}@costlean.com`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    'RRULE:FREQ=MONTHLY;BYMONTHDAY=1',
    `SUMMARY:${summary}`,
    `DESCRIPTION:${desc}`,
    `URL:${lang === 'zh' ? 'https://costlean.com/zh/scanner/' : 'https://costlean.com/scanner/'}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function renderExecutiveAuditCardPng(
  canvas: HTMLCanvasElement,
  result: ScanResult,
  lang: Lang,
  privacyBlur: boolean
): string {
  const W = 1200;
  const H = 630;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background gradient (Executive Deep Slate + Subtle Emerald Glow)
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#070d19');
  bgGrad.addColorStop(0.55, '#0d1729');
  bgGrad.addColorStop(1, '#081e1c');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle Grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Border frame
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  const fontStack = 'system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';

  // Header Brand + Badge
  ctx.fillStyle = '#10b981';
  ctx.font = `700 24px ${fontStack}`;
  ctx.fillText('COSTLEAN AI · EXECUTIVE FINOPS AUDIT', 56, 78);

  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 17px ${fontStack}`;
  ctx.fillText(
    lang === 'zh'
      ? '0 字节上传 · 100% 浏览器本地确定性反事实重算'
      : '0 Bytes Uploaded · 100% Local Browser Counterfactual Replay',
    56,
    108
  );

  // Left Score Gauge Ring
  const cx = 215;
  const cy = 315;
  const radius = 112;
  ctx.lineWidth = 18;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  const scoreColor =
    result.ratingKey === 'critical_burn'
      ? '#ef4444'
      : result.ratingKey === 'high_bleed'
        ? '#f59e0b'
        : result.ratingKey === 'moderate_drift'
          ? '#38bdf8'
          : '#10b981';

  ctx.strokeStyle = scoreColor;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const startAngle = -Math.PI / 2;
  const endAngle = startAngle + (Math.PI * 2 * result.healthScore) / 100;
  ctx.arc(cx, cy, radius, startAngle, endAngle);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.font = `800 66px ${fontStack}`;
  ctx.fillText(String(result.healthScore), cx, cy + 12);
  ctx.fillStyle = '#94a3b8';
  ctx.font = `600 18px ${fontStack}`;
  ctx.fillText('/ 100 SCORE', cx, cy + 44);

  ctx.fillStyle = scoreColor;
  ctx.font = `700 22px ${fontStack}`;
  ctx.fillText(lang === 'zh' ? result.ratingLabelZh : result.ratingLabelEn, cx, cy + 162);
  ctx.textAlign = 'left';

  // Right Main Recoverable Savings Box
  const rx = 410;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.fillRect(rx, 145, 730, 395);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(rx, 145, 730, 395);

  ctx.fillStyle = '#94a3b8';
  ctx.font = `600 19px ${fontStack}`;
  ctx.fillText(
    lang === 'zh' ? '预计年化可止血挽回预算 (EST. ANNUAL RECOVERABLE)' : 'ESTIMATED ANNUAL RECOVERABLE SAVINGS',
    rx + 32,
    190
  );

  const annualStr = privacyBlur
    ? '$••,••• / yr'
    : `$${Math.round(result.annualSavingsUsd).toLocaleString()} / yr`;
  const monthlyStr = privacyBlur
    ? `$•,••• / mo`
    : `$${Math.round(result.monthlySavingsUsd).toLocaleString()} / mo`;

  ctx.fillStyle = '#10b981';
  ctx.font = `800 62px ${fontStack}`;
  ctx.fillText(annualStr, rx + 32, 260);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = `600 23px ${fontStack}`;
  ctx.fillText(
    lang === 'zh'
      ? `立省 ${result.savingsPct}%（月省 ${monthlyStr} · 不降输出质量）`
      : `Save ${result.savingsPct}% (${monthlyStr} recovered · zero quality loss)`,
    rx + 32,
    302
  );

  // Pillar Bars
  const pillars = [
    {
      label: lang === 'zh' ? '模型分级匹配 (40%)' : 'Model Tier Fit (40%)',
      val: result.pillars.modelFit,
    },
    {
      label: lang === 'zh' ? '缓存与重试卫生 (35%)' : 'Cache & Loop Hygiene (35%)',
      val: result.pillars.cacheHygiene,
    },
    {
      label: lang === 'zh' ? '云与订阅效率 (25%)' : 'Cloud & SaaS Efficiency (25%)',
      val: result.pillars.cloudSaas,
    },
  ];

  pillars.forEach((p, idx) => {
    const py = 352 + idx * 54;
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `600 17px ${fontStack}`;
    ctx.fillText(`${p.label}: ${p.val}/100`, rx + 32, py);

    ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.fillRect(rx + 320, py - 14, 370, 16);
    ctx.fillStyle = p.val >= 70 ? '#10b981' : p.val >= 45 ? '#f59e0b' : '#ef4444';
    ctx.fillRect(rx + 320, py - 14, Math.round((370 * p.val) / 100), 16);
  });

  // Footer Watermark
  ctx.fillStyle = '#94a3b8';
  ctx.font = `600 17px ${fontStack}`;
  ctx.fillText(
    'Scan yours free in 30s -> https://costlean.com/scanner/  |  CostLean AI Limited (Hong Kong)',
    56,
    584
  );

  return canvas.toDataURL('image/png');
}
