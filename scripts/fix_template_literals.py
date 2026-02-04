#!/usr/bin/env python3
"""
Fix template literals in JSX files that cause babel compilation issues.
Converts `text-${var}-text` to 'text-' + var + '-text'
"""
import re
import os
from pathlib import Path

def fix_template_literal(match):
    """Convert a template literal to string concatenation"""
    full_match = match.group(0)
    attr_name = match.group(1)
    content = match.group(2)
    
    # Split by ${...} pattern
    parts = re.split(r'\$\{([^}]+)\}', content)
    
    # Build the concatenation
    result_parts = []
    for i, part in enumerate(parts):
        if i % 2 == 0:  # String part
            if part:
                result_parts.append(f"'{part}'")
        else:  # Variable part
            result_parts.append(part.strip())
    
    # Join with +
    if result_parts:
        result = ' + '.join(result_parts)
        return f'{attr_name}={{{result}}}'
    return full_match

def fix_file(filepath):
    """Fix template literals in a single file"""
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    original_content = content
    
    # Pattern to match attributes with template literals
    # Matches: attrName={`...${var}...`}
    pattern = r'((?:className|data-testid|key|alt|src|id|aria-label|aria-labelledby|placeholder|title|value)\s*=\s*\{)\`([^`]*\$\{[^`]+)\`(\})'
    
    def replace_func(match):
        attr_start = match.group(1)
        template_content = match.group(2)
        attr_end = match.group(3)
        
        # Split by ${...} and rebuild with string concatenation
        parts = re.split(r'(\$\{[^}]+\})', template_content)
        
        result_parts = []
        for part in parts:
            if part.startswith('${') and part.endswith('}'):
                # Variable part - extract the variable name
                var_name = part[2:-1].strip()
                result_parts.append(var_name)
            elif part:
                # String part - wrap in quotes
                # Escape single quotes in the string
                escaped = part.replace("'", "\\'")
                result_parts.append(f"'{escaped}'")
        
        if result_parts:
            concatenated = ' + '.join(result_parts)
            return f'{attr_start}{concatenated}{attr_end}'
        
        return match.group(0)
    
    content = re.sub(pattern, replace_func, content)
    
    if content != original_content:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        return True
    return False

def main():
    # Find all JS/JSX files in frontend/src
    frontend_dir = Path('/app/frontend/src')
    
    js_files = list(frontend_dir.rglob('*.js')) + list(frontend_dir.rglob('*.jsx'))
    
    print(f"🔍 Found {len(js_files)} JavaScript files to check")
    
    fixed_count = 0
    for js_file in js_files:
        if fix_file(js_file):
            print(f"✅ Fixed: {js_file.relative_to(frontend_dir)}")
            fixed_count += 1
    
    print(f"\n✨ Fixed {fixed_count} files")
    
    if fixed_count > 0:
        print("\n📝 Changes made:")
        print("   - Converted template literals (backticks with ${}) to string concatenation")
        print("   - Pattern: `text-${var}` → 'text-' + var")
        print("   - Affected attributes: className, data-testid, key, alt, etc.")

if __name__ == '__main__':
    main()
