from fastapi import APIRouter
from backend.app.schemas.schemas import PredictionRequest, PredictionResponse
from backend.app.prediction.engine import SurplusPredictionEngine

router = APIRouter(prefix="/api/prediction", tags=["Prediction Engine"])


@router.post("/forecast", response_model=PredictionResponse)
def forecast_surplus(req: PredictionRequest):
    """
    Predicts food surplus based on guest attendance curve, menu, and elapsed time.
    Compares Persistence Baseline vs Trained Random Forest with dynamic uncertainty intervals.
    """
    return SurplusPredictionEngine.predict(req)


@router.get("/dataset")
def get_sample_dataset(limit: int = 100):
    """
    Returns calibrated training and evaluation records from historical_event_catering_10k.csv (10,000 records).
    """
    samples = SurplusPredictionEngine.get_dataset_samples(limit)
    insights = SurplusPredictionEngine.get_ml_insights()
    return {
        "total_records_in_dataset": insights.get("dataset_records_count", 10000),
        "returned_records": len(samples),
        "source": "backend/app/data/historical_event_catering_10k.csv",
        "model_type": "RandomForestRegressor (150 Estimators, Trained on 10,000 Events)",
        "records": samples
    }


@router.get("/ml-insights")
def get_ml_insights():
    """
    Returns live Machine Learning training metadata, R² score, MAE, RMSE, and feature importances.
    """
    return SurplusPredictionEngine.get_ml_insights()


@router.post("/train")
def retrain_models():
    """
    Triggers on-demand re-training of all 3 Machine Learning models on the 10,000-record dataset.
    """
    metrics = SurplusPredictionEngine.retrain()
    return {
        "message": "Models successfully re-trained on 10,000 historical catering records!",
        "metrics": metrics
    }
