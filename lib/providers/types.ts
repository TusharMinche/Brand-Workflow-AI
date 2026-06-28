/**
 * Provider abstraction.
 *
 * Every agent talks to the LLM through this one tiny interface, so swapping
 * Gemini ⇄ OpenAI is a single config change (AI_PROVIDER) with zero changes to
 * the agents or orchestrator. Each provider is responsible for returning a raw
 * JSON *string*; parsing + schema validation happens once, centrally, in the
 * orchestrator.
 */
export interface LLMProvider {
  /** Human-readable id, e.g. "gemini:gemini-2.0-flash" — surfaced in logs. */
  readonly name: string;
  /**
   * Run a single structured-output completion.
   * @returns the model's raw response text, expected to be valid JSON.
   */
  generateJSON(opts: GenerateOptions): Promise<string>;
}

export interface GenerateOptions {
  /** The agent's role + rules (system instruction). */
  system: string;
  /** The task-specific content the agent should act on. */
  user: string;
  /** 0–1. Lower = more deterministic. Defaults per provider. */
  temperature?: number;
}
