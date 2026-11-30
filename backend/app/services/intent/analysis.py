import re
from dataclasses import dataclass, field

from app.services.intent.lexicon import (
    CASE_SUFFIXES, EN_COMMON, EN_PAST, ENTRIES, NAME_PATTERNS, NEEDS, PHRASES, ROM_PAST_ENDING, ROM_STOPWORDS, SPOKEN_MARKERS,
    SPOKEN_SUFFIXES, STOPWORDS, TA_PAST_ENDING, TA_PAST_STEMS, Entry,
)
from app.services.intent.romanised import close, skeleton
from app.services.intent.text import normalise

TAMIL_ENDINGS = tuple("aeiouymnlr")
NAME_ROM = {"en", "peru", "peyar", "per", "paer", "ennoda"}
NAME_EN = {"my", "name", "is", "called", "name's"}
ACHES = {
    "headache": "head", "toothache": "tooth", "earache": "ear", "stomachache": "stomach", "backache": "back",
    "bellyache": "stomach", "தலைவலி": "head", "பல்வலி": "tooth", "வயிற்றுவலி": "stomach", "நெஞ்சுவலி": "chest",
    "thalaivali": "head", "palvali": "tooth", "nenjuvali": "chest", "vayitruvali": "stomach",
}
TOKEN = re.compile(r"[A-Za-z]+(?:'[A-Za-z]+)?|[஀-௿]+")
TAMIL = re.compile(r"[஀-௿]")
FLAGS = ("want", "negation", "feel", "polite")
SHOWN = ("person", "action", "need", "feeling", "body", "time", "social", "urgent", "ask", "request", "symptom")
WHEN = {"when", "eppo", "eppa", "eppodhu", "eppothu", "yeppo", "எப்போ", "எப்போது", "எப்ப"}
SWITCH_OFF = {"close", "shut", "off", "offu", "ஆஃப்", "ஆப்", "அணை", "அணைங்க", "அணைச்சிடுங்க", "நிறுத்து", "நிறுத்துங்க"}
SWITCH_ON = {"open", "on", "onnu", "ஆன்", "போடு", "போடுங்க", "podu", "podunga"}
WHERE = {"where", "where's", "wheres", "enga", "engae", "enge", "yenga", "எங்க", "எங்கே", "எங்கே?"}
BARE_TIME = {"time", "please", "now", "the", "what", "what's", "whats", "is", "it", "tell", "me", "sir", "madam", "ma'am"}

_EXACT: dict[str, tuple[Entry, str]] = {}
_PREFIXES: list[tuple[str, Entry, str]] = []
_ROM_EXACT: dict[str, tuple[Entry, str]] = {}
_ROM_PREFIXES: list[tuple[str, Entry, str]] = []
for _entry in ENTRIES:
    for _word in _entry.en:
        _EXACT[_word] = (_entry, _word)
    for _pattern in _entry.ta:
        if _pattern.endswith("*"):
            _PREFIXES.append((_pattern[:-1], _entry, _pattern))
        else:
            _EXACT[_pattern] = (_entry, _pattern)
    for _pattern in _entry.rom:
        _base = skeleton(_pattern)
        if _pattern.endswith("*") and len(_base) >= 3:
            _ROM_PREFIXES.append((_base, _entry, _pattern))
        else:
            _ROM_EXACT.setdefault(_base, (_entry, _pattern))
_PREFIXES.sort(key=lambda item: -len(item[0]))
_ROM_PREFIXES.sort(key=lambda item: -len(item[0]))
_ROM_STOP = {skeleton(word) for word in ROM_STOPWORDS}
_RAW_WORDS = {pattern.rstrip("*") for entry in ENTRIES for pattern in entry.rom}


def _known_word(token: str) -> bool:
    return token in _EXACT or token in EN_COMMON or any(token == word or (len(word) >= 4 and token.startswith(word)) for word in _RAW_WORDS)


@dataclass(frozen=True)
class Part:
    options: tuple[tuple[str, str, bool], ...]
    latin: bool
    fuzzy: bool = True

    def matches(self, token: str) -> bool:
        if not self.latin:
            return any(token == raw or (prefix and (token.startswith(raw) or (raw.endswith("்") and len(raw) >= 4 and token.startswith(raw[:-1]))))
                       for raw, _, prefix in self.options)
        if not self.fuzzy:
            return any(token == raw or (prefix and token.startswith(raw)) for raw, _, prefix in self.options)
        strict = _known_word(token)
        word = skeleton(token)
        for raw, base, prefix in self.options:
            if token == raw or (prefix and token.startswith(raw)):
                return True
            if not strict and (word == base or (prefix and len(base) >= 3 and word.startswith(base)) or (not prefix and close(word, base))):
                return True
        return False


def _part(text: str, latin: bool, fuzzy: bool = True) -> Part:
    options = []
    for option in text.split("|"):
        raw = option.rstrip("*")
        options.append((raw, skeleton(raw) if latin else raw, option.endswith("*")))
    return Part(tuple(options), latin, fuzzy)


_PHRASES: list[tuple[str, str, str, list[Part]]] = []
for _phrase in PHRASES:
    for _script, _texts in (("en", _phrase.en), ("ta", _phrase.ta), ("rom", _phrase.rom)):
        for _text in _texts:
            _parts = [_part(word, _script != "ta", _script == "rom") for word in _text.lower().split()]
            _PHRASES.append((_phrase.kind, _phrase.key, _script, _parts))
_PHRASES.sort(key=lambda item: (-len(item[3]), -sum(len(raw) for part in item[3] for raw, _, _ in part.options)))


@dataclass
class Found:
    kind: str
    key: str
    word: str
    variant: str | None = None
    source: str = "spoken"


@dataclass
class Analysis:
    original: str
    normalised: str
    language: str
    mix: str
    register: str
    past: bool
    items: list[Found] = field(default_factory=list)
    unknown: list[str] = field(default_factory=list)
    name: str | None = None

    def of(self, kind: str) -> list[Found]:
        return [item for item in self.items if item.kind == kind]

    def keys(self, kind: str) -> list[str]:
        return [item.key for item in self.of(kind)]

    def has(self, kind: str, key: str | None = None) -> bool:
        return any(item.kind == kind and (key is None or item.key == key) for item in self.items)

    def add(self, kind: str, key: str, word: str, source: str = "spoken", variant: str | None = None) -> None:
        if not self.has(kind, key):
            self.items.append(Found(kind, key, word, variant, source))

    def remove(self, kind: str, key: str) -> None:
        self.items = [item for item in self.items if not (item.kind == kind and item.key == key)]


def _tamil(token: str) -> tuple[Entry, str] | None:
    if token in _EXACT:
        return _EXACT[token]
    for prefix, entry, pattern in _PREFIXES:
        if token.startswith(prefix):
            return entry, pattern
    for suffix in CASE_SUFFIXES:
        stem = token.removesuffix(suffix)
        if stem != token and len(stem) >= 2:
            for candidate in (stem, stem + "்", stem + "ு"):
                if candidate in _EXACT:
                    return _EXACT[candidate]
    return None


def _romanised(token: str) -> tuple[Entry, str, bool] | None:
    word = skeleton(token)
    if word in _ROM_EXACT:
        return *_ROM_EXACT[word], True
    for prefix, entry, pattern in _ROM_PREFIXES:
        if word.startswith(prefix):
            return entry, pattern, token == pattern.rstrip("*")
    near = {key for key in _ROM_EXACT if close(word, key)}
    if len(near) == 1:
        return *_ROM_EXACT[near.pop()], False
    return None


def lookup(token: str) -> tuple[Entry, str | None, str] | None:
    if TAMIL.match(token):
        found, script = _tamil(token), "ta"
    elif token in _EXACT:
        found, script = _EXACT[token], "en"
    elif token in STOPWORDS or token in EN_COMMON or skeleton(token) in _ROM_STOP:
        return None
    else:
        found = _romanised(token)
        if found:
            *found, strong = found
        script = "rom" if found and strong else "rom~"
    if not found:
        return None
    entry, pattern = found
    return entry, entry.variants.get(pattern), script


def _phrases(tokens: list[str]) -> tuple[list[tuple[int, str, str, str]], dict[int, str]]:
    used: dict[int, str] = {}
    found = []
    for kind, key, script, parts in _PHRASES:
        size = len(parts)
        for start in range(len(tokens) - size + 1):
            span = range(start, start + size)
            if any(i in used for i in span):
                continue
            if all(part.latin != bool(TAMIL.match(tokens[i])) and part.matches(tokens[i]) for part, i in zip(parts, span)):
                used.update(dict.fromkeys(span, script))
                found.append((start, kind, key, " ".join(tokens[start:start + size])))
    return sorted(found), used


def _name(clean: str) -> tuple[str | None, set[str]]:
    for pattern in NAME_PATTERNS:
        match = re.search(pattern, clean, re.IGNORECASE)
        if not match:
            continue
        words = []
        for word in TOKEN.findall(match.group("name"))[:3]:
            if word.lower() in STOPWORDS or lookup(word.lower()):
                break
            words.append(word if TAMIL.match(word) else word.capitalize())
        if words:
            lead = TOKEN.findall(clean[match.start():match.start("name")])
            return " ".join(words), {word.lower() for word in words + lead}
    return None, set()


def _language(tamil: int, english: int, romanised: int, requested: str | None) -> tuple[str, str]:
    if tamil and not (english or romanised):
        return "ta", "ta"
    if romanised and romanised >= english and not tamil:
        return "ta", "romanised"
    if (english or romanised) and not tamil:
        return "en", "en"
    if not tamil:
        return requested or "en", requested or "en"
    return requested or ("ta" if tamil >= english + romanised else "en"), "mixed"


def _past(token: str, script: str) -> bool:
    if script == "ta":
        return token.startswith(TA_PAST_STEMS) or re.search(TA_PAST_ENDING, token) is not None
    if script == "rom":
        return re.search(ROM_PAST_ENDING, token) is not None
    return token in EN_PAST


def analyse(transcript: str, requested: str | None = None) -> Analysis:
    clean = normalise(transcript)
    tokens = [token.lower() for token in TOKEN.findall(clean)]
    name, name_words = _name(clean)
    phrases, used = _phrases(tokens)

    scripts: list[str | None] = []
    matches: list[tuple[Entry, str | None] | None] = []
    weak: set[int] = set()
    for index, token in enumerate(tokens):
        if index in used or token in name_words:
            if TAMIL.match(token):
                scripts.append("ta")
            elif index in used:
                scripts.append(used[index])
            else:
                scripts.append("rom" if token in NAME_ROM else "en" if token in STOPWORDS or token in NAME_EN else None)
            matches.append(None)
            continue
        found = lookup(token)
        if TAMIL.match(token):
            scripts.append("ta")
        elif found and found[2] == "en" or token in STOPWORDS or token in EN_COMMON:
            scripts.append("en")
        elif found or skeleton(token) in _ROM_STOP:
            scripts.append("rom")
            if found and found[2] == "rom~":
                weak.add(index)
        else:
            scripts.append(None)
        matches.append(found[:2] if found else None)

    if weak and scripts.count("rom") == len(weak):
        for index in [i for i in weak if not tokens[i].endswith(TAMIL_ENDINGS)]:
            scripts[index] = None
            matches[index] = None
            weak.discard(index)
    tamil = scripts.count("ta")
    language, mix = _language(tamil, scripts.count("en"), scripts.count("rom"), requested)
    if mix != "romanised":
        for index in weak:
            matches[index] = None
    spoken = mix == "romanised" or any(
        token in SPOKEN_MARKERS or (TAMIL.match(token) and token.endswith(SPOKEN_SUFFIXES)) for token in tokens
    )
    latin = "rom" if mix == "romanised" else "en"
    past = any(_past(token, script or ("ta" if TAMIL.match(token) else latin)) for token, script in zip(tokens, scripts) if script != "rom" or mix == "romanised")
    result = Analysis(transcript, clean, language, mix, "spoken" if language == "ta" and spoken else "written", past, name=name)

    for _, kind, key, words in phrases:
        result.add(kind, key, words)
    if name:
        result.add("social", "my_name", name)

    for index, token in enumerate(tokens):
        if index in used or token in name_words:
            continue
        if TAMIL.match(token) and token.endswith("ணும்"):
            result.add("want", "want", token)
        if token.endswith(("ுங்க", "ுங்கள்", "unga", "ungal")):
            result.add("polite", "please", token)
        if TAMIL.match(token) and token.endswith(("வில்லை", "யல", "யலை", "ாது")) and not matches[index]:
            result.add("negation", "no", token)
        if matches[index]:
            entry, variant = matches[index]
            result.add(entry.kind, entry.key, token, variant=variant)
        elif token not in STOPWORDS and skeleton(token) not in _ROM_STOP and token not in result.unknown:
            result.unknown.append(token)

    for index, token in enumerate(tokens):
        if index in used:
            continue
        part = ACHES.get(token) or next((body for word, body in ACHES.items() if not word.isascii() and token.startswith(word) and "வலி" in token), None)
        if part or (TAMIL.match(token) and "வலி" in token) or (token.isascii() and len(token) > 6 and token.endswith(("vali", "valikudhu", "valikuthu"))):
            result.add("pain", "pain", token)
            if part:
                result.add("body", part, token)
    if result.has("need", "charger"):
        result.remove("need", "phone")
        result.remove("negation", "no")

    if result.has("time", "yesterday"):
        result.past = True
    if result.has("person") and result.has("need", "phone"):
        result.remove("need", "phone")
        result.add("action", "call", "phone")
    if result.has("action", "call") and not result.has("person"):
        result.remove("action", "call")
        result.add("need", "make_call", "call")
    if result.has("person") and result.has("action") and result.has("need", "help"):
        result.remove("need", "help")
        result.add("polite", "please", "help")
    if result.has("social", "not_well") and result.has("negation"):
        result.remove("negation", "no")
    switched = [key for key in ("fan", "light", "tv") if result.has("need", key)]
    if switched and any(token in SWITCH_OFF for token in tokens):
        result.add("negation", "no", "off")
    elif switched and any(token in SWITCH_ON for token in tokens):
        result.remove("negation", "no")
    if result.has("need", "dish_curd_rice"):
        result.remove("need", "dish_rice")
    when = [index for index, token in enumerate(tokens) if token in WHEN and index not in used]
    if when and result.has("person") and not result.has("ask"):
        result.add("ask", "when_come", tokens[when[0]])
    if result.has("pain") and not result.has("body") and "back" in tokens:
        result.add("body", "back", "back")
    where = [index for index, token in enumerate(tokens) if token in WHERE and index not in used]
    if where and not result.has("ask") and (result.has("person") or any(NEEDS.get(key, {}).get("type") == "thing" or key == "toilet" for key in result.keys("need"))):
        result.add("ask", "where", tokens[where[0]])
    if "time" in tokens and set(tokens) <= BARE_TIME:
        result.add("ask", "time", "time")
        result.remove("polite", "please")
        result.remove("time", "now")
        result.unknown = [token for token in result.unknown if token != "time"]
    return result


def summary(analysis: Analysis) -> dict:
    grouped = {kind: [item.key for item in analysis.of(kind)] for kind in SHOWN}
    return {
        "recognised": [{"word": item.word, "kind": item.kind, "concept": item.key, "source": item.source} for item in analysis.items if item.kind not in FLAGS or item.kind == "negation"],
        "unrecognised": analysis.unknown,
        "people": grouped["person"],
        "actions": grouped["action"],
        "needs": grouped["need"],
        "feelings": grouped["feeling"],
        "body": grouped["body"],
        "times": grouped["time"],
        "social": grouped["social"],
        "urgent": grouped["urgent"],
        "questions": grouped["ask"],
        "requests": grouped["request"],
        "symptoms": grouped["symptom"],
        "negated": analysis.has("negation"),
        "past": analysis.past,
        "language_mix": analysis.mix,
        "register": analysis.register if analysis.language == "ta" else None,
    }
