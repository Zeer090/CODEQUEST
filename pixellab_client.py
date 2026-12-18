"""
CODEQUEST PixelLab AI Client Helper
Manage character generation, animations, tilesets, and assets via PixelLab AI API v2
"""

import urllib.request
import urllib.parse
import json
import time
import os

PIXELLAB_TOKEN = os.environ.get("PIXELLAB_API_KEY", "")
BASE_URL = "https://api.pixellab.ai/v2"

def _request(endpoint, method="GET", data=None):
    url = f"{BASE_URL}{endpoint}"
    headers = {
        "Authorization": f"Bearer {PIXELLAB_TOKEN}",
        "User-Agent": "CODEQUEST-Agent/1.0",
        "Content-Type": "application/json"
    }
    body = json.dumps(data).encode("utf-8") if data else None
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read().decode("utf-8"))

def get_characters():
    """List all created characters in account."""
    return _request("/characters")

def get_character_details(character_id):
    """Get full details and asset URLs of a character."""
    return _request(f"/characters/{character_id}")

def get_character_spritesheet(character_id):
    """Fetch spritesheet URL or data for a character."""
    return _request(f"/characters/{character_id}/spritesheet")

def create_character(name, prompt, width=48, height=48, directions=4):
    """
    Generate a new pixel art character.
    Returns character dict or background job id.
    """
    payload = {
        "name": name,
        "prompt": prompt,
        "size": {"width": width, "height": height},
        "directions": directions,
        "view": "low top-down"
    }
    return _request("/create-character-v3", method="POST", data=payload)

def animate_character(character_id, animation_name="walk"):
    """
    Trigger animation generation for character (e.g. walk, run, idle).
    """
    payload = {
        "character_id": character_id,
        "animation": animation_name
    }
    return _request("/animate-character", method="POST", data=payload)

def download_file(url, target_path):
    """Download asset image to disk."""
    os.makedirs(os.path.dirname(target_path), exist_ok=True)
    urllib.request.urlretrieve(url, target_path)
    print(f"Downloaded: {target_path}")

if __name__ == "__main__":
    import sys
    print("Testing PixelLab Connection...")
    chars = get_characters()
    print(f"Total Characters in account: {chars.get('total', 0)}")
    for c in chars.get("characters", []):
        print(f" - [{c.get('id')}] {c.get('name').strip()} (Status: {c.get('status')})")
