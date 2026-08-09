import os
from datetime import datetime

# Create snapshots directory if it doesn't exist
snapshots_dir = "e:/FYProject/frontend/snapshots"
os.makedirs(snapshots_dir, exist_ok=True)

# List of pages to capture
pages = [
    ("01-home-page", "http://localhost:5173/"),
    ("02-login-page", "http://localhost:5173/login"),
    ("03-register-page", "http://localhost:5173/register"),
    ("04-contact-page", "http://localhost:5173/contact"),
]

print("Screenshot capture script created successfully!")
print(f"Snapshots directory: {snapshots_dir}")
print(f"Ready to capture {len(pages)} pages")
