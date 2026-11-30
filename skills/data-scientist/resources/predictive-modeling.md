# Predictive Modeling Workflow

Use this workflow to build a first model, compare models, or review a claimed improvement. Start with a baseline and an evaluation that reflects how the predictions will be used.

## Define the prediction

- Specify the unit being predicted, when the prediction is made, and the target or forecast horizon. State what action the result supports and which errors matter.
- Record the dataset version, label definition, time range, exclusions, missing values, and repeated entities. Check that each feature is available at prediction time, including any aggregates, joins, or lags.
- Set a primary metric and an acceptance criterion before comparing models. Check that the evaluation has enough independent units to support the intended decision.

## Plan the split

| What the model must handle | Split to use | Verification |
| --- | --- | --- |
| New independent samples from the same population | Random holdout, with stratification for classification when feasible | Check class counts and confirm that related or duplicate records cannot cross the split. |
| New people, devices, sites, or other repeated entities | Hold out entire groups and use group-aware validation | Check for disjoint group IDs and adequate class coverage in each fold. |
| Future periods | Chronological holdout with rolling or expanding validation | Train on earlier examples with labels available by the cutoff. Build features with only the history available at each forecast origin. |

If the model must generalize to both new entities and future periods, check both group disjointness and chronological order in the evaluation.

Reserve the final holdout before tuning. Fit imputers, scalers, encoders, feature selectors, and the estimator inside each training fold. Choose settings and decision thresholds using validation data. Keep the holdout for the final comparison of the selected model with the baseline.

## Compare with a baseline

| Task | Baseline | Metric to consider |
| --- | --- | --- |
| Classification | Most-frequent class, training prevalence for probabilities, or the existing decision rule | Per-class precision and recall for unequal error costs. For rare positives and ranked scores, compare average precision with prevalence. |
| Regression | Training median for absolute error, or the current operational estimate | MAE in the target's units. Add RMSE when large misses matter. |
| Forecasting | Last observed value or same period in the previous season, using history known at the forecast origin | Report error by forecast horizon and check important series or periods separately. |

Use the same held-out examples and metric for the baseline and candidate. For a first model, start with a simple estimator suited to the task, such as logistic or linear regression or a shallow tree for tabular data. Inspect errors that matter to the user before adding model complexity.

For an unsupervised task such as clustering, define the desired use of the groups and check stability across seeds or resamples. A cluster score alone cannot establish that the groups are useful.

## Example with repeated entities

This synthetic classification example predicts outcomes for entities absent from training. It fixes the candidate and metric in advance, holds out three of twelve entities, and fits missing-value handling only on the training rows. It requires NumPy and scikit-learn.

```python
import numpy as np
from sklearn.dummy import DummyClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import balanced_accuracy_score
from sklearn.model_selection import GroupShuffleSplit
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(42)
signal = np.tile([-2.0, -1.0, 0.0, 2.0], 12)
groups = np.repeat(np.arange(12), 4)
X = np.column_stack([signal + rng.normal(0, 0.25, signal.size), rng.normal(size=signal.size)])
X[::7, 1] = np.nan
y = (signal > 0).astype(int)

splitter = GroupShuffleSplit(n_splits=1, test_size=0.25, random_state=42)
train, holdout = next(splitter.split(X, y, groups=groups))
assert set(groups[train]).isdisjoint(groups[holdout])

baseline = DummyClassifier(strategy="most_frequent")
candidate = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), LogisticRegression())
for name, model in [("baseline", baseline), ("candidate", candidate)]:
    model.fit(X[train], y[train])
    predictions = model.predict(X[holdout])
    score = balanced_accuracy_score(y[holdout], predictions)
    print(f"{name}: balanced accuracy {score:.3f}")
```

Balanced accuracy averages recall across classes. On this fixture the majority-class baseline has 75% ordinary accuracy but 0.5 balanced accuracy. The synthetic signal is deliberately easy to learn. Use the example to check split and fitting behavior, then evaluate performance on data representative of the intended use.

## Report the outcome

- Record the split method, cutoff or seed, dataset version, preprocessing, estimator settings, and evaluation counts. Report class prevalence for classification and calibration when using scores as probabilities.
- Show baseline and candidate results together. Include uncertainty where supported, important group or time slices, and examples of errors. Account for dependent rows when estimating uncertainty.
- State whether the candidate met the acceptance criterion and what the evaluation supports. If it falls short, improve the workflow using training and validation data. Reserve fresh holdout data for any new final claim based on those changes.

Run examples with synthetic data or authorized local inputs. The example runs in memory and requires no network, accounts, or writes. Get separate authorization for sending data to a service, spending on training, or deploying a model.

- [Scikit-learn cross-validation guide](https://scikit-learn.org/stable/modules/cross_validation.html)
- [Scikit-learn guidance on preprocessing and leakage](https://scikit-learn.org/stable/common_pitfalls.html)
