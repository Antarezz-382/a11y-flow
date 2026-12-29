import ts from 'typescript';
import { emptyElement } from '../model.js';
import type { AttrValue, ParsedDocument, SourceElement } from '../model.js';

const STYLE_PROP_MAP: Record<string, string> = {
  color: 'color',
  backgroundColor: 'background-color',
  background: 'background-color',
  fontSize: 'font-size',
  fontWeight: 'font-weight',
};

function readAttr(attr: ts.JsxAttribute): AttrValue | null {
  const init = attr.initializer;
  if (!init) return { value: null, dynamic: false };
  if (ts.isStringLiteral(init)) return { value: init.text, dynamic: false };
  if (ts.isJsxExpression(init)) {
    const expr = init.expression;
    if (!expr) return null;
    if (ts.isStringLiteralLike(expr)) return { value: expr.text, dynamic: false };
    if (expr.kind === ts.SyntaxKind.NullKeyword) return null;
    if (ts.isIdentifier(expr) && expr.text === 'undefined') return null;
    return { value: null, dynamic: true };
  }
  return { value: null, dynamic: true };
}

function readStyleObject(attr: ts.JsxAttribute, el: SourceElement): void {
  const init = attr.initializer;
  if (!init || !ts.isJsxExpression(init) || !init.expression) return;
  if (!ts.isObjectLiteralExpression(init.expression)) return;
  for (const prop of init.expression.properties) {
    if (!ts.isPropertyAssignment(prop)) continue;
    const key = ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name)
      ? prop.name.text
      : null;
    const cssProp = key ? STYLE_PROP_MAP[key] : undefined;
    if (!cssProp) continue;
    if (ts.isStringLiteralLike(prop.initializer)) {
      el.styleProps.set(cssProp, prop.initializer.text);
    }
  }
}

export function parseJsx(source: string, file: string): ParsedDocument {
  const scriptKind = file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.JSX;
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, scriptKind);
  const elements: SourceElement[] = [];

  function convert(
    node: ts.JsxElement | ts.JsxSelfClosingElement,
    parent: SourceElement | null,
  ): SourceElement {
    const opening = ts.isJsxElement(node) ? node.openingElement : node;
    const tag = opening.tagName.getText(sf);
    const pos = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    const el = emptyElement(tag, pos.line + 1, pos.character + 1);
    el.parent = parent;
    el.openTag = opening.getText(sf);
    el.source = node.getText(sf);

    for (const prop of opening.attributes.properties) {
      if (ts.isJsxSpreadAttribute(prop)) {
        el.hasSpread = true;
        continue;
      }
      const name = prop.name.getText(sf).toLowerCase();
      const value = readAttr(prop);
      if (value) el.attrs.set(name, value);
      if (name === 'style') readStyleObject(prop, el);
    }

    if (ts.isJsxElement(node)) {
      for (const child of node.children) {
        walkChild(child, el);
      }
    }

    elements.push(el);
    return el;
  }

  function walkChild(node: ts.Node, el: SourceElement): void {
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      el.children.push(convert(node, el));
      return;
    }
    if (ts.isJsxText(node)) {
      el.text += node.text;
      return;
    }
    if (ts.isJsxFragment(node)) {
      for (const child of node.children) walkChild(child, el);
      return;
    }
    if (ts.isJsxExpression(node) && node.expression) {
      if (ts.isStringLiteralLike(node.expression)) {
        el.text += node.expression.text;
        return;
      }
      walkChild(node.expression, el);
      return;
    }
    node.forEachChild((child) => walkChild(child, el));
  }

  function visit(node: ts.Node): void {
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      convert(node, null);
      return;
    }
    node.forEachChild(visit);
  }

  visit(sf);

  for (const el of elements) {
    for (const child of el.children) {
      el.text += child.text;
    }
  }

  return { file, kind: 'jsx', elements };
}
