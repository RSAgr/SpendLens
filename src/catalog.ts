import { TASKS } from './domain.ts';
import type { Model, Provider, Tier, TokenPricing } from './domain.ts';

export const providers = {
  openai: 'OpenAI', anthropic: 'Anthropic', google: 'Google',
  mistral: 'Mistral', deepseek: 'DeepSeek · peak', hosted: 'Groq',
};
export const checked = '2026-12-25';

// The first release uses a common short-text envelope. These are application caps.
function card(provider: Provider, id: string, name: string, size: Model['size'],
  scores: [Tier,Tier,Tier,Tier,Tier,Tier], input: number, output: number,
  read?: number, min = 1024, write = input, batch = true): Model {
  const standard: TokenPricing = {input, output};
  if (read !== undefined) standard.cache = {read, write, minPrefixTokens: min};
  if (standard.cache && provider === 'mistral') standard.cache.blockTokens = 64;
  if (batch) standard.batch = {input: input/2, output: output/2,
    stackWithCache: ['anthropic','openai','google'].includes(provider)};
  return {provider,id,name,size,standard,maxInputTokens:64000,maxOutputTokens:8192,
    maxContextTokens:72192, tiers:Object.fromEntries(TASKS.map((task,i)=>[task,scores[i]])) as Model['tiers']};
}

// Scores follow TASKS order. See MODEL_TIERS.md for evidence and uncertainty.
export const catalog: Model[] = [
  card('openai','gpt-6.3-astra','GPT-6.3 Astra','flagship',[3,3,3,3,3,3],8,40,.4,1024,10),
  card('openai','gpt-6.2-sol','GPT-6.2 Sol','mid',[2,3,2,2,2,2],2,10,.1,1024,2.5),
  card('openai','gpt-6.1-terra','GPT-6.1 Terra','mid',[2,2,2,1,2,1],1,5,.05,1024,1.25),
  card('openai','gpt-6-luna','GPT-6 Luna','small',[1,2,1,1,1,0],.1,.5,.01,1024,.125),
  card('anthropic','claude-fable-5-2','Claude Fable 5.2','flagship',[3,3,3,3,3,3],8,40,.2,512,10),
  card('anthropic','claude-opus-5-6','Claude Opus 5.6','flagship',[3,3,3,3,3,3],4,20,.2,512,5),
  card('anthropic','claude-sonnet-5-6','Claude Sonnet 5.6','mid',[2,3,2,2,2,2],2,10,.1,512,2.5),
  card('anthropic','claude-haiku-5-5','Claude Haiku 5.5','small',[1,2,1,1,1,1],.1,.5,.01,512,.125),
  card('google','gemini-4-carbon','Gemini Carbon','flagship',[3,3,3,3,3,3],4,20,.2,4096),
  card('google','gemini-4-neon','Gemini Neon','mid',[2,3,2,3,2,2],3,15,.15,4096),
  card('google','gemini-4-hydrogen','Gemini Hydrogen','small',[2,2,2,2,1,2],1.5,7.5,.075,4096),
  card('google','gemini-3.5-flash-lite','Gemini 3.5 Flash-Lite','small',[1,2,1,1,1,1],.3,2.5),
  card('mistral','mistral-large-4','Mistral Large 4','flagship',[2,2,2,2,2,2],.7,2.1,.07,64),
  card('mistral','mistral-small-4','Mistral Small 4','mid',[2,2,2,1,1,1],.15,.6),
  card('mistral','ministral-3b','Ministral 3 · 3B','small',[1,1,1,0,0,0],.1,.1),
  card('deepseek','deepseek-v4-pro','DeepSeek V4 Pro','flagship',[2,2,2,2,2,2],1.32,3.96,.044,64,1.32,false),
  card('deepseek','deepseek-flash','DeepSeek V4.1 Flash','small',[2,2,1,1,1,1],.3,1.2,.006,64,.3,false),
  card('hosted','openai/gpt-oss-120b','GPT OSS 120B','flagship',[2,2,2,2,2,2],.33,.71,.165),
  card('hosted','qwen/qwen3.8-27b','Qwen3.8 27B · preview','mid',[1,1,1,1,1,1],.8,4,undefined,1024,.8,false),
  card('hosted','openai/gpt-oss-20b','GPT OSS 20B','small',[1,2,1,1,1,1],.17,.36,.085),
];
