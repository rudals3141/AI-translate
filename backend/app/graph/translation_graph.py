from typing import TypedDict, AsyncGenerator
import anthropic
from langgraph.graph import StateGraph, START, END
from ..config import settings

LANGUAGE_NAMES: dict[str, str] = {
    "ko": "Korean",
    "en": "English",
    "ja": "Japanese",
    "zh": "Chinese",
    "es": "Spanish",
    "fr": "French",
    "de": "German",
    "auto": "the detected language",
}


class SummaryState(TypedDict):
    transcripts: list[dict[str, str]]
    source_lang: str
    target_lang: str
    summary: str


async def translate_text_stream(
    text: str, source_lang: str, target_lang: str
) -> AsyncGenerator[str, None]:
    """Stream translated text chunks using Claude API."""
    client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
    source = LANGUAGE_NAMES.get(source_lang, source_lang)
    target = LANGUAGE_NAMES.get(target_lang, target_lang)

    prompt = (
        f"Translate the following {source} text to {target}. "
        f"Output only the translated text with no explanation or formatting.\n\n"
        f"Text: {text}"
    )

    async with client.messages.stream(
        model=settings.claude_model,
        max_tokens=1024,
        messages=[{"role": "user", "content": prompt}],
    ) as stream:
        async for chunk in stream.text_stream:
            yield chunk


async def _summarize_node(state: SummaryState) -> SummaryState:
    client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
    source = LANGUAGE_NAMES.get(state["source_lang"], state["source_lang"])
    target = LANGUAGE_NAMES.get(state["target_lang"], state["target_lang"])

    full_text = "\n".join(
        [
            f"Original ({source}): {t['original']}\nTranslation ({target}): {t['translated']}"
            for t in state["transcripts"]
        ]
    )

    prompt = (
        f"Here is a conversation/speech transcript with translations from {source} to {target}.\n"
        f"Please provide a comprehensive summary in {target} covering:\n"
        f"1. Main topics discussed\n"
        f"2. Key points and decisions\n"
        f"3. Action items (if any)\n"
        f"4. Overall context\n\n"
        f"Transcript:\n{full_text}\n\n"
        f"Provide the summary in {target}."
    )

    message = await client.messages.create(
        model=settings.claude_model,
        max_tokens=2048,
        messages=[{"role": "user", "content": prompt}],
    )

    return {**state, "summary": message.content[0].text.strip()}


def _build_summary_graph():
    builder: StateGraph = StateGraph(SummaryState)
    builder.add_node("summarize", _summarize_node)
    builder.add_edge(START, "summarize")
    builder.add_edge("summarize", END)
    return builder.compile()


_summary_graph = _build_summary_graph()


async def summarize_session(
    transcripts: list[dict[str, str]], source_lang: str, target_lang: str
) -> str:
    result = await _summary_graph.ainvoke(
        {
            "transcripts": transcripts,
            "source_lang": source_lang,
            "target_lang": target_lang,
            "summary": "",
        }
    )
    return result["summary"]
