"""Fit an explainable spam classifier on the UCI SMS Spam Collection."""
import io
import re
import json
import zipfile
from pathlib import Path
from urllib.request import urlopen

from sklearn.feature_extraction.text import CountVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix, precision_score, recall_score, f1_score
from sklearn.model_selection import train_test_split

file = Path('data/SMSSpamCollection')
if not file.exists():
    file.parent.mkdir(exist_ok=True)
    url = 'https://archive.ics.uci.edu/static/public/228/sms+spam+collection.zip'
    with urlopen(url) as src, zipfile.ZipFile(io.BytesIO(src.read())) as archive:
        file.write_bytes(archive.read(file.name))

# Avoid retaining literal phone numbers. Group identical token sequences before splitting.
rows = {}
for line in file.read_text(encoding='utf-8').splitlines():
    if '\t' not in line:
        continue
    label, text = line.split('\t', 1)
    key = ' '.join(re.findall('[a-z]{2,}', re.sub('[0-9]+',' numbertoken ',text.lower())))
    if key:
        rows[key] = int(label=='spam')
train, test, y, truth = train_test_split(list(rows),list(rows.values()),test_size=.2,
                                         random_state=71,stratify=list(rows.values()))
vectorizer = CountVectorizer(min_df=4,binary=True)
model = LogisticRegression(C=3, class_weight='balanced', max_iter=500)
model.fit(vectorizer.fit_transform(train), y)
prediction = model.predict(vectorizer.transform(test))
metrics = dict(train=len(train),test=len(test),precision=precision_score(truth,prediction),
               recall=recall_score(truth,prediction), f1=f1_score(truth,prediction),
               matrix=confusion_matrix(truth,prediction).tolist())
print(metrics)
terms = dict(zip(vectorizer.get_feature_names_out(), model.coef_[0]))
Path('sms.json').write_text(json.dumps(dict(metrics=metrics,bias=model.intercept_[0],weights=terms)))
