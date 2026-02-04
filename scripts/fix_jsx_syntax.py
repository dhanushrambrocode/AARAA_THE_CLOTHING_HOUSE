#!/usr/bin/env python3
"""
Fix broken JSX attributes caused by sed replacements.
Fixes patterns like: className={text + var} to className={'text ' + var}
"""
import re
from pathlib import Path

def fix_broken_jsx_attrs(content):
    """Fix broken JSX attribute syntax"""
    
    # Pattern 1: Fix className={text + var} where text is not quoted
    # This happens after sed replacement breaks things
    def fix_unquoted_concat(match):
        attr_name = match.group(1)
        full_content = match.group(2)
        
        # Split by + operator
        parts = [p.strip() for p in full_content.split(' + ')]
        
        fixed_parts = []
        for part in parts:
            # If it's not quoted and not a variable (doesn't contain . or [ or function call)
            if not (part.startswith("'") or part.startswith('"') or part.startswith('`')):
                # Check if it looks like a variable or expression
                if '(' in part or '.' in part or '[' in part or part in ['true', 'false', 'null', 'undefined']:
                    # It's an expression, keep as is
                    fixed_parts.append(part)
                elif part.replace('-', '').replace('_', '').replace('/', '').replace(':', '').isalnum():
                    # Looks like plain text (class names, etc.), quote it
                    fixed_parts.append(f"'{part}'")
                else:
                    # Might be a variable, keep as is
                    fixed_parts.append(part)
            else:
                fixed_parts.append(part)
        
        return f'{attr_name}={{{" + ".join(fixed_parts)}}}'
    
    # Fix attributes that have unquoted text followed by +
    content = re.sub(
        r'((?:className|data-testid)\s*=\s*\{)([^}]+)(\})',
        fix_unquoted_concat,
        content
    )
    
    # Pattern 2: Fix double quotes like data-testid={"'text' + var}"}
    content = re.sub(r'=\{"([^"]+)"\}"\}', r'={\1}', content)
    content = re.sub(r'=\{"\([^)]+\) \+ ', r'={(', content)
    
    # Pattern 3: Fix key={`${var1}-${var2}-${var3}"} - missing backtick and extra quote
    content = re.sub(r'key=\{\`\$\{([^}]+)\}-\$\{([^}]+)\}-\$\{([^}]+)\}"\}', 
                     r"key={\1 + '-' + \2 + '-' + \3}", content)
    
    return content

def fix_file(filepath):
    """Fix a single file"""
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
        
        original = content
        
        # Apply all fixes
        content = fix_broken_jsx_attrs(content)
        
        if content != original:
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(content)
            return True
    except Exception as e:
        print(f"   ❌ Error in {filepath}: {e}")
    
    return False

def main():
    frontend_dir = Path('/app/frontend/src')
    js_files = list(frontend_dir.rglob('*.js')) + list(frontend_dir.rglob('*.jsx'))
    
    print(f"🔍 Checking {len(js_files)} JavaScript files...")
    
    fixed_count = 0
    for js_file in js_files:
        if fix_file(js_file):
            print(f"✅ Fixed: {js_file.relative_to(frontend_dir)}")
            fixed_count += 1
    
    print(f"\n✨ Fixed {fixed_count} files")

if __name__ == '__main__':
    main()
