/*
 * AI.duino Local - What the local model is told
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Small models have little room and forget long rules. So: few rules, the board, the
 * functions of the included libraries, the sketch, and as many of the last messages as fit.
 */

"use strict";

const CHARS_PER_TOKEN = 3.2;    // code needs more tokens than prose
const ANSWER_TOKENS = 1500;     // room that stays free for the answer
const SKETCH_SHARE = 0.55;      // of the space that is left

const RULES = [
    'You help with an Arduino sketch inside Arduino IDE. The user may be a beginner.',
    'Answer the question first, in a few short sentences and simple words. Say why, not only what.',
    'Write only Arduino code (C++), in ```cpp blocks. When you change a function, write the whole function, never leave parts out with "...".',
    'Do not repeat code that stays the same. Do not invent functions or libraries. If something about the wiring is unknown, ask.'
].join('\n');

const tokens = text => Math.ceil(text.length / CHARS_PER_TOKEN);

/** Cut a long file around the place that matters */
function around(text, room, line = 0) {
    const max = Math.floor(room * CHARS_PER_TOKEN);
    if (text.length <= max) return text;
    const place = text.split('\n').slice(0, line).join('\n').length;
    const start = Math.max(0, Math.min(place - max / 2, text.length - max));
    const from = start ? text.indexOf('\n', start) + 1 : 0;
    const cut = text.slice(from, from + max);
    return `${from ? '// ... start left out\n' : ''}${cut}${from + max < text.length ? '\n// ... rest left out' : ''}`;
}

/**
 * @param {Object} options
 * @param {Object[]} options.messages - The chat: {role, content, error}
 * @param {Object|null} options.sketch - {name, text, line, selection, tabs: [{name, text}], board, problems: [text], libraries: [{name, text}]}
 * @param {number} options.context - Tokens that fit into the model
 * @returns {Object[]} Messages for the model
 */
function build({ messages, sketch, context }) {
    let room = context - ANSWER_TOKENS - tokens(RULES);
    let system = RULES;
    const last = messages[messages.length - 1];
    room -= tokens(last.content);

    if (sketch) {
        let space = Math.max(300, room * SKETCH_SHARE);
        const parts = [];
        const add = (title, text, limit, line) => {
            if (!text || limit < 60) return;
            const shown = around(text, limit, line);
            parts.push(`${title}:\n\`\`\`cpp\n${shown}\n\`\`\``);
            space -= tokens(shown) + 20;
        };
        if (sketch.board) parts.push(`Board: ${sketch.board}`);
        add(`The sketch ${sketch.name}, cursor in line ${sketch.line + 1}`, sketch.text, space, sketch.line);
        if (sketch.problems?.length) parts.push(`Certain mistakes with pins that were found in it:\n${sketch.problems.join('\n')}`);
        if (sketch.selection) parts.push(`The user has selected this part:\n\`\`\`cpp\n${around(sketch.selection, 400)}\n\`\`\``);
        for (const tab of sketch.tabs || []) add(`Other tab ${tab.name}`, tab.text, space);
        for (const library of sketch.libraries || []) add(`Functions that exist in ${library.name}`, library.text, Math.min(space, 700));
        system += `\n\n${parts.join('\n\n')}`;
        room -= tokens(system) - tokens(RULES);
    }

    // Newest messages first until the room is used
    const kept = [];
    for (let i = messages.length - 2; i >= 0; i--) {
        const { role, content, error } = messages[i];
        if (error || !content) continue;
        room -= tokens(content) + 8;
        if (room < 0) break;
        kept.unshift({ role, content });
    }
    while (kept[0]?.role === 'assistant') kept.shift();
    return [{ role: 'system', content: system }, ...kept, { role: 'user', content: last.content }];
}

module.exports = { build, tokens, around };
