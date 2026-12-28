Back in college, we worked on classifying **12 species of plant seedlings** from overhead photos, work that eventually became our published conference paper, **ICRTDA-157**:

> *Improving Seedling Quality and Predict Plant Growth Using Convolutional Neural Networks*
> Soumil Baldota, Rajdeep Porua, Vadivu G., and Pao-Ann Hsiung, [ResearchGate](https://www.researchgate.net/publication/373915333_Improving_Seedling_Quality_and_Predict_Plant_Growth_Using_Convolutional_Neural_Networks_ICRTDA-157)

When you look closely at early-stage seedlings, they all start as tiny green sprouts against dark soil. Separating weeds like *Black-grass* or *Loose Silky-bent* from crops like *Maize* or *Common wheat* is a classic precision-agriculture problem.

We wanted to know whether a custom **Convolutional Neural Network (CNN)** trained from scratch could separate all 12 species cleanly, and then we ran an ablation experiment to see if cutting a convolutional block would simplify the model.

It did the exact opposite.

---

## The Dataset & Setup

We used **4,750 labeled training images** across **12 seedling species** (plus 794 unlabeled test images for predictions):

- **Largest classes:** *Loose Silky-bent* (654), *Common Chickweed* (611), *Scentless Mayweed* (516), *Small-flowered Cranesbill* (496)
- **Smallest classes:** *Shepherds Purse* (231), *Common wheat* (221), *Maize* (221), nearly a **3× imbalance**

To keep training consistent across both experiments:
- Resized every image to **150×150 RGB** and rescaled pixels to `[0, 1]`
- **70/30 train/validation split:** **3,325** training images / **1,425** validation images
- **Augmentation (`ImageDataGenerator`):** horizontal flip, vertical flip, and ±20° random rotation
- **Optimizer & schedule:** `Adam(lr=1e-4)`, categorical cross-entropy, **batch size 16**, **500 epochs**

---

## The Experiment: Full CNN vs. Reduced Conv Block

We trained two models under the exact same setup:

1. **Full CNN (`cnn-basic-code.ipynb`)**, Four pooling stages shrinking `150×150×3` all the way down to **`1×1×512`**, flattened to **512** features, then four `Dense(256)` layers and a 12-class softmax output.
2. **Reduced CNN (`reduced con_block.ipynb`)**, Dropped the last conv block (`res_5A_branch`) and the last two pooling layers, stopping at **`12×12×256`**.

Here is what happened after 500 epochs:

| Metric | Full CNN (4 blocks) | Reduced CNN (3 blocks) |
| --- | :---: | :---: |
| **Total Parameters** | **7.76M** | **10.51M (+35.4%)** |
| **Conv / BN Params** | 7.43M (95.7%) | 1.00M (9.5%) |
| **Dense Head Params** | 331.8K (4.3%) | **9.51M (90.5%)** |
| **Flattened Vector** | **512** | **36,864 (72× larger)** |
| **Peak Val Accuracy** | **95.72%** (epoch 495) | 93.54% (epoch 440) |
| **Final Train / Val Acc** | 99.61% / 92.91% | 99.79% / 90.59% |
| **Final Val Loss** | **0.3414** | **0.8081** |

---

## The Surprise Lesson

We expected the reduced model to be lighter and faster. Instead, **dropping the final conv + pooling block made the network 2.75 million parameters *heavier*.**

Why? Because without spatial pooling down to `1×1`, the flattened vector exploded from **512** to **36,864** units. Connecting that straight into the first `Dense(256)` layer created **9,437,440 parameters in a single layer**, almost **90%** of the entire model.

With 9.5M dense parameters and only 3,325 training images, the reduced network memorized the training set faster (99.79% train accuracy) and overfit much harder on validation, **final val loss more than doubled** (`0.8081` vs. `0.3414`), and peak validation accuracy dropped by **2.18 percentage points**.

In contrast, the deeper CNN put **95.7%** of its parameters inside **convolutional filters** (translation-invariant visual feature extractors) and only **4.3%** inside the dense head, generalizing better with fewer total weights.

---

## Explore the Results

You can open [plant_seedling_classification/index.html](/reports/plant-seedling.html) directly in any browser (no server or Python needed) to scrub through:
- **Interactive 500-epoch accuracy & loss curves** for both models
- **Side-by-side CNN architecture blueprint** showing exact shapes & parameter counts per block
- **Conv vs. Dense parameter split**
- **12-species class balance chart**

Looking back, it's one of my favorite early ML lessons: *fewer layers* doesn't automatically mean *simpler model*, where your parameters live matters just as much as how many layers you stack.
