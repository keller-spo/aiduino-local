// AI.duino Local - Models that are too big for the exam machines (Apache License 2.0)
//
// The machines on GitHub have 16 GB of memory, so files above 12.5 GB could not take part in the exam.
// Their points are ESTIMATED from public tests and marked like that everywhere. How:
//   1. LiveCodeBench v6 is the public test that is closest to our questions (one task, one program). Gemma 4 took it in
//      all sizes, and two sizes took our exam: E2B 44.0 there and 38 here, 12B 72.0 there and 73 here.
//      That is 1.25 points here for one point there. Above 73 only one for one, because our hard questions get
//      hard for everybody.
//   2. Qwen 3.5 9B and Nemotron did worse in our exam than public tests promise, so models of other makers lose 6 points.
//   3. The newest models have no score there. For them counts the Artificial Analysis Intelligence Index v5
//      (long work with tools), against Qwen3.8 27B, which has both: half a point here for one point there.
//   4. Public scores come from long thinking. Here a model has 15 seconds. So everything is pulled halfway
//      back to the best measured model (75), and nobody gets more than 85.
// To renew it: change the table, run `node bigger.mjs ranking.json`, and write the date below.
import fs from 'node:fs';

const DATE = '2026-12-25', BEST = 75, CODE = 'https://livecodebench.github.io', INDEX = 'https://artificialanalysis.ai';
const gemma = score => 73 + (score - 72), other = score => gemma(score) - 6, index = value => other(90.3) + (value - 20) / 2;
export const BIG = [
    { name: 'Muse-Glimmer-1.5-30B', maker: 'meta-models', from: index(31), says: 'Artificial Analysis 31, the best of all open models below 40B', thinks: true, billions: 30, perToken: 160, known: 1,
        files: [['unsloth/Muse-Glimmer-1.5-30B-GGUF', 'Q4_K_XL', 'Muse-Glimmer-1.5-30B-UD-Q4_K_XL.gguf', 15.7], ['unsloth/Muse-Glimmer-1.5-30B-GGUF', 'Q5_K_XL', 'Muse-Glimmer-1.5-30B-UD-Q5_K_XL.gguf', 21.8]] },
    { name: 'Qwen4-35B-A3B', maker: 'Qwen', from: index(24), says: 'Artificial Analysis 24, only 3 of 35 billion at work, so it is quick', thinks: true, billions: 35, active: 3 / 35, perToken: 60, known: 1, scan: 'lmstudio-community/Qwen4-35B-A3B-GGUF', take: ['Q4_K_M'] },
    { name: 'Qwen3.8-27B', maker: 'Qwen', from: other(90.3), says: 'LiveCodeBench 90, Artificial Analysis 20', thinks: true, billions: 27, perToken: 160, known: 1,
        files: [['unsloth/Qwen3.8-27B-GGUF', 'Q3_K_XL', 'Qwen3.8-27B-UD-Q3_K_XL.gguf', 13.1], ['unsloth/Qwen3.8-27B-GGUF', 'Q4_K_M', 'Qwen3.8-27B-UD-Q4_K_M.gguf', 16.6], ['unsloth/Qwen3.8-27B-GGUF', 'Q5_K_M', 'Qwen3.8-27B-UD-Q5_K_M.gguf', 19.9]] },
    { name: 'Nanbeige4.3-33B', maker: 'Nanbeige', from: index(20), says: 'Artificial Analysis 20', thinks: true, billions: 33, perToken: 160, scan: 'bartowski/Nanbeige_Nanbeige4.3-33B-GGUF', take: ['Q4_K_M'] },
    { name: 'Inkling-2-Mini', maker: 'Inkling', from: index(19), says: 'Artificial Analysis 19, 5.4 of 26 billion at work', thinks: true, billions: 26, active: 5.4 / 26, perToken: 120, scan: 'unsloth/Inkling-2-Mini-GGUF', take: ['Q4_K_M'] },
    { name: 'gemma-4-31B-it', maker: 'google', from: gemma(80), says: 'LiveCodeBench 80', thinks: true, billions: 31, perToken: 672, known: 1,
        files: [['unsloth/gemma-4-31B-it-GGUF', 'Q3_K_M', 'gemma-4-31B-it-Q3_K_M.gguf', 14.7], ['unsloth/gemma-4-31B-it-GGUF', 'Q4_K_M', 'gemma-4-31B-it-Q4_K_M.gguf', 18.3]] },
    { name: 'gemma-4-26B-A4B-it', maker: 'google', from: gemma(77.1), says: 'LiveCodeBench 77, 3.8 of 26 billion at work', thinks: true, billions: 26, active: 3.8 / 26, perToken: 430, known: 1, scan: 'unsloth/gemma-4-26B-A4B-it-GGUF', take: ['Q3_K_M', 'Q4_K_M'] },
    { name: 'Qwen3.6-27B', maker: 'Qwen', from: other(83.9), says: 'LiveCodeBench 84', thinks: true, billions: 27, perToken: 160, known: 1, scan: 'unsloth/Qwen3.6-27B-GGUF', take: ['Q4_K_M'] },
    { name: 'Qwen3.8-27B-Uncensored', maker: 'orcarouter', from: other(90.3) - 4, says: 'made from Qwen3.8-27B (LiveCodeBench 90)', thinks: true, billions: 27, perToken: 160, uncensored: 1, scan: 'bartowski/orcarouter_Qwen3.8-27B-Uncensored-GGUF', take: ['Q3_K_L', 'Q4_K_M'] },
    { name: 'Qwen4-35B-A3B-Unbound', maker: 'nokeepai', from: index(24) - 4, says: 'made from Qwen4-35B-A3B (Artificial Analysis 24)', thinks: true, billions: 35, active: 3 / 35, perToken: 60, uncensored: 1, scan: 'bartowski/nokeepai_Qwen4-35B-A3B-Unbound-GGUF', take: ['IQ4_XS'] }
];
/** What compression costs, like in the scan */
const LOSS = { Q3_K_M: 4, Q3_K_L: 3.5, Q3_K_XL: 3, IQ4_XS: 1.5, Q4_K_M: 1, Q4_K_XL: 1, Q5_K_M: .4, Q5_K_XL: .3 };

export function entries(scanned = []) {
    const byRepo = new Map(scanned.map(model => [model.repo, model])), list = [];
    for (const model of BIG) {
        const seen = byRepo.get(model.scan), files = model.files ?? (seen?.files ?? []).filter(([quant]) => model.take.includes(quant)).map(([quant, sizeGB, path, pictures]) => [model.scan, quant, path, sizeGB - (pictures || 0)]);
        for (const [repo, quant, path, sizeGB] of files) {
            const points = Math.round(Math.min(85, BEST + (model.from - BEST) / 2) - (LOSS[quant] ?? 1));
            list.push({ repo, name: model.name, original: `${model.maker}/${model.name.replace(/-Uncensored$|-Unbound$/, '')}`, quant, file: { path, bytes: Math.round(sizeGB * 1e9) }, sizeGB, points, value: points, estimated: model.says, answer: 290, active: Math.round((model.active ?? 1) * 1000) / 1000, perToken: seen?.perToken ?? model.perToken, billions: model.billions, thinks: model.thinks, ...(model.known && { known: 1 }), ...(model.uncensored && { uncensored: true }) });
        }
    }
    return list.sort((a, b) => b.points - a.points);
}

if (process.argv[1]?.endsWith('bigger.mjs')) {
    const [, , file, scan] = process.argv, list = JSON.parse(fs.readFileSync(file)), read = scan ? JSON.parse(fs.readFileSync(scan)) : [];
    list.big = entries(Array.isArray(read) ? read : read.models); list.bigFrom = { date: DATE, sources: [CODE, INDEX, 'https://ai.google.dev/gemma/docs/core/model_card_4'] };
    fs.writeFileSync(file, JSON.stringify(list)); for (const m of list.big) console.log(m.points, m.name, m.quant, m.sizeGB.toFixed(1), 'GB', m.estimated);
}
