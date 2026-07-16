import re

filepath = r"c:\Users\yashw\Desktop\cryptopr\frontend\src\pages\CryptoVault.tsx"
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Fix SecurityReportPanel rows
content = re.sub(
    r"color:\s*'#00f0ff'",
    "textColor: 'text-cyber-blue'",
    content
)
content = re.sub(
    r"color:\s*'#bc13fe'",
    "textColor: 'text-cyber-purple'",
    content
)
content = re.sub(
    r"color:\s*'#facc15'",
    "textColor: 'text-yellow-400'",
    content
)
content = re.sub(
    r"color:\s*'#f97316'",
    "textColor: 'text-orange-500'",
    content
)
content = re.sub(
    r"color:\s*'#ef4444'",
    "textColor: 'text-red-500'",
    content
)
content = re.sub(
    r"color:\s*'#00ff41'",
    "textColor: 'text-cyber-green'",
    content
)
content = re.sub(
    r"color:\s*'#64748b'",
    "textColor: 'text-gray-500'",
    content
)

# 2. Fix SecurityReportPanel rendering
content = content.replace(
    '''<div className="flex items-center gap-2 text-gray-500" style={{ color: row.color }}>
              {row.icon}
              <span className="text-xs font-mono text-gray-400">{row.label}</span>
            </div>
            <span className="text-xs font-mono font-bold text-right" style={{ color: row.color }}>{row.value}</span>''',
    '''<div className={`flex items-center gap-2 ${row.textColor}`}>
              {row.icon}
              <span className="text-xs font-mono text-gray-400">{row.label}</span>
            </div>
            <span className={`text-xs font-mono font-bold text-right ${row.textColor}`}>{row.value}</span>'''
)

# 3. Fix background/border inline styles
content = content.replace(
    "style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(24px)' }}",
    "className=\"bg-black/40 backdrop-blur-xl\""
)
content = content.replace(
    "style={{ background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(24px)' }}",
    "className=\"bg-black/30 backdrop-blur-xl\""
)
content = content.replace(
    "style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(32px)', minHeight: '420px' }}",
    "className=\"bg-black/50 backdrop-blur-2xl\" style={{ minHeight: '420px' }}"
)
content = content.replace(
    "style={{ background: 'rgba(0,0,0,0.4)' }}",
    "className=\"bg-black/40\""
)

# Also fix the inner panel for SecurityReportPanel
content = content.replace(
    '''className="rounded-2xl border border-white/5 overflow-hidden"
      className="bg-black/40 backdrop-blur-xl"''',
    '''className="rounded-2xl border border-white/5 overflow-hidden bg-black/40 backdrop-blur-xl"'''
)
# Wait, let's just make sure we didn't duplicate className
content = content.replace(
    '''className="rounded-2xl border border-white/5 overflow-hidden"
      style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(24px)' }}''',
    '''className="rounded-2xl border border-white/5 overflow-hidden bg-black/40 backdrop-blur-xl"'''
)


# Fix red countdown background
content = content.replace(
    "style={{ background: 'rgba(239,68,68,0.05)', borderColor: 'rgba(239,68,68,0.2)' }}",
    "className=\"bg-red-500/5 border-red-500/20\""
)

# Fix green success panel
content = content.replace(
    "style={{ background: 'rgba(0,255,65,0.05)', borderColor: 'rgba(0,255,65,0.25)' }}",
    "className=\"bg-cyber-green/10 border-cyber-green/20\""
)
content = content.replace(
    "style={{ borderColor: 'rgba(0,255,65,0.2)', background: 'rgba(0,255,65,0.03)' }}",
    "className=\"border-cyber-green/20 bg-cyber-green/5\""
)

# Fix linear gradients
content = content.replace(
    "style={{ background: 'linear-gradient(90deg, rgba(0,240,255,0.05), transparent)' }}",
    "className=\"bg-gradient-to-r from-cyber-blue/10 to-transparent\""
)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print("Done replacements in CryptoVault.tsx")
