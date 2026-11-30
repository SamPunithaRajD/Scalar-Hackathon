import hashlib
from dataclasses import replace

from app.schemas import Clarification, IntentRequest, IntentResponse, Option, Suggestion
from app.services.intent import text
from app.services.intent.analysis import TAMIL, analyse, summary
from app.services.intent.compose import ACTION_OPTIONS, BASIS_ORDER, MAX_SUGGESTIONS, apply_answers, interpret

TAGS = {"en": "en-IN", "ta": "ta-IN"}

PRACTICE = (
    ("ta", "நான் மகள் நேற்று வருத்தம்"),
    ("ta", "எனக்கு தண்ணீர் வேண்டும்"),
    ("ta", "நான் அம்மாவிடம் பேச வேண்டும்"),
    ("en", "I… daughter… yesterday… sad."),
    ("en", "water please"),
    ("en", "I want talk mother"),
)


def _id(*parts: str) -> str:
    return hashlib.sha1("\x1f".join(parts).encode()).hexdigest()[:12]


class IntentService:
    engine = "foundationspeech-local"

    def status(self) -> dict:
        return {
            "mode": "rule_based",
            "engine": self.engine,
            "languages": ["ta-IN", "en-IN"],
            "detail": "A bilingual rule-based engine on this server builds suggestions from recognised words. No external AI service is used.",
        }

    def suggest(self, request: IntentRequest) -> IntentResponse:
        analysis = analyse(request.transcript, request.language)
        answers = [(answer.question_id, answer.option_id) for answer in request.answers]
        declined = apply_answers(analysis, answers)
        answered = [question_id for question_id, _ in answers]
        result = interpret(analysis, answered, declined)

        items = list(result.suggestions)
        if analysis.mix == "romanised":
            english = interpret(replace(analysis, language="en", register="written"), answered, declined)
            items = items[:MAX_SUGGESTIONS - 1] + [item for item in english.suggestions if item[1] != "possible_meaning"][:1]
        saved = self._saved_phrase(analysis.normalised, analysis.language, request.context.saved_expressions)
        if saved and saved not in (text for text, _ in items):
            items.append((saved, "saved_phrase"))
        items = sorted(items, key=lambda item: BASIS_ORDER[item[1]])[:MAX_SUGGESTIONS]

        question = result.question
        clarification = None
        if question:
            clarification = Clarification(
                id=question.id,
                question=question.text,
                options=[Option(id=key, label=label, kind="action" if key in ACTION_OPTIONS else "answer") for key, label in question.options],
            )

        if result.unclear and not items:
            status = "no_match"
        elif clarification and not items:
            status = "needs_clarification"
        else:
            status = "needs_confirmation"

        return IntentResponse(
            language=TAGS[analysis.language],
            original_transcript=request.transcript,
            normalised_transcript=analysis.normalised,
            status=status,
            analysis=summary(analysis),
            suggestions=[Suggestion(id=f"s{index + 1}-{_id(analysis.normalised, text)}", text=text, basis=basis) for index, (text, basis) in enumerate(items)],
            clarification=clarification,
            note_key="unclear" if status == "no_match" else "rule_based",
        )

    @staticmethod
    def _saved_phrase(transcript: str, language: str, saved: list[str]) -> str | None:
        for item in text.relevant_context(transcript, saved, 3):
            if bool(TAMIL.search(item)) == (language == "ta"):
                return item
        return None


def practice_phrases() -> list[dict]:
    return [{"text": phrase, "language": language} for language, phrase in PRACTICE]
