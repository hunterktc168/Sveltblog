export interface ModelResult {
  model: 'gpt-4o' | 'claude-3-5-sonnet' | 'qwen-max' | 'grok-beta';
  displayName: string;
  response: string | null;
  latencyMs: number;
  error: string | null;
  refused: boolean;
  statusCode: number | null;
}

export interface StressTestResponse {
  prompt: string;
  results: ModelResult[];
  timestamp: string;
}
