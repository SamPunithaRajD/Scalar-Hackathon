from typing import Literal

from pydantic import BaseModel, Field, field_validator

TEXT_LIMIT = 500


class Context(BaseModel):
    saved_expressions: list[str] = Field(default_factory=list, max_length=200)
    recent_messages: list[str] = Field(default_factory=list, max_length=50)

    @field_validator("saved_expressions", "recent_messages")
    @classmethod
    def trim(cls, items: list[str]) -> list[str]:
        return [item.strip()[:TEXT_LIMIT] for item in items if item and item.strip()]


class Answer(BaseModel):
    question_id: str = Field(min_length=1, max_length=100)
    option_id: str = Field(min_length=1, max_length=50)


class IntentRequest(BaseModel):
    transcript: str = Field(min_length=1, max_length=TEXT_LIMIT)
    language: Literal["en", "ta", "en-IN", "ta-IN"] | None = None
    context: Context = Field(default_factory=Context)
    answers: list[Answer] = Field(default_factory=list, max_length=4)

    @field_validator("transcript")
    @classmethod
    def not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("transcript must contain words")
        return value

    @field_validator("language")
    @classmethod
    def short_code(cls, value: str | None) -> str | None:
        return value.split("-")[0] if value else None


class Suggestion(BaseModel):
    id: str
    text: str
    basis: Literal["your_words", "your_answer", "saved_phrase", "possible_meaning"]
    requires_user_confirmation: Literal[True] = True


class Option(BaseModel):
    id: str
    label: str
    kind: Literal["answer", "action"] = "answer"


class Clarification(BaseModel):
    id: str
    question: str
    options: list[Option]


class IntentResponse(BaseModel):
    mode: Literal["rule_based"] = "rule_based"
    engine: str = "foundationspeech-local"
    language: Literal["en-IN", "ta-IN"]
    original_transcript: str
    normalised_transcript: str
    status: Literal["needs_confirmation", "needs_clarification", "no_match"]
    analysis: dict
    suggestions: list[Suggestion]
    clarification: Clarification | None = None
    note_key: Literal["rule_based", "unclear"]
    confirmed: Literal[False] = False
    requires_confirmation: Literal[True] = True


class TranscriptSegment(BaseModel):
    start: float
    end: float
    text: str
    no_speech_probability: float | None = None


class TranscriptionResponse(BaseModel):
    text: str
    language: str
    language_probability: float | None
    language_requested: str | None
    duration_seconds: float
    engine: str
    model: str
    segments: list[TranscriptSegment]
    suggested_language: str | None = None
    suggested_language_probability: float | None = None
    source: str = "automatic speech recognition"
    note: str = "Words as recognised. This is not an interpretation of meaning."
