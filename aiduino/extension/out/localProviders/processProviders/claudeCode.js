/**
 * Claude Code Process Provider
 * Provider-specific logic for Claude Code CLI
 */

const { executeProcessProvider } = require('./processProvider');
const vscode = require('vscode');

const LEARNING_RULES = [
    'The user is learning Arduino programming. Teach while you help:',
    '- Say in one or two sentences what you change and why, in plain words.',
    '- Name the Arduino concept behind it (for example pull-up, debouncing, millis() instead of delay()).',
    '- Keep changes small, so they can be followed.',
    '- End with one short question or experiment the user can try on the board.'
].join('\n');

/**
 * Build command arguments. The prompt goes via stdin: as an argument, line breaks and
 * quotes get lost on Windows when Claude Code was installed with npm (claude.cmd).
 *
 * Permissions: AI.duino used --dangerously-skip-permissions for everything, which lets
 * Claude Code run any command without asking. By default this fork allows only what a
 * sketch needs: file edits in the sketch folder in agentic mode, only reading in the chat.
 * AI.duino compiles the sketch itself, so Claude Code needs no shell for that.
 * @param {string|null} sessionId - Session ID for persistent conversations
 * @param {boolean} agenticMode - If true, allow file editing
 * @param {string|null} modelId - Selected model ID
 * @param {boolean} fullAccess - Setting aiduino.claudeCodeFullAccess
 * @returns {Array<string>} Command arguments
 */
function buildArgs(sessionId = null, agenticMode = false, modelId = null, fullAccess = false) {
    const args = ['--print', '--output-format', 'json'];
    if (!agenticMode) {
        args.push('--disallowedTools', 'Edit,Write,NotebookEdit,Bash');
    } else if (fullAccess) {
        args.push('--dangerously-skip-permissions');
    } else {
        args.push('--permission-mode', 'acceptEdits');
    }
    if (modelId && modelId !== 'default') {
        args.push('--model', modelId);
    }
    if (sessionId) {
        args.push('--resume', sessionId);
    }
    return args;
}

/**
 * Extract response and session ID from output
 * @param {string} stdout - Raw output from CLI
 * @returns {Object} { response, sessionId }
 */
function extractResponse(stdout) {
    let jsonResponse;
    try {
        jsonResponse = JSON.parse(stdout);
    } catch (e) {
        return { response: stdout, sessionId: null };
    }
    // Failed runs (e.g. "Not logged in · Please run /login") are errors, not answers
    if (jsonResponse.is_error) {
        throw new Error(jsonResponse.result || jsonResponse.subtype || 'Claude Code error');
    }
    try {
        const response = jsonResponse.result || jsonResponse.content || stdout;
        const sessionId = jsonResponse.session_id || null;
        return { response, sessionId };
    } catch (e) {
        return { response: stdout, sessionId: null };
    }
}

/**
 * Execute Claude Code command with project awareness
 * @param {string} toolPath - Path to Claude Code CLI
 * @param {string} prompt - User prompt
 * @param {Object} context - Extension context
 * @param {string|null} sessionId - Session ID for persistent conversations
 * @param {string|null} workspacePath - Project directory (used as cwd)
 * @param {boolean} agenticMode - If true, allow file editing
 * @param {string|null} modelId - Selected model ID
 * @param {Object} run - {provider, env} from the agentic client (optional)
 * @returns {Promise<string>} Raw output from Claude Code
 */
async function executeCommand(toolPath, prompt, context, sessionId = null, workspacePath = null, agenticMode = false, modelId = null, run = {}) {
    const { t } = context;
    const config = vscode.workspace.getConfiguration('aiduino');
    const args = buildArgs(sessionId, agenticMode, modelId, config.get('claudeCodeFullAccess', false));
    const input = config.get('claudeCodeLearningMode', false) ? `${LEARNING_RULES}\n\n${prompt}` : prompt;

    // Pass workspacePath as cwd so Claude Code can access sketch files
    const options = { input };
    if (workspacePath) options.cwd = workspacePath;
    if (run.env) options.env = run.env;
    
    return executeProcessProvider(toolPath, args, 'Claude Code', t, 300000, options);
}

module.exports = {
    buildArgs,
    executeCommand,
    extractResponse
};
