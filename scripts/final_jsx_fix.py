#!/usr/bin/env python3
"""
Final comprehensive fix for all JSX broken patterns
"""
import re
from pathlib import Path

def fix_file(filepath):
    try:
        with open(filepath, 'r') as f:
            content = f.read()
        
        original = content
        
        # Fix all broken to={`/path/${var}"} patterns
        content = re.sub(
            r'to=\{\`([^`]*)\$\{([^}]+)\}([^`]*)\}"\}',
            lambda m: f"to={{'{m.group(1)}' + {m.group(2)} + '{m.group(3)}'}}",
            content
        )
        
        # Fix all broken href={`/path/${var}"} patterns  
        content = re.sub(
            r'href=\{\`([^`]*)\$\{([^}]+)\}([^`]*)\}"\}',
            lambda m: f"href={{'{m.group(1)}' + {m.group(2)} + '{m.group(3)}'}}",
            content
        )
        
        if content != original:
            with open(filepath, 'w') as f:
                f.write(content)
            return True
    except:
        pass
    return False

src_dir = Path('/app/frontend/src')
fixed = []

for js_file in src_dir.rglob('*.js'):
    if fix_file(js_file):
        fixed.append(js_file.name)
        print(f"✅ Fixed: {js_file.relative_to(src_dir)}")

if fixed:
    print(f"\n✨ Fixed {len(fixed)} files")
else:
    print("✅ No issues found")
