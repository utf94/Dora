const ImportPatterns = [
  /import\s+[^'"]*?from\s+['"]([^'"]+)['"]/g,
  /import\s*['"]([^'"]+)['"]/g,
  /export\s+[^'"]*?from\s+['"]([^'"]+)['"]/g,
  /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
];

function lineForIndex(source, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) {
    if (source[i] === "\n") {
      line += 1;
    }
  }
  return line;
}

export function parseImportSpecifiers(source) {
  const imports = [];
  for (const pattern of ImportPatterns) {
    pattern.lastIndex = 0;
    let match = pattern.exec(source);
    while (match) {
      imports.push({
        specifier: match[1],
        line: lineForIndex(source, match.index),
      });
      match = pattern.exec(source);
    }
  }
  return imports;
}
