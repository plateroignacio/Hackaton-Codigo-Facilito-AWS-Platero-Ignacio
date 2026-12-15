"""AWS Lambda entry points for the packaged Python 3.14 runtime."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent / "backend" / "src"))
from nuvarkis.handlers.regional import regional

scan = regional("scan")
read = regional("read")
assist = regional("assist")
