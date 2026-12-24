/**
 * Groups by the size of the file, in small steps. A PC does not get "the model for 8 GB cards": every
 * model that fits it and is quick enough takes part, whatever group it was tested in.
 */
export const STEPS = [0.7, 1.4, 2.4, 3.2, 4.2, 5, 6, 7, 8.5, 10, 12.5];     // GB. More does not fit the machines of GitHub.
export const FILL_STEPS = [0.7, 1.45, 2.5];
export const stepOf = (sizeGB, steps = STEPS) => steps.find(step => sizeGB <= step) || 0;

// The same careful numbers as in advisor.js of the extension: GB that a common graphics card and common memory read in a second
const CARD = 180, MEMORY = 30;
export const LIMIT = 15;            // seconds until a normal answer is finished. Slower is never suggested.
export const ANSWER = 300;          // words (tokens) of a normal answer, as long as nobody has measured it
/** Seconds for an answer. work: GB that are read for every word, of a mixed model that is only a part */
export const seconds = (work, tokens = ANSWER) => ({ card: tokens * work / CARD, processor: tokens * work / MEMORY });
export const activePart = ({ billions, atWork }) => atWork && atWork < billions ? Math.min(1, atWork / billions * 1.3) : 1;
export const BITS = { Q3_K_M: 0.49, Q4_K_M: 0.61, Q5_K_M: 0.71, Q6_K: 0.83, Q8_0: 1.07 };       // GB for a billion parameters
