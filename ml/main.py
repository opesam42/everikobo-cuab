from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel
from auth.api_key import verify_api_key

load_dotenv()

app = FastAPI(
    title="EveriKobo ML API",
    description="A simple FastAPI service for EveriKobo machine learning operations.",
    version="0.1.0",
)


@app.get("/")
def read_root():
    return {"message": "EveriKobo ML API is running"}


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/secure", dependencies=[Depends(verify_api_key)])
def secure_check():
    return {"status": "ok"}



if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
