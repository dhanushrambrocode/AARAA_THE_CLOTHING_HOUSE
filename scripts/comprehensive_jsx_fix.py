#!/usr/bin/env python3
"""
Comprehensive JSX fixer - searches for all broken JSX patterns and fixes them
"""
import re
from pathlib import Path

def fix_all_patterns(content):
    """Apply all fix patterns to content"""
    original = content
    
    # Pattern 1: Fix broken key attributes like key={`${var1}-${var2}"} 
    content = re.sub(
        r'key=\{\`\$\{([^}]+)\}-\$\{([^}]+)\}-\$\{([^}]+)\}"\}',
        r"key={'\1-' + \2 + '-' + \3}",
        content
    )
    
    # Pattern 2: Fix data-testid with broken quotes like data-testid={"'text-' + var}"}
    content = re.sub(
        r'data-testid=\{"([^"]+)"\}"\}',
        r'data-testid={\1}',
        content
    )
    
    # Pattern 3: Fix className with broken syntax  
    content = re.sub(
        r'className=\{([a-z-\s]+) \+ ',
        r"className={'\1' + ",
        content
    )
    
    return content

def main():
    src_dir = Path('/app/frontend/src')
    
    # Get all JS files
    js_files = list(src_dir.rglob('*.js')) + list(src_dir.rglob('*.jsx'))
    
    print(f"🔍 Scanning {len(js_files)} files for JSX issues...")
    
    files_with_issues = []
    
    for js_file in js_files:
        try:
            with open(js_file, 'r') as f:
                content = f.read()
            
            # Check for problematic patterns
            if any([
                'data-testid={"' in content,
                'key={`${' in content and '"}' in content,
                re.search(r'className=\{[a-z-]+ \+ ', content)
            ]):
                files_with_issues.append(js_file)
                print(f"   ⚠️  Found issues in: {js_file.relative_to(src_dir)}")
        
        except Exception as e:
            print(f"   ❌ Error reading {js_file}: {e}")
    
    if not files_with_issues:
        print("✅ No JSX issues found!")
        return
    
    print(f"\n🔧 Fixing {len(files_with_issues)} files...")
    
    for js_file in files_with_issues:
        try:
            with open(js_file, 'r') as f:
                content = f.read()
            
            fixed_content = fix_all_patterns(content)
            
            if fixed_content != content:
                with open(js_file, 'w') as f:
                    f.write(fixed_content)
                print(f"   ✅ Fixed: {js_file.relative_to(src_dir)}")
        
        except Exception as e:
            print(f"   ❌ Error fixing {js_file}: {e}")
    
    print("\n✨ All JSX fixes complete!")

if __name__ == '__main__':
    main()
