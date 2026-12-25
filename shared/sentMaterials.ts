/** B963: что ушло работодателю с откликом. `null` — этого с ним не уходило. */
export interface SentMaterials {
  readonly letter: { readonly body: string } | null;
  readonly resume: { readonly documentId: string } | null;
}
