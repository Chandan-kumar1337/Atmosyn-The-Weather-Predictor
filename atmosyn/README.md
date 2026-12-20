# ATMOSYN – AI Weather Intelligence

Plain HTML/CSS/JS front end for the FastAPI weather classifier.

## Run

Backend (use the `main.py` in this folder, it contains two fixes):

    pip install fastapi uvicorn pandas scikit-learn joblib
    uvicorn main:app --reload        # http://127.0.0.1:8000

Frontend (any static server, or just open index.html):

    python -m http.server 5500       # then open http://127.0.0.1:5500

Change the API address in the Predict section if your backend runs elsewhere.

## What changed in main.py

1. Column mapping bug: the API fields (`temperature`, …) were passed to a DataFrame whose
   columns are `Temperature`, …, so every value became NaN and the model returned the same
   imputed answer. Fields are now renamed to the trained column names.
2. The response now includes `Classes` (`model.classes_`) so the page can label each probability.

## Model facts (read from Model_Pipeline.pkl)

Classes: Cloudy, Rainy, Snowy, Sunny (no stormy class, so none is themed).
`Season` is accepted by the API but not used by the pipeline.
