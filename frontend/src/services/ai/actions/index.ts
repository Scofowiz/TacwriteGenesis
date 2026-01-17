/**
 * AI Actions Index
 * 
 * Exports all AI enhancement actions.
 */

export { enhance, buildEnhancePrompt } from './enhance';
export type { EnhanceOptions } from './enhance';

export { continueText, buildContinuePrompt } from './continue';
export type { ContinueOptions } from './continue';

export { clarify, buildClarityPrompt } from './clarity';
export type { ClarityOptions } from './clarity';

export { addConfidence, buildConfidencePrompt, detectHedging } from './confidence';
export type { ConfidenceOptions } from './confidence';

export { improveDialogue, buildDialoguePrompt, detectDialogue } from './dialogue';
export type { DialogueOptions } from './dialogue';

export * from './types';
