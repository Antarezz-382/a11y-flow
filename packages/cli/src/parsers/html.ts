import { parse } from 'parse5';
import type { DefaultTreeAdapterMap } from 'parse5';
import { parseStyleDeclarations } from '@a11y-flow/core';
import { emptyElement } from '../model.js';
import type { ParsedDocument, SourceElement } from '../model.js';

type P5Node = DefaultTreeAdapterMap['node'];
type P5Element = DefaultTreeAdapterMap['element'];
type P5Parent = DefaultTreeAdapterMap['parentNode'];

function isElement(node: P5Node): node is P5Element {
  return !node.nodeName.startsWith('#');
}

function collectText(node: P5Node): string {
  if (node.nodeName === '#text') {
    return (node as DefaultTreeAdapterMap['textNode']).value;
  }
  if (node.nodeName === 'script' || node.nodeName === 'style') return '';
  if ('childNodes' in node) {
    return (node as P5Parent).childNodes.map(collectText).join('');
  }
  return '';
}

export function parseHtml(source: string, file: string): ParsedDocument {
  const document = parse(source, { sourceCodeLocationInfo: true });
  const elements: SourceElement[] = [];

  function convert(node: P5Element, parent: SourceElement | null): SourceElement {
    const tag = node.tagName.toLowerCase();
    const loc = node.sourceCodeLocation;
    const el = emptyElement(tag, loc?.startLine ?? 1, loc?.startCol ?? 1);
    el.parent = parent;

    if (loc?.startTag) {
      el.openTag = source.slice(loc.startTag.startOffset, loc.startTag.endOffset);
      el.source = loc.endTag
        ? source.slice(loc.startTag.startOffset, loc.endTag.endOffset)
        : el.openTag;
    }

    for (const attr of node.attrs) {
      el.attrs.set(attr.name.toLowerCase(), { value: attr.value, dynamic: false });
    }

    const style = el.attrs.get('style');
    if (style?.value) {
      const decls = parseStyleDeclarations(style.value);
      if (decls.color) el.styleProps.set('color', decls.color);
      if (decls.backgroundColor) el.styleProps.set('background-color', decls.backgroundColor);
      if (decls.fontSize) el.styleProps.set('font-size', decls.fontSize);
      if (decls.fontWeight) el.styleProps.set('font-weight', decls.fontWeight);
    }

    el.text = node.childNodes.map(collectText).join('');

    for (const child of node.childNodes) {
      if (isElement(child)) {
        const childEl = convert(child, el);
        el.children.push(childEl);
      }
    }

    elements.push(el);
    return el;
  }

  function walk(node: P5Node): void {
    if (isElement(node)) {
      convert(node, null);
      return;
    }
    if ('childNodes' in node) {
      for (const child of node.childNodes) walk(child);
    }
  }

  walk(document);
  return { file, kind: 'html', elements };
}
