from typing import Optional

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI(
    title="EveriKobo ML API",
    description="A simple FastAPI service for EveriKobo machine learning operations.",
    version="0.1.0",
)


class PredictRequest(BaseModel):
    text: str
    metadata: Optional[dict] = None


class PredictResponse(BaseModel):
    prediction: str
    confidence: Optional[float] = None
    details: Optional[dict] = None


@app.get("/")
def read_root():
    return {"message": "EveriKobo ML API is running"}


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/predict", response_model=PredictResponse)
def predict(request: PredictRequest):
    if not request.text:
        raise HTTPException(status_code=400, detail="The text field is required.")

    text_lower = request.text.strip().lower()
    prediction = "positive" if "good" in text_lower else "negative"
    confidence = 0.85

    return PredictResponse(
        prediction=prediction,
        confidence=confidence,
        details={
            "input_length": len(request.text),
            "contains_good": "good" in text_lower,
        },
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
