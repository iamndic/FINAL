from pathlib import Path
path = Path(r"e:\FYProject\frontend\src\pages\AdminDashboard.jsx")
text = path.read_text(encoding='utf-8')
# Print problematic substrings and their code points
for substr in ['ðŸ“¡','ðŸ“‹','ðŸ‘¥','ðŸ‘¤','ðŸ“§','ðŸ—‘ï¸','ðŸ”§','ðŸ“','ðŸ”¢','ðŸ””','â€”','â€¢','âš¡']:
    if substr in text:
        print(repr(substr), [hex(ord(ch)) for ch in substr])
