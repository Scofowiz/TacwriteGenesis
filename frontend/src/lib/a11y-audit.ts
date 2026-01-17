/**
 * WCAG 2.1 AA Compliance Audit Utilities - T220
 * 
 * Automated accessibility testing and audit helpers.
 */

import { HTMLAttributes } from 'react';

/**
 * WCAG 2.1 AA Checklist
 * 
 * Key requirements for Level AA compliance:
 * 
 * 1. Perceivable
 *    - 1.1.1 Non-text content has text alternatives
 *    - 1.3.1 Information and relationships are programmatically determinable
 *    - 1.4.3 Contrast ratio at least 4.5:1 (3:1 for large text)
 *    - 1.4.4 Text can be resized up to 200% without loss
 *    - 1.4.10 Content reflows at 320px without horizontal scroll
 *    - 1.4.11 Non-text contrast at least 3:1
 * 
 * 2. Operable
 *    - 2.1.1 All functionality available via keyboard
 *    - 2.1.2 No keyboard traps
 *    - 2.4.3 Focus order is logical
 *    - 2.4.6 Headings and labels are descriptive
 *    - 2.4.7 Focus is visible
 * 
 * 3. Understandable
 *    - 3.1.1 Language of page is identified
 *    - 3.2.3 Navigation is consistent
 *    - 3.3.1 Input errors are identified
 *    - 3.3.2 Labels or instructions are provided
 * 
 * 4. Robust
 *    - 4.1.1 No major HTML errors
 *    - 4.1.2 Name, role, value for UI components
 */

// Color contrast checker
export function getContrastRatio(color1: string, color2: string): number {
  const lum1 = getLuminance(hexToRgb(color1));
  const lum2 = getLuminance(hexToRgb(color2));
  
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  
  return (lighter + 0.05) / (darker + 0.05);
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  return {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  };
}

function getLuminance({ r, g, b }: { r: number; g: number; b: number }): number {
  const [rs, gs, bs] = [r, g, b].map(c => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export function meetsContrastRequirement(
  foreground: string,
  background: string,
  level: 'AA' | 'AAA' = 'AA',
  isLargeText: boolean = false
): boolean {
  const ratio = getContrastRatio(foreground, background);
  
  if (level === 'AAA') {
    return isLargeText ? ratio >= 4.5 : ratio >= 7;
  }
  // Level AA
  return isLargeText ? ratio >= 3 : ratio >= 4.5;
}

// Audit checks
export interface A11yIssue {
  type: 'error' | 'warning';
  rule: string;
  element: string;
  message: string;
  wcag: string;
}

export function runA11yAudit(container: HTMLElement): A11yIssue[] {
  const issues: A11yIssue[] = [];
  
  // Check images without alt
  container.querySelectorAll('img').forEach(img => {
    if (!img.hasAttribute('alt')) {
      issues.push({
        type: 'error',
        rule: 'img-alt',
        element: img.outerHTML.substring(0, 100),
        message: 'Image missing alt attribute',
        wcag: '1.1.1'
      });
    }
  });
  
  // Check buttons without accessible name
  container.querySelectorAll('button').forEach(button => {
    if (!button.textContent?.trim() && 
        !button.getAttribute('aria-label') && 
        !button.getAttribute('aria-labelledby')) {
      issues.push({
        type: 'error',
        rule: 'button-name',
        element: button.outerHTML.substring(0, 100),
        message: 'Button missing accessible name',
        wcag: '4.1.2'
      });
    }
  });
  
  // Check links without accessible name
  container.querySelectorAll('a').forEach(link => {
    if (!link.textContent?.trim() && 
        !link.getAttribute('aria-label') && 
        !link.getAttribute('aria-labelledby')) {
      issues.push({
        type: 'error',
        rule: 'link-name',
        element: link.outerHTML.substring(0, 100),
        message: 'Link missing accessible name',
        wcag: '4.1.2'
      });
    }
  });
  
  // Check form inputs without labels
  container.querySelectorAll('input, select, textarea').forEach(input => {
    const id = input.getAttribute('id');
    const hasLabel = id && container.querySelector(`label[for="${id}"]`);
    const hasAriaLabel = input.getAttribute('aria-label');
    const hasAriaLabelledby = input.getAttribute('aria-labelledby');
    
    if (!hasLabel && !hasAriaLabel && !hasAriaLabelledby) {
      issues.push({
        type: 'error',
        rule: 'input-label',
        element: input.outerHTML.substring(0, 100),
        message: 'Form input missing label',
        wcag: '3.3.2'
      });
    }
  });
  
  // Check heading hierarchy
  const headings = Array.from(container.querySelectorAll('h1, h2, h3, h4, h5, h6'));
  let previousLevel = 0;
  
  headings.forEach(heading => {
    const level = parseInt(heading.tagName[1]);
    
    if (level > previousLevel + 1 && previousLevel !== 0) {
      issues.push({
        type: 'warning',
        rule: 'heading-order',
        element: heading.outerHTML.substring(0, 100),
        message: `Heading level skipped (h${previousLevel} -> h${level})`,
        wcag: '1.3.1'
      });
    }
    
    previousLevel = level;
  });
  
  // Check tabindex > 0
  container.querySelectorAll('[tabindex]').forEach(el => {
    const tabindex = parseInt(el.getAttribute('tabindex') || '0');
    if (tabindex > 0) {
      issues.push({
        type: 'warning',
        rule: 'tabindex-positive',
        element: el.outerHTML.substring(0, 100),
        message: 'Avoid positive tabindex values',
        wcag: '2.4.3'
      });
    }
  });
  
  // Check for missing lang on html
  if (!document.documentElement.hasAttribute('lang')) {
    issues.push({
      type: 'error',
      rule: 'html-lang',
      element: '<html>',
      message: 'HTML element missing lang attribute',
      wcag: '3.1.1'
    });
  }
  
  // Check for focus visibility
  const focusableElements = container.querySelectorAll(
    'a, button, input, select, textarea, [tabindex="0"]'
  );
  
  // This check requires visual inspection, add warning
  if (focusableElements.length > 0) {
    issues.push({
      type: 'warning',
      rule: 'focus-visible',
      element: 'Multiple focusable elements',
      message: 'Verify all focusable elements have visible focus indicators',
      wcag: '2.4.7'
    });
  }
  
  return issues;
}

// Accessible props helpers
export function getAriaProps(
  role: string,
  options: {
    label?: string;
    labelledBy?: string;
    describedBy?: string;
    expanded?: boolean;
    selected?: boolean;
    checked?: boolean | 'mixed';
    disabled?: boolean;
    hidden?: boolean;
    live?: 'polite' | 'assertive' | 'off';
    atomic?: boolean;
    busy?: boolean;
    controls?: string;
    owns?: string;
    hasPopup?: boolean | 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog';
    level?: number;
    valueNow?: number;
    valueMin?: number;
    valueMax?: number;
    valueText?: string;
  } = {}
): Record<string, string | boolean | number | undefined> {
  const props: Record<string, string | boolean | number | undefined> = {
    role
  };
  
  if (options.label) props['aria-label'] = options.label;
  if (options.labelledBy) props['aria-labelledby'] = options.labelledBy;
  if (options.describedBy) props['aria-describedby'] = options.describedBy;
  if (options.expanded !== undefined) props['aria-expanded'] = options.expanded;
  if (options.selected !== undefined) props['aria-selected'] = options.selected;
  if (options.checked !== undefined) props['aria-checked'] = options.checked;
  if (options.disabled !== undefined) props['aria-disabled'] = options.disabled;
  if (options.hidden !== undefined) props['aria-hidden'] = options.hidden;
  if (options.live) props['aria-live'] = options.live;
  if (options.atomic !== undefined) props['aria-atomic'] = options.atomic;
  if (options.busy !== undefined) props['aria-busy'] = options.busy;
  if (options.controls) props['aria-controls'] = options.controls;
  if (options.owns) props['aria-owns'] = options.owns;
  if (options.hasPopup !== undefined) props['aria-haspopup'] = options.hasPopup;
  if (options.level !== undefined) props['aria-level'] = options.level;
  if (options.valueNow !== undefined) props['aria-valuenow'] = options.valueNow;
  if (options.valueMin !== undefined) props['aria-valuemin'] = options.valueMin;
  if (options.valueMax !== undefined) props['aria-valuemax'] = options.valueMax;
  if (options.valueText) props['aria-valuetext'] = options.valueText;
  
  return props;
}

// Common ARIA patterns
export const ariaPatterns = {
  button: (label: string, expanded?: boolean): HTMLAttributes<HTMLButtonElement> => ({
    role: 'button',
    'aria-label': label,
    ...(expanded !== undefined && { 'aria-expanded': expanded })
  }),
  
  menuButton: (label: string, expanded: boolean, menuId: string) => ({
    role: 'button',
    'aria-label': label,
    'aria-haspopup': 'menu' as const,
    'aria-expanded': expanded,
    'aria-controls': menuId
  }),
  
  tab: (label: string, selected: boolean, panelId: string) => ({
    role: 'tab',
    'aria-label': label,
    'aria-selected': selected,
    'aria-controls': panelId,
    tabIndex: selected ? 0 : -1
  }),
  
  tabPanel: (tabId: string, hidden: boolean) => ({
    role: 'tabpanel',
    'aria-labelledby': tabId,
    hidden,
    tabIndex: 0
  }),
  
  dialog: (labelId: string, descriptionId?: string) => ({
    role: 'dialog',
    'aria-modal': true,
    'aria-labelledby': labelId,
    ...(descriptionId && { 'aria-describedby': descriptionId })
  }),
  
  alert: (type: 'polite' | 'assertive' = 'polite') => ({
    role: type === 'assertive' ? 'alert' : 'status',
    'aria-live': type,
    'aria-atomic': true
  }),
  
  progressbar: (value: number, min: number = 0, max: number = 100, label?: string) => ({
    role: 'progressbar',
    'aria-valuenow': value,
    'aria-valuemin': min,
    'aria-valuemax': max,
    ...(label && { 'aria-label': label })
  }),
  
  textField: (label: string, required?: boolean, invalid?: boolean, errorId?: string) => ({
    'aria-label': label,
    ...(required && { 'aria-required': true }),
    ...(invalid && { 'aria-invalid': true }),
    ...(errorId && invalid && { 'aria-describedby': errorId })
  })
};

// Report generator
export function generateA11yReport(issues: A11yIssue[]): string {
  const errors = issues.filter(i => i.type === 'error');
  const warnings = issues.filter(i => i.type === 'warning');
  
  let report = `# Accessibility Audit Report\n\n`;
  report += `Generated: ${new Date().toISOString()}\n\n`;
  report += `## Summary\n\n`;
  report += `- **Errors:** ${errors.length}\n`;
  report += `- **Warnings:** ${warnings.length}\n\n`;
  
  if (errors.length > 0) {
    report += `## Errors\n\n`;
    errors.forEach((issue, i) => {
      report += `### ${i + 1}. ${issue.rule} (WCAG ${issue.wcag})\n\n`;
      report += `**Message:** ${issue.message}\n\n`;
      report += `**Element:** \`${issue.element}\`\n\n`;
    });
  }
  
  if (warnings.length > 0) {
    report += `## Warnings\n\n`;
    warnings.forEach((issue, i) => {
      report += `### ${i + 1}. ${issue.rule} (WCAG ${issue.wcag})\n\n`;
      report += `**Message:** ${issue.message}\n\n`;
      report += `**Element:** \`${issue.element}\`\n\n`;
    });
  }
  
  if (errors.length === 0 && warnings.length === 0) {
    report += `## Result\n\n`;
    report += `✅ No accessibility issues detected.\n`;
  }
  
  return report;
}

export default {
  getContrastRatio,
  meetsContrastRequirement,
  runA11yAudit,
  getAriaProps,
  ariaPatterns,
  generateA11yReport
};
