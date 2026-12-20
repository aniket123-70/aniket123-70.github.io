# Aniket Deshpande · Full Stack .NET Developer

[Portfolio](https://aniket123-70.github.io/) · [SketchMind](https://aniket123-70.github.io/sketchmind.html) · [ScamRadar](https://aniket123-70.github.io/scamradar.html) · [InterviewMirror](https://aniket123-70.github.io/interviewmirror.html) · [RaceLab](https://aniket123-70.github.io/racelab/)

Each demo runs in the browser without a sign-in or a paid API. The portfolio and the three new demos share this repository. [RaceLab has its own repository](https://github.com/aniket123-70/racelab).

## SketchMind

Clear the sample, sketch a star and look at the five activation maps. The first convolutional layer responds to different edges in the same 28 × 28 input. Try drawing something outside the eleven categories. A high relative score can still be wrong.

- [Training](train_sketch.py) uses PyTorch, two convolution blocks, dropout and a linear classifier. The first 6,000 bitmaps in each category are split into 5,000 for training, 500 for validation and 500 for testing.
- The saved model reached **94.13% accuracy on 5,500 held-out images** after seven epochs. The split is by image, with no guarantee of distinct artists. [See the validation curve and confusion matrix](vision.json). Rows represent true labels and columns represent predictions.
- [TypeScript inference](models.ts) uses the same parameters as the [ASP.NET Core API](Inference.cs). The browser reads compact weights, while the API uses ONNX Runtime. The public page works without the API.

## ScamRadar

Try **Tickets**, then move the threshold from 50% to 80%. The classification changes even though the score stays fixed. Try **Account warning** to see a message that the statistical model misses and a separate rule flags.

[Training](train_sms.py) deduplicates normalized English messages before a stratified split, fits a binary word vocabulary on the training subset and uses class-weighted logistic regression. Numbers become one shared token. For each unique known word, the displayed weight contributes directly to the log odds of spam.

| Test results at the 50% threshold | Predicted ordinary | Predicted spam |
| --- | ---: | ---: |
| Ordinary | 891 | 9 |
| Spam | 7 | 111 |

The training split contains 4,068 examples and the test split contains 1,018. Spam precision was 92.5%, recall 94.1% and F1 93.3%. These scores describe this older dataset. The model cannot establish whether a sender is legitimate. Its output is an uncalibrated score. The additional warnings use separate rules.

## InterviewMirror

Paste a role description and an optional list of skills. [The retrieval code](practice.ts) weights uncommon matching terms more heavily and gives priority to topics missing from the skills list. Each session covers up to four of eight curated topics. Review each answer against an explicit checklist and a reference answer.

The checklist detects terms and can miss paraphrases or accept irrelevant matches. Optional feedback uses the browser Prompt API only if a compatible local model is already available. The core session works without that feature. No answers are uploaded or stored on a server.

## Run locally

With Node.js 24 and Python 3 installed, run the following from the repository root.

```sh
npm ci
npm run build
npm test
python -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/. The repository includes the trained models and compiled bundle for GitHub Pages. Run the build again after changing [the React app](Studio.tsx).

### Optional .NET API

Install .NET SDK 10. Start the server in one terminal and run the integration test in a second terminal from the same directory.

```sh
dotnet run --project Inference.csproj --urls http://localhost:5181
```

```sh
TEST_API=1 npm test
```

POST a JSON array of 784 grayscale values in [0,1] to /api/sketch. The test compares all eleven probabilities with the TypeScript engine and checks that the API rejects an invalid length.

### Retrain the models

Use a fresh Python 3.12 environment. The scripts download the public datasets to the ignored data directory. Retraining overwrites the model artifacts. Results can vary across library versions and hardware.

```sh
python -m pip install torch==2.8.0 --index-url https://download.pytorch.org/whl/cpu
python -m pip install onnx==1.19.1 onnxruntime scikit-learn==1.8.0 numpy
python train_sketch.py
python train_sms.py
```

## Data and acknowledgments

- Google, [Quick, Draw! Dataset](https://github.com/googlecreativelab/quickdraw-dataset), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Eleven categories of 28 × 28 bitmaps were sampled and normalized to train the model.
- Almeida, T. and Gómez Hidalgo, J., [SMS Spam Collection](https://doi.org/10.24432/C5CC84), UCI Machine Learning Repository, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Messages were tokenized and deduplicated before training.
- [Inter](inter-license.txt) and [Lucide](lucide-license.txt).
