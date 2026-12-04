# Development and Evaluation of a Machine Learning System for Phishing Email Detection

**605IT Individual Computing Project** · Coventry University

A machine learning system that classifies emails as **phishing** or **legitimate**, explains every decision by showing which words influenced it, and provides a web interface for checking new emails.

![Home page of the Phishing Email Detector website](docs/screenshots/home.png)

---

## Key results

The main model, **Logistic Regression**, was compared with three other algorithms on 24,623 unseen test emails:

| Algorithm | Accuracy | Precision | Recall | F1 score |
|---|---|---|---|---|
| **Logistic Regression (main model)** | **98.17%** | **97.96%** | **98.55%** | **98.25%** |
| Linear SVM | 98.33% | 97.88% | 98.95% | 98.41% |
| Random Forest | 98.31% | 98.16% | 98.61% | 98.39% |
| Naive Bayes | 94.74% | 98.86% | 90.98% | 94.76% |

Logistic Regression was chosen as the main model because its F1 score is within 0.2% of the best model, it gives a **probability** for every prediction, and its word weights make every decision **explainable**.

On the test set it correctly classified 24,172 of 24,623 emails, with 264 false alarms and 187 missed phishing emails.

---

## How it works

```
Kaggle dataset (82,486 emails)
   → Data cleaning (duplicates, empty emails removed)
   → Text mining (lowercase, URL/email tokens, stop-word removal, lemmatisation)
   → TF-IDF features (single words + two-word phrases, 50,000 features)
   → Chi-square feature selection (best 5,000 features)
   → 70/30 stratified train/test split
   → 4 algorithms trained and tuned (GridSearchCV, 5-fold cross-validation)
   → Evaluation (accuracy, precision, recall, F1, ROC-AUC, confusion matrices)
   → Logistic Regression selected and saved
   → Flask web app for new emails
```

**Methodology:** CRISP-DM combined with an Agile, iterative approach.

---

## Web application

A multi-page Flask website with a shared layout, navigation menu, light/dark theme and mobile support:

| Page | Address | Purpose |
|---|---|---|
| Home | `/` | Overview, key results and a dashboard of cards linking to every page |
| Detector | `/detector` | Check an email and see the explanation |
| Model | `/model` | Results table for all four algorithms and the notebook charts |
| How it works | `/how-it-works` | From dataset to decision: where the labels come from, the weights Logistic Regression learned, how each email is scored, the five-step pipeline and limitations |
| FAQ | `/faq` | Frequently asked questions |
| About | `/about` | Aim, objectives, dataset, ethics, security and tools |

On the **Detector** page a user can paste an email, upload a `.txt` / `.eml` file, or click a sample. There are five written samples and six real emails from the dataset's test set, which the model never saw during training. Two of the test-set samples are mistakes by the model: one false alarm and one missed phishing email. The user gets:

- the **phishing probability** and a risk level (low, suspicious, high)
- the email with each word **highlighted** by how much it pushed the prediction
- the **top words** behind the decision
- **warning signs** from rule-based checks (links to IP addresses, shortened links, urgent wording, requests for login details). These are shown alongside the model and do not change its score.

| Detector result | Highlighted explanation |
|---|---|
| ![Phishing result](docs/screenshots/phishing_result.png) | ![Highlighted email](docs/screenshots/phishing_highlighted.png) |

| Model performance | How it works | FAQ |
|---|---|---|
| ![Model performance](docs/screenshots/model_performance.png) | ![How it works](docs/screenshots/how_it_works.png) | ![FAQ](docs/screenshots/faq.png) |

The website also respects the operating system's **reduce motion** setting (no animations) for accessibility.

**Security measures:** input size limits (20,000 characters, 100 KB requests), output escaping against script injection (XSS), security headers on every response (Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy), restricted file serving against path traversal, debug mode off, and no emails are stored.

---

## Testing

| Test type | What is tested | Result |
|---|---|---|
| **Model evaluation** | 24,623 unseen test emails | 98.17% accuracy |
| **Automated tests** (`tests/test_app.py`) | Text cleaning, predictions, input validation, security (XSS, path traversal, oversized input), warning signs | **21 / 21 passed** |
| **Scenario tests** (`tests/run_scenarios.py`) | 12 new, realistic emails that are not in the dataset | **11 / 12 correct (92%)** |

The one missed scenario was a **CEO gift card scam** with no links and no typical phishing words. This shows a limitation of word-based models with business email compromise attacks.

---

## Limitations

- **Text only:** sender addresses, email headers, attachments and real link destinations are not checked.
- **Dataset age and source bias:** the dataset combines older public collections (for example Enron and CEAS 2008), so some words reveal the source of an email (such as `enron` or `cnn`). Accuracy on new, real-world emails may be lower.
- **English only.**
- **Business email compromise:** short scam emails without links or typical keywords can be missed.

## Future work

- Contextual models such as BERT / DistilBERT
- URL and sender-header features
- Information gain and other feature selection methods
- Cross-source testing and newer phishing datasets
- Integration as an email client plug-in

---

## Project structure

```
├── phishing.ipynb          # Data exploration, cleaning, training, tuning and evaluation
├── app.py                  # Flask web application
├── templates/              # Page templates (base layout + home, detector, model, how, faq, about, 404)
├── static/                 # CSS, JavaScript and favicon
├── model/                  # Saved TF-IDF vectoriser, chi-square selector and Logistic Regression model
├── figures/                # Charts and results table produced by the notebook
├── tests/
│   ├── test_app.py         # 21 automated tests
│   └── run_scenarios.py    # 12 scenario tests
├── docs/screenshots/       # Screenshots used in this README
└── requirements.txt        # Python packages
```

---

## How to run

**1. Install the packages** (developed and tested with Python 3.14):
```
pip install -r requirements.txt
```

**2. Start the web app:**
```
python app.py
```
Then open http://127.0.0.1:5000 in a browser. To see a demo straight away, open http://127.0.0.1:5000/detector?sample=bank

**3. Run the tests:**
```
python -m unittest discover -s tests -v
python tests/run_scenarios.py
```

**4. Re-train the model (optional):** the dataset is not included because of its size. Download it from the [Kaggle Phishing Email Dataset](https://www.kaggle.com/datasets/naserabdullahalam/phishing-email-dataset), extract it into a folder called `archive (1)`, then run `phishing.ipynb` from top to bottom.

---

## Dataset and ethics

- **Dataset:** Phishing Email Dataset by Naser Abdullah Alam (Kaggle). It combines six public email collections: CEAS 2008, Enron, Ling-Spam, Nazario, Nigerian Fraud and SpamAssassin.
- **Ethics:** the project uses secondary, publicly available data only and received Coventry University ethics approval (low risk). No personal data is collected, and the web app does not store any emails.

## Tools

Python · pandas · NLTK · scikit-learn · matplotlib · seaborn · Flask · Jupyter · Git / GitHub
