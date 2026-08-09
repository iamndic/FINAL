from pathlib import Path
import re
path = Path(r'e:\FYProject\frontend\src\pages\AdminDashboard.jsx')
text = path.read_text(encoding='utf-8')
for m in re.finditer(r'[\x80-\uFFFF]+', text):
    seg = text[m.start():min(m.end()+10,len(text))]
    if 'ð' in seg or 'â' in seg or '�' in seg:
        print(repr(seg))
