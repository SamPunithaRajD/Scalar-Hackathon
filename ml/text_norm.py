import re
import unicodedata

TAMIL = re.compile(r"[஀-௿]")
LATIN = re.compile(r"[A-Za-z]")
_PUNCTUATION = re.compile(r"[^\w\s஀-௿]")
_SPACE = re.compile(r"\s+")


def clean_sentence(text: str) -> str:
    return _SPACE.sub(" ", unicodedata.normalize("NFC", text)).strip()


def for_scoring(text: str) -> str:
    text = unicodedata.normalize("NFC", text).lower()
    return _SPACE.sub(" ", _PUNCTUATION.sub(" ", text)).strip()
