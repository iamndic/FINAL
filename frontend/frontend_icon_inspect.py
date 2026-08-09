from pathlib import Path
import re
path = Path(r'e:\FYProject\frontend\src\pages\AdminDashboard.jsx')
text = path.read_text(encoding='utf-8')
icons = re.findall(r'icon="([^"]*)"', text)
for icon in sorted(set(icons)):
    print(icon.encode('unicode_escape').decode('ascii'))
