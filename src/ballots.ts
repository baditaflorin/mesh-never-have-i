import * as Y from "yjs";

/** A vote as everybody in the room gets it: the prompt and the answer, and no phone. */
export type Ballot = { promptId: string; guilty: boolean };

export const ballotsOf = (doc: Y.Doc) => doc.getMap<Ballot>("ballots");

/**
 * Puts a vote into the shared data under a random number that only this phone knows. Yjs signs
 * every entry with the number of the document it was written in, which is the number of the phone;
 * so the vote is written in a throwaway copy, and what travels carries the number of the copy.
 */
export function cast(doc: Y.Doc, ballotId: string, ballot: Ballot): void {
  const copy = new Y.Doc();
  Y.applyUpdate(copy, Y.encodeStateAsUpdate(doc));
  ballotsOf(copy).set(ballotId, ballot);
  Y.applyUpdate(doc, Y.encodeStateAsUpdate(copy, Y.encodeStateVector(doc)));
  copy.destroy();
}
