'''Demand forecasting utilities using Prophet.

This module generates a synthetic two‑year daily cargo volume series for a given
warehouse, fits a Prophet model with weekly and yearly (monthly) seasonality,
and produces a 14‑day forecast with confidence intervals.
'''

from datetime import datetime, timedelta
from functools import lru_cache
import logging

import numpy as np
import pandas as pd

logger = logging.getLogger("coastflow.demand_forecast")

# ---------------------------------------------------------------------------
# Synthetic data generation
# ---------------------------------------------------------------------------
def _synthetic_daily_series(warehouse_id: int, days: int = 730, seed: int = 42) -> pd.DataFrame:
    """Return a DataFrame with two years of daily cargo volumes.

    The series combines:
    * A base level (random per warehouse)
    * Weekly pattern (higher on weekdays, lower on weekends)
    * Monthly pattern (higher at month start, lower mid‑month)
    * Random noise
    """
    rng = np.random.default_rng(seed + warehouse_id)
    start_date = datetime.today() - timedelta(days=days)
    dates = pd.date_range(start=start_date, periods=days, freq='D')

    # Base level
    base = rng.uniform(80, 120)

    # Weekly effect: Mon‑Fri higher, Sat‑Sun lower
    weekly = dates.weekday < 5
    weekly_factor = np.where(weekly, 1.2, 0.8)

    # Monthly effect: peak at start of month (day 1‑5), dip mid month (day 15‑20)
    day_of_month = dates.day
    monthly_factor = np.where(day_of_month <= 5, 1.15,
                               np.where((day_of_month >= 15) & (day_of_month <= 20), 0.85, 1.0))

    noise = rng.normal(0, 5, size=days)
    volume = base * weekly_factor * monthly_factor + noise
    volume = np.clip(volume, 0, None)  # no negative volume

    df = pd.DataFrame({
        'ds': dates,
        'y': volume,
    })
    return df

def _fallback_14_days(df: pd.DataFrame) -> pd.DataFrame:
    """Deterministic weekly + monthly seasonal baseline forecast when CmdStan is unavailable."""
    last_date = pd.Timestamp(df["ds"].max())
    baseline = float(df["y"].tail(28).mean()) if len(df) else 100.0
    std = max(4.0, float(df["y"].tail(28).std()) * 0.45) if len(df) > 1 else 10.0

    rows = []
    for step in range(1, 15):
        target_date = last_date + timedelta(days=step)
        weekly_factor = 1.2 if target_date.weekday() < 5 else 0.8
        dom = target_date.day
        monthly_factor = 1.15 if dom <= 5 else (0.85 if 15 <= dom <= 20 else 1.0)
        yhat = round(max(0.0, (baseline / 1.04) * weekly_factor * monthly_factor), 4)
        rows.append(
            {
                "ds": target_date,
                "yhat": yhat,
                "yhat_lower": round(max(0.0, yhat - 1.96 * std), 4),
                "yhat_upper": round(yhat + 1.96 * std, 4),
            }
        )
    return pd.DataFrame(rows)


# ---------------------------------------------------------------------------
# Forecast function
# ---------------------------------------------------------------------------
def forecast_14_days(warehouse_id: int) -> pd.DataFrame:
    """Fit Prophet on synthetic data and forecast the next 14 days.

    Falls back to deterministic seasonal regression if CmdStan/Prophet cannot execute.
    Returns a DataFrame with columns:
        ds (date), yhat (forecast), yhat_lower, yhat_upper
    """
    df = _synthetic_daily_series(warehouse_id)
    try:
        from prophet import Prophet

        model = Prophet(yearly_seasonality=False, weekly_seasonality=True, daily_seasonality=False)
        # Add monthly seasonality manually (approx 30.5 days)
        model.add_seasonality(name='monthly', period=30.5, fourier_order=5)
        model.fit(df)

        future = model.make_future_dataframe(periods=14)
        forecast = model.predict(future)
        # Keep only the forecast horizon (last 14 rows)
        result = forecast[['ds', 'yhat', 'yhat_lower', 'yhat_upper']].tail(14).reset_index(drop=True)
        return result
    except Exception as exc:
        logger.warning("Prophet forecast fallback engaged for warehouse %s: %s", warehouse_id, exc)
        return _fallback_14_days(df)

# ---------------------------------------------------------------------------
# Helper for API – returns a plain-dict list for JSON serialization
# ---------------------------------------------------------------------------
@lru_cache(maxsize=64)
def _cached_forecast_records(warehouse_id: int, date_key: str) -> tuple[dict, ...]:
    df = forecast_14_days(warehouse_id)
    return tuple(df.to_dict(orient='records'))


def get_forecast_json(warehouse_id: int):
    today_key = datetime.today().strftime("%Y-%m-%d")
    return [dict(row) for row in _cached_forecast_records(int(warehouse_id), today_key)]

if __name__ == '__main__':
    # Quick demo
    print(get_forecast_json(1))

