FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HF_HOME=/models/huggingface \
    TOKENIZERS_PARALLELISM=false

RUN useradd --system --uid 10002 --create-home troday-ai \
    && mkdir -p /app /models/huggingface /models/custom \
    && chown -R troday-ai:troday-ai /app /models

WORKDIR /app
COPY AI/requirements.txt /app/AI/requirements.txt
RUN python -m pip install --no-cache-dir --upgrade pip \
    && python -m pip install --no-cache-dir -r /app/AI/requirements.txt

COPY --chown=troday-ai:troday-ai AI/ /app/AI/
USER troday-ai

EXPOSE 8083
CMD ["python", "-m", "uvicorn", "AI.service:app", "--host", "0.0.0.0", "--port", "8083"]
