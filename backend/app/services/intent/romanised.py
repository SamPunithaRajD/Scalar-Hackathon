import re

_VOWELS = (("ee", "i"), ("ii", "i"), ("oo", "u"), ("uu", "u"), ("ea", "e"))
_DIGRAPHS = (("zh", "l"), ("sh", "s"), ("ch", "s"), ("th", "t"), ("dh", "t"), ("kh", "k"), ("gh", "k"), ("ph", "p"), ("bh", "p"))
_LETTERS = str.maketrans({"w": "v", "q": "k", "z": "s", "c": "k", "f": "p", "b": "p", "g": "k", "j": "s", "d": "t", "h": "k", "x": "ks"})


def skeleton(word: str) -> str:
    text = re.sub(r"[^a-z]", "", word.lower())
    text = re.sub(r"^y(?=[ae])", "", text)
    for old, new in _VOWELS:
        text = text.replace(old, new)
    for old, new in _DIGRAPHS:
        text = text.replace(old, new)
    text = text.translate(_LETTERS)
    text = re.sub(r"(.)\1+", r"\1", text)
    return re.sub(r"a[iy]$", "a", text)


def close(a: str, b: str) -> bool:
    if abs(len(a) - len(b)) > 1 or min(len(a), len(b)) < 5:
        return False
    if len(a) == len(b):
        return sum(x != y for x, y in zip(a, b)) == 1
    short, long = sorted((a, b), key=len)
    return any(long[:i] + long[i + 1:] == short for i in range(len(long)))
