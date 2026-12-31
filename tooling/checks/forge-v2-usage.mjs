import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { UI_PACKAGES, isFrom } from './design-system-packages.mjs';

// V1 components for which forge-ui 1.3.0 ships a V2 equivalent.
export const REPLACED = {
  Alert: 'AlertV2',
  Badge: 'BadgeV2',
  Button: 'ButtonV2',
  Card: 'CardV2',
  Checkbox: 'CheckboxV2',
  Dialog: 'DialogV2',
  ErrorState: 'FeedbackStateV2',
  FormField: 'FormFieldV2',
  Input: 'TextInputV2',
  LoadingState: 'FeedbackStateV2',
  Popover: 'PopoverV2',
  Progress: 'ProgressV2',
  Select: 'SelectV2',
  Skeleton: 'SkeletonV2',
  StatusChip: 'BadgeV2',
  Switch: 'SwitchV2',
  Table: 'TableV2',
  Tabs: 'TabsV2',
  Textarea: 'TextareaV2',
  Tooltip: 'TooltipV2',
};

// These share the overlay layer stack (module state), so they must come from one module.
export const OVERLAY_UNIT = ['DialogV2', 'DropdownMenuV2', 'PopoverV2'];

// Debt that predates the guard covering these two. Remove entries as files move to V2; never add.
export const V1_DEBT = {
  FormField: [
    'features/capture/NewTaskPage.tsx',
    'features/inbox/OrganizeManyDialog.tsx',
    'features/organization/StorageSettings.tsx',
    'features/organization/WorkspaceManagementPage.tsx',
    'features/organization/WorkspaceSettingsPage.tsx',
    'features/planning/CreateEpicDrawer.tsx',
    'features/planning/planning-board/FeatureCreateDialog.tsx',
    'features/planning/planning-board/MobileEpicBoard.tsx',
    'features/planning/planning-board/MobileWorkItemBoard.tsx',
    'features/today/DueDateDialog.tsx',
    'features/today/OrganizeDialog.tsx',
    'features/transfer/TransferPage.tsx',
  ],
  Textarea: [
    'features/organization/WorkspaceManagementPage.tsx',
    'features/organization/WorkspaceSettingsPage.tsx',
    'features/planning/CreateEpicDrawer.tsx',
    'features/planning/detail/FeatureEditDialog.tsx',
    'features/planning/epic-detail/EpicEditDialog.tsx',
    'features/planning/epic-detail/WorkItemCreateDialog.tsx',
    'features/planning/planning-board/FeatureCreateDialog.tsx',
    'features/transfer/TransferPage.tsx',
  ],
};

/** Every binding a source file takes from the UI packages: `{ name, from }`; `*` is everything. */
export function uiBindings(source, filename = 'file.tsx') {
  const file = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true);
  const found = [];
  function visit(node) {
    const specifier =
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier
        ? node.moduleSpecifier.text
        : ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword
          ? node.arguments[0]?.text
          : undefined;
    if (specifier && isFrom(specifier, UI_PACKAGES)) {
      const clause = ts.isImportDeclaration(node) ? node.importClause : undefined;
      const bindings = ts.isExportDeclaration(node) ? node.exportClause : clause?.namedBindings;
      if (bindings?.elements)
        for (const element of bindings.elements)
          found.push({ name: (element.propertyName ?? element.name).text, from: specifier });
      else found.push({ name: '*', from: specifier });
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return found;
}

export function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'component-gallery' ? [] : sourceFiles(full);
    return /\.tsx?$/.test(entry.name) && !/\.test\./.test(entry.name) ? [full] : [];
  });
}

/** `files` is `[relativePath, source]` pairs of application source. */
export function usageIssues(files, debt = V1_DEBT) {
  const issues = [];
  const overlaySources = new Set();
  const used = new Set();
  for (const [file, source] of files) {
    for (const { name, from } of uiBindings(source, file)) {
      if (name === '*') issues.push(`${file}: import UI components by name, not all of ${from}`);
      if (OVERLAY_UNIT.includes(name)) overlaySources.add(from);
      if (!REPLACED[name]) continue;
      if (debt[name]?.includes(file)) used.add(`${name} ${file}`);
      else issues.push(`${file}: ${name} -> ${REPLACED[name]}`);
    }
  }
  if (overlaySources.size > 1)
    issues.push(`${OVERLAY_UNIT.join(', ')} must migrate together: ${[...overlaySources].sort()}`);
  for (const [name, listed] of Object.entries(debt))
    for (const file of listed)
      if (!used.has(`${name} ${file}`)) issues.push(`${file}: stale ${name} debt entry, remove it`);
  return issues;
}
