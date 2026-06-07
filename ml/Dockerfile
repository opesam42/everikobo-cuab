FROM python:3.11-slim

WORKDIR /app

# Copy requirements and install dependencies with increased timeout and retries
COPY requirements.txt .
RUN pip install --default-timeout=100 --retries 5 -r requirements.txt

# Copy app code
COPY . .

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
