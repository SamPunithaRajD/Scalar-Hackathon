import os
import re

_WORD = re.compile(r"[\w'̀-ͯ஀-௿]+", re.UNICODE)
_PAUSE = re.compile(r"\s*(?:\.{2,}|…|,|;|—|–|-{2,})\s*")
_STOPWORDS = {
    "i", "a", "an", "the", "to", "and", "or", "of", "my", "me", "is", "it", "in", "on", "at", "for",
    "you", "your", "be", "am", "are", "was", "with", "this", "that", "please", "want", "need",
}


def normalise(transcript: str) -> str:
    return re.sub(r"\s+", " ", transcript).strip()


def matching_key(text: str) -> str:
    return " ".join(word.lower() for word in _WORD.findall(text))


def fragments(transcript: str) -> list[str]:
    return [part.strip(" .") for part in _PAUSE.split(normalise(transcript)) if part.strip(" .")]


def _content_words(text: str) -> set[str]:
    words = (word.removesuffix("'s").strip("'") for word in matching_key(text).split())
    return {word for word in words if word not in _STOPWORDS and len(word) > 1}


def _same_stem(a: str, b: str) -> bool:
    if a == b:
        return True
    common = len(os.path.commonprefix([a, b]))
    return common >= 4 and common * 2 >= min(len(a), len(b))


def relevant_context(transcript: str, items: list[str], limit: int) -> list[str]:
    spoken = _content_words(transcript)
    if not spoken:
        return []
    scored = []
    for position, item in enumerate(dict.fromkeys(items)):
        words = _content_words(item)
        overlap = sum(any(_same_stem(word, other) for other in words) for word in spoken)
        if overlap:
            scored.append((-overlap, position, item))
    return [item for _, _, item in sorted(scored)[:limit]]
