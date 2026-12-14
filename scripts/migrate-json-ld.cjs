const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const helperModule = '@/utils/serialize-json-ld';
const helperName = 'escapeJsonLd';

function isSerializedJson(node) {
  if (!ts.isCallExpression(node)) {
    return false;
  }
  const callee = node.expression;
  if (!ts.isPropertyAccessExpression(callee)) {
    return false;
  }
  if (ts.isIdentifier(callee.expression) && callee.expression.text === 'JSON' && callee.name.text === 'stringify') {
    return node.arguments.length > 0;
  }
  return callee.name.text === 'replace' && isSerializedJson(callee.expression);
}

function staticAttributeValue(attribute) {
  const initializer = attribute.initializer;
  if (initializer && ts.isStringLiteral(initializer)) {
    return initializer.text;
  }
  if (initializer && ts.isJsxExpression(initializer) && initializer.expression && ts.isStringLiteral(initializer.expression)) {
    return initializer.expression.text;
  }
  return undefined;
}

function serializedValue(attribute, sourceFile, filename) {
  const initializer = attribute.initializer;
  const object = initializer && ts.isJsxExpression(initializer) ? initializer.expression : undefined;
  const property = object && ts.isObjectLiteralExpression(object) && object.properties.length === 1 ? object.properties[0] : undefined;
  if (!property || !ts.isPropertyAssignment(property) || property.name.getText(sourceFile).replace(/^['"]|['"]$/g, '') !== '__html' || !isSerializedJson(property.initializer)) {
    throw new Error(`Unsupported JSON-LD serialization in ${filename}`);
  }
  return property.initializer.getText(sourceFile);
}

function existingHelperImport(sourceFile, filename) {
  const imports = sourceFile.statements.filter(statement => ts.isImportDeclaration(statement) && statement.moduleSpecifier.text === helperModule);
  if (!imports.length) {
    return undefined;
  }
  if (imports.length !== 1) {
    throw new Error(`Ambiguous helper imports in ${filename}`);
  }
  const clause = imports[0].importClause;
  const bindings = clause?.namedBindings;
  const valid = !clause?.isTypeOnly && bindings && ts.isNamedImports(bindings) && bindings.elements.some(element => !element.isTypeOnly && !element.propertyName && element.name.text === helperName);
  if (!valid) {
    throw new Error(`Unsupported helper import in ${filename}`);
  }
  return imports[0];
}

function isBindingIdentifier(node) {
  const parent = node.parent;
  return parent.name === node && (
    ts.isVariableDeclaration(parent) || ts.isParameter(parent) || ts.isBindingElement(parent) ||
    ts.isFunctionDeclaration(parent) || ts.isFunctionExpression(parent) ||
    ts.isClassDeclaration(parent) || ts.isClassExpression(parent) ||
    ts.isImportSpecifier(parent) || ts.isImportClause(parent) || ts.isNamespaceImport(parent) ||
    ts.isImportEqualsDeclaration(parent) || ts.isEnumDeclaration(parent) || ts.isModuleDeclaration(parent)
  );
}

function validateAttributes(attributes, types, dangerous, filename) {
  if (types.length !== 1 || dangerous.length !== 1 || attributes.some(ts.isJsxSpreadAttribute)) {
    throw new Error(`Ambiguous JSON-LD attributes in ${filename}`);
  }
  if (attributes.at(-1) !== dangerous[0]) {
    throw new Error(`JSON-LD serialization must be the last attribute in ${filename}`);
  }
  if (attributes.some(attribute => ts.isJsxAttribute(attribute) && attribute.name.text === 'children')) {
    throw new Error(`JSON-LD already has an explicit children attribute in ${filename}`);
  }
}

function transformSource(source, filename = 'page.tsx') {
  const sourceFile = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  if (sourceFile.parseDiagnostics.length) {
    throw new Error(`Refusing to change a file with syntax errors: ${filename}`);
  }
  const replacements = [];
  let convertedScripts = 0;

  function visit(node) {
    const selfClosing = ts.isJsxSelfClosingElement(node);
    if (selfClosing || ts.isJsxElement(node)) {
      const opening = selfClosing ? node : node.openingElement;
      if (ts.isIdentifier(opening.tagName) && opening.tagName.text === 'script') {
        const attributes = opening.attributes.properties;
        const types = attributes.filter(attribute => ts.isJsxAttribute(attribute) && attribute.name.text === 'type');
        const dangerous = attributes.filter(attribute => ts.isJsxAttribute(attribute) && attribute.name.text === 'dangerouslySetInnerHTML');
        if (types.some(attribute => staticAttributeValue(attribute) === 'application/ld+json') && dangerous.length) {
          validateAttributes(attributes, types, dangerous, filename);
          if (!selfClosing && node.children.some(child => !ts.isJsxText(child) || child.text.trim())) {
            throw new Error(`JSON-LD already has children in ${filename}`);
          }
          const attribute = dangerous[0];
          const expression = serializedValue(attribute, sourceFile, filename);
          const openingStart = opening.getStart(sourceFile);
          const attributeStart = attribute.getStart(sourceFile);
          const beforeAttribute = source.slice(openingStart, attributeStart).replace(/\s+$/, '');
          const afterAttribute = source.slice(attribute.end, opening.end);
          const openingText = (beforeAttribute + afterAttribute).replace(selfClosing ? /\s*\/>$/ : /\s*>$/, '>');
          const closingText = selfClosing ? '</script>' : node.closingElement.getText(sourceFile);
          replacements.push({ start: node.getStart(sourceFile), end: node.end, text: `${openingText}{${helperName}(${expression})}${closingText}` });
          convertedScripts += 1;
          return;
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);
  if (!convertedScripts) {
    return { source, convertedScripts };
  }

  const helperImport = existingHelperImport(sourceFile, filename);
  const hasHelperImport = Boolean(helperImport);
  let nameCollision = false;
  let shadowedJson = false;
  function checkName(node) {
    if (ts.isIdentifier(node) && node.text === 'JSON' && isBindingIdentifier(node)) {
      shadowedJson = true;
    }
    if (ts.isIdentifier(node) && node.text === helperName) {
      const inHelperImport = hasHelperImport && node.pos >= helperImport.pos && node.end <= helperImport.end;
      if (!inHelperImport && (!hasHelperImport || isBindingIdentifier(node))) {
        nameCollision = true;
      }
    }
    ts.forEachChild(node, checkName);
  }
  checkName(sourceFile);
  if (nameCollision) {
    throw new Error(`Helper name collision in ${filename}`);
  }
  if (shadowedJson) {
    throw new Error(`Local JSON binding in ${filename}`);
  }
  if (!hasHelperImport) {
    const newline = source.includes('\r\n') ? '\r\n' : '\n';
    let insertion = source.startsWith('\uFEFF') ? 1 : 0;
    for (const statement of sourceFile.statements) {
      if (ts.isImportDeclaration(statement) || (ts.isExpressionStatement(statement) && ts.isStringLiteral(statement.expression))) {
        insertion = statement.end;
      } else {
        break;
      }
    }
    const prefix = insertion > 0 && source[insertion - 1] !== '\n' && source[insertion - 1] !== '\uFEFF' ? newline : '';
    replacements.push({ start: insertion, end: insertion, text: `${prefix}import { ${helperName} } from '${helperModule}';${newline}` });
  }
  let output = source;
  for (const replacement of replacements.sort((a, b) => b.start - a.start)) {
    output = output.slice(0, replacement.start) + replacement.text + output.slice(replacement.end);
  }
  const result = ts.createSourceFile(filename, output, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  if (result.parseDiagnostics.length) {
    throw new Error(`Generated invalid syntax in ${filename}`);
  }
  return { source: output, convertedScripts };
}

function main() {
  const args = process.argv.slice(2);
  const write = args[0] === '--write';
  if (write || args[0] === '--check') {
    args.shift();
  }
  let filenames = args;
  if (args[0] === '--manifest' && args.length === 2) {
    filenames = JSON.parse(fs.readFileSync(args[1], 'utf8'));
  }
  if (!Array.isArray(filenames) || !filenames.length || filenames.some(filename => typeof filename !== 'string')) {
    throw new Error('Provide explicit app .tsx/.jsx paths, or --manifest with a JSON array of paths.');
  }
  const root = fs.realpathSync(process.cwd());
  const planned = [];
  for (const filename of new Set(filenames)) {
    if (!/^app\/[^\\]+\.(tsx|jsx)$/.test(filename) || filename.split('/').includes('..')) {
      throw new Error(`Refusing path outside app source: ${filename}`);
    }
    const absolute = path.resolve(root, filename);
    if (fs.realpathSync(absolute) !== absolute) {
      throw new Error(`Refusing a symlinked path: ${filename}`);
    }
    const source = fs.readFileSync(absolute, 'utf8');
    const result = transformSource(source, filename);
    if (result.convertedScripts) {
      planned.push({ filename, absolute, ...result });
    }
  }
  if (write) {
    for (const file of planned) {
      fs.writeFileSync(file.absolute, file.source);
    }
  }
  process.stdout.write(JSON.stringify({ changedFiles: planned.length, convertedScripts: planned.reduce((total, file) => total + file.convertedScripts, 0), changedPaths: planned.map(file => file.filename), written: write }, null, 2) + '\n');
  if (!write && planned.length) {
    process.exitCode = 1;
  }
}

module.exports = { transformSource };

if (require.main === module) {
  try {
    main();
  } catch (error) {
    process.stderr.write(error.message + '\n');
    process.exitCode = 1;
  }
}
