import re
from dataclasses import dataclass, field

from app.services.intent.analysis import Analysis
from app.services.intent.lexicon import BODY, FEELINGS, NEEDS, PAST_NEEDS, PEOPLE, TIMES, VOCATIVE

MAX_SUGGESTIONS = 3
MAX_QUESTIONS = 2
BASIS_ORDER = {"your_answer": 0, "your_words": 1, "saved_phrase": 2, "possible_meaning": 3}

CONTACT = {
    "en": {
        "talk": ("I want to talk to {p}{t}.", "I wanted to talk to {p}{t}."),
        "call": ("Please help me call {p}{t}.", "I wanted to call {p}{t}."),
        "see": ("I want to see {p}{t}.", "I wanted to see {p}{t}."),
        "come": ("I would like {p} to come here{t}.", "I wanted {p} to come{t}."),
        "miss": ("I miss {p}{t}.", "I missed {p}{t}."),
        "worried": ("I'm worried about {p}.", "I was worried about {p}{t}."),
        "in_person": ("I want to talk to {p} in person{t}.", "I wanted to talk to {p} in person{t}."),
    },
    "w": {
        "talk": ("{t}நான் {with} பேச வேண்டும்.", "{t}நான் {with} பேச விரும்பினேன்."),
        "call": ("{t}{dat}~ போன் செய்ய உதவுங்கள்.", "{t}{dat}~ போன் செய்ய நினைத்தேன்."),
        "see": ("{t}நான் {acc}~ பார்க்க வேண்டும்.", "{t}நான் {acc}~ பார்க்க விரும்பினேன்."),
        "come": ("{t}{nom} இங்கே வர வேண்டும்.", "{t}{nom} வர வேண்டும் என்று நினைத்தேன்."),
        "miss": ("{t}எனக்கு {acc}~ பார்க்க ஏக்கமாக இருக்கிறது.", "{t}எனக்கு {acc}~ பார்க்க ஏக்கமாக இருந்தது."),
        "worried": ("{t}எனக்கு {about} கவலையாக இருக்கிறது.", "{t}எனக்கு {about} கவலையாக இருந்தது."),
        "in_person": ("{t}நான் {acc} நேரில் பார்த்துப் பேச வேண்டும்.", "{t}நான் {acc} நேரில் பார்த்துப் பேச விரும்பினேன்."),
    },
    "s": {
        "talk": ("{t}{with} பேசணும்.", "{t}{with} பேசணும்னு நினைச்சேன்."),
        "call": ("{t}{dat}~ போன் பண்ண உதவுங்க.", "{t}{dat}~ போன் பண்ணணும்னு நினைச்சேன்."),
        "see": ("{t}{acc}~ பாக்கணும்.", "{t}{acc}~ பாக்கணும்னு நினைச்சேன்."),
        "come": ("{t}{nom} இங்க வரணும்.", "{t}{nom} வரணும்னு நினைச்சேன்."),
        "miss": ("{t}{acc}~ பாக்கணும்னு ஏக்கமா இருக்கு.", "{t}{acc}~ பாக்கணும்னு ஏக்கமா இருந்துச்சு."),
        "worried": ("{t}எனக்கு {about} கவலையா இருக்கு.", "{t}எனக்கு {about} கவலையா இருந்துச்சு."),
        "in_person": ("{t}{acc} நேர்ல பாத்துப் பேசணும்.", "{t}{acc} நேர்ல பாத்துப் பேசணும்னு நினைச்சேன்."),
    },
}

FEELING = {
    "en": {"self": ("I feel {f}{t}.", "I felt {f}{t}."), "about": ("I feel {f} about {p}{t}.", "I felt {f} about {p}{t}.")},
    "w": {"self": ("{t}நான் {f} உணர்கிறேன்.", "{t}நான் {f} இருந்தேன்."), "about": ("{t}நான் {acc} நினைத்து {f} இருக்கிறேன்.", "{t}நான் {acc} நினைத்து {f} இருந்தேன்.")},
    "s": {"self": ("{t}எனக்கு~ {f} இருக்கு.", "{t}எனக்கு~ {f} இருந்துச்சு."), "about": ("{t}{acc} நினைச்சு {f} இருக்கு.", "{t}{acc} நினைச்சு {f} இருந்துச்சு.")},
}

NEED = {
    "en": {
        "thing": {"want": "I'd like {x}{t}, please.", "ask": "Could you get me {x}, please?", "now": "I need {x} now.", "no": "I don't want {bare} right now."},
        "activity": {"want": "I need to {x}{t}.", "ask": "Could you help me {x}?", "now": "I need to {x} now.", "no": "I don't want to {x} right now."},
    },
    "w": {
        "thing": {"want": "{t}எனக்கு~ {x} வேண்டும்.", "ask": "தயவுசெய்து {x} தாருங்கள்.", "now": "இப்போதே {x} வேண்டும்.", "no": "எனக்கு~ {x} வேண்டாம்."},
        "activity": {"want": "{t}நான் {x} வேண்டும்.", "ask": "{x} உதவுங்கள்.", "now": "நான் இப்போதே {x} வேண்டும்.", "no": "இப்போது {x} வேண்டாம்."},
    },
    "s": {
        "thing": {"want": "{t}எனக்கு~ {x} வேணும்.", "ask": "{x} கொஞ்சம் குடுங்க.", "now": "இப்பவே {x} வேணும்.", "no": "எனக்கு~ {x} வேண்டாம்."},
        "activity": {"want": "{t}{x}ணும்.", "ask": "{x} உதவி பண்ணுங்க.", "now": "இப்பவே {x}ணும்.", "no": "இப்ப {x} வேண்டாம்."},
    },
}

NEED_OVERRIDES = {
    ("help", "en", "want"): "I need some help, please.",
    ("help", "en", "ask"): "Could you help me, please?",
    ("help", "w", "ask"): "தயவுசெய்து எனக்கு உதவுங்கள்.",
    ("help", "s", "ask"): "கொஞ்சம் உதவி பண்ணுங்க.",
    ("fan", "en", "ask"): "Could you switch on the fan, please?",
    ("fan", "w", "ask"): "தயவுசெய்து ஃபேனைப் போடுங்கள்.",
    ("fan", "s", "ask"): "ஃபேன் போடுங்க.",
    ("fan", "w", "no"): "ஃபேனை நிறுத்துங்கள்.",
    ("fan", "s", "no"): "ஃபேன் ஆஃப் பண்ணுங்க.",
    ("light", "en", "ask"): "Could you switch on the light, please?",
    ("light", "w", "ask"): "தயவுசெய்து லைட்டைப் போடுங்கள்.",
    ("light", "s", "ask"): "லைட் போடுங்க.",
    ("light", "w", "no"): "லைட்டை அணையுங்கள்.",
    ("light", "s", "no"): "லைட் ஆஃப் பண்ணுங்க.",
    ("tv", "en", "ask"): "Could you turn on the TV, please?",
    ("tv", "w", "ask"): "தயவுசெய்து டிவியைப் போடுங்கள்.",
    ("tv", "s", "ask"): "டிவி போடுங்க.",
    ("tv", "w", "no"): "டிவியை நிறுத்துங்கள்.",
    ("tv", "s", "no"): "டிவி ஆஃப் பண்ணுங்க.",
    ("fan", "en", "no"): "Please switch off the fan.",
    ("light", "en", "no"): "Please switch off the light.",
    ("tv", "en", "no"): "Please turn off the TV.",
    ("charger", "en", "want"): "My phone needs charging. Could you get me the charger?",
    ("charger", "w", "want"): "என் போனில் சார்ஜ் இல்லை. சார்ஜர் வேண்டும்.",
    ("charger", "s", "want"): "என் போன்ல சார்ஜ் இல்ல. சார்ஜர் வேணும்.",
}

SOCIAL = {
    "greeting": {"en": ("Hello!", "Hello, it's good to see you."), "w": ("வணக்கம்!", "வணக்கம், உங்களைப் பார்த்ததில் மகிழ்ச்சி."), "s": ("வணக்கம்!", "வணக்கம், உங்களைப் பாத்ததுல சந்தோஷம்.")},
    "good_morning": {"en": ("Good morning!", "Good morning, how are you?"), "w": ("காலை வணக்கம்!", "காலை வணக்கம், எப்படி இருக்கிறீர்கள்?"), "s": ("காலை வணக்கம்!", "குட் மார்னிங், எப்படி இருக்கீங்க?")},
    "good_night": {"en": ("Good night.", "I'm going to sleep now."), "w": ("இனிய இரவு வணக்கம்.", "நான் இப்போது தூங்கப் போகிறேன்."), "s": ("குட் நைட்.", "நான் தூங்கப் போறேன்.")},
    "how_are_you": {"en": ("How are you?", "How have you been?"), "w": ("எப்படி இருக்கிறீர்கள்?", "நலமாக இருக்கிறீர்களா?"), "s": ("எப்படி இருக்கீங்க?", "நல்லா இருக்கீங்களா?")},
    "fine": {"en": ("I'm fine, thank you.", "I'm fine. How are you?"), "w": ("நான் நலமாக இருக்கிறேன், நன்றி.", "நான் நலம். நீங்கள் எப்படி இருக்கிறீர்கள்?"), "s": ("நான் நல்லா இருக்கேன்.", "நல்லா இருக்கேன். நீங்க எப்படி இருக்கீங்க?")},
    "not_well": {"en": ("I'm not feeling well.", "I need to see a doctor."), "w": ("எனக்கு உடம்பு சரியில்லை.", "நான் டாக்டரைப் பார்க்க வேண்டும்."), "s": ("எனக்கு உடம்பு சரியில்ல.", "டாக்டரைப் பாக்கணும்.")},
    "thanks": {"en": ("Thank you.", "Thank you for your help."), "w": ("நன்றி.", "உதவிக்கு நன்றி."), "s": ("ரொம்ப நன்றி.", "உதவி பண்ணதுக்கு நன்றி.")},
    "sorry": {"en": ("Sorry.", "I'm sorry, I didn't mean that."), "w": ("மன்னிக்கவும்.", "மன்னிக்கவும், நான் அப்படிச் சொல்ல நினைக்கவில்லை."), "s": ("சாரி.", "சாரி, நான் அப்படிச் சொல்ல வரல.")},
    "bye": {"en": ("Goodbye, see you soon.", "Please come again."), "w": ("போய் வருகிறேன்.", "மீண்டும் வாருங்கள்."), "s": ("போயிட்டு வரேன்.", "திரும்ப வாங்க.")},
    "wait": {"en": ("Please wait a moment.", "Give me a moment to say it."), "w": ("கொஞ்சம் காத்திருங்கள்.", "சொல்ல எனக்குக் கொஞ்சம் நேரம் கொடுங்கள்."), "s": ("கொஞ்சம் இருங்க.", "சொல்ல கொஞ்சம் டைம் குடுங்க.")},
    "repeat": {"en": ("Could you say that again, please?", "Please speak slowly."), "w": ("தயவுசெய்து மீண்டும் சொல்லுங்கள்.", "தயவுசெய்து மெதுவாகப் பேசுங்கள்."), "s": ("திரும்ப சொல்லுங்க.", "கொஞ்சம் மெதுவா பேசுங்க.")},
    "slow": {"en": ("Please speak slowly.", "Could you say that again, please?"), "w": ("தயவுசெய்து மெதுவாகப் பேசுங்கள்.", "தயவுசெய்து மீண்டும் சொல்லுங்கள்."), "s": ("கொஞ்சம் மெதுவா பேசுங்க.", "திரும்ப சொல்லுங்க.")},
    "not_understand": {"en": ("I don't understand.", "Could you say that again, please?"), "w": ("எனக்குப் புரியவில்லை.", "தயவுசெய்து மீண்டும் சொல்லுங்கள்."), "s": ("எனக்குப் புரியல.", "திரும்ப சொல்லுங்க.")},
    "understand": {"en": ("I understand.", "Yes, I understood."), "w": ("எனக்குப் புரிகிறது.", "ஆம், புரிந்தது."), "s": ("புரியுது.", "ஆமா, புரிஞ்சுது.")},
    "dont_know": {"en": ("I don't know.", "I'm not sure."), "w": ("எனக்குத் தெரியவில்லை.", "எனக்கு உறுதியாகத் தெரியவில்லை."), "s": ("எனக்குத் தெரியல.", "சரியா தெரியல.")},
    "name_question": {"en": ("What is your name?",), "w": ("உங்கள் பெயர் என்ன?",), "s": ("உங்க பேர் என்ன?",)},
    "my_name": {"en": ("My name is {name}.", "Hello, my name is {name}."), "w": ("என் பெயர் {name}.", "வணக்கம், என் பெயர் {name}."), "s": ("என் பேரு {name}.", "வணக்கம், என் பேரு {name}.")},
    "birthday": {"en": ("Happy birthday!",), "w": ("பிறந்தநாள் வாழ்த்துகள்!",), "s": ("ஹேப்பி பர்த்டே!",)},
    "love": {"en": ("I love you.",), "w": ("நான் உன்னை நேசிக்கிறேன்.",), "s": ("உன்ன ரொம்ப பிடிக்கும்.",)},
    "yes": {"en": ("Yes.", "Yes, please."), "w": ("ஆம்.", "ஆம், தயவுசெய்து."), "s": ("ஆமா.", "ஆமாங்க.")},
    "ok": {"en": ("Okay.", "Okay, thank you."), "w": ("சரி.", "சரி, நன்றி."), "s": ("சரி.", "சரிங்க, நன்றி.")},
    "good_afternoon": {"en": ("Good afternoon!", "Good afternoon, how are you?"), "w": ("மதிய வணக்கம்!", "மதிய வணக்கம், எப்படி இருக்கிறீர்கள்?"), "s": ("மதிய வணக்கம்!", "மதிய வணக்கம், எப்படி இருக்கீங்க?")},
    "good_evening": {"en": ("Good evening!", "Good evening, how are you?"), "w": ("மாலை வணக்கம்!", "மாலை வணக்கம், எப்படி இருக்கிறீர்கள்?"), "s": ("மாலை வணக்கம்!", "மாலை வணக்கம், எப்படி இருக்கீங்க?")},
    "cant_sleep": {"en": ("I can't sleep.", "I'm having trouble sleeping."), "w": ("எனக்குத் தூக்கம் வரவில்லை.", "என்னால் தூங்க முடியவில்லை."), "s": ("தூக்கம் வரல.", "தூங்கவே முடியல.")},
    "where_am_i": {"en": ("Where am I?", "What is this place?"), "w": ("நான் எங்கே இருக்கிறேன்?", "இது எந்த இடம்?"), "s": ("நான் எங்க இருக்கேன்?", "இது எந்த இடம்?")},
    "what_happened": {"en": ("What happened?", "Can you tell me what happened?"), "w": ("என்ன நடந்தது?", "என்ன நடந்தது என்று சொல்லுங்கள்."), "s": ("என்ன ஆச்சு?", "என்ன நடந்துச்சுன்னு சொல்லுங்க.")},
    "bored": {"en": ("I'm bored.", "Can we do something together?"), "w": ("எனக்குச் சலிப்பாக இருக்கிறது.", "நாம் ஏதாவது சேர்ந்து செய்யலாமா?"), "s": ("போர் அடிக்குது.", "ஏதாவது சேர்ந்து பண்ணலாமா?")},
    "enough": {"en": ("That's enough, thank you.", "No more, please."), "w": ("போதும், நன்றி.", "இனி வேண்டாம்."), "s": ("போதும், நன்றி.", "இனிமே வேணாம்.")},
    "no_appetite": {"en": ("I'm not hungry.", "I don't feel like eating now."), "w": ("எனக்குப் பசி இல்லை.", "இப்போது சாப்பிட மனமில்லை."), "s": ("பசிக்கல.", "இப்ப சாப்பிட மனசு இல்ல.")},
    "ate_question": {"en": ("Have you eaten?", "Did you have your food?"), "w": ("சாப்பிட்டீர்களா?", "நீங்கள் சாப்பிட்டீர்களா?"), "s": ("சாப்டீங்களா?", "சாப்பாடு ஆச்சா?")},
    "where_going": {"en": ("Where are you going?", "Please stay a little longer."), "w": ("எங்கே போகிறீர்கள்?", "இன்னும் கொஞ்சம் இருங்கள்."), "s": ("எங்க போறீங்க?", "இன்னும் கொஞ்சம் இருங்க.")},
    "what_to_do": {"en": ("What should I do?", "I don't know what to do."), "w": ("நான் என்ன செய்வது?", "என்ன செய்வது என்று தெரியவில்லை."), "s": ("என்ன பண்றது?", "என்ன பண்றதுன்னே தெரியல.")},
    "great": {"en": ("That's wonderful!", "I'm really happy about this."), "w": ("மிகவும் அருமை!", "எனக்கு மிகவும் மகிழ்ச்சி."), "s": ("செம்ம!", "ரொம்ப சந்தோஷம்.")},
    "no_problem": {"en": ("No problem, it's okay.", "Don't worry about it."), "w": ("பரவாயில்லை.", "கவலைப்படாதீர்கள்."), "s": ("பரவாயில்ல.", "கவலைப்படாதீங்க.")},
    "tell_me": {"en": ("Please tell me.", "What is it? Tell me."), "w": ("சொல்லுங்கள்.", "என்ன விஷயம்? சொல்லுங்கள்."), "s": ("சொல்லுங்க.", "என்ன விஷயம்? சொல்லுங்க.")},
    "stop": {"en": ("Please stop.", "Please stop, I need a moment."), "w": ("தயவுசெய்து நிறுத்துங்கள்.", "நிறுத்துங்கள், எனக்குக் கொஞ்சம் நேரம் வேண்டும்."), "s": ("நிறுத்துங்க.", "கொஞ்சம் நிறுத்துங்க, ஒரு நிமிஷம்.")},
}

OPENERS = {"greeting", "good_morning", "good_afternoon", "good_evening", "how_are_you", "thanks", "sorry", "my_name"}

ASK = {
    "time": {"en": ("What time is it now?", "Could you tell me the time, please?"), "w": ("இப்போது மணி என்ன?", "நேரம் என்ன என்று சொல்லுங்கள்."), "s": ("இப்போ மணி என்ன?", "மணி எவ்வளவு ஆச்சு?")},
    "day": {"en": ("What day is it today?", "What is today's date?"), "w": ("இன்று என்ன கிழமை?", "இன்று என்ன தேதி?"), "s": ("இன்னைக்கு என்ன கிழமை?", "இன்னைக்கு என்ன தேதி?")},
    "medicine_time": {"en": ("When should I take my medicine?", "Is it time for my medicine?"), "w": ("நான் எப்போது மருந்து சாப்பிட வேண்டும்?", "மருந்து சாப்பிடும் நேரம் ஆகிவிட்டதா?"), "s": ("மருந்து எப்போ சாப்பிடணும்?", "மருந்து சாப்பிடுற நேரம் ஆச்சா?")},
    "meal_time": {"en": ("When is the food coming?", "What time do we eat?"), "w": ("சாப்பாடு எப்போது வரும்?", "எத்தனை மணிக்குச் சாப்பிடுவோம்?"), "s": ("சாப்பாடு எப்போ வரும்?", "எத்தனை மணிக்கு சாப்பாடு?")},
    "appointment": {"en": ("When is my appointment?", "When will the doctor see me?"), "w": ("என் அப்பாயின்ட்மென்ட் எப்போது?", "டாக்டர் என்னை எப்போது பார்ப்பார்?"), "s": ("என் அப்பாயின்ட்மென்ட் எப்போ?", "டாக்டர் எப்போ பாப்பாங்க?")},
    "go_home": {"en": ("When can I go home?", "Can I go home today?"), "w": ("நான் எப்போது வீட்டுக்குப் போகலாம்?", "இன்று வீட்டுக்குப் போகலாமா?"), "s": ("எப்போ வீட்டுக்குப் போகலாம்?", "இன்னைக்கு வீட்டுக்குப் போகலாமா?")},
    "menu": {"en": ("What is for lunch today?", "What are we eating today?"), "w": ("இன்று சாப்பாட்டுக்கு என்ன?", "இன்று என்ன சமையல்?"), "s": ("இன்னைக்கு சாப்பாட்டுக்கு என்ன?", "இன்னைக்கு என்ன சமையல்?")},
    "weather": {"en": ("What is the weather like outside?", "Is it raining?"), "w": ("வெளியே வானிலை எப்படி இருக்கிறது?", "மழை பெய்கிறதா?"), "s": ("வெளிய வானிலை எப்படி இருக்கு?", "மழை பெய்யுதா?")},
    "open_window": {"en": ("Could you open the window, please?", "I'd like some fresh air."), "w": ("தயவுசெய்து ஜன்னலைத் திறங்கள்.", "எனக்குக் கொஞ்சம் காற்று வேண்டும்."), "s": ("ஜன்னலைத் திறங்க.", "கொஞ்சம் காத்து வேணும்.")},
    "close_window": {"en": ("Could you close the window, please?", "It's too cold with the window open."), "w": ("தயவுசெய்து ஜன்னலை மூடுங்கள்.", "ஜன்னல் திறந்திருப்பதால் குளிராக இருக்கிறது."), "s": ("ஜன்னலை மூடுங்க.", "ஜன்னல் திறந்திருக்கு, குளிருது.")},
    "open_door": {"en": ("Could you open the door, please?", "Please leave the door open."), "w": ("தயவுசெய்து கதவைத் திறங்கள்.", "கதவைத் திறந்தே வையுங்கள்."), "s": ("கதவைத் திறங்க.", "கதவைத் திறந்தே வைங்க.")},
    "close_door": {"en": ("Could you close the door, please?", "I'd like some privacy, please."), "w": ("தயவுசெய்து கதவை மூடுங்கள்.", "எனக்குக் கொஞ்சம் தனிமை வேண்டும்."), "s": ("கதவை மூடுங்க.", "கொஞ்சம் தனியா இருக்கணும்.")},
    "music": {"en": ("Could you put on some music, please?", "I'd like to listen to songs."), "w": ("தயவுசெய்து பாட்டு போடுங்கள்.", "நான் பாடல்கள் கேட்க வேண்டும்."), "s": ("பாட்டு போடுங்க.", "பாட்டு கேக்கணும்.")},
    "ac_on": {"en": ("Could you switch on the AC, please?", "It's too hot in here."), "w": ("தயவுசெய்து ஏசியைப் போடுங்கள்.", "இங்கே ரொம்பப் புழுக்கமாக இருக்கிறது."), "s": ("ஏசி போடுங்க.", "இங்க ரொம்ப புழுக்கமா இருக்கு.")},
    "ac_off": {"en": ("Could you switch off the AC, please?", "It's too cold in here."), "w": ("தயவுசெய்து ஏசியை அணையுங்கள்.", "இங்கே ரொம்பக் குளிராக இருக்கிறது."), "s": ("ஏசியை ஆஃப் பண்ணுங்க.", "இங்க ரொம்ப குளிருது.")},
    "channel": {"en": ("Could you change the channel, please?", "I'd like to watch something else."), "w": ("தயவுசெய்து சேனலை மாற்றுங்கள்.", "வேறு ஏதாவது பார்க்க வேண்டும்."), "s": ("சேனல் மாத்துங்க.", "வேற ஏதாவது பாக்கணும்.")},
    "volume_up": {"en": ("Could you turn the volume up, please?", "I can't hear it properly."), "w": ("தயவுசெய்து சத்தத்தைக் கூட்டுங்கள்.", "எனக்குச் சரியாகக் கேட்கவில்லை."), "s": ("சவுண்ட் கொஞ்சம் கூட்டுங்க.", "சரியா கேக்கல.")},
    "volume_down": {"en": ("Could you turn the volume down, please?", "It's too loud for me."), "w": ("தயவுசெய்து சத்தத்தைக் குறையுங்கள்.", "சத்தம் அதிகமாக இருக்கிறது."), "s": ("சவுண்ட் கொஞ்சம் குறைங்க.", "ரொம்ப சத்தமா இருக்கு.")},
    "get_up": {"en": ("Please help me get up.", "Could you help me sit up?"), "w": ("எழுந்திருக்க உதவுங்கள்.", "உட்கார உதவுங்கள்."), "s": ("எழுந்திருக்க உதவி பண்ணுங்க.", "உக்கார உதவி பண்ணுங்க.")},
    "come_fast": {"en": ("Please come quickly.", "I need you here now."), "w": ("தயவுசெய்து சீக்கிரம் வாருங்கள்.", "உடனே இங்கே வாருங்கள்."), "s": ("சீக்கிரம் வாங்க.", "உடனே இங்க வாங்க.")},
    "brush_teeth": {"en": ("I'd like to brush my teeth.", "Could you help me brush my teeth?"), "w": ("நான் பல் தேய்க்க வேண்டும்.", "பல் தேய்க்க உதவுங்கள்."), "s": ("பல் தேய்க்கணும்.", "பல் தேய்க்க உதவி பண்ணுங்க.")},
}

SYMPTOMS = {
    "fever": {"en": ("I have a fever.", "Could you check my temperature, please?"), "w": ("எனக்குக் காய்ச்சல் இருக்கிறது.", "என் உடல் வெப்பநிலையைப் பாருங்கள்."), "s": ("எனக்குக் காய்ச்சலா இருக்கு.", "ஜுரம் இருக்கான்னு பாருங்க.")},
    "cold_cough": {"en": ("I have a cold and a cough.", "Could I have some warm water, please?"), "w": ("எனக்குச் சளியும் இருமலும் இருக்கிறது.", "கொஞ்சம் வெந்நீர் தாருங்கள்."), "s": ("சளி, இருமல் இருக்கு.", "கொஞ்சம் சுடு தண்ணி குடுங்க.")},
    "loose_motion": {"en": ("I have loose motions.", "I need to go to the toilet quickly."), "w": ("எனக்கு வயிற்றுப்போக்கு இருக்கிறது.", "நான் உடனே பாத்ரூம் போக வேண்டும்."), "s": ("வயித்துப்போக்கா இருக்கு.", "உடனே பாத்ரூம் போகணும்.")},
    "bp": {"en": ("I think my BP is not normal.", "Could you check my BP, please?"), "w": ("என் பிபி சரியில்லை என்று நினைக்கிறேன்.", "தயவுசெய்து என் பிபியைப் பாருங்கள்."), "s": ("பிபி சரியில்லன்னு தோணுது.", "பிபி செக் பண்ணுங்க.")},
    "sugar": {"en": ("I think my sugar level is not normal.", "Could you check my sugar, please?"), "w": ("என் சர்க்கரை அளவு சரியில்லை என்று நினைக்கிறேன்.", "தயவுசெய்து என் சுகரைப் பாருங்கள்."), "s": ("சுகர் சரியில்லன்னு தோணுது.", "சுகர் செக் பண்ணுங்க.")},
    "body_pain": {"en": ("My whole body is aching.", "Could I have something for the pain, please?"), "w": ("என் உடல் முழுவதும் வலிக்கிறது.", "வலிக்கு ஏதாவது தாருங்கள்."), "s": ("உடம்பெல்லாம் வலிக்குது.", "வலிக்கு ஏதாவது குடுங்க.")},
}

WHERE_TOILET = {"en": ("Where is the toilet?", "I need to go to the toilet."), "w": ("கழிப்பறை எங்கே?", "நான் பாத்ரூம் போக வேண்டும்."), "s": ("பாத்ரூம் எங்க?", "பாத்ரூம் போகணும்.")}

URGENT = {
    "breath": {"en": ("I can't breathe properly. Please get help now.", "Please call an ambulance."), "w": ("எனக்கு மூச்சு விட முடியவில்லை. உடனே உதவுங்கள்.", "தயவுசெய்து ஆம்புலன்ஸைக் கூப்பிடுங்கள்."), "s": ("மூச்சு விட முடியல. உடனே உதவி பண்ணுங்க.", "உடனே ஆம்புலன்ஸ் கூப்பிடுங்க.")},
    "vomit": {"en": ("I feel like I'm going to vomit.", "Please bring me a basin quickly."), "w": ("எனக்கு வாந்தி வருவது போல இருக்கிறது.", "தயவுசெய்து சீக்கிரம் ஒரு பாத்திரம் கொண்டு வாருங்கள்."), "s": ("வாந்தி வர மாதிரி இருக்கு.", "சீக்கிரம் ஒரு பாத்திரம் கொண்டு வாங்க.")},
    "urgent": {"en": ("Please help me now, it's urgent.", "Please call a doctor now."), "w": ("தயவுசெய்து உடனே உதவுங்கள், அவசரம்.", "உடனே டாக்டரைக் கூப்பிடுங்கள்."), "s": ("உடனே உதவி பண்ணுங்க, அவசரம்.", "உடனே டாக்டரைக் கூப்பிடுங்க.")},
}

PAIN = {
    "en": {"body": ("My {b} hurts.", "Please help me, my {b} hurts."), "general": ("I'm in pain.", "Please help me, I'm in pain."), "doctor": "I need to see a doctor."},
    "w": {"body": ("எனக்கு~ {b} வலிக்கிறது.", "{b} வலிக்கிறது, தயவுசெய்து உதவுங்கள்."), "general": ("எனக்கு வலிக்கிறது.", "எனக்கு வலிக்கிறது, தயவுசெய்து உதவுங்கள்."), "doctor": "நான் டாக்டரைப் பார்க்க வேண்டும்."},
    "s": {"body": ("எனக்கு~ {b} வலிக்குது.", "{b} வலிக்குது, கொஞ்சம் உதவி பண்ணுங்க."), "general": ("எனக்கு வலிக்குது.", "எனக்கு வலிக்குது, கொஞ்சம் உதவி பண்ணுங்க."), "doctor": "டாக்டரைப் பாக்கணும்."},
}

SIMPLE = {
    "no": {"en": "No.", "w": "இல்லை.", "s": "இல்ல."},
    "no_thanks": {"en": "No, thank you.", "w": "வேண்டாம், நன்றி.", "s": "வேணாம், நன்றி."},
}

QUESTIONS = {
    "relation": {
        "en": ("What about {your}?", [("miss", "Missing {pron}"), ("talk", "Wanting to talk to {pron}"), ("worried", "Worried about {pron}"), ("other", "Something else")]),
        "ta": ("{your_about} என்ன சொல்லணும்?", [("miss", "பாக்க ஏக்கமா இருக்கு"), ("talk", "பேசணும்"), ("worried", "கவலையா இருக்கு"), ("other", "வேற ஏதோ")]),
    },
    "how": {
        "en": ("How would you like to talk to {pron}?", [("phone", "On the phone"), ("in_person", "In person")]),
        "ta": ("எப்படிப் பேசணும்?", [("phone", "போன்ல"), ("in_person", "நேர்ல")]),
    },
    "want": {
        "en": ("What would you like to do?", [("see", "See {pron}"), ("talk", "Talk to {pron}"), ("come", "Ask {pron} to come"), ("other", "Something else")]),
        "ta": ("என்ன செய்யணும்?", [("see", "பாக்கணும்"), ("talk", "பேசணும்"), ("come", "இங்க வரணும்"), ("other", "வேற ஏதோ")]),
    },
    "person": {
        "en": ("What would you like to say about {your}?", [("talk", "Talk to {pron}"), ("see", "See {pron}"), ("miss", "Missing {pron}"), ("other", "Something else")]),
        "ta": ("{your_about} என்ன சொல்லணும்?", [("talk", "பேசணும்"), ("see", "பாக்கணும்"), ("miss", "ஏக்கமா இருக்கு"), ("other", "வேற ஏதோ")]),
    },
    "pain": {
        "en": ("Where does it hurt?", [("head", "Head"), ("chest", "Chest"), ("stomach", "Stomach"), ("leg", "Leg"), ("other", "Somewhere else")]),
        "ta": ("எங்க வலிக்குது?", [("head", "தலை"), ("chest", "நெஞ்சு"), ("stomach", "வயிறு"), ("leg", "கால்"), ("other", "வேற இடம்")]),
    },
    "unclear": {
        "en": ("I'm not sure what this means yet. Would you like to try another way?", [("pictures", "Use pictures"), ("type", "Type the words"), ("again", "Say it again")]),
        "ta": ("இதன் அர்த்தம் இன்னும் புரியல. வேற வழியில சொல்லலாமா?", [("pictures", "படங்கள்"), ("type", "எழுதிக் காட்ட"), ("again", "மீண்டும் பேச")]),
    },
}

ACTION_OPTIONS = {"pictures", "type", "again"}
ANSWER_ACTIONS = {"relation", "how", "want", "person"}
HOW_ACTIONS = {"phone": "call", "in_person": "in_person"}

_SANDHI = re.compile(r"~ ([கசதப])")


def _sandhi(text: str) -> str:
    return _SANDHI.sub(lambda m: f"{m.group(1)}் {m.group(1)}", text).replace("~", "")


@dataclass
class Question:
    kind: str
    subject: str
    text: str
    options: list[tuple[str, str]]

    @property
    def id(self) -> str:
        return f"{self.kind}:{self.subject}"


@dataclass
class Result:
    suggestions: list[tuple[str, str]] = field(default_factory=list)
    question: Question | None = None
    unclear: bool = False


class Composer:
    def __init__(self, analysis: Analysis):
        self.analysis = analysis
        self.language = analysis.language
        self.style = "en" if analysis.language == "en" else ("s" if analysis.register == "spoken" else "w")
        self.past = analysis.past

    def _time(self, skip_now: bool = False) -> str:
        times = [key for key in self.analysis.keys("time") if not (skip_now and key == "now")]
        if not times:
            return ""
        time = TIMES[times[0]]
        return f" {time['en']}" if self.style == "en" else f"{time[self.style]} "

    def _finish(self, text: str) -> str:
        text = re.sub(r"\s+", " ", text).strip()
        return text if self.style == "en" else _sandhi(text)

    def person(self, key: str) -> dict:
        data = PEOPLE[key]
        if self.style == "en":
            return {"p": f"my {data['en']}" if data["en_own"] else data["en"]}
        own = "என் " if data["ta_own"] else ""
        return {
            "nom": own + data["nom"], "acc": own + data["acc"], "dat": own + data["dat"],
            "with": own + data["with_s" if self.style == "s" else "with_w"],
            "about": own + data["about_s" if self.style == "s" else "about_w"],
        }

    def contact(self, action: str, person: str, with_time: bool = True) -> str:
        template = CONTACT[self.style][action][1 if self.past else 0]
        return self._finish(template.format(t=self._time() if with_time else "", **self.person(person)))

    def feeling_words(self) -> str:
        feelings = self.analysis.of("feeling")
        if self.style == "en":
            words = [FEELINGS[item.key]["en"] for item in feelings]
            return words[0] if len(words) == 1 else f"{', '.join(words[:-1])} and {words[-1]}"
        forms = [item.variant or FEELINGS[item.key]["ta"] for item in feelings]
        if self.style == "s":
            forms = [form.removesuffix("க") for form in forms]
        return forms[0] if len(forms) == 1 else " ".join(f"{form}வும்" for form in forms)

    def feeling(self, about: str | None = None, with_time: bool = True) -> str:
        template = FEELING[self.style]["about" if about else "self"][1 if self.past else 0]
        fields = self.person(about) if about else {}
        return self._finish(template.format(f=self.feeling_words(), t=self._time() if with_time else "", **fields))

    def need(self, key: str, form: str) -> str:
        data = NEEDS[key]
        override = NEED_OVERRIDES.get((key, self.style, form))
        if override:
            return override
        word = data["en"] if self.style == "en" else self._need_word(key, data)
        template = NEED[self.style][data["type"]][form]
        return self._finish(template.format(x=word, bare=data.get("bare", word), t=self._time(skip_now=True)))

    def _need_word(self, key: str, data: dict) -> str:
        found = next(item for item in self.analysis.of("need") if item.key == key)
        if found.variant:
            return found.variant
        return data.get("ta_s", data["ta"]) if self.style == "s" else data["ta"]

    def pain(self, body: str | None, index: int) -> str:
        if not body:
            return PAIN[self.style]["general"][index]
        name = BODY[body]["en"] if self.style == "en" else BODY[body]["ta"]
        return self._finish(PAIN[self.style]["body"][index].format(b=name))

    def social(self) -> tuple[str, str | None] | None:
        keys = [key for key in self.analysis.keys("social") if key in SOCIAL]
        if "fine" in keys and "thanks" in keys:
            keys.remove("thanks")
        if not keys:
            return None
        name = self.analysis.name or ""
        lines = [SOCIAL[key][self.style][0].format(name=name) for key in keys]
        target = self._addressed()
        if target:
            mark = lines[0][-1] if lines[0][-1] in ".!?" else ""
            joiner = ", " if self.style == "en" else " "
            lines[0] = f"{lines[0].rstrip('.!?')}{joiner}{target}{mark}"
        main = " ".join(lines)
        lines = SOCIAL[keys[-1]][self.style]
        other = lines[1].format(name=name) if len(lines) > 1 else None
        return main, other

    def _addressed(self) -> str | None:
        people = self.analysis.keys("person")
        if len(people) != 1 or any(self.analysis.has(kind) for kind in ("action", "feeling")):
            return None
        if self.style == "en":
            return VOCATIVE.get(people[0])
        return PEOPLE[people[0]]["nom"]

    def where(self) -> tuple[str, str] | None:
        needs = [key for key in self.analysis.keys("need") if NEEDS[key]["type"] == "thing" or key == "toilet"]
        if needs and needs[0] == "toilet":
            return WHERE_TOILET[self.style]
        if needs:
            key = needs[0]
            data = NEEDS[key]
            if self.style == "en":
                name = data.get("where") or data["bare"].removesuffix(" on")
                if not name.startswith(("my ", "the ")):
                    name = "the " + name.removeprefix("a ").removeprefix("some ").removeprefix("anything ")
                return f"Where is {name}?", f"Could you find {name} for me, please?"
            word = self._need_word(key, data)
            if self.style == "s":
                return f"{word} எங்க?", f"{word} கொஞ்சம் தேடிக் குடுங்க."
            return f"{word} எங்கே?", f"{word} தேடித் தாருங்கள்."
        people = self.analysis.keys("person")
        if not people:
            return None
        if self.style == "en":
            data = PEOPLE[people[0]]
            name = f"my {data['en']}" if data["en_own"] else f"the {data['en']}" if people[0] in ("doctor", "nurse") else data["en"]
            return f"Where is {name}?", f"Could you call {name}, please?"
        forms = self.person(people[0])
        if self.style == "s":
            return f"{forms['nom']} எங்க?", f"{forms['acc']} கூப்பிடுங்க."
        return f"{forms['nom']} எங்கே?", f"{forms['acc']} கூப்பிடுங்கள்."

    def when_come(self) -> tuple[str, str] | None:
        people = self.analysis.keys("person")
        if not people:
            return None
        if self.style == "en":
            data = PEOPLE[people[0]]
            name = f"my {data['en']}" if data["en_own"] else data["en"]
            return f"When will {name} come?", f"Could you call {name}, please?"
        forms = self.person(people[0])
        if self.style == "s":
            return f"{forms['nom']} எப்போ வருவாங்க?", f"{forms['acc']} கூப்பிடுங்க."
        return f"{forms['nom']} எப்போது வருவார்?", f"{forms['acc']} கூப்பிடுங்கள்."

    def past_need(self, key: str) -> str | None:
        template = PAST_NEEDS.get(key, {}).get(self.style)
        return self._finish(template.format(t=self._time(skip_now=True))) if template else None

    def question(self, kind: str, subject: str = "") -> Question:
        text, options = QUESTIONS[kind]["en" if self.style == "en" else "ta"]
        fields = {}
        if subject in PEOPLE:
            data = PEOPLE[subject]
            fields = {
                "your": f"your {data['en']}" if data["en_own"] else data["en"],
                "pron": data["pronoun"],
                "your_about": ("உங்க " if data["ta_own"] else "") + data["about_s"],
            }
        return Question(kind, subject or kind, text.format(**fields), [(key, label.format(**fields)) for key, label in options])


QUESTION_WORDS = {"can", "could", "would", "will", "where", "what", "when", "why", "who", "how", "is", "are", "do", "does", "did", "shall", "may"}


def echo(text: str) -> str:
    sentence = re.sub(r"\s*(?:\.{2,}|…)\s*", " ", text).strip(" ,.!?")
    asking = text.rstrip().endswith("?") or sentence.split(" ", 1)[0].lower() in QUESTION_WORDS
    return sentence[:1].upper() + sentence[1:] + ("?" if asking else ".")


def apply_answers(analysis: Analysis, answers: list[tuple[str, str]]) -> set[str]:
    declined = set()
    for question_id, option in answers:
        kind, _, subject = question_id.partition(":")
        if option == "other":
            declined.add(kind)
        elif kind in ANSWER_ACTIONS and subject in PEOPLE:
            action = HOW_ACTIONS.get(option, option)
            analysis.add("person", subject, subject, source="answer")
            analysis.add("action", action, option, source="answer")
        elif kind == "pain" and option in BODY:
            analysis.add("body", option, option, source="answer")
    return declined


def interpret(analysis: Analysis, answered: list[str], declined: set[str]) -> Result:
    compose = Composer(analysis)
    result = Result()
    can_ask = len(answered) < MAX_QUESTIONS

    def add(text: str, basis: str) -> None:
        if text not in (item[0] for item in result.suggestions):
            result.suggestions.append((text, basis))

    def ask(kind: str, subject: str = "") -> None:
        question = compose.question(kind, subject)
        if result.question is None and can_ask and question.id not in answered and kind not in declined:
            result.question = question

    def basis(kind: str, key: str) -> str:
        found = next(item for item in analysis.of(kind) if item.key == key)
        return "your_answer" if found.source == "answer" else "your_words"

    for key in analysis.keys("urgent"):
        first, second = URGENT[key][compose.style]
        add(first, "your_words")
        add(second, "possible_meaning")

    for key in analysis.keys("symptom"):
        first, second = SYMPTOMS[key][compose.style]
        add(first, "your_words")
        add(second, "possible_meaning")

    where = analysis.has("ask", "where") or analysis.has("ask", "when_come")
    if where:
        lines = compose.where() if analysis.has("ask", "where") else compose.when_come()
        if lines:
            add(lines[0], "your_words")
            add(lines[1], "possible_meaning")
    for key in analysis.keys("ask") + analysis.keys("request"):
        if key in ASK:
            for line in ASK[key][compose.style]:
                add(line, "your_words")

    if analysis.has("pain"):
        body = next(iter(analysis.keys("body")), None)
        source = basis("body", body) if body else "your_words"
        add(compose.pain(body, 0), source)
        add(compose.pain(body, 1), source)
        if not body:
            ask("pain")
        add(PAIN[compose.style]["doctor"], "possible_meaning")

    people = analysis.keys("person")
    busy_with_person = bool(people) and analysis.has("action")
    reported = analysis.past and not analysis.has("want") and not analysis.has("negation") and analysis.has("need") and not people
    if reported:
        for key in analysis.keys("need")[:2]:
            sentence = compose.past_need(key)
            if sentence:
                add(sentence, "your_words")
        if not result.suggestions and analysis.mix != "romanised":
            add(echo(analysis.normalised), "your_words")
    for key in [] if reported or where else analysis.keys("need")[:2]:
        if key == "help" and busy_with_person:
            continue
        if analysis.has("negation"):
            add(compose.need(key, "no"), "your_words")
            continue
        forms = ["now", "want"] if analysis.has("time", "now") else (["ask", "want"] if analysis.has("polite") else ["want", "ask"])
        for form in forms:
            add(compose.need(key, form), "your_words")

    if people and not where:
        person = people[0]
        actions = analysis.keys("action")
        feelings = analysis.has("feeling")
        from_answers = [action for action in actions if basis("action", action) == "your_answer"]
        for action in from_answers[::-1] + [action for action in actions if action not in from_answers]:
            source = basis("action", action)
            sentence = compose.contact(action, person)
            if feelings and source == "your_answer":
                add(f"{sentence} {compose.feeling(with_time=False)}", "your_answer")
            add(sentence, source)
        if feelings:
            add(compose.feeling(about=person), "your_words")
            add(compose.feeling(), "your_words")
            if not actions:
                add(compose.contact("miss", person), "possible_meaning")
                ask("relation", person)
        if actions:
            if actions == ["talk"] and not compose.past:
                add(compose.contact("call", person), "possible_meaning")
                ask("how", person)
            if "miss" in actions:
                add(compose.contact("see", person), "possible_meaning")
                add(compose.contact("call", person), "possible_meaning")
            if "see" in actions and "come" not in actions and person != "doctor":
                add(compose.contact("come", person), "possible_meaning")
        elif not feelings and not analysis.has("social"):
            if analysis.has("want"):
                add(compose.contact("see", person), "possible_meaning")
                add(compose.contact("come", person), "possible_meaning")
                ask("want", person)
            else:
                ask("person", person)
    elif analysis.has("feeling"):
        add(compose.feeling(), "your_words")
        for key in analysis.keys("feeling")[:1]:
            follow = FEELINGS[key].get("follow_en" if compose.style == "en" else f"follow_{compose.style}")
            if follow:
                add(follow, "possible_meaning")

    social = compose.social()
    if social:
        main, other = social
        openers = all(key in OPENERS for key in analysis.keys("social"))
        if result.suggestions and openers and result.suggestions[0][1] == "your_words":
            result.suggestions.insert(0, (f"{main} {result.suggestions[0][0]}", "your_words"))
        else:
            add(main, "your_words")
            if other:
                add(other, "possible_meaning")

    if not result.suggestions and result.question is None and analysis.has("negation"):
        add(SIMPLE["no"][compose.style], "your_words")
        add(SIMPLE["no_thanks"][compose.style], "possible_meaning")

    if not result.suggestions and result.question is None and len(analysis.normalised.split()) >= 3:
        add(echo(analysis.normalised), "your_words")

    if declined:
        result.suggestions = [item for item in result.suggestions if item[1] != "possible_meaning"]
    if not result.suggestions and result.question is None:
        result.question = compose.question("unclear")
        result.unclear = True
    return result
