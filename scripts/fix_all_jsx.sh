#!/bin/bash
# Fix broken JSX syntax in all frontend files

cd /app/frontend/src

echo "🔧 Fixing broken JSX syntax..."

# Fix pattern: className={text + ... to className={'text' + ...
find . -name "*.js" -o -name "*.jsx" | while read file; do
    # Fix className with broken syntax
    sed -i 's/className={w-full text-left p-4 border-2 rounded transition-colors  + /className={"w-full text-left p-4 border-2 rounded transition-colors " + /g' "$file"
    
    # Fix data-testid with broken quotes
    sed -i 's/data-testid={"'"'"'\([^'"'"']*\)'"'"' + /data-testid={"'"'"'\1'"'"' + /g' "$file"
    
    # Fix double closing braces and quotes
    sed -i 's/}"}$/}/g' "$file"
    
    # Fix any remaining broken patterns
    sed -i 's/className={flex gap-2 mb-2}/className="flex gap-2 mb-2"/g' "$file"
    sed -i 's/className={flex flex-wrap gap-2}/className="flex flex-wrap gap-2"/g' "$file"
done

echo "✅ Basic fixes applied"

# Now use Python for more complex fixes
python3 << 'PYTHON_SCRIPT'
import re
from pathlib import Path

def fix_file_content(filepath):
    with open(filepath, 'r') as f:
        content = f.read()
    
    original = content
    
    # Fix ternary in className that got broken
    # Pattern: className={...text + \n var ? 'a' : 'b'\n }"}
    content = re.sub(
        r'className=\{([^{]*?\+\s*\n\s*[^?]+\?\s*[^:]+:\s*[^}]+)\s*\}"\}',
        r'className={\1}',
        content,
        flags=re.MULTILINE | re.DOTALL
    )
    
    # Fix data-testid with extra quotes and braces
    content = re.sub(r'data-testid=\{"([^"]+)"\}"\}', r'data-testid={\1}', content)
    
    if content != original:
        with open(filepath, 'w') as f:
            f.write(content)
        return True
    return False

src_dir = Path('/app/frontend/src')
fixed = 0
for js_file in src_dir.rglob('*.js'):
    if fix_file_content(js_file):
        print(f"✅ Fixed: {js_file.relative_to(src_dir)}")
        fixed += 1

print(f"\n✨ Fixed {fixed} files with Python")
PYTHON_SCRIPT

echo ""
echo "🎉 All fixes complete!"
