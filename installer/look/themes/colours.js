/*
 * AI.duino Plus - Colours of a theme for Arduino IDE (Apache License 2.0)
 * A manifest names about 20 colours. Here they become the few hundred names that the IDE knows.
 */
(() => {
    'use strict';
    const CLEAR = '#00000000';
    window.AIduinoColours = {
        window({ colors: c, syntax: s, more = {} }) {
            const a = (color, part) => color.slice(0, 7) + Math.round(part * 255).toString(16).padStart(2, '0');
            return {
                'foreground': c.text, 'descriptionForeground': c.dim, 'focusBorder': a(c.accent, .7), 'errorForeground': c.error, 'icon.foreground': c.dim, 'widget.shadow': '#00000055', 'selection.background': a(c.accent, .35), 'sash.hoverBorder': c.accent,
                'textLink.foreground': c.link ?? c.accent, 'textLink.activeForeground': c.link ?? c.accent, 'textPreformat.foreground': c.text, 'textCodeBlock.background': c.raised,
                'editor.background': c.editor, 'editor.foreground': s.text, 'editorCursor.foreground': c.caret ?? c.accent, 'editorCursor.background': c.editor,
                'editorLineNumber.foreground': c.lines, 'editorLineNumber.activeForeground': c.accent, 'editor.lineHighlightBackground': CLEAR, 'editor.lineHighlightBorder': CLEAR,
                'editor.selectionBackground': c.selection ?? a(c.accent, .3), 'editor.inactiveSelectionBackground': a(c.selection ?? c.accent, .18), 'editor.selectionHighlightBackground': a(c.accent, .14),
                'editor.wordHighlightBackground': a(c.accent, .14), 'editor.wordHighlightStrongBackground': a(c.accent, .22), 'editor.findMatchBackground': a(c.accent, .45), 'editor.findMatchHighlightBackground': a(c.accent, .22),
                'editorBracketMatch.background': a(c.accent, .18), 'editorBracketMatch.border': a(c.accent, .7), 'editorIndentGuide.background': c.line, 'editorIndentGuide.activeBackground': c.lines, 'editorWhitespace.foreground': c.line, 'editorGhostText.foreground': c.dim,
                'editorError.foreground': c.error, 'editorWarning.foreground': c.warning, 'editorInfo.foreground': c.accent, 'editorGutter.addedBackground': c.ok, 'editorGutter.modifiedBackground': c.accent, 'editorGutter.deletedBackground': c.error,
                'editorWidget.background': c.popup ?? c.frame, 'editorWidget.border': c.line, 'editorWidget.foreground': c.text, 'editorSuggestWidget.background': c.popup ?? c.frame, 'editorSuggestWidget.border': c.line, 'editorSuggestWidget.foreground': c.text,
                'editorSuggestWidget.selectedBackground': c.raised, 'editorSuggestWidget.selectedForeground': c.selected ?? c.text, 'editorSuggestWidget.highlightForeground': c.accent, 'editorSuggestWidget.focusHighlightForeground': c.selectedHint ?? c.accent,
                'editorHoverWidget.background': c.popup ?? c.frame, 'editorHoverWidget.border': c.line, 'editorOverviewRuler.border': CLEAR, 'editorOverviewRuler.errorForeground': c.error, 'editorOverviewRuler.warningForeground': c.warning,
                'minimap.background': CLEAR, 'minimapSlider.background': a(c.accent, .12), 'minimapSlider.hoverBackground': a(c.accent, .2), 'minimapSlider.activeBackground': a(c.accent, .28),
                'scrollbar.shadow': CLEAR, 'scrollbarSlider.background': a(c.dim, .3), 'scrollbarSlider.hoverBackground': a(c.dim, .5), 'scrollbarSlider.activeBackground': a(c.accent, .6),
                'editorGroup.border': c.line, 'editorGroupHeader.tabsBackground': c.frame, 'editorGroupHeader.tabsBorder': CLEAR, 'editorGroup.dropBackground': a(c.accent, .2),
                'tab.activeBackground': c.editor, 'tab.activeForeground': c.text, 'tab.activeBorderTop': CLEAR, 'tab.activeBorder': CLEAR, 'tab.border': CLEAR, 'tab.inactiveBackground': c.frame, 'tab.inactiveForeground': c.dim, 'tab.unfocusedActiveForeground': c.text, 'tab.unfocusedInactiveForeground': c.dim,
                'activityBar.background': c.frame, 'activityBar.foreground': c.text, 'activityBar.inactiveForeground': c.dim, 'activityBar.border': CLEAR, 'activityBar.activeBorder': c.accent, 'activityBarBadge.background': c.accent, 'activityBarBadge.foreground': c.onAccent, 'badge.background': c.accent, 'badge.foreground': c.onAccent,
                'sideBar.background': c.panel ?? c.frame, 'sideBar.foreground': c.text, 'sideBar.border': CLEAR, 'sideBarTitle.foreground': c.text, 'sideBarSectionHeader.background': c.panel ?? c.frame, 'sideBarSectionHeader.foreground': c.text, 'sideBarSectionHeader.border': c.line,
                'panel.background': c.terminal ?? c.editor, 'panel.border': CLEAR, 'panelTitle.activeForeground': c.text, 'panelTitle.activeBorder': c.accent, 'panelTitle.inactiveForeground': c.dim, 'panelInput.border': c.line,
                'terminal.background': c.terminal ?? c.editor, 'terminal.foreground': c.terminalText ?? c.text, 'statusBar.background': c.frame, 'statusBar.foreground': c.status ?? c.dim, 'statusBar.border': CLEAR, 'statusBar.offlineBackground': c.frame, 'statusBar.offlineForeground': c.status ?? c.dim, 'statusBar.noFolderBackground': c.frame, 'statusBarItem.hoverBackground': a(c.accent, .16),
                'list.activeSelectionBackground': c.raised, 'list.activeSelectionForeground': c.selected ?? c.text, 'list.inactiveSelectionBackground': a(c.raised, .8), 'list.inactiveSelectionForeground': c.selected ?? c.text, 'list.hoverBackground': a(c.accent, .12), 'list.focusBackground': c.raised, 'list.focusForeground': c.selected ?? c.text, 'list.highlightForeground': c.accent, 'list.errorForeground': c.error, 'list.warningForeground': c.warning,
                'input.background': c.input ?? c.editor, 'input.foreground': c.text, 'input.border': c.line, 'input.placeholderForeground': c.dim, 'inputOption.activeBackground': a(c.accent, .3), 'inputOption.activeBorder': c.accent, 'inputValidation.errorBackground': c.popup ?? c.frame, 'inputValidation.errorBorder': c.error,
                'dropdown.background': c.input ?? c.editor, 'dropdown.foreground': c.text, 'dropdown.border': c.line, 'checkbox.background': c.input ?? c.editor, 'checkbox.border': c.line, 'checkbox.foreground': c.text,
                'button.background': c.accent, 'button.foreground': c.onAccent, 'button.hoverBackground': c.accentHover ?? c.accent, 'secondaryButton.background': c.raised, 'secondaryButton.foreground': c.selected ?? c.text, 'button.secondaryBackground': c.raised, 'button.secondaryForeground': c.selected ?? c.text,
                'menu.background': c.popup ?? c.frame, 'menu.foreground': c.text, 'menu.selectionBackground': c.raised, 'menu.selectionForeground': c.selected ?? c.text, 'menu.separatorBackground': c.line, 'menu.border': c.line, 'quickInput.background': c.popup ?? c.frame, 'quickInput.foreground': c.text,
                'notifications.background': c.popup ?? c.frame, 'notifications.foreground': c.text, 'notifications.border': c.line, 'notificationsInfoIcon.foreground': c.accent, 'notificationsWarningIcon.foreground': c.warning, 'notificationsErrorIcon.foreground': c.error, 'progressBar.background': c.accent,
                'toolbar.hoverBackground': a(c.accent, .16), 'widget.border': c.line,
                // Names that only Arduino IDE has
                'arduino.toolbar.button.background': c.accent, 'arduino.toolbar.button.hoverBackground': c.accentHover ?? c.accent, 'arduino.toolbar.button.secondary.background': c.frame, 'arduino.toolbar.button.secondary.hoverBackground': c.raised, 'arduino.toolbar.dropdown.background': c.input ?? c.frame, 'arduino.toolbar.dropdown.border': c.line, 'arduino.toolbar.dropdown.borderActive': c.accent, 'arduino.toolbar.dropdown.label': c.text, 'arduino.toolbar.dropdown.iconSelected': c.accent, 'arduino.toolbar.dropdown.option.backgroundHover': a(c.accent, .16), 'arduino.toolbar.dropdown.option.backgroundSelected': c.raised, 'arduino.toolbar.toggleBackground': c.raised, 'arduino.foreground': c.accent, 'arduino.output.foreground': c.terminalText ?? c.text, 'arduino.output.background': c.terminal ?? c.editor,
                'titleBar.activeBackground': c.frame, 'titleBar.activeForeground': c.text, 'titleBar.inactiveBackground': c.frame, 'titleBar.inactiveForeground': c.dim, 'titleBar.border': CLEAR, 'menubar.selectionBackground': c.raised, 'menubar.selectionForeground': c.selected ?? c.text,
                'arduino.toolbar.button.secondary.label': c.text, 'arduino.branding.primary': c.accent, 'arduino.branding.secondary': c.accent, 'tab.hoverBackground': a(c.accent, .12), 'secondaryButton.hoverBackground': c.line, 'statusBar.debuggingBackground': c.raised, 'statusBar.debuggingForeground': c.selected ?? c.text, 'notificationCenterHeader.background': c.popup ?? c.frame, 'settings.headerForeground': c.text, 'peekViewEditor.background': c.editor, 'peekViewResult.background': c.popup ?? c.frame, 'quickInputList.focusBackground': c.raised, 'quickInputList.focusForeground': c.selected ?? c.text,
                ...more
            };
        },
        code({ syntax: s, rules = [] }) {
            const rule = (scope, value) => { const [foreground, ...style] = value.split(' '); return { scope, settings: { foreground, fontStyle: style.join(' ') } }; };
            return [
                { settings: { foreground: s.text } },
                rule(['comment', 'punctuation.definition.comment'], s.comment),
                rule(['keyword', 'storage', 'storage.modifier', 'keyword.control', 'keyword.operator.new', 'keyword.operator.sizeof', 'constant.language'], s.keyword),
                rule(['storage.type', 'entity.name.type', 'support.type', 'support.class', 'entity.name.class'], s.type),
                rule(['entity.name.function', 'support.function', 'meta.function-call entity.name.function'], s.call),
                rule(['string', 'string.quoted', 'punctuation.definition.string'], s.string), rule(['constant.numeric', 'constant.character', 'constant.character.escape', 'constant.other', 'keyword.other.unit'], s.number),
                rule(['keyword.control.directive', 'meta.preprocessor', 'punctuation.definition.directive', 'entity.name.function.preprocessor'], s.macro ?? s.keyword),
                rule(['keyword.operator', 'punctuation', 'meta.brace'], s.mark ?? s.text), rule(['variable', 'variable.other', 'meta.definition.variable'], s.name ?? s.text), rule(['variable.parameter'], s.parameter ?? s.name ?? s.text),
                rule(['invalid', 'invalid.illegal'], s.wrong ?? s.keyword), ...rules
            ];
        }
    };
})();
