# Credit Card Fraud Detection

Binary classification of fraudulent card transactions with gradient boosting (LightGBM, XGBoost), built for the Kaggle [Playground Series S6E11](https://www.kaggle.com/competitions/playground-series-s6e11) competition. The project focuses on honest validation, handling a heavily imbalanced target, and choosing a classification threshold deliberately instead of relying on the default 0.5.

**Result:** 5-fold CV ROC-AUC **0.947**, PR-AUC **0.513**, F1 **0.50** after threshold tuning (0.44 at the default threshold).

> Kaggle public leaderboard score: `<add your score here>` · Notebook: `<add link here>`

---

## Problem and data

| | |
|---|---|
| Task | Predict `is_fraud` for a card transaction |
| Training set | 699,960 rows, 25 features + target |
| Class balance | 11,689 fraud cases (**~1.67%**) |
| Competition metric | ROC-AUC |
| Feature types | Numeric (amount, balance, distance, velocity, ...), binary flags (VPN, IP/country mismatch, ...), categorical (merchant category, card type, channel, ...) |

The data is synthetic (Playground Series), so absolute scores should not be compared directly with real-world fraud systems.

## Approach

1. **EDA.** Fraud rate by binary flags, merchant category and merchant risk score; skewness and correlation analysis; a dedicated check for target leakage in `merchant_risk_score` and `is_ai_generated_scam_attempt`.
2. **Feature engineering.**
   - Cyclical encoding (sin/cos) of hour of day and day of week
   - `balance_after_txn` = account balance − transaction amount
   - `rapid_txn_flag` for transactions less than 1 hour after the previous one (threshold chosen by comparing fraud rate and fraud coverage at 0.5 / 1 / 2 / 3 hours)
   - `log1p` transformation of the heavily skewed `amount_usd`
   - Native categorical handling (no one-hot encoding or scaling needed for tree models)
3. **Modeling.** LightGBM and XGBoost with shallow trees, early stopping on the validation fold.
4. **Validation.** 5-fold stratified cross-validation (seed 101). Out-of-fold (OOF) predictions are used for all reported metrics, and test predictions are averaged over the 5 fold-models.
5. **Threshold tuning.** The F1-maximizing threshold is selected on the OOF predictions and compared with the default 0.5.

## Key findings from EDA

- Binary risk flags are strongly associated with fraud: `ip_country_mismatch` → 16.5% fraud rate vs 1.4% without it; `is_ai_generated_scam_attempt` → 15.2% vs 1.6%.
- Fraud concentrates in specific merchant categories: Gift Cards (7.3%), Crypto Exchange (6.5%) and Gaming (5.5%), versus ~1.1–1.4% for everyday categories such as Restaurants or Utilities.
- `merchant_risk_score` increases fraud rate almost monotonically, also within individual categories. No evidence of target leakage was found, although it cannot be ruled out completely without knowing how these features are generated.
- `velocity_score` is strongly correlated with `txn_count_last_24h` and `hours_since_last_txn`.

## Results

5-fold stratified CV, metrics computed on out-of-fold predictions:

| Metric | XGBoost | LightGBM |
|---|---|---|
| ROC-AUC | **0.9474** | 0.9473 |
| ROC-AUC std across folds | 0.0024 | 0.0024 |
| PR-AUC | 0.5130 | 0.5138 |
| Precision @ 0.5 | 0.758 | 0.760 |
| Recall @ 0.5 | 0.313 | 0.312 |
| F1 @ 0.5 | 0.443 | 0.442 |
| Best threshold | 0.249 | 0.259 |
| Precision @ best | 0.544 | 0.560 |
| Recall @ best | 0.465 | 0.456 |
| **F1 @ best** | **0.502** | **0.503** |
| CV time, min | **9.0** | 13.3 |

For reference, a random classifier would reach a PR-AUC of about 0.017 (the fraud rate), so the model is roughly 30× better than chance on this metric.

### Model comparison

LightGBM and XGBoost reach virtually identical quality: the ROC-AUC gap (0.0001) is far smaller than the fold-to-fold standard deviation (±0.0024), so the models are statistically indistinguishable. Since quality is equal, **XGBoost was selected on training time** (~9 min vs ~13 min under identical conditions) and used for the final submission. CatBoost was excluded because of its training time (10–12 min per fold).

### Why shallow trees

Ensembles of many shallow trees (depth and number of leaves of 4, with early stopping typically at ~1,400–2,300 trees) performed at least as well as deeper trees. Likely reasons:

- The signal appears to be largely additive: each feature contributes to fraud risk mostly independently, so low-order interactions are sufficient. Extra ratio and interaction features gave no improvement, which is consistent with this.
- With only ~1.7% fraud, deep leaves contain very few positive examples and tend to memorize noise.
- Boosting builds a flexible model gradually from many simple trees, with built-in regularization.
- Shallow models gave consistent results across folds.

These are hypotheses supported by the experiments, not proven facts. On real-world data the optimal depth may differ.

### Threshold

At the default 0.5 threshold the model is conservative: high precision (0.76) but low recall (0.31). Lowering the threshold to ~0.25 trades precision for recall (precision 0.54, recall 0.47) and raises F1 from 0.44 to **0.50** with no change to the model. In a real system the threshold should reflect the relative cost of a missed fraud versus a false alarm.

## Limitations

- The threshold was tuned on the same OOF predictions the F1 is computed on, so the reported F1 of 0.50 is slightly optimistic.
- Early stopping uses the validation fold, which makes fold-level AUC marginally optimistic as well.
- Synthetic data: results may not transfer to real transaction streams.
- No model interpretation (e.g. SHAP) and no linear baseline are included yet.

## Possible next steps

- Logistic Regression baseline for comparison with the boosting models
- Hyperparameter search (e.g. Optuna) optimizing CV ROC-AUC
- Ensembling LightGBM and XGBoost with other model families
- Feature importance / SHAP analysis
- Cost-based threshold selection using assumed costs of false negatives and false positives

## Lessons learned

An earlier version of the preprocessing pipeline appears to have silently dropped six binary features (`ColumnTransformer` with the default `remainder='drop'` combined with dtype-based column selection). Removing the pipeline and passing all columns to the tree models directly (with native categorical support) raised the validation ROC-AUC from 0.912 to 0.950 on a single split. Checking `model.feature_name_` against the input columns is a cheap safeguard against this kind of silent failure.

## Repository structure

```
.
├── predicting-credit-card-fraud.ipynb   # full analysis and modeling
└── README.md
```

## How to run

1. Download `train.csv` and `test.csv` from the [competition page](https://www.kaggle.com/competitions/playground-series-s6e11/data).
2. In the second notebook cell, replace the `/kaggle/input/...` paths with the location of your files. This is not needed when running on Kaggle.
3. Install dependencies and run the notebook top to bottom:

```bash
pip install pandas numpy matplotlib seaborn scikit-learn xgboost lightgbm catboost
```

The 5-fold CV for both models takes roughly 20 minutes on CPU.

## Tech stack

Python · pandas · NumPy · scikit-learn · LightGBM · XGBoost · matplotlib · seaborn
