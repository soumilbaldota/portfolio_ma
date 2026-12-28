In my first year of undergrad, I built one of my very first computer vision and machine learning projects: getting a rover to detect a **left or right arrow printed on an A4 sheet** and figure out its **3D position vector** relative to the camera.

It eventually ran on an **Nvidia Jetson TX-2** aboard the **RUDRA Mars 2022 rover**, which still feels a little wild considering I trained the whole thing on my **Acer Aspire 7 (A715-75G)**, an **i5-9300H**, a **GTX 1650**, and **8 GB of RAM**.

![RUDRA Mars 2022 Rover](/blog-assets/rudra-mars-2022-rover.jpg)

Looking back through the old repo ([PoseVectorOfArrowDetection](https://github.com/soumilbaldota/PoseVectorOfArrowDetection)), I found a lot more still sitting in there than I expected, including the dataset, the weights, the ROS wrapper, and every shortcut I took to get it working fast.

---

## Step 1: Getting Data Without a Dataset

I needed a detector that could tell `left` arrows from `right` arrows, and I didn't have a neat dataset waiting for me. So I scraped images off the internet and labeled them myself.

The dataset is actually still in the repo, committed twice, once in `arrows_data/` and once copied straight into `train/` and `val/` because `data_config.yaml` points to `./train/images` and `./val/images`.

Here is what is actually in those folders:

- **Train split:** 514 images (386 `.png`, 128 `.jpg`)
- **Validation split:** 65 images (50 `.png`, 15 `.jpg`)
- **Classes:** 2, `left` and `right`
- **Bounding boxes:** 560 total, **274 `left`** and **286 `right`** (pretty balanced!)
- **Empty label files:** 135 in train (26.3%) and 11 in val (16.9%)

Why go this route? Because scraping was the fastest way to get hundreds of varied arrow shapes and orientations without walking outside and photographing A4 sheets for a week. It definitely wasn't spotless, there are still **370 images ending in `.jpg.png`** from quick format conversions, but it got me moving fast.

---

## Step 2: Choosing YOLOv5s (and Training on a Laptop)

Once I had labels, I needed a detector that was:
1. Small enough to train on a **4 GB GTX 1650** with **8 GB of system RAM**.
2. Lightweight enough to run on a **Jetson TX-2**, a modest 7.5–15 W embedded board with 256 CUDA cores, much weaker than the laptop GPU I trained on.
3. Easy enough for a first-year undergrad to actually get running without drowning in boilerplate.

**YOLOv5s** ticked all three boxes, at the time, the `s` variant was the smallest model in the YOLOv5 family. The saved weights (`best.pt` and `last.pt`) are only **14.4 MB** each, and it gave me a clean command-line training and inference setup right out of the box. I hooked `detect.py` into ROS by publishing the detected bounding box coordinates `[x1, y1, x2, y2]` to a `yolo_xyxy` topic as a `Float32MultiArray`.

Instead of building a complex multi-stage pipeline on a student laptop, letting a single lightweight detector handle localization and left/right classification kept both training and deployment manageable.

---

## Step 3: Going From 2D Boxes to 3D Position Vectors

Detecting an arrow on screen only tells you *where in the image* it is, not *how far away* the rover is from it. For that, I knew the physical target size, an A4 sheet (297 × 210 mm), rounded in code to a clean **300 × 200 mm** rectangle centered at the origin:

```python
object_points = np.array([
    (-150.0, 100.0, 0.0),
    ( 150.0, 100.0, 0.0),
    ( 150.0,-100.0, 0.0),
    (-150.0,-100.0, 0.0),
])
```

In `a.py`, I fed those 3D corners and the 2D bounding box corners from `yolo_xyxy` into OpenCV's `cv2.solvePnP` using **`cv2.SOLVEPNP_IPPE`** (Infinitesimal Plane-Based Pose Estimation), along with the camera intrinsics and distortion coefficients from a calibration file.

Why `SOLVEPNP_IPPE`? Because all four corners lie on the same flat plane, the sheet of paper. For a coplanar 4-point target, IPPE is built specifically for that geometry rather than relying on a general 3D iterative solver.

It's a simple, cheap geometric layer on top of a neural net: zero extra model weights, instant math, and it gives you both a `translation_vector` and a `rotation_vector` straight out of a monocular camera.

---

## Step 4: Wiring It Into ROS on the RUDRA Mars 2022 Rover

To fit into the rover's software stack on the **Nvidia Jetson TX-2**, I split the pipeline into two ROS nodes inside the `camera_pos_vec` package:

1. `detect.py` runs YOLOv5s at `640` px (`--conf 0.3 --iou 0.6 --nosave`) and publishes each bounding box to `yolo_xyxy`.
2. `a.py` (`pos_vector_calc`) subscribes to `yolo_xyxy`, runs `solvePnP`, and outputs the translation and rotation vectors.

Splitting detection and pose estimation over a ROS topic meant they didn't have to live in the same script, if the camera feed or the pose math needed to be tweaked during testing, I could restart just one node.

---

## The Corners I Cut to Ship Fast

Looking back, the main engineering shortcuts were pretty clear:

- **Axis-aligned boxes as `solvePnP` corners:** `a.py` takes the flat bounding box `(x1, y1), (x2, y1), (x2, y2), (x1, y2)` instead of true perspective corners of the sheet or arrow. That works well enough when the rover is looking nearly dead-on, but accuracy drops fast as soon as the sheet is viewed at an angle.
- **Rough camera calibration:** The calibration file was quick-and-dirty, and accurate intrinsics make a big difference when you're estimating distance from a single camera.

And on top of those shortcuts, I used to write bad code as a kid, hardcoded paths, messy repo hygiene, and a few leftover files I just never cleaned up.

---

## Looking Back

It was definitely a "make it work before testing day" first-year project. Almost every file has at least one shortcut I wouldn't make today.

Still, the core idea held up: **pair a lightweight 2D detector (YOLOv5s) with simple planar geometry (`solvePnP` with `IPPE`) over a known A4 sheet**, split it cleanly into ROS nodes, and get it running on a low-power Jetson TX-2 aboard an actual rover.

And honestly, watching a model I trained on an 8 GB student laptop run on the RUDRA Mars 2022 rover made all the `.jpg.png` filenames worth it.
