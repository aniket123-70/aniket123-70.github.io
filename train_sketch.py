"""Train a Quick, Draw! classifier and produce equivalent .NET and browser artifacts."""
import json
from pathlib import Path
from urllib.request import Request, urlopen

import numpy as np
import torch
from torch import nn

classes = 'airplane apple bicycle clock fish flower guitar house star sun umbrella'.split()
torch.set_num_threads(2)
torch.manual_seed(71)
cache = Path('data')
cache.mkdir(exist_ok=True)
samples = []
for name in classes:
    file = cache / f'{name}.npy'
    if not file.exists():
        url = 'https://storage.googleapis.com/quickdraw_dataset/full/numpy_bitmap/' + file.name
        with urlopen(Request(url, headers={'Range': 'bytes=0-4704127'})) as response:
            file.write_bytes(response.read(4704128))
    # Only the first 6,000 rows of each .npy are needed.
    with file.open('rb') as stream:
        assert np.lib.format.read_magic(stream) == (1, 0)
        shape, order, dtype = np.lib.format.read_array_header_1_0(stream)
        assert shape[1] == 784 and dtype == np.uint8 and not order
        samples.append(np.fromfile(stream, np.uint8, 6000*784).reshape(6000, 1, 28, 28))
images = torch.tensor(np.stack(samples), dtype=torch.float32) / 255

def split(lo, hi):
    return images[:, lo:hi].flatten(0,1), torch.arange(len(classes)).repeat_interleave(hi-lo)

train, labels = split(0,5000)
valid, vy = split(5000,5500)
test, ty = split(5500,6000)
model = nn.Sequential(
    nn.Conv2d(1,12,3,padding=1),nn.ReLU(),nn.MaxPool2d(2),
    nn.Conv2d(12,24,3,padding=1),nn.ReLU(),nn.MaxPool2d(2),
    nn.Flatten(),nn.Dropout(.25),nn.Linear(24*7*7,len(classes)))
opt = torch.optim.AdamW(model.parameters(), lr=.003)
loss_fn = nn.CrossEntropyLoss()
history = []
for epoch in range(7):
    model.train()
    for ids in torch.randperm(len(train)).split(256):
        x = train[ids]
        if torch.rand(()) < .5:
            x = x.flip(3)
        opt.zero_grad()
        loss = loss_fn(model(x), labels[ids])
        loss.backward()
        opt.step()
    model.eval()
    with torch.no_grad():
        score = (model(valid).argmax(1)==vy).float().mean().item()
        history.append(round(score*100,2))
        print('Validation',epoch+1,history[-1],flush=True)
with torch.no_grad():
    out = model(test)
    pred = out.argmax(1)
    confusion = torch.bincount(ty*len(classes)+pred,minlength=len(classes)**2).reshape(len(classes),-1)
    report = dict(classes=classes, validation=history, matrix=confusion.tolist(),
                  train=len(train), test=len(test), accuracy=round(100*float((pred==ty).float().mean()),2))
    print(report,flush=True)
    Path('vision.json').write_text(json.dumps(report))
    np.concatenate([p.numpy().ravel() for p in model.parameters()]).astype('<f4').tofile('vision.bin')
    torch.onnx.export(model,test[:1],'sketch.onnx',input_names=['image'],output_names=['logits'],opset_version=17,dynamo=False)
    import onnxruntime as ort
    session = ort.InferenceSession('sketch.onnx')
    for idx in range(0,len(test),500):
        result = session.run(None,{'image':test[idx:idx+1].numpy()})[0]
        np.testing.assert_allclose(result[0],out[idx].numpy(),atol=1e-4)
    print('ONNX parity passed')
