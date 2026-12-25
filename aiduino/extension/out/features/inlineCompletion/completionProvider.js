/*
 * AI.duino - Inline Completion Provider Module
 * Copyright 2025 Monster Maker
 * 
 * Licensed under the Apache License, Version 2.0
 */

const vscode = require('vscode');
const path = require('path');
const { shouldTriggerCompletion, extractContext } = require('./triggerDetector');
const { getCachedCompletion, cacheCompletion } = require('./completionCache');
const { buildCompletionPrompt } = require('./completionPrompts');
const { LocalCompletion } = require('./localCompletion');
const { SmartSuggest, offerQuickSuggestions } = require('../smartSuggest/suggestProvider');
const { Memory } = require('../localAi/memory');

// Value of aiduino.inlineCompletionProvider for a code model on this computer
const LOCAL_PROVIDER = 'local';

/**
 * Inline Completion Provider for Arduino code
 * Uses a local code model, or the selected provider with chat prompts
 */
class ArduinoCompletionProvider {
    constructor(context) {
        this.context = context;
        this.isEnabled = false;
        this.local = new LocalCompletion();
        // What the user takes from the suggestion list, only on this PC
        const picked = context?.globalStorageUri ? new Memory(path.join(context.globalStorageUri.fsPath, 'suggestions.json')) : null;
        this.suggest = new SmartSuggest(this.local, picked);
        this.disposables = [];
    }

    /**
     * Initialize and register the completion provider
     */
    async initialize() {
        const config = vscode.workspace.getConfiguration('aiduino');
        this.isEnabled = config.get('inlineCompletionEnabled', true);
        const provider = vscode.languages.registerInlineCompletionItemProvider(
            // By file name: Arduino IDE calls all of these files 'ino', VS Code calls them 'cpp' or 'c'
            [{ scheme: 'file', pattern: '**/*.{ino,cpp,c,h,hpp}' }],
            this
        );

        this.suggest.register();
        this.disposables.push(provider, this.suggest, this.local);
        if (this.suggest.isEnabled()) offerQuickSuggestions(this.context.globalContext?.globalState);
        this.disposables.push(vscode.commands.registerCommand(
            'aiduino.localCompletionStatus', () => this.local.showStatus()));
        this.updateLocal();

        // Listen for config changes
        const configWatcher = vscode.workspace.onDidChangeConfiguration(e => {
            if (e.affectsConfiguration('aiduino.inlineCompletionEnabled')) {
                this.updateConfiguration();
            }
            if (e.affectsConfiguration('aiduino.inlineCompletionEnabled')
                || e.affectsConfiguration('aiduino.inlineCompletionProvider')
                || e.affectsConfiguration('aiduino.localCompletionEngine')
                || e.affectsConfiguration('aiduino.localCompletionUrl')
                || e.affectsConfiguration('aiduino.localCompletionModel')) {
                this.updateLocal();
            }
        });

        this.disposables.push(configWatcher);
    }

    /**
     * Is the local model selected?
     */
    usesLocal() {
        return vscode.workspace.getConfiguration('aiduino')
            .get('inlineCompletionProvider', LOCAL_PROVIDER) === LOCAL_PROVIDER;
    }

    /**
     * Look for the local server again, or hide its status
     */
    updateLocal() {
        this.local.reset();
        if (this.isEnabled && this.usesLocal()) {
            this.local.getServer(true);
        } else {
            this.local.hide();
        }
    }

    /**
     * Wait for a break in typing. Every key stroke cancels the token of the previous request.
     * @returns {Promise<boolean>} false if cancelled
     */
    async pause(token) {
        const delay = this.context.settings?.get('inlineCompletionDelay') ?? 200;
        await new Promise(resolve => setTimeout(resolve, delay));
        return !token.isCancellationRequested;
    }

    /**
     * Update configuration when settings change
     */
    updateConfiguration() {
        const config = vscode.workspace.getConfiguration('aiduino');
        const newEnabled = config.get('inlineCompletionEnabled', true);

        if (newEnabled !== this.isEnabled) {
            this.isEnabled = newEnabled;
            const { t } = this.context;
            if (newEnabled) {
                vscode.window.showInformationMessage(t('messages.inlineCompletionEnabled'));
            } else {
                vscode.window.showInformationMessage(t('messages.inlineCompletionDisabled'));
            }
        }
    }

    /**
     * VS Code calls this method to get inline completions
     * @param {vscode.TextDocument} document 
     * @param {vscode.Position} position 
     * @param {vscode.InlineCompletionContext} context 
     * @param {vscode.CancellationToken} token 
     */
    async provideInlineCompletionItems(document, position, context, token) {
        if (!this.isEnabled) {
            return [];
        }

        if (this.usesLocal()) {
            // The list is open: it shows the line of the model itself, so do not ask twice
            if (context?.selectedCompletionInfo && this.suggest.isEnabled()) {
                return [];
            }
            const text = await this.local.provide(document, position, token, () => this.pause(token));
            return text ? [new vscode.InlineCompletionItem(text, new vscode.Range(position, position))] : [];
        }

        // Check if completion should be triggered
        const triggerResult = shouldTriggerCompletion(document, position, this.context);
        if (!triggerResult.shouldTrigger) {
            return [];
        }

        // Check cache first
        const cachedCompletion = getCachedCompletion(triggerResult.cacheKey);
        if (cachedCompletion) {
            return [new vscode.InlineCompletionItem(cachedCompletion)];
        }

        // Get completion from the selected provider
        try {
            if (!await this.pause(token)) {
                return [];
            }
            const completion = await this.fetchCompletion(document, position, triggerResult);

            if (completion && !token.isCancellationRequested) {
                // Cache the result
                cacheCompletion(triggerResult.cacheKey, completion);
    
                // For comment triggers
                if (triggerResult.triggerType === 'comment') {
                    return [new vscode.InlineCompletionItem(completion)];
                }
    
                return [new vscode.InlineCompletionItem(completion)];
            }
        } catch (error) {
            // Silent fail for completions - don't annoy user
        }

        return [];
    }

    /**
     * Fetch completion from API using currently selected model
     */
    async fetchCompletion(document, position, triggerResult) {
        const { apiClient, settings } = this.context;

        // Build prompt with context
        const contextData = extractContext(document, position, triggerResult, this.context);
        const prompt = buildCompletionPrompt(contextData, settings);

        // Get inline completion provider from settings
        const config = vscode.workspace.getConfiguration('aiduino');
        const inlineProvider = config.get('inlineCompletionProvider', LOCAL_PROVIDER);

        // Don't count inline completions for support hints
        // Use codeTemperature for inline completion
        const contextWithFlag = { 
            ...this.context, 
            skipSupportHint: true,
            settings: {
                ...this.context.settings,
                get: (key) => {
                    if (key === 'temperature' && this.context.settings.codeTemperature !== undefined) {
                        return this.context.settings.codeTemperature;
                    }
                    return this.context.settings.get(key);
                }
            }
        };

        // Make API call with user's selected model
        const response = await apiClient.callAPI(inlineProvider, prompt, contextWithFlag);

        // Extract and clean the completion
        return this.cleanCompletion(response, contextData);
    }   

    /**
     * Clean and format the completion text
     */
    cleanCompletion(response, contextData) {
        const { settings } = this.context;  
        let completion = response.trim();

        // Remove markdown code blocks if present
        completion = completion.replace(/```(?:cpp|c\+\+|arduino|c)?\s*\n/g, '');
        completion = completion.replace(/```\s*$/g, '');
    
        // Only return the next line(s), not full function rewrites
        const lines = completion.split('\n');
    
        // For comment triggers, return complete code block
        if (contextData.triggerType === 'comment') {
            const maxLines = settings?.get('inlineCompletionMaxLinesComment') ?? 15;  
            return '\n' + lines.slice(0, maxLines).join('\n');
        }

        // For other triggers, return single line
        return lines[0];
    }

    /**
     * Dispose of all resources
     */
    dispose() {
        this.disposables.forEach(d => d.dispose());
        this.disposables = [];
    }
}

/**
 * Toggle inline completion with cost warning
 * @param {Object} context - Extension context with dependencies
 */
async function toggleInlineCompletion(context) {
    // Open settings panel and jump to inline completion section
    const { showSettings } = require('../../utils/panels/settingsPanel');
    showSettings(context, 'inlineCompletion');
}

/**
 * Register inline completion feature
 */
async function registerInlineCompletion(context) {
    const provider = new ArduinoCompletionProvider(context);
    await provider.initialize();
    context.subscriptions.push(provider);
    return provider;
}

module.exports = {
    ArduinoCompletionProvider,
    registerInlineCompletion,
    toggleInlineCompletion
};
