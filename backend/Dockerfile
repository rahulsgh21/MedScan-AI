FROM python:3.11-slim

WORKDIR /app

# System deps for pdfplumber / PyMuPDF / spaCy builds
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
    && python -m spacy download en_core_web_sm

# Download the PubMedBERT embedding model at build time (cached in the image)
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('pritamdeka/S-PubMedBert-MS-MARCO')"

COPY . .

EXPOSE 8000

# App object lives in app.api.main (see get_application() + module-level `app`)
CMD ["uvicorn", "app.api.main:app", "--host", "0.0.0.0", "--port", "8000"]
