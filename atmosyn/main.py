from typing import Literal

import joblib
import pandas as pd
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

COLUMNS = ['Temperature', 'Humidity', 'Wind Speed', 'Precipitation (%)',
           'Cloud Cover', 'Atmospheric Pressure', 'UV Index', 'Season',
           'Visibility (km)', 'Location', 'Weather Type']

# API field name -> column name the pipeline was trained on
FIELD_TO_COLUMN = {
    "temperature": "Temperature",
    "humidity": "Humidity",
    "wind_speed": "Wind Speed",
    "precipitation": "Precipitation (%)",
    "cloud_cover": "Cloud Cover",
    "atmospheric_pressure": "Atmospheric Pressure",
    "uv_index": "UV Index",
    "season": "Season",
    "visibility": "Visibility (km)",
    "location": "Location",
}

model = joblib.load("Model_Pipeline.pkl")


class WeatherFeatures(BaseModel):
    temperature: float = Field(..., description="Temperature in Celsius")
    humidity: float = Field(..., ge=0, description="Humidity (%)")
    wind_speed: float = Field(..., ge=0, description="Wind Speed (km/h)")
    precipitation: float = Field(..., ge=0, description="Precipitation percentage")
    cloud_cover: Literal["clear", "cloudy", "partly cloudy", "overcast"]
    atmospheric_pressure: float = Field(..., gt=0, description="Atmospheric Pressure (hPa)")
    uv_index: int = Field(..., ge=0, le=15, description="UV Index")
    season: Literal["Summer", "Winter", "Spring", "Autumn"]
    visibility: float = Field(..., ge=0, description="Visibility in km")
    location: Literal["inland", "mountain", "coastal"]


@app.get("/")
def greet():
    return "Hello Guyss"


@app.post("/predict")
def predict(features: WeatherFeatures):
    # FIX: rename snake_case API fields to the trained column names.
    # Without this every column was NaN and the model returned imputed defaults.
    data = {FIELD_TO_COLUMN[k]: v for k, v in features.model_dump().items()}
    row = pd.DataFrame([data], columns=COLUMNS)
    prediction = model.predict(row)
    probability = model.predict_proba(row)

    return {
        "Predicted_Weather": prediction[0],
        "Probability": probability.tolist()[0],
        "Classes": [str(c) for c in model.classes_],  # labels for each probability
    }
