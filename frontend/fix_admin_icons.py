from pathlib import Path
import re
path = Path(r'e:\FYProject\frontend\src\pages\AdminDashboard.jsx')
text = path.read_text(encoding='utf-8')
text = re.sub(r'icon="[^"]*"', 'icon="•"', text)
text = text.replace('ðŸ“', '📍')
text = text.replace('ðŸ‘¤', '👤')
text = text.replace('ðŸ•', '📅')
path.write_text(text, encoding='utf-8')
print('patched')
