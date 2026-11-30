import re

import pytest

from app.services.intent import text
from app.services.intent.analysis import TOKEN, analyse

TAMIL = re.compile(r"[஀-௿]")
LATIN = re.compile(r"[A-Za-z]")


def suggest(client, transcript, language=None, answers=(), saved=()):
    body = {"transcript": transcript, "answers": [{"question_id": q, "option_id": o} for q, o in answers], "context": {"saved_expressions": list(saved)}}
    if language:
        body["language"] = language
    response = client.post("/api/intent/suggest", json=body)
    assert response.status_code == 200, response.text
    return response.json()


def texts(body):
    return [item["text"] for item in body["suggestions"]]


def assert_contract(body):
    assert body["mode"] == "rule_based"
    assert body["confirmed"] is False
    assert body["requires_confirmation"] is True
    assert len(body["suggestions"]) <= 3
    assert all(item["requires_user_confirmation"] is True for item in body["suggestions"])


@pytest.mark.parametrize(("transcript", "expected"), [
    ("I daughter yesterday sad", ["I felt sad about my daughter yesterday.", "I felt sad yesterday.", "I missed my daughter yesterday."]),
    ("water please", ["Could you get me some water, please?", "I'd like some water, please."]),
    ("I want talk mother", ["I want to talk to my mother.", "Please help me call my mother."]),
    ("I miss my family", ["I miss my family.", "I want to see my family.", "Please help me call my family."]),
    ("I feel lonely today", ["I feel lonely today.", "Could you stay with me for a while?"]),
])
def test_english_free_form_input(client, transcript, expected):
    body = suggest(client, transcript, "en-IN")
    assert_contract(body)
    assert body["language"] == "en-IN"
    assert texts(body) == expected
    assert body["suggestions"][0]["basis"] == "your_words"
    assert not any(TAMIL.search(item) for item in texts(body))


@pytest.mark.parametrize(("transcript", "expected"), [
    ("நான் மகள் நேற்று வருத்தம்", ["நேற்று நான் என் மகளை நினைத்து வருத்தமாக இருந்தேன்.", "நேற்று நான் வருத்தமாக இருந்தேன்.", "நேற்று எனக்கு என் மகளைப் பார்க்க ஏக்கமாக இருந்தது."]),
    ("எனக்கு தண்ணீர் வேண்டும்", ["எனக்குத் தண்ணீர் வேண்டும்.", "தயவுசெய்து தண்ணீர் தாருங்கள்."]),
    ("நான் அம்மாவிடம் பேச வேண்டும்", ["நான் அம்மாவிடம் பேச வேண்டும்.", "அம்மாவுக்குப் போன் செய்ய உதவுங்கள்."]),
    ("எனக்கு என் குடும்பம் வேண்டும்", ["நான் என் குடும்பத்தைப் பார்க்க வேண்டும்.", "என் குடும்பம் இங்கே வர வேண்டும்."]),
    ("நான் இன்று தனிமையாக உணர்கிறேன்", ["இன்று நான் தனிமையாக உணர்கிறேன்.", "கொஞ்ச நேரம் என்னுடன் இருங்கள்."]),
])
def test_tamil_free_form_input(client, transcript, expected):
    body = suggest(client, transcript, "ta-IN")
    assert_contract(body)
    assert body["language"] == "ta-IN"
    assert texts(body) == expected
    assert all(TAMIL.search(item) and not LATIN.search(item) for item in texts(body))


def test_ambiguous_english_asks_about_the_relationship(client):
    body = suggest(client, "I… daughter… yesterday… sad.")
    question = body["clarification"]
    assert question["id"] == "relation:daughter"
    assert [option["id"] for option in question["options"]] == ["miss", "talk", "worried", "other"]
    assert body["suggestions"][2]["basis"] == "possible_meaning"


def test_tamil_question_and_options_stay_in_tamil(client):
    body = suggest(client, "நான் மகள் நேற்று வருத்தம்")
    question = body["clarification"]
    assert question["question"] == "உங்க மகளைப் பத்தி என்ன சொல்லணும்?"
    assert all(TAMIL.search(option["label"]) for option in question["options"])


def test_answer_updates_the_next_interpretation(client):
    body = suggest(client, "I daughter yesterday sad", answers=[("relation:daughter", "miss")])
    assert texts(body)[:2] == ["I missed my daughter yesterday. I felt sad.", "I missed my daughter yesterday."]
    assert body["suggestions"][0]["basis"] == "your_answer"
    assert body["clarification"] is None


def test_tamil_answer_updates_the_next_interpretation(client):
    body = suggest(client, "நான் அம்மாவிடம் பேச வேண்டும்", answers=[("how:mother", "phone")])
    assert texts(body)[0] == "அம்மாவுக்குப் போன் செய்ய உதவுங்கள்."
    assert body["suggestions"][0]["basis"] == "your_answer"


def test_answering_a_person_question_can_lead_to_one_more(client):
    first = suggest(client, "mother")
    assert first["status"] == "needs_clarification" and first["suggestions"] == []
    second = suggest(client, "mother", answers=[("person:mother", "talk")])
    assert texts(second)[0] == "I want to talk to my mother."
    assert second["clarification"]["id"] == "how:mother"
    third = suggest(client, "mother", answers=[("person:mother", "talk"), ("how:mother", "in_person")])
    assert texts(third)[0] == "I want to talk to my mother in person."
    assert third["clarification"] is None


def test_something_else_keeps_only_what_was_said(client):
    body = suggest(client, "I daughter yesterday sad", answers=[("relation:daughter", "other")])
    assert texts(body) == ["I felt sad about my daughter yesterday.", "I felt sad yesterday."]
    assert body["clarification"] is None


def test_unknown_answers_are_ignored(client):
    body = suggest(client, "water please", answers=[("relation:nobody", "miss")])
    assert texts(body)[0] == "Could you get me some water, please?"


def test_unrecognised_words_get_a_gentle_question_not_a_guess(client):
    body = suggest(client, "blorp zing")
    assert body["status"] == "no_match"
    assert body["suggestions"] == []
    assert body["note_key"] == "unclear"
    assert body["analysis"]["unrecognised"] == ["blorp", "zing"]
    assert {option["kind"] for option in body["clarification"]["options"]} == {"action"}


def test_unrelated_speech_is_never_mapped_to_a_practice_phrase(client):
    body = suggest(client, "the weather is nice in the garden")
    assert "daughter" not in " ".join(texts(body))


def test_empty_transcript_is_invalid(client):
    for transcript in ("", "   "):
        response = client.post("/api/intent/suggest", json={"transcript": transcript})
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "INVALID_REQUEST"


def test_missing_and_overlong_transcripts_are_invalid(client):
    assert client.post("/api/intent/suggest", json={}).status_code == 422
    assert client.post("/api/intent/suggest", json={"transcript": "a" * 501}).status_code == 422


def test_only_tamil_and_english_are_accepted(client):
    response = client.post("/api/intent/suggest", json={"transcript": "hello", "language": "hi"})
    assert response.status_code == 422


def test_original_transcript_is_preserved_exactly(client):
    spoken = "  நான்   மகள்… நேற்று,  வருத்தம்  "
    body = suggest(client, spoken)
    assert body["original_transcript"] == spoken
    assert body["normalised_transcript"] == "நான் மகள்… நேற்று, வருத்தம்"


def test_tamil_words_are_not_split_at_vowel_signs():
    assert TOKEN.findall("எனக்கு என் மகளிடம் பேச வேண்டும்.") == ["எனக்கு", "என்", "மகளிடம்", "பேச", "வேண்டும்"]


def test_tamil_inflections_are_recognised():
    for word in ("மகள்", "மகளை", "மகளிடம்", "மகளுக்கு", "மகள்கிட்ட"):
        assert analyse(word).keys("person") == ["daughter"], word
    assert analyse("மகன்").keys("person") == ["son"]


def test_short_tamil_words_do_not_swallow_longer_ones():
    assert analyse("கண்ணாடி").keys("body") == []
    assert analyse("கண்ணாடி").keys("need") == ["glasses"]
    assert analyse("பயணம்").keys("feeling") == []
    assert analyse("பாத்ரூம்").keys("action") == []


def test_spoken_tamil_is_answered_in_spoken_tamil(client):
    body = suggest(client, "எனக்கு தண்ணி வேணும்")
    assert body["analysis"]["register"] == "spoken"
    assert texts(body) == ["எனக்குத் தண்ணி வேணும்.", "தண்ணி கொஞ்சம் குடுங்க."]


def test_tamil_is_never_translated_even_with_english_selected(client):
    body = suggest(client, "எனக்கு தண்ணீர் வேண்டும்", "en-IN")
    assert body["language"] == "ta-IN"
    assert all(TAMIL.search(item) for item in texts(body))


def test_mixed_tamil_and_english_is_marked_experimental(client):
    body = suggest(client, "எனக்கு நாளைக்கு doctor appointment இருக்கு.", "ta-IN")
    assert body["analysis"]["language_mix"] == "mixed"
    assert body["analysis"]["people"] == ["doctor"]
    assert texts(body)[0] == "நாளைக்கு டாக்டரைப் பாக்கணும்."


def test_pain_asks_where_and_uses_the_answer(client):
    body = suggest(client, "pain")
    assert body["clarification"]["id"] == "pain:pain"
    answered = suggest(client, "pain", answers=[("pain:pain", "head")])
    assert texts(answered)[0] == "My head hurts."
    tamil = suggest(client, "வலி, இங்கே, கை.")
    assert texts(tamil)[0] == "எனக்குக் கை வலிக்கிறது."


def test_negation_is_respected(client):
    assert texts(suggest(client, "no water")) == ["I don't want water right now."]
    assert texts(suggest(client, "எனக்கு காபி வேண்டாம்")) == ["எனக்குக் காபி வேண்டாம்."]


def test_relevant_saved_phrase_is_offered_in_the_same_language(client):
    saved = ["My daughter Priya calls on Sundays.", "என் மகள் ப்ரியா ஞாயிறு அன்று போன் செய்வாள்."]
    body = suggest(client, "daughter priya", saved=saved)
    assert {"text": saved[0], "basis": "saved_phrase"}.items() <= next(item for item in body["suggestions"] if item["basis"] == "saved_phrase").items()
    tamil = suggest(client, "மகள் ப்ரியா", saved=saved)
    assert saved[1] in texts(tamil)
    assert saved[0] not in texts(tamil)


def test_user_correction_is_a_new_interpretation(client):
    first = suggest(client, "I want talk mother")
    corrected = suggest(client, "I want talk father")
    assert "mother" in texts(first)[0] and "father" in texts(corrected)[0]


def test_practice_phrases_cover_both_languages(client):
    phrases = client.get("/api/config").json()["practice_phrases"]
    assert {item["language"] for item in phrases} == {"en", "ta"}
    for item in phrases:
        body = suggest(client, item["text"])
        assert body["suggestions"], item["text"]


def test_fragments_split_on_pauses():
    assert text.fragments("I… daughter… yesterday… sad.") == ["I", "daughter", "yesterday", "sad"]
    assert text.fragments("மகள்… நேத்து… சோகம்.") == ["மகள்", "நேத்து", "சோகம்"]


def test_relevant_context_matches_inflected_tamil():
    items = ["என் மகளின் பெயர் ப்ரியா.", "நான் டீ குடிப்பேன்."]
    assert text.relevant_context("மகளிடம் பேச வேண்டும்", items, 2) == ["என் மகளின் பெயர் ப்ரியா."]



@pytest.mark.parametrize(("transcript", "first"), [
    ("vanakkam", "வணக்கம்!"),
    ("Vanakkam, eppadi irukinga?", "வணக்கம்! எப்படி இருக்கீங்க?"),
    ("epudi irukinga", "எப்படி இருக்கீங்க?"),
    ("வணக்கம் எப்படி இருக்கீங்க", "வணக்கம்! எப்படி இருக்கீங்க?"),
    ("hello how are you", "Hello! How are you?"),
    ("good morning", "Good morning!"),
    ("நல்லா இருக்கேன்", "நான் நல்லா இருக்கேன்."),
    ("I'm good thank you", "I'm fine, thank you."),
    ("nandri, poitu varen", "ரொம்ப நன்றி. போயிட்டு வரேன்."),
    ("sorry, I don't understand", "Sorry. I don't understand."),
    ("puriyala", "எனக்குப் புரியல."),
    ("thirumba sollunga", "திரும்ப சொல்லுங்க."),
    ("konjam irunga", "கொஞ்சம் இருங்க."),
    ("aama", "ஆமா."),
    ("illa venam", "இல்ல."),
    ("hi amma", "வணக்கம் அம்மா!"),
    ("thanks nurse", "Thank you, Nurse."),
    ("my name is Lakshmi", "My name is Lakshmi."),
    ("என் பெயர் லட்சுமி", "என் பெயர் லட்சுமி."),
])
def test_everyday_social_phrases(client, transcript, first):
    body = suggest(client, transcript)
    assert_contract(body)
    assert body["status"] == "needs_confirmation"
    assert texts(body)[0] == first


@pytest.mark.parametrize(("transcript", "tamil", "english"), [
    ("enakku thanni venum", "எனக்குத் தண்ணி வேணும்.", "I'd like some water, please."),
    ("amma kitta pesanum", "அம்மாகிட்ட பேசணும்.", "I want to talk to my mother."),
    ("thalai valikudhu", "எனக்குத் தலை வலிக்குது.", "My head hurts."),
    ("enakku kulirudhu", "எனக்குக் குளிரா இருக்கு.", "I feel cold."),
    ("kulikkanum", "குளிக்கணும்.", "I need to take a bath."),
    ("nethu saapadu saapten", "நேத்து சாப்டேன்.", "I ate yesterday."),
])
def test_romanised_tamil_gets_tamil_and_english(client, transcript, tamil, english):
    body = suggest(client, transcript, "en")
    assert_contract(body)
    assert body["analysis"]["language_mix"] == "romanised"
    assert texts(body)[0] == tamil
    assert english in texts(body)


@pytest.mark.parametrize(("transcript", "first"), [
    ("I can't breathe", "I can't breathe properly. Please get help now."),
    ("moochu vida mudiyala", "மூச்சு விட முடியல. உடனே உதவி பண்ணுங்க."),
    ("emergency", "Please help me now, it's urgent."),
])
def test_urgent_phrases_come_first(client, transcript, first):
    assert texts(suggest(client, transcript))[0] == first


@pytest.mark.parametrize(("transcript", "first"), [
    ("good morning, I have a headache", "Good morning! My head hurts."),
    ("turn on the fan", "I'd like the fan on, please."),
    ("fan off pannunga", "Please switch off the fan."),
    ("call the nurse", "Please help me call the nurse."),
    ("என் phone charge இல்ல", "என் போன்ல சார்ஜ் இல்ல. சார்ஜர் வேணும்."),
    ("நான் நேற்று சாப்பிட்டேன்", "நேற்று நான் சாப்பிட்டேன்."),
])
def test_wider_vocabulary(client, transcript, first):
    assert texts(suggest(client, transcript))[0] == first


@pytest.mark.parametrize(("transcript", "expected"), [
    ("this is a valid point", "This is a valid point."),
    ("can you hear me", "Can you hear me?"),
])
def test_plain_english_is_offered_back_without_false_matches(client, transcript, expected):
    body = suggest(client, transcript)
    assert texts(body) == [expected]
    assert body["analysis"]["recognised"] == []


def test_phrase_chips_show_the_spoken_words(client):
    body = suggest(client, "Vanakkam, eppadi irukinga?")
    assert [item["word"] for item in body["analysis"]["recognised"]] == ["vanakkam", "eppadi irukinga"]


@pytest.mark.parametrize(("transcript", "language", "first"), [
    ("what time is it", "en-IN", "What time is it now?"),
    ("time", "en-IN", "What time is it now?"),
    ("time please", "en-IN", "What time is it now?"),
    ("tell me the time", "en-IN", "What time is it now?"),
    ("what day is it today", "en-IN", "What day is it today?"),
    ("what time is my medicine", "en-IN", "When should I take my medicine?"),
    ("when is my appointment", "en-IN", "When is my appointment?"),
    ("when can I go home", "en-IN", "When can I go home?"),
    ("what is for lunch", "en-IN", "What is for lunch today?"),
    ("மணி என்ன", "ta-IN", "இப்போது மணி என்ன?"),
    ("இப்போ மணி என்ன", "ta-IN", "இப்போ மணி என்ன?"),
    ("இன்னைக்கு என்ன கிழமை", "ta-IN", "இன்னைக்கு என்ன கிழமை?"),
    ("mani enna", "ta-IN", "இப்போ மணி என்ன?"),
    ("neram enna aachu", "ta-IN", "இப்போ மணி என்ன?"),
])
def test_questions_about_time_and_routine(client, transcript, language, first):
    body = suggest(client, transcript, language)
    assert_contract(body)
    assert texts(body)[0] == first


@pytest.mark.parametrize(("transcript", "language", "first"), [
    ("where is my phone", "en-IN", "Where is my phone?"),
    ("where is the toilet", "en-IN", "Where is the toilet?"),
    ("where is my wife", "en-IN", "Where is my wife?"),
    ("என் போன் எங்க", "ta-IN", "என் போன் எங்க?"),
])
def test_where_questions(client, transcript, language, first):
    body = suggest(client, transcript, language)
    assert texts(body)[0] == first
    assert body["clarification"] is None


@pytest.mark.parametrize(("transcript", "language", "first"), [
    ("open the window", "en-IN", "Could you open the window, please?"),
    ("close the door", "en-IN", "Could you close the door, please?"),
    ("put on music", "en-IN", "Could you put on some music, please?"),
    ("increase the volume", "en-IN", "Could you turn the volume up, please?"),
    ("change the channel", "en-IN", "Could you change the channel, please?"),
    ("help me get up", "en-IN", "Please help me get up."),
    ("I want to brush my teeth", "en-IN", "I'd like to brush my teeth."),
    ("give me a pillow", "en-IN", "I'd like a pillow, please."),
    ("I can't sleep", "en-IN", "I can't sleep."),
    ("my back hurts", "en-IN", "My back hurts."),
    ("I want to vomit", "en-IN", "I feel like I'm going to vomit."),
    ("good evening", "en-IN", "Good evening!"),
    ("enough", "en-IN", "That's enough, thank you."),
    ("ஜன்னலைத் திற", "ta-IN", "தயவுசெய்து ஜன்னலைத் திறங்கள்."),
    ("பாட்டு போடு", "ta-IN", "தயவுசெய்து பாட்டு போடுங்கள்."),
    ("வாந்தி வருது", "ta-IN", "வாந்தி வர மாதிரி இருக்கு."),
    ("போதும்", "ta-IN", "போதும், நன்றி."),
    ("paattu podunga", "ta-IN", "பாட்டு போடுங்க."),
])
def test_everyday_requests(client, transcript, language, first):
    body = suggest(client, transcript, language)
    assert_contract(body)
    assert texts(body)[0] == first


@pytest.mark.parametrize("transcript", ["put on music", "I like music", "play some music please", "I need some time", "all the time"])
def test_english_words_are_not_misheard_as_urgent(client, transcript):
    body = suggest(client, transcript, "en-IN")
    assert not body["analysis"]["urgent"]
    assert "I can't breathe properly. Please get help now." not in texts(body)


@pytest.mark.parametrize("transcript", ["I need some time", "all the time", "give me time"])
def test_time_inside_other_sentences_is_not_a_clock_question(client, transcript):
    body = suggest(client, transcript, "en-IN")
    assert "What time is it now?" not in texts(body)


@pytest.mark.parametrize(("transcript", "first"), [
    ("I am having fever", "I have a fever."),
    ("my head is paining", "My head hurts."),
    ("I am having body pain", "My whole body is aching."),
    ("I am having cold and cough", "I have a cold and a cough."),
    ("I am having loose motion", "I have loose motions."),
    ("my BP is high", "I think my BP is not normal."),
    ("sugar is low", "I think my sugar level is not normal."),
    ("giddiness", "I feel dizzy."),
    ("I am not getting sleep", "I can't sleep."),
    ("I am not feeling hungry", "I'm not hungry."),
    ("close the fan", "Please switch off the fan."),
    ("open the light", "I'd like the light on, please."),
    ("give me hot water", "I'd like some hot water, please."),
    ("I want curd rice", "I'd like some curd rice, please."),
    ("kindly call my son", "Please help me call my son."),
    ("time pass", "I'm bored."),
    ("come fast", "Please come quickly."),
    ("when will my son come", "When will my son come?"),
    ("have you eaten", "Have you eaten?"),
    ("I want to go to nature call", "I need to go to the toilet."),
    ("no problem", "No problem, it's okay."),
    ("call aunty", "Please help me call my aunt."),
    ("tension", "I feel worried."),
])
def test_indian_english(client, transcript, first):
    body = suggest(client, transcript, "en-IN")
    assert_contract(body)
    assert texts(body)[0] == first


@pytest.mark.parametrize(("transcript", "first"), [
    ("காய்ச்சலா இருக்கு", "எனக்குக் காய்ச்சலா இருக்கு."),
    ("சளி பிடிச்சிருக்கு", "எனக்குச் சளியும் இருமலும் இருக்கிறது."),
    ("உடம்பு வலிக்குது", "உடம்பெல்லாம் வலிக்குது."),
    ("வயித்துப்போக்கு", "எனக்கு வயிற்றுப்போக்கு இருக்கிறது."),
    ("சுகர் கம்மியா இருக்கு", "சுகர் சரியில்லன்னு தோணுது."),
    ("பசிக்கல", "எனக்குப் பசி இல்லை."),
    ("சாப்டீங்களா", "சாப்டீங்களா?"),
    ("எங்க போறீங்க", "எங்க போறீங்க?"),
    ("அம்மா எப்போ வருவாங்க", "அம்மா எப்போ வருவாங்க?"),
    ("சீக்கிரம் வாங்க", "சீக்கிரம் வாங்க."),
    ("இட்லி வேணும்", "எனக்கு இட்லி வேணும்."),
    ("சுடு தண்ணி வேணும்", "எனக்குச் சுடு தண்ணி வேணும்."),
    ("இளநீர் வேணும்", "எனக்கு இளநீர் வேணும்."),
    ("சித்தி எப்போ வருவாங்க", "சித்தி எப்போ வருவாங்க?"),
    ("செம்மையா இருக்கு", "செம்ம!"),
    ("என்ன பண்றது", "நான் என்ன செய்வது?"),
    ("kaichal ah irukku", "எனக்குக் காய்ச்சலா இருக்கு."),
    ("pasikala", "பசிக்கல."),
    ("saapteengala", "சாப்டீங்களா?"),
    ("enga poreenga", "எங்க போறீங்க?"),
    ("amma eppo varuvaanga", "அம்மா எப்போ வருவாங்க?"),
    ("idli venum", "எனக்கு இட்லி வேணும்."),
    ("enna panradhu", "என்ன பண்றது?"),
    ("romba tension ah irukku", "எனக்குக் கவலையா இருக்கு."),
])
def test_colloquial_tamil_and_tanglish(client, transcript, first):
    body = suggest(client, transcript, "ta-IN")
    assert_contract(body)
    assert texts(body)[0] == first


@pytest.mark.parametrize(("transcript", "language", "wrong"), [
    ("பசிக்கல", "ta-IN", "எனக்குச் சாப்பாடு வேண்டும்."),
    ("pasikala", "ta-IN", "எனக்குச் சாப்பாடு வேணும்."),
    ("have you eaten", "en-IN", "I'd like something to eat, please."),
    ("I am not getting sleep", "en-IN", "I don't want to sleep right now."),
    ("close the fan", "en-IN", "I'd like the fan on, please."),
    ("enga poreenga", "ta-IN", "I'm bored."),
    ("light podunga", "ta-IN", "I think my BP is not normal."),
    ("fan off pannunga", "ta-IN", "I think my BP is not normal."),
    ("enna panradhu", "ta-IN", "எனக்கு ஃபேன் வேணும்."),
])
def test_colloquial_forms_are_not_reversed_or_misread(client, transcript, language, wrong):
    assert wrong not in texts(suggest(client, transcript, language))
