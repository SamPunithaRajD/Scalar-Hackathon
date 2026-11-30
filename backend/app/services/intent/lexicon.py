from dataclasses import dataclass, field


@dataclass(frozen=True)
class Entry:
    kind: str
    key: str
    en: tuple[str, ...] = ()
    ta: tuple[str, ...] = ()
    rom: tuple[str, ...] = ()
    variants: dict[str, str] = field(default_factory=dict)


def entry(kind, key, en=(), ta=(), rom=(), **variants):
    mapped = {pattern: variant for variant, patterns in variants.items() for pattern in patterns}
    tamil = tuple(pattern for pattern in mapped if not pattern.isascii())
    latin = tuple(pattern for pattern in mapped if pattern.isascii())
    return Entry(kind, key, tuple(en), tuple(ta) + tamil, tuple(rom) + latin, mapped)


def _person(en, pronoun, en_own, ta_own, nom, acc, dat, with_w, with_s):
    return {
        "en": en, "pronoun": pronoun, "en_own": en_own, "ta_own": ta_own, "nom": nom, "acc": acc, "dat": dat,
        "with_w": with_w, "with_s": with_s, "about_w": f"{acc}ப் பற்றி", "about_s": f"{acc}ப் பத்தி",
    }


PEOPLE = {
    "daughter": _person("daughter", "her", True, True, "மகள்", "மகளை", "மகளுக்கு", "மகளிடம்", "மகள்கிட்ட"),
    "son": _person("son", "him", True, True, "மகன்", "மகனை", "மகனுக்கு", "மகனிடம்", "மகன்கிட்ட"),
    "mother": _person("mother", "her", True, False, "அம்மா", "அம்மாவை", "அம்மாவுக்கு", "அம்மாவிடம்", "அம்மாகிட்ட"),
    "father": _person("father", "him", True, False, "அப்பா", "அப்பாவை", "அப்பாவுக்கு", "அப்பாவிடம்", "அப்பாகிட்ட"),
    "wife": _person("wife", "her", True, True, "மனைவி", "மனைவியை", "மனைவிக்கு", "மனைவியிடம்", "மனைவிகிட்ட"),
    "husband": _person("husband", "him", True, True, "கணவர்", "கணவரை", "கணவருக்கு", "கணவரிடம்", "கணவர்கிட்ட"),
    "brother": _person("brother", "him", True, True, "அண்ணன்", "அண்ணனை", "அண்ணனுக்கு", "அண்ணனிடம்", "அண்ணன்கிட்ட"),
    "younger_brother": _person("brother", "him", True, True, "தம்பி", "தம்பியை", "தம்பிக்கு", "தம்பியிடம்", "தம்பிகிட்ட"),
    "sister": _person("sister", "her", True, True, "அக்கா", "அக்காவை", "அக்காவுக்கு", "அக்காவிடம்", "அக்காகிட்ட"),
    "younger_sister": _person("sister", "her", True, True, "தங்கை", "தங்கையை", "தங்கைக்கு", "தங்கையிடம்", "தங்கச்சிகிட்ட"),
    "grandmother": _person("grandmother", "her", True, False, "பாட்டி", "பாட்டியை", "பாட்டிக்கு", "பாட்டியிடம்", "பாட்டிகிட்ட"),
    "grandfather": _person("grandfather", "him", True, False, "தாத்தா", "தாத்தாவை", "தாத்தாவுக்கு", "தாத்தாவிடம்", "தாத்தாகிட்ட"),
    "grandson": _person("grandson", "him", True, True, "பேரன்", "பேரனை", "பேரனுக்கு", "பேரனிடம்", "பேரன்கிட்ட"),
    "granddaughter": _person("granddaughter", "her", True, True, "பேத்தி", "பேத்தியை", "பேத்திக்கு", "பேத்தியிடம்", "பேத்திகிட்ட"),
    "family": _person("family", "them", True, True, "குடும்பம்", "குடும்பத்தை", "குடும்பத்துக்கு", "குடும்பத்தோடு", "குடும்பத்தோட"),
    "friend": _person("friend", "them", True, True, "நண்பர்", "நண்பரை", "நண்பருக்கு", "நண்பரிடம்", "நண்பர்கிட்ட"),
    "doctor": _person("the doctor", "them", False, False, "டாக்டர்", "டாக்டரை", "டாக்டருக்கு", "டாக்டரிடம்", "டாக்டர்கிட்ட"),
    "nurse": _person("the nurse", "them", False, False, "நர்ஸ்", "நர்ஸை", "நர்ஸுக்கு", "நர்ஸிடம்", "நர்ஸ்கிட்ட"),
}

VOCATIVE = {"mother": "Mum", "father": "Dad", "doctor": "Doctor", "nurse": "Nurse", "grandmother": "Grandma", "grandfather": "Grandpa"}

PAST_NEEDS = {
    "food": {"en": "I ate{t}.", "w": "{t}நான் சாப்பிட்டேன்.", "s": "{t}சாப்டேன்."},
    "medicine": {"en": "I took my medicine{t}.", "w": "{t}நான் மருந்து சாப்பிட்டேன்.", "s": "{t}மருந்து சாப்டேன்."},
    "sleep": {"en": "I slept{t}.", "w": "{t}நான் தூங்கினேன்.", "s": "{t}தூங்கினேன்."},
    "bath": {"en": "I had a bath{t}.", "w": "{t}நான் குளித்தேன்.", "s": "{t}குளிச்சேன்."},
    "water": {"en": "I drank some water{t}.", "w": "{t}நான் தண்ணீர் குடித்தேன்.", "s": "{t}தண்ணி குடிச்சேன்."},
}

NEEDS = {
    "water": {"type": "thing", "en": "some water", "bare": "water", "ta": "தண்ணீர்"},
    "tea": {"type": "thing", "en": "some tea", "bare": "tea", "ta": "டீ"},
    "coffee": {"type": "thing", "en": "a cup of coffee", "bare": "coffee", "ta": "காபி"},
    "food": {"type": "thing", "en": "something to eat", "bare": "anything to eat", "ta": "சாப்பாடு"},
    "medicine": {"type": "thing", "en": "my medicine", "bare": "my medicine", "ta": "என் மருந்து"},
    "blanket": {"type": "thing", "en": "a blanket", "bare": "a blanket", "ta": "போர்வை"},
    "glasses": {"type": "thing", "en": "my glasses", "bare": "my glasses", "ta": "என் கண்ணாடி"},
    "charger": {"type": "thing", "en": "my phone charger", "bare": "the charger", "ta": "சார்ஜர்"},
    "phone": {"type": "thing", "en": "my phone", "bare": "my phone", "ta": "என் போன்"},
    "help": {"type": "thing", "en": "some help", "bare": "help", "ta": "உதவி"},
    "clothes": {"type": "thing", "en": "a change of clothes", "bare": "fresh clothes", "ta": "மாற்றுத் துணி", "ta_s": "வேற டிரஸ்"},
    "fan": {"type": "thing", "en": "the fan on", "bare": "the fan on", "ta": "ஃபேன்"},
    "light": {"type": "thing", "en": "the light on", "bare": "the light on", "ta": "லைட்"},
    "tv": {"type": "thing", "en": "the TV on", "bare": "the TV on", "ta": "டிவி"},
    "toilet": {"type": "activity", "en": "go to the toilet", "ta": "பாத்ரூம் போக"},
    "bath": {"type": "activity", "en": "take a bath", "ta": "குளிக்க"},
    "rest": {"type": "activity", "en": "rest for a while", "ta": "ஓய்வெடுக்க"},
    "sleep": {"type": "activity", "en": "sleep", "ta": "தூங்க"},
    "sit": {"type": "activity", "en": "sit up", "ta": "உட்கார", "ta_s": "உக்கார"},
    "lie_down": {"type": "activity", "en": "lie down", "ta": "படுக்க"},
    "home": {"type": "activity", "en": "go home", "ta": "வீட்டுக்குப் போக"},
    "outside": {"type": "activity", "en": "go outside", "ta": "வெளியே போக"},
    "walk": {"type": "activity", "en": "go for a short walk", "ta": "கொஞ்சம் நடக்க"},
    "hospital": {"type": "activity", "en": "go to the hospital", "ta": "மருத்துவமனைக்குப் போக"},
    "temple": {"type": "activity", "en": "go to the temple", "ta": "கோயிலுக்குப் போக"},
    "make_call": {"type": "activity", "en": "make a phone call", "ta": "ஒரு போன் செய்ய", "ta_s": "ஒரு போன் பண்ண"},
}

FEELINGS = {
    "sad": {"en": "sad", "ta": "சோகமாக", "follow_en": "I would like to talk to someone.", "follow_w": "யாரிடமாவது பேச வேண்டும்.", "follow_s": "யார்கிட்டயாவது பேசணும்."},
    "lonely": {"en": "lonely", "ta": "தனிமையாக", "follow_en": "Could you stay with me for a while?", "follow_w": "கொஞ்ச நேரம் என்னுடன் இருங்கள்.", "follow_s": "கொஞ்ச நேரம் என்கூட இருங்க."},
    "worried": {"en": "worried", "ta": "கவலையாக", "follow_en": "Can we talk about it?", "follow_w": "இதைப் பற்றிப் பேசலாமா?", "follow_s": "இதைப் பத்திப் பேசலாமா?"},
    "scared": {"en": "scared", "ta": "பயமாக", "follow_en": "Please stay with me.", "follow_w": "தயவுசெய்து என்னுடன் இருங்கள்.", "follow_s": "ப்ளீஸ், என்கூட இருங்க."},
    "tired": {"en": "tired", "ta": "சோர்வாக", "follow_en": "I would like to rest for a while.", "follow_w": "நான் கொஞ்சம் ஓய்வெடுக்க வேண்டும்.", "follow_s": "கொஞ்சம் ஓய்வெடுக்கணும்."},
    "angry": {"en": "upset", "ta": "கோபமாக", "follow_en": "I need a moment, please.", "follow_w": "எனக்குக் கொஞ்ச நேரம் வேண்டும்.", "follow_s": "எனக்குக் கொஞ்ச நேரம் வேணும்."},
    "happy": {"en": "happy", "ta": "சந்தோஷமாக"},
    "cold": {"en": "cold", "ta": "குளிராக", "follow_en": "Could I have a blanket, please?", "follow_w": "எனக்கு ஒரு போர்வை வேண்டும்.", "follow_s": "ஒரு போர்வை வேணும்."},
    "hot": {"en": "hot", "ta": "புழுக்கமாக", "follow_en": "Could you switch on the fan, please?", "follow_w": "தயவுசெய்து ஃபேனைப் போடுங்கள்.", "follow_s": "ஃபேன் போடுங்க."},
    "dizzy": {"en": "dizzy", "ta": "மயக்கமாக", "follow_en": "I need to sit down.", "follow_w": "நான் உட்கார வேண்டும்.", "follow_s": "உக்காரணும்."},
}

BODY = {
    "head": {"en": "head", "ta": "தலை"},
    "chest": {"en": "chest", "ta": "நெஞ்சு"},
    "stomach": {"en": "stomach", "ta": "வயிறு"},
    "hand": {"en": "hand", "ta": "கை"},
    "leg": {"en": "leg", "ta": "கால்"},
    "back": {"en": "back", "ta": "முதுகு"},
    "tooth": {"en": "tooth", "ta": "பல்"},
    "ear": {"en": "ear", "ta": "காது"},
    "eye": {"en": "eye", "ta": "கண்"},
    "throat": {"en": "throat", "ta": "தொண்டை"},
}

TIMES = {
    "yesterday": {"en": "yesterday", "w": "நேற்று", "s": "நேத்து"},
    "today": {"en": "today", "w": "இன்று", "s": "இன்னைக்கு"},
    "now": {"en": "now", "w": "இப்போது", "s": "இப்போ"},
    "tomorrow": {"en": "tomorrow", "w": "நாளை", "s": "நாளைக்கு"},
    "morning": {"en": "this morning", "w": "காலையில்", "s": "காலைல"},
    "afternoon": {"en": "this afternoon", "w": "மதியம்", "s": "மதியம்"},
    "evening": {"en": "this evening", "w": "மாலையில்", "s": "சாயங்காலம்"},
    "night": {"en": "tonight", "w": "இரவு", "s": "ராத்திரி"},
    "later": {"en": "later", "w": "பிறகு", "s": "அப்புறம்"},
}

ENTRIES = [
    entry("person", "daughter", ["daughter", "daughters"], ["மகள*", "மகல*", "மகழ*", "மவள*", "பொண்ணு*", "பொண்ண*"], ["magal*", "makal*", "mahal*", "ponnu*"]),
    entry("person", "son", ["son", "sons"], ["மகன*", "மவன*", "பையன*"], ["magan*", "makan*", "mahan*", "paiyan*", "payyan*"]),
    entry("person", "mother", ["mother", "mom", "mum", "mummy", "mommy"], ["அம்மா*"], ["amma*", "ammaa*", "mummy*"]),
    entry("person", "father", ["father", "dad", "daddy"], ["அப்பா*"], ["appa*", "appaa*", "daddy*"]),
    entry("person", "wife", ["wife"], ["மனைவி*", "பொண்டாட்டி*", "வைஃப்*"], ["manaivi*", "pondatti*", "pondaatti*"]),
    entry("person", "husband", ["husband"], ["கணவர*", "கணவன*", "புருஷன*", "வீட்டுக்காரர*"], ["kanavar*", "kanavan*", "purushan*", "veetukaarar*"]),
    entry("person", "brother", ["brother", "brothers", "bro"], ["அண்ணன*", "அண்ணா", "அண்ணாவ*", "அண்ணாகிட்ட", "சகோதர*"], ["annan*", "anna", "annaa", "annavuku", "annakitta"]),
    entry("person", "younger_brother", [], ["தம்பி*"], ["thambi*", "tambi*"]),
    entry("person", "sister", ["sister", "sisters", "sis"], ["அக்கா*"], ["akka*", "akkaa*"]),
    entry("person", "younger_sister", [], ["தங்கை*", "தங்கச்சி*"], ["thangai*", "thangachi*", "thangachchi*"]),
    entry("person", "grandmother", ["grandmother", "grandma", "granny", "grandmom"], ["பாட்டி*"], ["paati*", "patti", "paatti*"]),
    entry("person", "grandfather", ["grandfather", "grandpa", "granddad", "grandad"], ["தாத்தா*"], ["thatha*", "thaatha*", "tata*"]),
    entry("person", "grandson", ["grandson", "grandsons"], ["பேரன*"], ["peran*", "pearan*"]),
    entry("person", "granddaughter", ["granddaughter", "granddaughters"], ["பேத்தி*"], ["pethi*", "peththi*", "pethhi*"]),
    entry("person", "family", ["family", "families"], ["குடும்ப*", "பேமிலி*", "ஃபேமிலி*"], ["kudumba*", "kudumbam*", "family*"]),
    entry("person", "friend", ["friend", "friends"], ["நண்ப*", "பிரண்ட*", "ஃப்ரெண்ட*", "ப்ரெண்ட*"], ["nanban*", "nanbar*", "nanba", "friendu*"]),
    entry("person", "doctor", ["doctor", "doctors", "doc"], ["டாக்டர*", "மருத்துவர*", "மருத்தவர*", "மறுத்தவர*", "மறுத்துவர*", "டாக்டரை*"], ["doctor*", "daktar*", "maruthuvar*"]),
    entry("person", "nurse", ["nurse", "nurses"], ["நர்ஸ*", "நர்ஸ்*", "செவிலி*"], ["nurse*", "nursu*"]),

    entry("action", "talk", ["talk", "talking", "speak", "speaking", "tell", "chat"], ["பேச*"], ["pesa*", "pesu*", "pesan*", "pesanum", "peasanum"]),
    entry("action", "call", ["call", "calling", "called", "ring"], ["கூப்பிடு*", "கூப்பிட*", "கூப்டு*"], ["koopidu*", "kupidu*", "kooptu*", "koopdu*"]),
    entry("action", "see", ["see", "seeing", "visit", "meet", "meeting", "appointment", "checkup"], ["பார்க்க*", "பாக்க*", "பார்த்து", "சந்திக்க*", "அப்பாயின்ட்*", "அப்பாய்ண்ட்*", "அப்பாய்ன்*", "அப்பாயின்*", "அப்பாய்ண்*"], ["paakka*", "paaka*", "paarka*", "paarkka*", "parkka*", "pakkanum", "paakanum"]),
    entry("action", "come", ["come", "coming"], ["வரணும்", "வர", "வரச்*", "வாங்க", "வரட்டும்", "வரவேண்டும்", "வரச்சொல்லு*"], ["varanum", "vara", "vaanga", "varattum", "varasollu*", "varachollu*"]),
    entry("action", "miss", ["miss", "missed", "missing"], ["ஏக்க*", "மிஸ்", "ஞாபக*"], ["miss*", "nyabagam*", "gnabagam*", "yekkam*"]),

    entry("need", "water", ["water", "drink", "thirsty"], ["தண்ணீர*", "தாகம*"], ["thaneer*", "thanneer*", "thagam*", "thaagam*"], **{"தண்ணி": ["தண்ணி*", "thanni*", "dhanni*", "thani"]}),
    entry("need", "tea", ["tea", "chai"], ["டீ", "டீய*", "தேநீர*"], ["tea*", "teea", "chaaya", "theneer*"]),
    entry("need", "coffee", ["coffee"], ["காபி*", "காப்பி*"], ["kaapi*", "kapi*", "coffee*", "kaafi*"]),
    entry("need", "food", ["food", "eat", "eating", "ate", "eaten", "hungry", "breakfast", "lunch", "dinner", "meal"], ["சாப்பா*", "சாப்பிட*", "சாப்ட*", "பசி*", "டிபன்*"], ["saapadu*", "sapadu*", "saappadu*", "chaapadu*", "saapida*", "sapida*", "saapta*", "saapt*", "pasi*", "tiffin*"], **{"உணவு": ["உணவ*"]}),
    entry("need", "medicine", ["medicine", "medicines", "tablet", "tablets", "pill", "pills"], ["மருந்த*", "மருந்து*"], ["marundhu*", "marunthu*", "marundu*", "tablet*"], **{"என் மாத்திரை": ["மாத்திரை*"]}),
    entry("need", "blanket", ["blanket"], ["போர்வை*"], ["porvai*", "poorvai*", "blanket*"]),
    entry("need", "glasses", ["glasses", "spectacles", "specs"], ["கண்ணாடி*"], ["kannadi*", "kannaadi*"]),
    entry("need", "phone", ["phone", "mobile", "cellphone"], ["போன்*", "மொபைல்*", "கைபேசி*"], ["phonela", "phoneu", "phonu", "mobilela", "mobile*"]),
    entry("need", "charger", ["charge", "charger", "charging"], ["சார்ஜ்*", "சார்ஜர்*"], ["charge*", "chaarj*", "charj*", "sarj*"]),
    entry("need", "help", ["help", "helping"], ["உதவ*", "ஹெல்ப்*"], ["udhavi*", "uthavi*", "udavi*", "helpu*"]),
    entry("need", "clothes", ["clothes", "dress", "shirt", "clothing"], ["டிரஸ்*", "ட்ரெஸ்*", "டிரெஸ்*", "துணி*", "சட்டை*"], ["dressu*", "thuni*", "sattai*", "dress*"]),
    entry("need", "fan", ["fan"], ["ஃபேன்*", "பேன்*", "மின்விசிறி*"], ["fanu*", "fan*", "fanna", "fanai"]),
    entry("need", "light", ["light", "lights", "lamp"], ["லைட்*", "விளக்கு*"], ["lightu*", "lighta", "vilakku*"]),
    entry("need", "tv", ["tv", "television"], ["டிவி*", "டீவி*", "தொலைக்காட்சி*"], ["tvla", "tivi*", "teevee*"]),
    entry("need", "toilet", ["toilet", "bathroom", "washroom", "loo", "pee", "urine", "potty"], ["பாத்ரூம்*", "கழிப்பறை*", "டாய்லெட்*", "ஒன்னுக்கு*", "ரெண்டுக்கு*"], ["bathroom*", "toilet*", "onnukku*", "onuku*", "rendukku*"]),
    entry("need", "bath", ["bath", "shower", "bathe", "wash"], ["குளிக்க*", "குளியல்*", "குளிச்*"], ["kulikka*", "kulika*", "kulikanum", "kulich*"]),
    entry("need", "rest", ["rest"], ["ஓய்வ*"], ["oyvu*", "oivu*", "rest*"]),
    entry("need", "sleep", ["sleep", "sleepy", "nap"], ["தூங்க*", "தூக்கம*"], ["thoonga*", "thunga*", "thookam*", "thookkam*", "thukkam*"]),
    entry("need", "sit", ["sit", "sitting"], ["உட்கார*", "உக்கார*"], ["ukkara*", "ukkaara*", "utkara*", "utkaara*"]),
    entry("need", "lie_down", ["lie", "lying"], ["படுக்க*", "படுத்து*"], ["padukka*", "paduka*", "paduthu*"]),
    entry("need", "home", ["home", "house"], ["வீட்டு*", "வீடு*"], ["veedu*", "veetu*", "veettu*", "veetuku", "veetukku"]),
    entry("need", "outside", ["outside"], ["வெளியே*", "வெளிய*"], ["veliya*", "veliye*", "veliyila"]),
    entry("need", "walk", ["walk", "walking"], ["நடக்க*", "வாக்கிங்*"], ["nadakka*", "nadaka*", "walking*"]),
    entry("need", "hospital", ["hospital"], ["மருத்துவமனை*", "ஆஸ்பத்திரி*", "ஹாஸ்பிட*"], ["hospital*", "aaspathiri*", "aspathri*", "aaspatri*"]),
    entry("need", "temple", ["temple"], ["கோயில்*", "கோவில்*"], ["kovil*", "koyil*", "koil*"]),

    entry("feeling", "sad", ["sad", "unhappy"], ["சோக*"], ["sogam*", "sokam*", "sogama*", "varutham*", "kashtam*", "kastam*"], **{"வருத்தமாக": ["வருத்த*"], "கஷ்டமாக": ["கஷ்ட*"]}),
    entry("feeling", "lonely", ["lonely", "alone"], ["தனிமை*"], ["thanimai*", "thanimaiya"], **{"தனியாக": ["தனியா*"]}),
    entry("feeling", "worried", ["worried", "worry", "anxious", "tense", "nervous"], ["கவலை*"], ["kavalai*", "kavala", "tension*"], **{"டென்ஷனாக": ["டென்ஷன்*"]}),
    entry("feeling", "scared", ["scared", "afraid", "frightened", "fear"], ["பயம*", "பயமா*", "பயந்*", "பயப்ப*"], ["bayam*", "payam*", "bayama*", "bayanth*", "bayand*"]),
    entry("feeling", "tired", ["tired", "exhausted", "weak"], ["சோர்வ*"], ["sorvu*", "sorva*", "kalaippu*", "tired*"], **{"களைப்பாக": ["களைப்*"]}),
    entry("feeling", "angry", ["angry", "upset", "frustrated", "annoyed", "irritated"], ["கோப*"], ["kobam*", "kopam*", "kobama*"], **{"எரிச்சலாக": ["எரிச்ச*"]}),
    entry("feeling", "happy", ["happy", "glad"], ["சந்தோஷ*", "சந்தோச*"], ["santhosham*", "sandhosham*", "santhosam*", "sandosam*", "happy*"], **{"மகிழ்ச்சியாக": ["மகிழ்ச்சி*"]}),
    entry("feeling", "cold", ["cold", "chilly", "freezing", "shivering"], ["குளிர*", "குளிரு*"], ["kulir*", "kuliru*", "kuluru*"]),
    entry("feeling", "hot", ["hot", "sweating", "sweaty", "warm"], ["புழுக்க*", "வேர்க்*", "வியர்*", "சூடா*"], ["puzhukkam*", "pulukkam*", "verkku*", "verku*", "soodaa*", "sooda"]),
    entry("feeling", "dizzy", ["dizzy", "giddy", "lightheaded", "faint"], ["மயக்க*", "சுத்து*", "சுற்று*", "தலைசுத்*"], ["mayakkam*", "mayakama*", "mayakam*", "suthudhu", "suththudhu", "suthuthu", "sutthudhu"]),

    entry("pain", "pain", ["pain", "hurt", "hurts", "hurting", "ache", "aching", "sore", "painful"], ["வலி*"], ["vali*", "valikkudhu", "valikudhu", "valikuthu", "valikithu", "valikuthe"]),
    entry("body", "head", ["head", "headache"], ["தலை*"], ["thalai*", "thala", "thalaila", "thalaivali"]),
    entry("body", "chest", ["chest"], ["நெஞ்சு*", "நெஞ்ச*"], ["nenju*", "nenjil*", "nenchu*", "nenjula"]),
    entry("body", "stomach", ["stomach", "tummy", "belly"], ["வயிறு*", "வயித்*", "வயிற்*"], ["vayiru*", "vayithu*", "vayitru*", "vaithu*", "vairu*"]),
    entry("body", "hand", ["hand", "hands", "arm", "arms"], ["கை", "கையில்", "கையில", "கைல", "கைகள்", "கையி*"], ["kai", "kaila", "kaiyil", "kaiyila", "kayi", "kaiyi"]),
    entry("body", "leg", ["leg", "legs", "foot", "feet", "knee", "knees"], ["கால்", "காலில்", "கால்ல", "காலு", "கால்கள்", "காலுல"], ["kaal", "kaalu", "kaalil", "kaalula"]),
    entry("body", "back", [], ["முதுகு*"], ["muthugu*", "mudhugu*", "muthuku*"]),
    entry("body", "tooth", ["tooth", "teeth", "toothache"], ["பல்", "பல்லு*", "பல்லில்", "பல்ல"], ["pallu*", "pal", "palla"]),
    entry("body", "ear", ["ear", "ears", "earache"], ["காது*"], ["kaathu*", "kadhu*", "kaadhu*"]),
    entry("body", "eye", ["eye", "eyes"], ["கண்", "கண்ணு*", "கண்ணில்", "கண்ல"], ["kannu*", "kan", "kannula"]),
    entry("body", "throat", ["throat"], ["தொண்டை*"], ["thondai*", "thonda", "tondai*"]),

    entry("time", "yesterday", ["yesterday"], ["நேற்று", "நேத்து", "நேத்தி", "நேட்டு"], ["nethu", "neththu", "netru", "naethu", "nettu", "nethiki"]),
    entry("time", "today", ["today"], ["இன்று", "இன்னைக்கு", "இன்னிக்கு"], ["innaikku", "innaiku", "inniki", "inniku", "indru", "inaiku", "innikki"]),
    entry("time", "now", ["now"], ["இப்போது", "இப்போ", "இப்ப", "இப்பவே", "இப்போதே"], ["ippo", "ippa", "ippave", "ippove", "ippodhu", "ipo"]),
    entry("time", "tomorrow", ["tomorrow"], ["நாளை", "நாளைக்கு"], ["naalai", "naalaikku", "naalaiku", "nalaiku", "naaliku", "naalikki"]),
    entry("time", "morning", ["morning"], ["காலை", "காலையில்", "காலைல"], ["kaalai", "kaalaila", "kaalaiyila", "kalaila"]),
    entry("time", "afternoon", ["afternoon"], ["மதியம்", "மத்தியானம்"], ["madhiyam", "mathiyam", "mathiyaanam", "madhiyanam"]),
    entry("time", "evening", ["evening"], ["மாலை", "மாலையில்", "சாயங்காலம்", "சாயந்திரம்"], ["saayangaalam", "sayangalam", "saayandhiram", "saayanthiram", "maalai"]),
    entry("time", "night", ["night", "tonight"], ["இரவு", "ராத்திரி", "ராத்திரியில்", "நைட்*"], ["raathiri", "raathri", "rathiri", "ratri", "iravu", "nightu"]),
    entry("time", "later", ["later"], ["அப்புறம்", "பிறகு"], ["apparam", "appuram", "approm", "piragu", "piraku"]),

    entry("want", "want", ["want", "wanted", "need", "needed", "wanna", "would", "like"], ["வேண்டு*", "வேணு*", "தேவை*", "விரும்பு*", "ஆசை*"], ["venum*", "vennum", "vendum*", "thevai*", "theva", "venu", "aasai*"]),
    entry("negation", "no", ["no", "not", "don't", "dont", "never", "didn't", "doesn't", "nothing", "nope", "off"], ["வேண்டா*", "வேணா*", "இல்லை", "இல்ல", "இல்லங்க", "ஆஃப்*", "ஆப்*", "நிறுத்து*", "அணை*"], ["venam", "venaam", "vendam", "vendaam", "illa", "illai", "illainga", "illanga", "offu", "aff", "niruthu*"]),
    entry("feel", "feel", ["feel", "feeling", "felt"], ["உணர்*"]),
    entry("polite", "please", ["please", "pls", "plz"], ["தயவுசெய்து", "ப்ளீஸ்", "பிளீஸ்"], ["please*", "plsss", "dhayavuseidhu", "thayavuseithu"]),
]


@dataclass(frozen=True)
class Phrase:
    kind: str
    key: str
    en: tuple[str, ...] = ()
    ta: tuple[str, ...] = ()
    rom: tuple[str, ...] = ()


def phrase(kind, key, en=(), ta=(), rom=()):
    return Phrase(kind, key, tuple(en), tuple(ta), tuple(rom))


PHRASES = [
    phrase("urgent", "breath",
           ["can't breathe", "cannot breathe", "cant breathe", "can not breathe", "short of breath", "breathless", "breathing problem", "breathing difficulty"],
           ["மூச்சு விட முடியல*", "மூச்சு விட முடியவில்லை", "மூச்சு விட முடியாம*", "மூச்சு வாங்கு*", "மூச்சு*", "மூச்சுத்*"],
           ["moochu|mucchu|moochi vida|vida mudiyala*|mudiyalai|mudila|mudiyale", "moochu|mucchu vaangu*", "moochu*", "mucchu*", "moochi*", "swasam*"]),
    phrase("urgent", "urgent",
           ["emergency", "urgent", "urgently", "ambulance", "help me now", "save me", "help quickly"],
           ["அவசர*", "ஆம்புலன்ஸ்*", "காப்பாத்து*", "காப்பாற்று*"],
           ["avasaram*", "avasara*", "kaapathu*", "kapathu*", "kaappaathu*"]),
    phrase("social", "good_morning", ["good morning", "gud morning"], ["காலை வணக்கம்", "குட் மார்னிங்"], ["kaalai vanakkam"]),
    phrase("social", "good_night", ["good night", "goodnight", "gud night"], ["இனிய இரவு", "குட் நைட்"], ["iniya iravu"]),
    phrase("social", "birthday", ["happy birthday", "many happy returns"], ["பிறந்தநாள் வாழ்த்து*", "பிறந்த நாள் வாழ்த்து*", "ஹேப்பி பர்த்டே"], ["piranthanaal vaazhthukkal", "pirandhanaal vazhthukkal"]),
    phrase("social", "how_are_you",
           ["how are you", "how r u", "how are u", "how're you", "how do you do", "how are you doing", "how is it going", "how you doing"],
           ["எப்படி இருக்*", "எப்டி இருக்*", "நலமா*", "சௌக்கியமா*", "சௌக்யமா*", "நல்லா இருக்கீங்களா*", "நல்லா இருக்கியா*"],
           ["eppadi|epdi|epudi|eppudi|yeppadi|eppidi|epadi|yepdi|eppdi|yepudi iruk*", "nalama*", "nalamaa*", "sowkiyama*", "saukiyama*",
            "sowkyama*", "nalla irukeengala", "nalla irukingala", "nalla irukiya", "nalla irukkingala"]),
    phrase("social", "greeting",
           ["hello", "hi", "hey", "hii", "helo", "hallo", "namaste", "namaskar", "greetings"],
           ["வணக்கம்*", "ஹலோ", "ஹாய்", "நமஸ்காரம்*", "நமஸ்தே"],
           ["vanakkam*", "vanakam*", "vannakkam*", "vannakam*", "vanakkamunga", "namaskaram*"]),
    phrase("social", "not_well",
           ["not well", "not feeling well", "unwell", "not fine", "not good", "feeling sick", "i am sick", "i'm sick", "sick"],
           ["உடம்பு சரியில்ல*", "உடம்பு முடியல*", "உடம்பு சரி இல்ல*", "சரியில்லை"],
           ["udambu sariyilla*", "udambu sari illa*", "udambu mudiyala", "odambu sariyilla*", "sariyilla*", "mudiyala"]),
    phrase("social", "fine",
           ["i am fine", "i'm fine", "im fine", "i am good", "i'm good", "im good", "i am ok", "i'm ok", "i am okay", "i'm okay",
            "i am well", "i'm well", "doing well", "doing good", "fine", "all good"],
           ["நல்லா இருக்*", "நலமாக இருக்*", "நல்லா தான் இருக்*", "நலம்", "நலமாக"],
           ["nalla iruk*", "nallaa iruk*", "nalla thaan iruk*", "nalla than iruk*", "nalam"]),
    phrase("social", "thanks",
           ["thank you", "thanks", "thank u", "thanku", "thankyou", "thx", "many thanks"],
           ["நன்றி*", "தேங்க்ஸ்", "தேங்க் யூ", "தேங்க்யூ"],
           ["nandri*", "nanri*"]),
    phrase("social", "sorry",
           ["sorry", "i am sorry", "i'm sorry", "excuse me", "apologies", "my mistake"],
           ["மன்னி*", "சாரி", "ஸாரி"],
           ["mannikavum", "mannikkavum", "mannichidunga", "mannichu*", "manni*"]),
    phrase("social", "bye",
           ["bye", "goodbye", "good bye", "bye bye", "see you", "see you later", "see you soon", "take care", "byee"],
           ["போயிட்டு வர*", "போய் வர*", "போயிட்டு வாரேன்", "பை", "டாட்டா"],
           ["poitu|poittu|poyittu|poyitu|poi var*", "poitu|poittu|poyittu vaar*", "tata*"]),
    phrase("social", "wait",
           ["wait", "one minute", "one moment", "just a minute", "just a moment", "hold on", "give me a minute", "give me a moment"],
           ["ஒரு நிமிஷம்", "ஒரு நிமிடம்", "கொஞ்சம் இரு*", "காத்திரு*", "வெயிட்*"],
           ["konjam iru*", "konjam wait*", "oru nimisham", "oru nimidam", "waitu*"]),
    phrase("social", "repeat",
           ["say that again", "say it again", "say again", "repeat", "repeat that", "repeat please", "pardon", "come again", "once more", "what did you say"],
           ["திரும்ப சொல்*", "மறுபடி சொல்*", "மறுபடியும் சொல்*", "மீண்டும் சொல்*", "என்ன சொன்னீங்க*"],
           ["thirumba sol*", "thirumbi sol*", "marupadi sol*", "marupadiyum sol*", "enna sonneenga*", "enna sonninga*", "repeatu*"]),
    phrase("social", "slow",
           ["slowly", "slow down", "speak slowly", "talk slowly", "too fast"],
           ["மெதுவா*", "மெதுவாக"],
           ["methuva*", "medhuva*", "methuvaa*", "slowa*"]),
    phrase("social", "not_understand",
           ["don't understand", "dont understand", "do not understand", "didn't understand", "didnt understand", "not clear", "can't understand", "cannot understand"],
           ["புரியல*", "புரியவில்லை", "புரியலை", "விளங்கல*"],
           ["puriyala*", "puriyalai", "puriyalla*", "puriyale", "puriyavillai", "vilangala*"]),
    phrase("social", "understand",
           ["i understand", "understood", "got it", "i see"],
           ["புரியுது", "புரிஞ்சுது", "புரிந்தது", "புரிகிறது", "புரிஞ்சிது"],
           ["puriyudhu", "puriyuthu", "purinjudhu", "purinjithu", "purinjidhu", "purinjuthu"]),
    phrase("social", "dont_know",
           ["don't know", "dont know", "do not know", "no idea", "not sure"],
           ["தெரியல*", "தெரியாது", "தெரியவில்லை", "தெரியலை"],
           ["theriyala*", "theriyadhu", "theriyathu", "teriyala*", "theriyalai", "theriyale"]),
    phrase("social", "name_question",
           ["what is your name", "what's your name", "whats your name", "your name"],
           ["உங்க பேர்*", "உங்க பெயர்*", "உங்கள் பெயர்*", "உன் பேர்*"],
           ["unga per*", "unga peru*", "unga peyar*", "un peru*", "un per*"]),
    phrase("social", "love", ["i love you", "love you", "love u"], ["லவ் யூ", "ஐ லவ் யூ"]),
    phrase("social", "yes", ["yes", "yeah", "yep", "yup", "sure", "of course"], ["ஆம்", "ஆமா*", "ஆமாம்*"], ["aama*", "aamaa*", "amam", "aamam*", "ama"]),
    phrase("social", "ok", ["ok", "okay", "okey", "alright", "all right", "okk"], ["சரி*", "ஓகே", "ஓக்கே"], ["sari*", "seri*", "sheri*"]),
]

NAME_PATTERNS = (
    r"\b(?:my name is|my name's|i am called|en peyar|en peru|en per|ennoda peru|ennoda per|en paer)\s+(?P<name>[^.,!?]+)",
    r"(?:என்(?:னுடைய|னோட)?\s+(?:பெயர்|பேரு|பேர்))\s+(?P<name>[^.,!?]+)",
)

EN_PAST = {"wanted", "felt", "missed", "was", "were", "called", "had", "didn't", "ate", "went", "came", "saw", "slept", "fell", "said", "told", "took"}
TA_PAST_STEMS = ("இருந்த", "நினைச்சேன்", "நினைத்தேன்", "விரும்பினேன்", "போனேன்", "பார்த்தேன்")
TA_PAST_ENDING = r"(?:த்த|ந்த|ட்ட|ற்ற|ச்ச|ஞ்ச|ன்ன|ின|ன|ண்ட|ன்ற|ந்)(?:ேன்|ோம்|ான்|ாள்|ார்|ாங்க|ீங்க|ாய்|ீர்கள்|ார்கள்|து|ுச்சு)$"
ROM_PAST_ENDING = r"(?:tten|nthen|nden|tthen|chen|njen|nnen|inen|ten|then|den|nden)$|(?:nthuchu|nduchu|chuchu|ttuchu)$"

STOPWORDS = {
    "i", "a", "an", "the", "to", "and", "or", "of", "my", "me", "is", "it", "in", "on", "at", "for", "so", "very",
    "you", "your", "be", "am", "are", "with", "this", "that", "some", "can", "could", "go", "get", "have", "her",
    "him", "them", "about", "really", "just", "um", "uh", "oh", "will", "do", "much", "little", "bit", "here",
    "i'm", "im", "i'd", "i've", "it's", "down", "up", "turn", "switch", "put", "take", "give", "bring", "let",
    "நான்", "எனக்கு", "என்", "என்னுடைய", "எனது", "ஒரு", "கொஞ்சம்", "ரொம்ப", "மிகவும்", "இங்கே", "இங்க", "இருக்கு",
    "இருக்கிறது", "இருக்கேன்", "இருக்கிறேன்", "அது", "இது", "போக", "போகணும்", "செய்ய", "பண்ண", "பண்ணணும்", "அவங்க",
    "என்னோட", "எனக்குக்", "கிட்ட", "தான்", "போடுங்க", "போடு", "போடுங்கள்", "குடுங்க", "கொடுங்கள்", "தாங்க", "ஏதாவது",
}

ROM_STOPWORDS = {
    "naan", "nan", "enakku", "enaku", "yenakku", "yenaku", "en", "ennoda", "ennudaiya", "oru", "konjam", "konjum", "romba", "rombha",
    "inga", "ingae", "irukku", "iruku", "irukkudhu", "ithu", "idhu", "adhu", "athu", "kitta", "kita", "dhaan", "thaan", "than", "podunga",
    "podu", "kudunga", "kodunga", "thaanga", "thanga", "edhavadhu", "ethavathu", "poganum", "pannanum", "pannunga", "seyyanum", "da", "di",
    "pa", "ma", "nga", "unga", "ungalukku", "avanga", "ivanga", "enna", "yenna", "ah", "la", "le",
}

SPOKEN_MARKERS = {
    "தண்ணி", "நேத்து", "இன்னைக்கு", "இன்னிக்கு", "இப்போ", "இப்ப", "இப்பவே", "இருக்கு", "வேணும்", "வேணாம்",
    "இங்க", "ராத்திரி", "காலைல", "இல்ல", "பண்ணணும்", "அப்புறம்", "ரொம்ப", "நாளைக்கு", "கால்ல", "கைல", "என்னோட",
    "நல்லா", "இருக்கேன்", "எப்டி", "மெதுவா", "என்னோட", "போன்ல", "பாக்க", "சாப்டேன்", "சாப்டு", "வேணாம்", "போயிட்டு", "சரியில்ல", "புரியல", "தெரியல",
}
SPOKEN_SUFFIXES = ("ணும்", "கிட்ட", "ங்க", "ச்சு", "க்குது", "ுது", "றீங்க", "யல", "ணும்னு", "ங்களேன்", "ன்ல")

CASE_SUFFIXES = (
    "ிலிருந்து", "ிலேருந்து", "லேருந்து", "ுக்கு", "க்கு", "ிடம்", "கிட்ட", "ோடு", "ோட", "ுடன்", "ில்", "ில", "ுல", "ல்", "ல",
    "ால்", "ுடைய", "ின்", "ை", "ும்", "ே", "ா", "தான்",
)
