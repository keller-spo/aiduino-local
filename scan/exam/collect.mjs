/** Puts the results of all models together: node scan/exam/collect.mjs folder-with-results output-folder */
import fs from 'node:fs';
import path from 'node:path';

const [from, to] = process.argv.slice(2);
const find = folder => fs.readdirSync(folder, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? find(path.join(folder, entry.name)) : entry.name.endsWith('.json') ? [path.join(folder, entry.name)] : []);
const reports = find(from).map(file => JSON.parse(fs.readFileSync(file, 'utf8')));
const percent = (right, all) => all ? Math.round(right / all * 100) : null;
const name = report => `${report.repo.split('/').pop().replace(/[-_.]?gguf$/i, '')} ${report.quant || ''}`.trim();
const size = report => report.sizeGB ? `${report.sizeGB.toFixed(2)} GB` : '';

const gaps = reports.filter(report => report.gaps?.can).map(report => ({ ...report, score: percent(report.gaps.right + 2 * (report.gaps.hardRight || 0), report.gaps.asked + 2 * (report.gaps.hardAsked || 0)) })).sort((a, b) => b.score - a.score || a.sizeGB - b.sizeGB);
// The hard jobs count double
const jobs = reports.filter(report => report.jobs).map(report => ({ ...report, score: percent(report.jobs.right + 2 * report.jobs.hardRight, 12 + 2 * 4) })).sort((a, b) => b.score - a.score || a.sizeGB - b.sizeGB);
const failed = reports.filter(report => report.error || report.gaps?.can === false);

/** Nobody smaller is better: these are the ones worth having at each size */
const worth = list => list.filter(one => !list.some(other => other !== one && other.sizeGB <= one.sizeGB && other.score >= one.score && (other.sizeGB < one.sizeGB || other.score > one.score)));
const mark = (list, report) => worth(list).includes(report) ? ' ★' : '';
const text = [`# Exam, ${new Date().toISOString().slice(0, 10)}`, '', `${reports.length} models took part. ★ means that no smaller model is as good.`,
    '', '## Suggestions while you type', '', `Gaps in sketches, right means that the finished sketch does the same as the original.`, '', '| Points | Model | Size | Gaps | Hard ones (count double) | Answer after | Why it is here |', '| --- | --- | --- | --- | --- | --- | --- |',
    ...gaps.map(report => `| ${report.score} | ${name(report)}${mark(gaps, report)} | ${size(report)} | ${report.gaps.right} of ${report.gaps.asked} | ${report.gaps.hardAsked ? `${report.gaps.hardRight} of ${report.gaps.hardAsked}` : '-'} | ${(report.gaps.ms / 1000).toFixed(1)} s | ${report.why} |`),
    '', '## Chat', '', '12 jobs and 4 hard ones, which count double. The code is run on a simulated Arduino.', '', '| Points | Model | Size | Jobs | Hard | Words per second | Why it is here |', '| --- | --- | --- | --- | --- | --- | --- |',
    ...jobs.map(report => `| ${report.score} | ${name(report)}${mark(jobs, report)} | ${size(report)} | ${report.jobs.right} of 12${report.jobs.asked < 12 ? ` (stopped after ${report.jobs.asked})` : ''} | ${report.jobs.hardAsked ? `${report.jobs.hardRight} of 4` : '-'} | ${report.jobs.perSecond.toFixed(1)} | ${report.why} |`),
    ...(failed.length ? ['', '## Did not work', '', ...failed.map(report => `- ${name(report)}: ${report.error || 'cannot fill gaps'}`)] : []),
    '', `Time for one model: ${Math.min(...reports.map(report => report.minutes))} to ${Math.max(...reports.map(report => report.minutes))} minutes, ${Math.round(reports.reduce((sum, report) => sum + report.minutes, 0))} minutes for all together.`, ''].join('\n');
fs.mkdirSync(to, { recursive: true });
fs.writeFileSync(path.join(to, 'exam.md'), text);
fs.writeFileSync(path.join(to, 'exam.json'), JSON.stringify(reports));
console.log(text);
