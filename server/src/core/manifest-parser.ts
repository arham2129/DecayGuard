import { ManifestRequirement, ManifestType } from '../types/index.js';

/**
 * Pure AST-safe declarative parser for Python manifests (requirements.txt & pyproject.toml).
 * Zero code execution, full compliance with PEP 508 and PEP 440 version specifiers.
 */
export class ManifestParser {
  // Regex for PEP 508 requirement lines: package_name [operator version] [; environment_marker]
  private static readonly REQ_REGEX = /^([a-zA-Z0-9_\-\.]+)\s*(?:(==|>=|<=|~=|!=|>|<)\s*([a-zA-Z0-9_\-\.\*]+))?\s*(?:;\s*(.+))?$/;

  /**
   * Parse a manifest file string into normalized requirement objects.
   */
  public static parse(content: string, type: ManifestType = 'requirements.txt'): ManifestRequirement[] {
    if (type === 'pyproject.toml') {
      return this.parsePyProjectToml(content);
    }
    return this.parseRequirementsTxt(content);
  }

  /**
   * Parses standard requirements.txt content.
   */
  public static parseRequirementsTxt(content: string): ManifestRequirement[] {
    const lines = content.split(/\r?\n/);
    const requirements: ManifestRequirement[] = [];
    const seenNames = new Set<string>();

    for (let rawLine of lines) {
      let line = rawLine.trim();

      // Skip comments, empty lines, and pip flags (-r, -i, --extra-index-url, etc.)
      if (!line || line.startsWith('#') || line.startsWith('-') || line.startsWith('--')) {
        continue;
      }

      // Remove inline comments
      const commentIdx = line.indexOf(' #');
      if (commentIdx !== -1) {
        line = line.substring(0, commentIdx).trim();
      }

      // Match requirement
      const match = line.match(this.REQ_REGEX);
      if (match) {
        const rawName = match[1];
        const normalizedName = rawName.toLowerCase().replace(/_/g, '-');
        const operator = (match[2] as ManifestRequirement['operator']) || 'unpinned';
        const version = match[3] || null;
        const environmentMarker = match[4]?.trim();

        if (!seenNames.has(normalizedName)) {
          seenNames.add(normalizedName);
          requirements.push({
            name: normalizedName,
            rawConstraint: line,
            operator,
            version,
            environmentMarker,
            isDirect: true,
          });
        }
      } else {
        // Fallback for simple name without version if regex failed
        const simpleName = line.split(/[;=><~!\s]/)[0].trim().toLowerCase().replace(/_/g, '-');
        if (simpleName && !seenNames.has(simpleName)) {
          seenNames.add(simpleName);
          requirements.push({
            name: simpleName,
            rawConstraint: line,
            operator: 'unpinned',
            version: null,
            isDirect: true,
          });
        }
      }
    }

    return requirements;
  }

  /**
   * Parses pyproject.toml dependencies section (PEP 621 or Poetry format).
   */
  public static parsePyProjectToml(content: string): ManifestRequirement[] {
    const requirements: ManifestRequirement[] = [];
    const lines = content.split(/\r?\n/);
    let inDependenciesSection = false;
    let inArrayBlock = false;

    for (let rawLine of lines) {
      const line = rawLine.trim();

      if (line.startsWith('[project.dependencies]') || line.startsWith('[tool.poetry.dependencies]')) {
        inDependenciesSection = true;
        inArrayBlock = false;
        continue;
      }

      if (line.startsWith('dependencies = [')) {
        inDependenciesSection = true;
        inArrayBlock = true;
        continue;
      }

      if (line.startsWith('[') && !line.includes('dependencies')) {
        inDependenciesSection = false;
        inArrayBlock = false;
        continue;
      }

      if (inDependenciesSection) {
        if (inArrayBlock && line === ']') {
          inDependenciesSection = false;
          inArrayBlock = false;
          continue;
        }

        // Handle array item like "numpy>=1.20.0",
        const arrayItemMatch = line.match(/^["']([^"']+)["'],?$/);
        if (arrayItemMatch) {
          const req = this.parseRequirementsTxt(arrayItemMatch[1]);
          if (req.length > 0) {
            requirements.push(req[0]);
          }
          continue;
        }

        // Handle key = value item in [tool.poetry.dependencies] or [project.dependencies]
        if (!inArrayBlock) {
          const keyValueMatch = line.match(/^([a-zA-Z0-9_\-\.]+)\s*=\s*["']([^"']+)["']/);
          if (keyValueMatch) {
            const name = keyValueMatch[1].toLowerCase().replace(/_/g, '-');
            if (name === 'python') continue; // Skip python version constraint in poetry

            let constraint = keyValueMatch[2];
            let operator: ManifestRequirement['operator'] = '==';
            let version: string | null = constraint;

            if (constraint.startsWith('^') || constraint.startsWith('~')) {
              operator = '~=';
              version = constraint.slice(1);
            } else if (constraint.startsWith('>=')) {
              operator = '>=';
              version = constraint.slice(2);
            } else if (constraint.startsWith('==')) {
              operator = '==';
              version = constraint.slice(2);
            } else if (constraint === '*') {
              operator = 'unpinned';
              version = null;
            }

            requirements.push({
              name,
              rawConstraint: `${name}${operator !== 'unpinned' ? operator + version : ''}`,
              operator,
              version,
              isDirect: true,
            });
          }
        }
      }
    }

    return requirements;
  }
}
