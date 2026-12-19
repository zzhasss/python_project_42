from pathlib import Path
import sys

project = Path.home() / "website"
sys.path.insert(0, str(project))

from app import app as application
