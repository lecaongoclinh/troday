from threading import Lock
from typing import Annotated

from pydantic import BaseModel, Field, StrictStr, field_validator

MODEL_ID = "intfloat/multilingual-e5-small"
MODEL_REVISION = "fd1525a9fd15316a2d503bf26ab031a61d056e98"
MODEL_VERSION = f"multilingual-e5-small:{MODEL_REVISION}"
DIMENSION = 384
MAX_TOKENS = 512
# Spring Boot can submit a query and up to 16 missing passages together.
MAX_BATCH_SIZE = 17
MAX_TEXT_LENGTH = 5500 + len("passage: ")
PREFIXES = ("query: ", "passage: ")


class EmbeddingRequest(BaseModel):
    texts: list[Annotated[StrictStr, Field(max_length=MAX_TEXT_LENGTH)]] = Field(
        min_length=1, max_length=MAX_BATCH_SIZE
    )

    @field_validator("texts")
    @classmethod
    def validate_prefixes(cls, texts: list[str]) -> list[str]:
        for text in texts:
            if not any(text.startswith(prefix) and text[len(prefix):].strip() for prefix in PREFIXES):
                raise ValueError("Each text must have a query: or passage: prefix and non-empty content")
        return texts


class RoomEmbedder:
    def __init__(self) -> None:
        from sentence_transformers import SentenceTransformer

        self._model = SentenceTransformer(
            MODEL_ID,
            revision=MODEL_REVISION,
            model_kwargs={"use_safetensors": True},
        )
        self._model.max_seq_length = MAX_TOKENS
        if self._model.get_embedding_dimension() != DIMENSION:
            raise ValueError(f"Expected {DIMENSION} embedding dimensions")
        self._lock = Lock()

    def embed(self, texts: list[str]) -> list[list[float]]:
        with self._lock:
            vectors = self._model.encode(
                texts,
                batch_size=MAX_BATCH_SIZE,
                normalize_embeddings=True,
                show_progress_bar=False,
            )
        return vectors.tolist()
