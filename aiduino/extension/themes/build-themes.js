/*
 * AI.duino Plus - Theme generator
 *
 * Licensed under the Apache License, Version 2.0
 *
 * Writes the theme files next to this script and lists them in package.json.
 * To add a theme, copy a palette below, change the colours and run:
 *   node themes/build-themes.js
 */

"use strict";

const fs = require('fs');
const path = require('path');

// bg: editor and active tab, frame: everything around it, raised: selected rows and inputs, line: borders, fg: text, dim: secondary text,
// comment/keyword/type/fn/num/string/ident: code, accent: buttons and active tab, onAccent: text on it
const PALETTES = [
    {
        id: 'midnight-peach', label: 'AI.duino Plus Midnight Peach', type: 'dark',
        bg: '#141414', frame: '#0c0c0c', raised: '#262525', line: '#2f2e2e', fg: '#cecbcc', dim: '#8a8889', gutter: '#515050',
        comment: '#6b6a6a', keyword: '#a29fa0', type_: '#f6c89f', fn: '#f6c89f', num: '#f6c89f',
        string: '#8efbe5', ident: '#ffffff', accent: '#f6c89f', onAccent: '#101010',
        error: '#ec8683', warning: '#f6b963', ok: '#8efbe5'
    },
    {
        id: 'arduino-deep-teal', label: 'AI.duino Plus Deep Teal', type: 'dark',
        bg: '#0f2023', frame: '#0a1719', raised: '#143034', line: '#1c3d42', fg: '#d3e4e4', dim: '#86a5a7', gutter: '#456467',
        comment: '#6b8a8c', keyword: '#4fd1c5', type_: '#7fdbca', fn: '#ffcb6b', num: '#f78c6c',
        string: '#c3e88d', ident: '#e6f1f1', accent: '#12b5bc', onAccent: '#04181a',
        error: '#ff7a7a', warning: '#ffcb6b', ok: '#7fdbca'
    },
    {
        id: 'solder-glow', label: 'AI.duino Plus Solder Glow', type: 'dark',
        bg: '#1c1611', frame: '#130f0b', raised: '#2b211a', line: '#3a2d23', fg: '#e8dccf', dim: '#a8937f', gutter: '#6a5847',
        comment: '#8c7763', keyword: '#ff8f5a', type_: '#ffc861', fn: '#ffd9a0', num: '#e8a3c0',
        string: '#b5c98a', ident: '#f7ede2', accent: '#ff9d4d', onAccent: '#1f1206',
        error: '#ff7566', warning: '#ffc861', ok: '#b5c98a'
    },
    {
        id: 'violet-signal', label: 'AI.duino Plus Violet Signal', type: 'dark',
        bg: '#191827', frame: '#100f1a', raised: '#26243a', line: '#322f4b', fg: '#dcd9ee', dim: '#9691b5', gutter: '#5b577a',
        comment: '#7c779c', keyword: '#c49bff', type_: '#7cc7ff', fn: '#8ee6c9', num: '#ffb38a',
        string: '#f2a7d0', ident: '#f0eefb', accent: '#b18cff', onAccent: '#150f26',
        error: '#ff7d92', warning: '#ffd280', ok: '#8ee6c9'
    },
    {
        id: 'bench-paper', label: 'AI.duino Plus Bench Paper', type: 'light',
        bg: '#fdfcfa', frame: '#efece4', raised: '#ebe8e0', line: '#d9d5ca', fg: '#33332f', dim: '#66645c', gutter: '#a09d92',
        comment: '#76746a', keyword: '#8b3a8f', type_: '#00686d', fn: '#1f5fa8', num: '#a34a00',
        string: '#3d6b1f', ident: '#26261f', accent: '#00797e', onAccent: '#ffffff',
        error: '#b3261e', warning: '#8a5a00', ok: '#3d6b1f'
    }
];

function colors(p) {
    const clear = p.bg + '00';
    return {
        'foreground': p.fg, 'descriptionForeground': p.dim, 'focusBorder': p.accent + '80', 'errorForeground': p.error,
        'icon.foreground': p.dim, 'widget.shadow': '#00000040', 'selection.background': p.accent + '40',
        'textLink.foreground': p.accent, 'textLink.activeForeground': p.accent,
        'textPreformat.foreground': p.string, 'textCodeBlock.background': p.raised,
        // Editor
        'editor.background': p.bg, 'editor.foreground': p.ident, 'editorCursor.foreground': p.accent,
        'editorLineNumber.foreground': p.gutter, 'editorLineNumber.activeForeground': p.fg,
        'editor.lineHighlightBackground': p.raised + '70', 'editor.lineHighlightBorder': clear,
        'editor.selectionBackground': p.accent + '38', 'editor.inactiveSelectionBackground': p.accent + '20',
        'editor.wordHighlightBackground': p.accent + '20', 'editor.wordHighlightStrongBackground': p.accent + '30',
        'editor.findMatchBackground': p.accent + '60', 'editor.findMatchHighlightBackground': p.accent + '30',
        'editorBracketMatch.background': p.accent + '25', 'editorBracketMatch.border': p.accent + '80',
        'editorIndentGuide.background': p.line, 'editorIndentGuide.activeBackground': p.gutter,
        'editorWhitespace.foreground': p.line, 'editorGhostText.foreground': p.dim,
        'editorError.foreground': p.error, 'editorWarning.foreground': p.warning, 'editorInfo.foreground': p.accent,
        'editorGutter.addedBackground': p.ok, 'editorGutter.modifiedBackground': p.accent, 'editorGutter.deletedBackground': p.error,
        'editorWidget.background': p.bg, 'editorWidget.border': p.line,
        'editorSuggestWidget.background': p.bg, 'editorSuggestWidget.border': p.line,
        'editorSuggestWidget.foreground': p.fg, 'editorSuggestWidget.selectedBackground': p.raised,
        'editorSuggestWidget.highlightForeground': p.accent,
        'editorHoverWidget.background': p.bg, 'editorHoverWidget.border': p.line,
        'editorOverviewRuler.border': clear, 'peekViewEditor.background': p.bg, 'peekViewResult.background': p.bg,
        'minimap.background': p.bg,
        // Frame: like the themes of Arduino, tabs without lines, the active one has the colour of the editor
        'titleBar.activeBackground': p.frame, 'titleBar.activeForeground': p.fg,
        'titleBar.inactiveBackground': p.frame, 'titleBar.inactiveForeground': p.dim,
        'activityBar.background': p.frame, 'activityBar.foreground': p.fg, 'activityBar.inactiveForeground': p.dim,
        'activityBar.border': p.frame, 'activityBar.activeBorder': p.accent,
        'activityBarBadge.background': p.accent, 'activityBarBadge.foreground': p.onAccent,
        'sideBar.background': p.frame, 'sideBar.foreground': p.fg, 'sideBar.border': p.frame,
        'sideBarTitle.foreground': p.fg, 'sideBarSectionHeader.background': p.frame, 'sideBarSectionHeader.foreground': p.fg,
        'editorGroup.border': p.frame, 'editorGroupHeader.tabsBackground': p.frame, 'editorGroupHeader.tabsBorder': clear,
        'tab.activeBackground': p.bg, 'tab.activeForeground': p.ident, 'tab.activeBorder': clear, 'tab.activeBorderTop': clear,
        'tab.unfocusedActiveBorder': clear, 'tab.unfocusedActiveForeground': p.ident, 'tab.unfocusedInactiveForeground': p.dim,
        'tab.inactiveBackground': p.frame, 'tab.inactiveForeground': p.dim, 'tab.border': p.frame, 'tab.hoverBackground': p.raised,
        'panel.background': p.bg, 'panel.border': p.line, 'panelTitle.activeForeground': p.fg,
        'panelTitle.activeBorder': clear, 'panelTitle.inactiveForeground': p.dim,
        'statusBar.background': p.frame, 'statusBar.foreground': p.fg, 'statusBar.border': p.frame,
        'statusBar.noFolderBackground': p.frame, 'statusBar.debuggingBackground': p.raised, 'statusBar.debuggingForeground': p.fg,
        'statusBar.offlineBackground': p.frame, 'statusBar.offlineForeground': p.fg,
        'statusBarItem.hoverBackground': p.raised,
        'statusBarItem.remoteBackground': p.frame, 'statusBarItem.remoteForeground': p.fg,
        // Controls
        'button.background': p.accent, 'button.foreground': p.onAccent, 'button.hoverBackground': p.accent + 'dd',
        'button.secondaryBackground': p.raised, 'button.secondaryForeground': p.fg,
        'secondaryButton.background': p.raised, 'secondaryButton.foreground': p.fg, 'secondaryButton.hoverBackground': p.line,
        'badge.background': p.accent, 'badge.foreground': p.onAccent, 'progressBar.background': p.accent,
        'input.background': p.raised, 'input.foreground': p.fg, 'input.border': p.line, 'input.placeholderForeground': p.dim,
        'inputOption.activeBorder': p.accent,
        'dropdown.background': p.raised, 'dropdown.foreground': p.fg, 'dropdown.border': p.line,
        'settings.headerForeground': p.fg, 'checkbox.background': p.raised, 'checkbox.border': p.gutter,
        'list.activeSelectionBackground': p.raised, 'list.activeSelectionForeground': p.fg,
        'list.inactiveSelectionBackground': p.raised, 'list.inactiveSelectionForeground': p.fg,
        'list.hoverBackground': p.raised + '99', 'list.focusBackground': p.raised, 'list.highlightForeground': p.accent,
        'menu.background': p.bg, 'menu.foreground': p.fg, 'menu.selectionBackground': p.raised, 'menu.selectionForeground': p.fg,
        'menu.border': p.line, 'menubar.selectionBackground': p.raised, 'menubar.selectionForeground': p.fg,
        'quickInput.background': p.bg, 'quickInput.foreground': p.fg, 'quickInputList.focusBackground': p.raised,
        'notifications.background': p.bg, 'notifications.foreground': p.fg, 'notifications.border': p.line,
        'notificationCenterHeader.background': p.raised,
        'scrollbar.shadow': clear, 'scrollbarSlider.background': p.gutter + '50',
        'scrollbarSlider.hoverBackground': p.gutter + '80', 'scrollbarSlider.activeBackground': p.gutter + 'a0',
        'terminal.background': p.bg, 'terminal.foreground': p.fg,
        // Arduino IDE
        'arduino.branding.primary': p.accent, 'arduino.branding.secondary': p.accent, 'arduino.foreground': p.raised,
        'arduino.output.background': p.bg, 'arduino.output.foreground': p.fg,
        'arduino.toolbar.button.background': p.accent, 'arduino.toolbar.button.hoverBackground': p.accent + 'cc',
        'arduino.toolbar.button.secondary.label': p.fg, 'arduino.toolbar.button.secondary.hoverBackground': p.raised,
        'arduino.toolbar.toggleBackground': p.fg,
        'arduino.toolbar.dropdown.background': p.raised, 'arduino.toolbar.dropdown.border': p.line,
        'arduino.toolbar.dropdown.borderActive': p.accent, 'arduino.toolbar.dropdown.iconSelected': p.accent,
        'arduino.toolbar.dropdown.label': p.fg, 'arduino.toolbar.dropdown.option.backgroundHover': p.line,
        'arduino.toolbar.dropdown.option.backgroundSelected': p.raised
    };
}

function tokenColors(p) {
    const rule = (scope, foreground, fontStyle) => ({ scope, settings: fontStyle ? { foreground, fontStyle } : { foreground } });
    return [
        { settings: { foreground: p.ident, background: p.bg } },
        rule(['comment', 'punctuation.definition.comment'], p.comment),
        rule(['keyword', 'storage', 'keyword.control', 'keyword.operator', 'variable.language'], p.keyword),
        rule(['punctuation'], p.fg),
        rule(['string', 'punctuation.definition.string'], p.string),
        rule(['constant.numeric', 'constant.language', 'constant.other', 'support.constant', 'constant.character'], p.num),
        rule(['entity.name.type', 'support.type', 'support.class'], p.type_),
        rule(['entity.name.function', 'support.function', 'meta.function-call entity.name.function'], p.fn),
        rule(['variable', 'meta.initialization'], p.ident),
        rule(['invalid'], p.error)
    ];
}

function semanticTokenColors(p) {
    return {
        variable: p.ident, parameter: p.ident, property: p.ident, class: p.type_, type: p.type_, enum: p.type_,
        function: p.fn, method: p.fn, macro: p.num, enumMember: p.num, comment: p.comment
    };
}

const packageFile = path.join(__dirname, '..', 'package.json');
const manifest = JSON.parse(fs.readFileSync(packageFile, 'utf8'));
manifest.contributes.themes = PALETTES.map(p => {
    const file = `${p.id}-color-theme.json`;
    fs.writeFileSync(path.join(__dirname, file), JSON.stringify({
        name: p.label, type: p.type, semanticHighlighting: true,
        colors: colors(p), semanticTokenColors: semanticTokenColors(p), tokenColors: tokenColors(p)
    }, null, 2) + '\n');
    return { id: `aiduino-${p.id}`, label: p.label, uiTheme: p.type === 'light' ? 'vs' : 'vs-dark', path: `./themes/${file}` };
});
fs.writeFileSync(packageFile, JSON.stringify(manifest, null, 2) + '\n');
console.log(`${PALETTES.length} themes written`);
