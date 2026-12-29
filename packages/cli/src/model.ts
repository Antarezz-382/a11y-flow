export interface AttrValue {
  value: string | null;
  dynamic: boolean;
}

export interface SourceElement {
  tag: string;
  attrs: Map<string, AttrValue>;
  hasSpread: boolean;
  text: string;
  children: SourceElement[];
  parent: SourceElement | null;
  line: number;
  column: number;
  openTag: string;
  source: string;
  styleProps: Map<string, string>;
}

export interface ParsedDocument {
  file: string;
  kind: 'html' | 'jsx';
  elements: SourceElement[];
}

export function emptyElement(tag: string, line = 1, column = 1): SourceElement {
  return {
    tag,
    attrs: new Map(),
    hasSpread: false,
    text: '',
    children: [],
    parent: null,
    line,
    column,
    openTag: `<${tag}>`,
    source: `<${tag}>`,
    styleProps: new Map(),
  };
}
