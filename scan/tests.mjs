/** Public tests on Hugging Face that say something about help with code. See smart.js in the extension. */
export const TESTS = [
    { id: 'SWE-bench/SWE-bench_Verified', weight: 1, name: 'fixing bugs', code: true },
    { id: 'ScaleAI/SWE-bench_Pro', weight: 1, name: 'fixing hard bugs', code: true },
    { id: 'SWE-bench/SWE-bench_Multilingual', weight: 0.9, name: 'fixing bugs in C++ and others', code: true },
    { id: 'datacurve/deep-swe', weight: 0.8, name: 'long coding tasks', code: true },
    { id: 'harborframework/terminal-bench-2.1', weight: 0.8, name: 'working on its own', code: true },
    { id: 'harborframework/terminal-bench-2.0', weight: 0.6, name: 'working on its own', code: true },
    { id: 'Idavidrein/gpqa', weight: 0.7, name: 'science questions' },
    { id: 'TIGER-Lab/MMLU-Pro', weight: 0.7, name: 'knowledge' },
    { id: 'cais/hle', weight: 0.4, name: 'very hard questions' },
    { id: 'allenai/IFBench_test', weight: 0.5, name: 'following instructions' },
    { id: 'LiquidAI/ifstruct-v1.0', weight: 0.2, name: 'keeping to a format' },
    { id: 'MathArena/aime_2026', weight: 0.3, name: 'maths' },
    { id: 'openai/gsm8k', weight: 0.2, name: 'school maths' },
    { id: 'MMMU/MMMU_Pro', weight: 0.3, name: 'understanding pictures' }
];
